import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/layout/screen';
import { getAdminStats } from '@/services/adminService';
import { useAuthStore } from '@/store/authStore';
import { useAppTheme } from '@/store/themeStore';
import { AdminStats } from '@/types/profile';

const statCards = [
  { key: 'totalUsers', title: 'Total user', icon: 'group' as const },
  { key: 'activeUsers', title: 'User aktif', icon: 'verified-user' as const },
  { key: 'inactiveUsers', title: 'Nonaktif', icon: 'block' as const },
  { key: 'adminUsers', title: 'Admin', icon: 'admin-panel-settings' as const },
] satisfies { key: keyof AdminStats; title: string; icon: React.ComponentProps<typeof MaterialIcons>['name'] }[];

export default function AdminDashboardScreen() {
  const { colors } = useAppTheme();
  const profile = useAuthStore((state) => state.profile);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function loadStats() {
      setIsLoading(true);
      setError(null);
      const result = await getAdminStats();

      if (!isMounted) {
        return;
      }

      if (result.error) {
        setError(result.error.message);
        setStats(null);
      } else {
        setStats(result.data);
      }

      setIsLoading(false);
    }

    void loadStats();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={[styles.eyebrow, { color: colors.primary }]}>LifeNeast Admin</Text>
        <Text style={[styles.title, { color: colors.textPrimary }]}>Admin Panel</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Masuk sebagai {profile?.email ?? 'admin'} dengan role {profile?.role ?? 'admin'}.
        </Text>
      </View>

      {isLoading ? (
        <View style={[styles.stateCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <ActivityIndicator color={colors.primary} />
          <Text style={[styles.stateText, { color: colors.textSecondary }]}>Memuat statistik...</Text>
        </View>
      ) : error ? (
        <View style={[styles.stateCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.stateTitle, { color: colors.danger }]}>Gagal memuat statistik</Text>
          <Text style={[styles.stateText, { color: colors.textSecondary }]}>{error}</Text>
        </View>
      ) : (
        <View style={styles.statsGrid}>
          {statCards.map((card) => (
            <View
              key={card.key}
              style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={[styles.iconWrap, { backgroundColor: colors.cardSecondary }]}>
                <MaterialIcons name={card.icon} size={20} color={colors.primary} />
              </View>
              <Text style={[styles.statValue, { color: colors.textPrimary }]}>
                {stats?.[card.key] ?? 0}
              </Text>
              <Text style={[styles.statTitle, { color: colors.textSecondary }]}>{card.title}</Text>
            </View>
          ))}
        </View>
      )}

      <View style={styles.cardList}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/(admin)/users' as never)}
          style={({ pressed }) => [
            styles.menuCard,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              opacity: pressed ? 0.86 : 1,
            },
          ]}>
          <View style={[styles.menuIcon, { backgroundColor: colors.cardSecondary }]}>
            <MaterialIcons name="group" size={22} color={colors.primary} />
          </View>
          <View style={styles.menuContent}>
            <Text style={[styles.menuTitle, { color: colors.textPrimary }]}>Kelola User</Text>
            <Text style={[styles.menuDescription, { color: colors.textSecondary }]}>
              Lihat, cari, ubah role, dan aktif/nonaktifkan user.
            </Text>
          </View>
          <MaterialIcons name="chevron-right" size={22} color={colors.textSecondary} />
        </Pressable>

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/(admin)/settings' as never)}
          style={({ pressed }) => [
            styles.menuCard,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              opacity: pressed ? 0.86 : 1,
            },
          ]}>
          <View style={[styles.menuIcon, { backgroundColor: colors.cardSecondary }]}>
            <MaterialIcons name="settings" size={22} color={colors.primary} />
          </View>
          <View style={styles.menuContent}>
            <Text style={[styles.menuTitle, { color: colors.textPrimary }]}>
              Admin Settings
            </Text>
            <Text style={[styles.menuDescription, { color: colors.textSecondary }]}>
              Atur app name, maintenance, registrasi, support, dan versi aplikasi.
            </Text>
          </View>
          <MaterialIcons name="chevron-right" size={22} color={colors.textSecondary} />
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: 8,
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0,
    textTransform: 'uppercase',
  },
  title: {
    fontSize: 30,
    fontWeight: '900',
    letterSpacing: 0,
    lineHeight: 35,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0,
    lineHeight: 21,
  },
  stateCard: {
    alignItems: 'center',
    borderRadius: 18,
    borderWidth: 1,
    gap: 10,
    padding: 18,
  },
  stateTitle: {
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 0,
  },
  stateText: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0,
    lineHeight: 19,
    textAlign: 'center',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  statCard: {
    borderRadius: 18,
    borderWidth: 1,
    flexBasis: '48%',
    flexGrow: 1,
    gap: 7,
    minHeight: 128,
    padding: 14,
  },
  iconWrap: {
    alignItems: 'center',
    borderRadius: 12,
    height: 34,
    justifyContent: 'center',
    width: 34,
  },
  statValue: {
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: 0,
  },
  statTitle: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0,
  },
  cardList: {
    gap: 12,
  },
  menuCard: {
    alignItems: 'center',
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    padding: 16,
  },
  menuIcon: {
    alignItems: 'center',
    borderRadius: 14,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  menuContent: {
    flex: 1,
    gap: 5,
  },
  menuTitle: {
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 0,
  },
  menuDescription: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0,
    lineHeight: 19,
  },
});
