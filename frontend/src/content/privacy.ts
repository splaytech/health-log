// The privacy policy shown in the app. The public copy must say the same thing,
// so change both together, and only when what the app does with data changes.
export const PRIVACY_UPDATED = '31 December 2026';

export const PRIVACY_SECTIONS: { title: string; body: string }[] = [
  {
    title: 'The short version',
    body: 'Everything in Health Log stays on your phone, whether you type it in or let the app copy it from Health Connect, unless you export a copy and put it somewhere else. We never receive it, see it or share it.',
  },
  {
    title: 'What the app stores',
    body: 'What you type in: blood pressure, pulse, heart rate, blood glucose, blood oxygen, stress, mood and notes, food, drinks and activity, with the time of each entry. If you connect Health Connect, it also stores what it copies from there. It also stores your goals and display settings.',
  },
  {
    title: 'Health Connect',
    body: 'Health Connect is Android\'s store of health data on your phone. Connecting it is optional and off until you choose it. If you allow it, Health Log reads your steps, calories burned, exercise time, heart rate, blood pressure, blood glucose, blood oxygen, water and food, and saves them in the app so you can see them in your log. It uses them for nothing else, and never adds to or changes what is in Health Connect. It reads only while the app is open. You can choose which kinds to allow, or stop, at any time in Settings.',
  },
  {
    title: 'Where it is kept',
    body: 'In the app\'s private storage on your phone. The app has no internet permission, so it cannot send your data anywhere. It has no accounts, ads, analytics or tracking.',
  },
  {
    title: 'Security',
    body: 'Android keeps other apps out of Health Log\'s storage. The app does not have its own password, so use a screen lock on your phone.',
  },
  {
    title: 'Backups',
    body: 'The app does not back up your data and asks Android not to include it in phone backups. If you lose your phone or uninstall the app, your entries cannot be brought back into the app.',
  },
  {
    title: 'Exporting your data',
    body: 'Export Data in Settings saves a copy of your entries and settings as a file, only when you ask and only where you choose. The file is not encrypted, so anyone who can open it can read your health data. If you choose a cloud storage app or share the file, that service handles it under its own terms. Exported files stay until you delete them, even if you uninstall Health Log.',
  },
  {
    title: 'Keeping and deleting data',
    body: 'Entries stay until you delete them. You can delete an entry with the bin icon next to it. If you stop syncing, entries already copied from Health Connect stay in the app until you delete them. While syncing is on, copied entries that are deleted from Health Connect are removed here too. Deleting something in Health Log does not delete it from Health Connect. Uninstalling the app, or clearing its storage in Android settings, deletes everything.',
  },
  {
    title: 'Contact',
    body: 'Health Log is made by Splay Tech Pty Ltd. For privacy questions, use the developer contact details on the app\'s Google Play page.',
  },
];

export const MEDICAL_DISCLAIMER =
  'Health Log is not a medical device and does not diagnose, treat, cure, or prevent any medical condition. It is a diary for your own readings, and it may show readings recorded by other apps and devices. Ask a healthcare professional for medical advice, diagnosis or treatment.';
