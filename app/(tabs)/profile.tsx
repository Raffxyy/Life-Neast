import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { SectionHeader } from '@/components/layout/section-header';
import { AppLockSettingsCard } from '@/components/profile/AppLockSettingsCard';
import { Screen } from '@/components/layout/screen';
import { NotificationSettingsCard } from '@/components/profile/NotificationSettingsCard';
import { ProfileEditModal } from '@/components/profile/ProfileEditModal';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { uploadAvatar } from '@/services/profileService';
import { useAuthStore } from '@/store/authStore';
import { useAppTheme } from '@/store/themeStore';
import { UpdateProfileInput } from '@/types/profile';

export default function ProfileScreen() {
  const { colors } = useAppTheme();
  const user = useAuthStore((state) => state.user);
  const profile = useAuthStore((state) => state.profile);
  const role = useAuthStore((state) => state.role);
  const isLoading = useAuthStore((state) => state.isLoading);
  const error = useAuthStore((state) => state.error);
  const updateProfile = useAuthStore((state) => state.updateProfile);
  const signOut = useAuthStore((state) => state.signOut);
  const clearError = useAuthStore((state) => state.clearError);
  const [isEditVisible, setIsEditVisible] = useState(false);
  const [isAvatarUploading, setIsAvatarUploading] = useState(false);

  const displayName = profile?.full_name || profile?.username || profile?.email || 'Profile user';
  const username = profile?.username ? `@${profile.username}` : 'Username belum diatur';
  const bio = profile?.bio || 'Bio belum diisi.';
  const statusLabel = profile?.is_active ? 'Aktif' : 'Nonaktif';
  const statusColor = profile?.is_active ? colors.success : colors.danger;
  const isAdmin = profile?.role === 'admin';
  const isActive = profile?.is_active === true;

  async function handleUpdateProfile(input: UpdateProfileInput) {
    const result = await updateProfile(input);

    if (!result.success) {
      return;
    }

    setIsEditVisible(false);
  }

  async function handleSignOut() {
    const result = await signOut();

    if (!result.success) {
      Alert.alert('Logout gagal', result.message ?? 'Coba lagi sebentar.');
      return;
    }

    router.replace('/(auth)/login' as never);
  }

  function handleOpenEdit() {
    clearError();
    setIsEditVisible(true);
  }

  async function handlePickAvatar() {
    if (!user) {
      Alert.alert('Session tidak aktif', 'Login ulang sebelum mengubah avatar.');
      return;
    }

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert(
        'Izin galeri dibutuhkan',
        'Aktifkan izin galeri agar kamu bisa memilih avatar.'
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      allowsEditing: true,
      aspect: [1, 1],
      mediaTypes: ['images'],
      quality: 0.82,
    });

    if (result.canceled || !result.assets[0]?.uri) {
      return;
    }

    setIsAvatarUploading(true);
    clearError();

    try {
      const uploadResult = await uploadAvatar(user.id, result.assets[0].uri);

      if (uploadResult.error || !uploadResult.data) {
        Alert.alert(
          'Upload avatar gagal',
          uploadResult.error?.message ?? 'Coba lagi sebentar.'
        );
        return;
      }

      const updateResult = await updateProfile({ avatar_url: uploadResult.data.publicUrl });

      if (!updateResult.success) {
        Alert.alert('Avatar gagal disimpan', updateResult.message ?? 'Coba lagi sebentar.');
      }
    } finally {
      setIsAvatarUploading(false);
    }
  }

  return (
    <>
      <Screen>
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>Profile</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              Kelola identitas akun LifeNeast kamu
            </Text>
          </View>
          <ThemeToggle />
        </View>

        <View style={[styles.profileCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Pressable
            accessibilityRole="button"
            disabled={isAvatarUploading || isLoading}
            onPress={handlePickAvatar}
            style={({ pressed }) => [
              styles.avatar,
              {
                backgroundColor: colors.cardSecondary,
                opacity: pressed || isAvatarUploading ? 0.82 : 1,
              },
            ]}>
            {profile?.avatar_url ? (
              <Image source={{ uri: profile.avatar_url }} style={styles.avatarImage} />
            ) : (
              <MaterialIcons name="person" size={34} color={colors.primary} />
            )}
          </Pressable>
          <View style={styles.profileContent}>
            <Text style={[styles.name, { color: colors.textPrimary }]}>{displayName}</Text>
            <Text style={[styles.username, { color: colors.primary }]}>{username}</Text>
            <Text style={[styles.email, { color: colors.textSecondary }]}>
              {profile?.email ?? user?.email ?? 'Belum login'}
            </Text>
            <Pressable
              accessibilityRole="button"
              disabled={isAvatarUploading || isLoading}
              onPress={handlePickAvatar}
              style={({ pressed }) => [
                styles.avatarButton,
                {
                  borderColor: colors.border,
                  opacity: pressed || isAvatarUploading ? 0.78 : 1,
                },
              ]}>
              <MaterialIcons name="photo-library" size={15} color={colors.primary} />
              <Text style={[styles.avatarButtonText, { color: colors.textPrimary }]}>
                {isAvatarUploading ? 'Mengupload...' : 'Ganti avatar'}
              </Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.section}>
          <SectionHeader title="Tentang" />
          <View style={[styles.infoCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.bio, { color: colors.textSecondary }]}>{bio}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <SectionHeader title="Detail akun" />
          <View style={[styles.infoCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <InfoRow label="Nama lengkap" value={profile?.full_name || '-'} />
            <InfoRow label="Username" value={profile?.username || '-'} />
            <InfoRow label="Email" value={profile?.email ?? user?.email ?? '-'} />
            <InfoRow label="Role" value={role ?? profile?.role ?? 'user'} />
            <InfoRow label="Status" value={statusLabel} valueColor={statusColor} />
            <InfoRow label="Avatar URL" value={profile?.avatar_url || '-'} />
          </View>
        </View>

        <NotificationSettingsCard />
        <AppLockSettingsCard />

        {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}

        <View style={styles.actions}>
          {isAdmin && isActive ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/(admin)' as never)}
              style={({ pressed }) => [
                styles.adminButton,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                  opacity: pressed ? 0.84 : 1,
                },
              ]}>
              <MaterialIcons name="admin-panel-settings" size={18} color={colors.primary} />
              <Text style={[styles.adminButtonText, { color: colors.textPrimary }]}>
                Buka Admin Panel
              </Text>
            </Pressable>
          ) : null}

          <Pressable
            accessibilityRole="button"
            disabled={isLoading}
            onPress={handleOpenEdit}
            style={({ pressed }) => [
              styles.editButton,
              {
                backgroundColor: colors.primary,
                opacity: pressed || isLoading ? 0.82 : 1,
              },
            ]}>
            <MaterialIcons name="edit" size={18} color="#FFFFFF" />
            <Text style={styles.actionText}>Edit profile</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            disabled={isLoading}
            onPress={handleSignOut}
            style={({ pressed }) => [
              styles.logoutButton,
              {
                backgroundColor: colors.danger,
                opacity: pressed || isLoading ? 0.82 : 1,
              },
            ]}>
            <MaterialIcons name="logout" size={18} color="#FFFFFF" />
            <Text style={styles.actionText}>{isLoading ? 'Keluar...' : 'Logout'}</Text>
          </Pressable>
        </View>
      </Screen>

      <ProfileEditModal
        error={error}
        isLoading={isLoading}
        onClose={() => setIsEditVisible(false)}
        onSubmit={handleUpdateProfile}
        profile={profile}
        visible={isEditVisible}
      />
    </>
  );
}

function InfoRow({
  label,
  value,
  valueColor,
}: {
  label: string;
  value: string;
  valueColor?: string;
}) {
  const { colors } = useAppTheme();

  return (
    <View style={styles.infoRow}>
      <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>{label}</Text>
      <Text
        numberOfLines={2}
        style={[styles.infoValue, { color: valueColor ?? colors.textPrimary }]}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 16,
    justifyContent: 'space-between',
  },
  headerText: {
    flex: 1,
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
    lineHeight: 20,
  },
  profileCard: {
    alignItems: 'center',
    borderRadius: 22,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 16,
    padding: 18,
  },
  avatar: {
    alignItems: 'center',
    borderRadius: 24,
    height: 64,
    justifyContent: 'center',
    overflow: 'hidden',
    width: 64,
  },
  avatarImage: {
    height: 64,
    width: 64,
  },
  avatarButton: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 6,
    marginTop: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  avatarButtonText: {
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0,
  },
  profileContent: {
    flex: 1,
    gap: 5,
  },
  name: {
    fontSize: 19,
    fontWeight: '900',
    letterSpacing: 0,
    lineHeight: 24,
  },
  username: {
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0,
  },
  email: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0,
  },
  section: {
    gap: 12,
  },
  infoCard: {
    borderRadius: 18,
    borderWidth: 1,
    gap: 14,
    padding: 16,
  },
  bio: {
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0,
    lineHeight: 21,
  },
  infoRow: {
    gap: 5,
  },
  infoLabel: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0,
    textTransform: 'uppercase',
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0,
    lineHeight: 20,
  },
  error: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0,
    lineHeight: 19,
  },
  actions: {
    gap: 10,
  },
  adminButton: {
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    minHeight: 52,
  },
  adminButtonText: {
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0,
  },
  editButton: {
    alignItems: 'center',
    borderRadius: 16,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    minHeight: 52,
  },
  logoutButton: {
    alignItems: 'center',
    borderRadius: 16,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    minHeight: 52,
  },
  actionText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0,
  },
});
