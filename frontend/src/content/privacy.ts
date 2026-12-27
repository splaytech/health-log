// The privacy policy shown in the app. The public copy must say the same thing,
// so change both together, and only when what the app does with data changes.
export const PRIVACY_UPDATED = '28 December 2026';

export const PRIVACY_SECTIONS: { title: string; body: string }[] = [
  {
    title: 'The short version',
    body: 'Everything you enter in Health Log stays on your phone, unless you choose to back it up to your own Google Drive. We never receive it, see it or share it.',
  },
  {
    title: 'What the app stores',
    body: 'Only what you type in: blood pressure, pulse, heart rate, blood glucose, blood oxygen, stress, mood and notes, food, drinks and activity, with the time of each entry. It also stores your goals and display settings.',
  },
  {
    title: 'Where it is kept',
    body: 'In the app\'s private storage on your phone. The app uses the internet only for Google Drive backup, and only after you connect it. It has no ads, analytics or tracking, and we run no servers.',
  },
  {
    title: 'Security',
    body: 'Android keeps other apps out of Health Log\'s storage. The app does not have its own password, so use a screen lock on your phone.',
  },
  {
    title: 'Backups',
    body: 'If you connect Google Drive, the app saves copies of your entries and goals to a Health Log folder in your own Drive. The connection is encrypted, but the files themselves are not, so anyone who can open your Google account can read them. Without Google Drive, there is no backup: if you lose your phone or uninstall the app, your entries cannot be recovered.',
  },
  {
    title: 'Google Drive permission',
    body: 'The app can only see and change files that it created in your Drive. It uses that permission only to save, list and restore your backups. Health Log\'s use of information received from Google APIs follows the Google API Services User Data Policy, including the Limited Use requirements. You can remove the permission at any time in your Google Account.',
  },
  {
    title: 'Keeping and deleting data',
    body: 'Entries stay until you delete them. You can delete an entry with the bin icon next to it. Uninstalling the app, or clearing its storage in Android settings, deletes everything on the phone. Backups stay in your Google Drive until you delete them there. The app keeps up to 14 daily backups from each phone and moves older ones to the Drive bin.',
  },
  {
    title: 'Contact',
    body: 'Health Log is made by Splay Tech Pty Ltd. For privacy questions, use the developer contact details on the app\'s Google Play page.',
  },
];

export const MEDICAL_DISCLAIMER =
  'Health Log is not a medical device and does not diagnose, treat, cure, or prevent any medical condition. It is a diary for readings you enter yourself. Ask a healthcare professional for medical advice, diagnosis or treatment.';
