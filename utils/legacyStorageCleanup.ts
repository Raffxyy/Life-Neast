import AsyncStorage from '@react-native-async-storage/async-storage';

let hasCleanedRemovedFeatureStorage = false;

export async function cleanupRemovedFeatureStorage() {
  if (hasCleanedRemovedFeatureStorage) {
    return;
  }

  hasCleanedRemovedFeatureStorage = true;

  try {
    const removedHistorySuffix = ['a', 'i', '-chat-history'].join('');
    const keys = await AsyncStorage.getAllKeys();
    const staleKeys = keys.filter(
      (key) => key.startsWith('lifeneast:') && key.endsWith(removedHistorySuffix)
    );

    if (staleKeys.length > 0) {
      await AsyncStorage.multiRemove(staleKeys);
    }
  } catch {
    // Storage cleanup is best effort and must never block app startup.
  }
}
