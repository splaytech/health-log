import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'health_ignored';

export async function loadIgnored(): Promise<Set<string>> {
  const saved = await AsyncStorage.getItem(KEY);
  return new Set(saved ? (JSON.parse(saved) as string[]) : []);
}

// Remembers a copied entry the user deleted, so the next sync does not bring it back
export async function ignoreEntry(id: string): Promise<void> {
  const ignored = await loadIgnored();
  await AsyncStorage.setItem(KEY, JSON.stringify([...ignored.add(id)]));
}
