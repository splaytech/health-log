import { requireNativeModule } from 'expo';

interface DataExportModule {
  // Zips the files (name to text) and saves them where the user chooses.
  // Resolves to false if the user backs out.
  saveZip(fileName: string, files: Record<string, string>): Promise<boolean>;
}

export default requireNativeModule<DataExportModule>('DataExport');
