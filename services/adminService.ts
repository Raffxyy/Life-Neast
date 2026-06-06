import { supabase } from '@/lib/supabase';
import { AdminStats, UserProfile, UserRole } from '@/types/profile';

const profileColumns =
  'id,email,full_name,username,avatar_url,bio,role,is_active,created_at,updated_at';

function sortUsers(users: UserProfile[]) {
  return [...users].sort(
    (left, right) => new Date(right.created_at).getTime() - new Date(left.created_at).getTime()
  );
}

export async function getUsers() {
  const { data, error } = await supabase.from('profiles').select(profileColumns);

  if (error) {
    return { data: null, error };
  }

  return { data: sortUsers((data ?? []) as UserProfile[]), error: null };
}

export async function searchUsers(query: string) {
  const normalizedQuery = query.trim();

  if (!normalizedQuery) {
    return getUsers();
  }

  const pattern = `%${normalizedQuery}%`;

  const { data, error } = await supabase
    .from('profiles')
    .select(profileColumns)
    .or(`email.ilike.${pattern},full_name.ilike.${pattern},username.ilike.${pattern}`);

  if (error) {
    return { data: null, error };
  }

  return { data: sortUsers((data ?? []) as UserProfile[]), error: null };
}

export async function updateUserRole(userId: string, role: UserRole) {
  return supabase
    .from('profiles')
    .update({ role })
    .eq('id', userId)
    .select(profileColumns)
    .single<UserProfile>();
}

export async function updateUserStatus(userId: string, isActive: boolean) {
  return supabase
    .from('profiles')
    .update({ is_active: isActive })
    .eq('id', userId)
    .select(profileColumns)
    .single<UserProfile>();
}

export async function getAdminStats() {
  const { data, error } = await getUsers();

  if (error) {
    return { data: null, error };
  }

  const users = data ?? [];
  const stats: AdminStats = {
    totalUsers: users.length,
    activeUsers: users.filter((user) => user.is_active).length,
    inactiveUsers: users.filter((user) => !user.is_active).length,
    adminUsers: users.filter((user) => user.role === 'admin').length,
  };

  return { data: stats, error: null };
}
