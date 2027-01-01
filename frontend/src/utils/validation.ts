interface NumberRule {
  label: string;
  min: number;
  max: number;
  decimals?: boolean;
}

type ParsedNumber = { value: number; error?: undefined } | { value?: undefined; error: string };

// Limits are wide enough for any plausible reading. They catch typing mistakes
// and are not medical advice.
export const LIMITS = {
  systolic: { label: 'Systolic', min: 50, max: 300 },
  diastolic: { label: 'Diastolic', min: 20, max: 200 },
  pulse: { label: 'Pulse', min: 20, max: 300 },
  heartRate: { label: 'Heart rate', min: 20, max: 300 },
  spo2: { label: 'Blood oxygen', min: 50, max: 100 },
  steps: { label: 'Steps', min: 1, max: 200000 },
  activeMinutes: { label: 'Active minutes', min: 1, max: 1440 },
  calories: { label: 'Calories', min: 1, max: 20000 },
  waterMl: { label: 'Water', min: 1, max: 20000 },
};

export function parseNumber(text: string, rule: NumberRule): ParsedNumber {
  const trimmed = text.trim().replace(',', '.');
  const pattern = rule.decimals ? /^\d+(\.\d+)?$/ : /^\d+$/;
  if (!pattern.test(trimmed)) {
    return { error: `${rule.label} must be a ${rule.decimals ? 'number' : 'whole number'}` };
  }
  const value = Number(trimmed);
  if (value < rule.min || value > rule.max) {
    return {
      error: `${rule.label} must be between ${rule.min} and ${rule.max.toLocaleString()}`,
    };
  }
  return { value };
}
