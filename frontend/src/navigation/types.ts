export type HistoryMetric =
  | 'bloodPressure'
  | 'heartRate'
  | 'bloodOxygen'
  | 'bloodGlucose'
  | 'stress'
  | 'steps';

export const HISTORY_TITLES: Record<HistoryMetric, string> = {
  bloodPressure: 'Blood Pressure',
  heartRate: 'Heart Rate',
  bloodOxygen: 'Blood Oxygen',
  bloodGlucose: 'Blood Glucose',
  stress: 'Stress',
  steps: 'Daily Activity',
};

export type RootStackParamList = {
  Tabs: undefined;
  Food: undefined;
  Water: undefined;
  About: undefined;
  HealthSync: undefined;
  History: { metric: HistoryMetric };
};
