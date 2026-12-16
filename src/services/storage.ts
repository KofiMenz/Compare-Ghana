import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'compareghana:favourites';
const COMPARE_KEY = 'compareghana:compare';

async function readIds(key: string): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

async function writeIds(key: string, ids: string[]): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(ids));
}

export async function getFavourites(): Promise<string[]> {
  return readIds(KEY);
}

export async function toggleFavourite(id: string): Promise<boolean> {
  const ids = await readIds(KEY);
  const exists = ids.includes(id);
  await writeIds(KEY, exists ? ids.filter((x) => x !== id) : [...ids, id]);
  return !exists;
}

export async function isFavourite(id: string): Promise<boolean> {
  return (await readIds(KEY)).includes(id);
}

export async function getCompareList(): Promise<string[]> {
  return readIds(COMPARE_KEY);
}

export async function toggleCompare(id: string): Promise<string[]> {
  const ids = await readIds(COMPARE_KEY);
  const exists = ids.includes(id);
  const next = exists
    ? ids.filter((x) => x !== id)
    : ids.length >= 3
      ? [...ids.slice(1), id]
      : [...ids, id];
  await writeIds(COMPARE_KEY, next);
  return next;
}
