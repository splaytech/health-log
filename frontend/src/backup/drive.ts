import { BackupError } from './format';

// Talks to Google Drive directly from the phone. With the drive.file permission,
// Drive only ever shows this app the files it created itself.
const API = 'https://www.googleapis.com/drive/v3/files';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files';

const FOLDER_NAME = 'Health Log';
const FOLDER_TYPE = 'application/vnd.google-apps.folder';
const FILE_TYPE = 'application/json';
const KEEP_FILES = 14;
const TIMEOUT_MS = 60000;

export interface DriveFile {
  id: string;
  name: string;
  modifiedTime: string;
}

export interface DriveAuth {
  getToken: () => Promise<string>;
  clearToken: (token: string) => Promise<void>;
}

export class OfflineError extends BackupError {}

function utf8Length(text: string): number {
  let bytes = 0;
  for (const character of text) {
    const code = character.codePointAt(0)!;
    bytes += code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
  }
  return bytes;
}

export function createDrive({ getToken, clearToken }: DriveAuth) {
  async function send(url: string, init: RequestInit = {}, retry = true): Promise<Response> {
    const token = await getToken();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    let response: Response;
    try {
      response = await fetch(url, {
        ...init,
        headers: { ...init.headers, Authorization: `Bearer ${token}` },
        signal: controller.signal,
      });
    } catch (error) {
      console.warn('Drive request failed:', error);
      throw new OfflineError('Could not reach Google Drive. Check your internet connection.');
    } finally {
      clearTimeout(timer);
    }
    if (response.ok) return response;

    if (response.status === 401 && retry) {
      await clearToken(token); // The saved token has expired; the next one is new
      return send(url, init, false);
    }
    const details = await response.text().catch(() => '');
    if (details.includes('storageQuotaExceeded')) {
      throw new BackupError('Your Google Drive is full.');
    }
    if (details.includes('accessNotConfigured')) {
      throw new BackupError('Google Drive is not turned on for this app yet.');
    }
    throw new BackupError(`Google Drive returned an error (${response.status}). Try again later.`);
  }

  async function list(query: string): Promise<DriveFile[]> {
    const files: DriveFile[] = [];
    let pageToken: string | undefined;
    do {
      const parameters = {
        q: `${query} and trashed = false`,
        orderBy: 'modifiedTime desc',
        pageSize: '100',
        fields: 'nextPageToken,files(id,name,modifiedTime)',
        ...(pageToken && { pageToken }),
      };
      const search = Object.entries(parameters)
        .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
        .join('&');
      const page = await (await send(`${API}?${search}`)).json();
      files.push(...page.files);
      pageToken = page.nextPageToken;
    } while (pageToken);
    return files;
  }

  const sendJson = (url: string, method: string, body: object) =>
    send(url, {
      method,
      headers: { 'Content-Type': 'application/json; charset=UTF-8' },
      body: JSON.stringify(body),
    });

  async function getFolder(): Promise<string> {
    const [folder] = await list(`name = '${FOLDER_NAME}' and mimeType = '${FOLDER_TYPE}'`);
    if (folder) return folder.id;
    const created = await sendJson(`${API}?fields=id`, 'POST', {
      name: FOLDER_NAME,
      mimeType: FOLDER_TYPE,
    });
    return (await created.json()).id;
  }

  const listBackups = () => list(`mimeType = '${FILE_TYPE}'`);

  return {
    listBackups,

    async download(id: string): Promise<string> {
      return (await send(`${API}/${encodeURIComponent(id)}?alt=media`)).text();
    },

    // Writes one file per phone per day, and moves this phone's oldest to the bin.
    // A file from another phone is never changed.
    async upload(day: string, installId: string, content: string): Promise<void> {
      const suffix = `-${installId}.json`;
      const name = `health-log-${day}${suffix}`;
      const existing = (await listBackups()).find((file) => file.name === name);

      // Drive replaces the old content only once all of the new content has arrived
      const session = existing
        ? await sendJson(`${UPLOAD}/${existing.id}?uploadType=resumable&fields=id,size`, 'PATCH', {})
        : await sendJson(`${UPLOAD}?uploadType=resumable&fields=id,size`, 'POST', {
            name,
            mimeType: FILE_TYPE,
            parents: [await getFolder()],
          });
      const location = session.headers.get('Location');
      if (!location) throw new BackupError('Google Drive did not accept the backup. Try again later.');
      const uploaded = await (
        await send(location, { method: 'PUT', headers: { 'Content-Type': FILE_TYPE }, body: content })
      ).json();
      if (Number(uploaded.size) !== utf8Length(content)) {
        throw new BackupError('The backup did not upload completely. Try again.');
      }

      const mine = (await listBackups())
        .filter((file) => file.name.startsWith('health-log-') && file.name.endsWith(suffix))
        .sort((a, b) => b.name.localeCompare(a.name));
      for (const old of mine.slice(KEEP_FILES)) {
        await sendJson(`${API}/${old.id}`, 'PATCH', { trashed: true });
      }
    },
  };
}
