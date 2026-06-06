export type FeatureStorageBucket = 'tasks' | 'finance' | 'habits' | 'journal';

export const V1_MIGRATION_MARKER_KEY = 'lifeneast:v1-migrated-to-user';

export const legacyFeatureStorageKeys: Record<FeatureStorageBucket, string> = {
  tasks: 'lifeneast-tasks-storage',
  finance: 'lifeneast-finance-storage',
  habits: 'lifeneast-habits-storage',
  journal: 'lifeneast-journal-storage',
};

export function getUserFeatureStorageKey(userId: string, bucket: FeatureStorageBucket) {
  return `lifeneast:${userId}:${bucket}-storage`;
}

export function getUserTasksStorageKey(userId: string) {
  return getUserFeatureStorageKey(userId, 'tasks');
}

export function getUserFinanceStorageKey(userId: string) {
  return getUserFeatureStorageKey(userId, 'finance');
}

export function getUserHabitsStorageKey(userId: string) {
  return getUserFeatureStorageKey(userId, 'habits');
}

export function getUserJournalStorageKey(userId: string) {
  return getUserFeatureStorageKey(userId, 'journal');
}

export function getUserGoalsStorageKey(userId: string) {
  return `lifeneast:${userId}:goals-storage`;
}

export function getUserBudgetsStorageKey(userId: string) {
  return `lifeneast:${userId}:budgets-storage`;
}
