import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Screen } from '@/components/layout/screen';
import { EmptyState } from '@/components/ui/empty-state';
import {
  getUsers,
  searchUsers,
  updateUserRole,
  updateUserStatus,
} from '@/services/adminService';
import { useAppTheme } from '@/store/themeStore';
import { UserProfile, UserRole } from '@/types/profile';
import { formatDate } from '@/utils/date';

type RoleFilter = 'all' | UserRole;
type StatusFilter = 'all' | 'active' | 'inactive';

const roleFilters: { label: string; value: RoleFilter }[] = [
  { label: 'Semua', value: 'all' },
  { label: 'User', value: 'user' },
  { label: 'Admin', value: 'admin' },
];

const statusFilters: { label: string; value: StatusFilter }[] = [
  { label: 'Semua', value: 'all' },
  { label: 'Aktif', value: 'active' },
  { label: 'Nonaktif', value: 'inactive' },
];

export default function AdminUsersScreen() {
  const { colors } = useAppTheme();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const visibleUsers = useMemo(() => {
    return users.filter((user) => {
      const roleMatches = roleFilter === 'all' || user.role === roleFilter;
      const statusMatches =
        statusFilter === 'all' ||
        (statusFilter === 'active' ? user.is_active : !user.is_active);

      return roleMatches && statusMatches;
    });
  }, [roleFilter, statusFilter, users]);

  const loadUsers = useCallback(async (searchQuery = query) => {
    setIsLoading(true);
    setError(null);

    const result = searchQuery.trim() ? await searchUsers(searchQuery) : await getUsers();

    if (result.error) {
      setError(result.error.message);
      setUsers([]);
    } else {
      setUsers(result.data ?? []);
    }

    setIsLoading(false);
  }, [query]);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      void loadUsers(query);
    }, 280);

    return () => clearTimeout(timeoutId);
  }, [loadUsers, query]);

  function replaceUser(updatedUser: UserProfile) {
    setUsers((currentUsers) =>
      currentUsers.map((user) => (user.id === updatedUser.id ? updatedUser : user))
    );
  }

  function handleRoleUpdate(user: UserProfile) {
    const nextRole: UserRole = user.role === 'admin' ? 'user' : 'admin';

    Alert.alert(
      'Ubah role user?',
      `Role ${user.email} akan diubah menjadi ${nextRole}.`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Ubah',
          onPress: async () => {
            setIsUpdating(true);
            const { data, error: updateError } = await updateUserRole(user.id, nextRole);
            setIsUpdating(false);

            if (updateError || !data) {
              Alert.alert('Gagal update role', updateError?.message ?? 'Coba lagi sebentar.');
              return;
            }

            replaceUser(data);
          },
        },
      ]
    );
  }

  function handleStatusUpdate(user: UserProfile) {
    const nextStatus = !user.is_active;

    Alert.alert(
      nextStatus ? 'Aktifkan user?' : 'Nonaktifkan user?',
      nextStatus
        ? `${user.email} akan bisa login kembali.`
        : `${user.email} tidak bisa masuk app setelah login berikutnya.`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: nextStatus ? 'Aktifkan' : 'Nonaktifkan',
          style: nextStatus ? 'default' : 'destructive',
          onPress: async () => {
            setIsUpdating(true);
            const { data, error: updateError } = await updateUserStatus(user.id, nextStatus);
            setIsUpdating(false);

            if (updateError || !data) {
              Alert.alert('Gagal update status', updateError?.message ?? 'Coba lagi sebentar.');
              return;
            }

            replaceUser(data);
          },
        },
      ]
    );
  }

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>Kelola User</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Cari user, ubah role, dan aktif/nonaktifkan akun.
        </Text>
      </View>

      <View style={styles.controls}>
        <View
          style={[
            styles.searchBox,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}>
          <MaterialIcons name="search" size={18} color={colors.textSecondary} />
          <TextInput
            autoCapitalize="none"
            onChangeText={setQuery}
            placeholder="Cari email, nama, username"
            placeholderTextColor={colors.textSecondary}
            style={[styles.searchInput, { color: colors.textPrimary }]}
            value={query}
          />
        </View>

        <FilterRow
          activeValue={roleFilter}
          options={roleFilters}
          onChange={(value) => setRoleFilter(value as RoleFilter)}
        />
        <FilterRow
          activeValue={statusFilter}
          options={statusFilters}
          onChange={(value) => setStatusFilter(value as StatusFilter)}
        />
      </View>

      {isLoading ? (
        <View style={[styles.stateCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <ActivityIndicator color={colors.primary} />
          <Text style={[styles.stateText, { color: colors.textSecondary }]}>Memuat user...</Text>
        </View>
      ) : error ? (
        <View style={[styles.stateCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.stateTitle, { color: colors.danger }]}>Gagal memuat user</Text>
          <Text style={[styles.stateText, { color: colors.textSecondary }]}>{error}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => void loadUsers()}
            style={[styles.retryButton, { backgroundColor: colors.primary }]}>
            <Text style={styles.retryText}>Coba lagi</Text>
          </Pressable>
        </View>
      ) : visibleUsers.length > 0 ? (
        <View style={styles.userList}>
          {visibleUsers.map((user) => (
            <UserCard
              disabled={isUpdating}
              key={user.id}
              onRoleUpdate={() => handleRoleUpdate(user)}
              onStatusUpdate={() => handleStatusUpdate(user)}
              user={user}
            />
          ))}
        </View>
      ) : (
        <EmptyState
          description="Coba ubah keyword atau filter untuk melihat user lain."
          icon="group"
          title="User tidak ditemukan"
        />
      )}
    </Screen>
  );
}

function FilterRow({
  activeValue,
  options,
  onChange,
}: {
  activeValue: string;
  options: { label: string; value: string }[];
  onChange: (value: string) => void;
}) {
  const { colors } = useAppTheme();

  return (
    <View style={styles.filterRow}>
      {options.map((option) => {
        const isActive = activeValue === option.value;

        return (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: isActive }}
            key={option.value}
            onPress={() => onChange(option.value)}
            style={[
              styles.filterChip,
              {
                backgroundColor: isActive ? colors.primary : colors.card,
                borderColor: isActive ? colors.primary : colors.border,
              },
            ]}>
            <Text
              style={[
                styles.filterText,
                { color: isActive ? '#FFFFFF' : colors.textSecondary },
              ]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function UserCard({
  disabled,
  onRoleUpdate,
  onStatusUpdate,
  user,
}: {
  disabled: boolean;
  onRoleUpdate: () => void;
  onStatusUpdate: () => void;
  user: UserProfile;
}) {
  const { colors } = useAppTheme();
  const displayName = user.full_name || user.username || user.email;

  return (
    <View style={[styles.userCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.userHeader}>
        <View style={[styles.avatar, { backgroundColor: colors.cardSecondary }]}>
          <MaterialIcons name="person" size={22} color={colors.primary} />
        </View>
        <View style={styles.userInfo}>
          <Text style={[styles.userName, { color: colors.textPrimary }]}>{displayName}</Text>
          <Text style={[styles.userEmail, { color: colors.textSecondary }]}>{user.email}</Text>
        </View>
      </View>

      <View style={styles.badgeRow}>
        <Text
          style={[
            styles.badge,
            {
              backgroundColor: user.role === 'admin' ? colors.primary : colors.cardSecondary,
              color: user.role === 'admin' ? '#FFFFFF' : colors.textSecondary,
            },
          ]}>
          {user.role}
        </Text>
        <Text
          style={[
            styles.badge,
            {
              backgroundColor: user.is_active ? colors.success : colors.danger,
              color: '#FFFFFF',
            },
          ]}>
          {user.is_active ? 'aktif' : 'nonaktif'}
        </Text>
      </View>

      <Text style={[styles.createdAt, { color: colors.textSecondary }]}>
        Dibuat {formatDate(user.created_at, { short: true, withYear: true })}
      </Text>

      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          disabled={disabled}
          onPress={onRoleUpdate}
          style={[styles.actionButton, { borderColor: colors.border }]}>
          <Text style={[styles.actionText, { color: colors.textPrimary }]}>
            Jadikan {user.role === 'admin' ? 'User' : 'Admin'}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          disabled={disabled}
          onPress={onStatusUpdate}
          style={[styles.actionButton, { borderColor: colors.border }]}>
          <Text style={[styles.actionText, { color: user.is_active ? colors.danger : colors.success }]}>
            {user.is_active ? 'Nonaktifkan' : 'Aktifkan'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: 8,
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
  controls: {
    gap: 10,
  },
  searchBox: {
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
    minHeight: 50,
    paddingHorizontal: 14,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterChip: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  filterText: {
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0,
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
  retryButton: {
    alignItems: 'center',
    borderRadius: 14,
    justifyContent: 'center',
    minHeight: 42,
    paddingHorizontal: 16,
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 0,
  },
  userList: {
    gap: 12,
  },
  userCard: {
    borderRadius: 20,
    borderWidth: 1,
    gap: 12,
    padding: 16,
  },
  userHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  avatar: {
    alignItems: 'center',
    borderRadius: 16,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  userInfo: {
    flex: 1,
    gap: 4,
  },
  userName: {
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 0,
    lineHeight: 21,
  },
  userEmail: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  badge: {
    borderRadius: 999,
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0,
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 6,
    textTransform: 'capitalize',
  },
  createdAt: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    flex: 1,
    justifyContent: 'center',
    minHeight: 42,
    paddingHorizontal: 10,
  },
  actionText: {
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0,
    textAlign: 'center',
  },
});
