// The privacy policy shown in the app. The public copy must say the same thing,
// so change both together, and only when what the app does with data changes.
export const PRIVACY_UPDATED = '28 December 2026';

export const PRIVACY_SECTIONS: { title: string; body: string }[] = [
  {
    title: 'The short version',
    body: 'Everything you enter in Health Log stays on your phone. We never receive it, see it or share it.',
  },
  {
    title: 'What the app stores',
    body: 'Only what you type in: blood pressure, pulse, heart rate, blood glucose, blood oxygen, stress, mood and notes, food, drinks and activity, with the time of each entry. It also stores your goals and display settings.',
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
    body: 'The app does not back up your data and asks Android not to include it in phone backups. If you lose your phone or uninstall the app, your entries cannot be recovered.',
  },
  {
    title: 'Keeping and deleting data',
    body: 'Entries stay until you delete them. You can delete an entry with the bin icon next to it. Uninstalling the app, or clearing its storage in Android settings, deletes everything.',
  },
  {
    title: 'Contact',
    body: 'Health Log is made by Splay Tech Pty Ltd. For privacy questions, use the developer contact details on the app\'s Google Play page.',
  },
];

export const MEDICAL_DISCLAIMER =
  'Health Log is not a medical device and does not diagnose, treat, cure, or prevent any medical condition. It is a diary for readings you enter yourself. Ask a healthcare professional for medical advice, diagnosis or treatment.';
