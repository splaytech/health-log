export type GlucoseUnit = 'mg/dL' | 'mmol/L';

// Readings are always stored in mg/dL and converted for entry and display.
const MG_PER_MMOL = 18.016;

export const GLUCOSE_LIMITS = {
  'mg/dL': { label: 'Blood glucose', min: 10, max: 1000, decimals: true },
  'mmol/L': { label: 'Blood glucose', min: 0.6, max: 55, decimals: true },
};

export const toMgDl = (value: number, unit: GlucoseUnit): number =>
  unit === 'mmol/L' ? value * MG_PER_MMOL : value;

export const fromMgDl = (mgDl: number, unit: GlucoseUnit): number =>
  Math.round((unit === 'mmol/L' ? mgDl / MG_PER_MMOL : mgDl) * 10) / 10;
