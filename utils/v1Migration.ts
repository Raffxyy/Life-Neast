import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  FeatureStorageBucket,
  getUserFeatureStorageKey,
  legacyFeatureStorageKeys,
  V1_MIGRATION_MARKER_KEY,
} from './storageKeys';

const buckets: FeatureStorageBucket[] = ['tasks', 'finance', 'habits', 'journal'];

export async function migrateV1LocalDataToUser(userId: string) {
  const migratedToUser = await AsyncStorage.getItem(V1_MIGRATION_MARKER_KEY);

  if (migratedToUser) {
    return;
  }

  for (const bucket of buckets) {
    const legacyKey = legacyFeatureStorageKeys[bucket];
    const userKey = getUserFeatureStorageKey(userId, bucket);
    const [legacyValue, existingUserValue] = await Promise.all([
      AsyncStorage.getItem(legacyKey),
      AsyncStorage.getItem(userKey),
    ]);

    if (legacyValue && !existingUserValue) {
      await AsyncStorage.setItem(userKey, legacyValue);
    }
  }

  await AsyncStorage.setItem(V1_MIGRATION_MARKER_KEY, userId);
}
