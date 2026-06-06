import { supabase } from '@/lib/supabase';
import { UpdateProfileInput, UserProfile } from '@/types/profile';

const profileColumns =
  'id,email,full_name,username,avatar_url,bio,role,is_active,created_at,updated_at';

function normalizeText(value: string | null | undefined) {
  const nextValue = value?.trim();
  return nextValue ? nextValue : null;
}

function getFileExtension(uri: string) {
  const cleanUri = uri.split('?')[0] ?? uri;
  const extension = cleanUri.split('.').pop()?.toLowerCase();

  return extension && extension.length <= 5 ? extension : 'jpg';
}

function getContentType(extension: string) {
  if (extension === 'png') {
    return 'image/png';
  }

  if (extension === 'webp') {
    return 'image/webp';
  }

  return 'image/jpeg';
}

export async function fetchProfile(userId: string) {
  return supabase
    .from('profiles')
    .select(profileColumns)
    .eq('id', userId)
    .single<UserProfile>();
}

export async function updateProfile(userId: string, input: UpdateProfileInput) {
  const payload: UpdateProfileInput = {};

  if ('full_name' in input) {
    payload.full_name = normalizeText(input.full_name);
  }

  if ('username' in input) {
    payload.username = normalizeText(input.username);
  }

  if ('avatar_url' in input) {
    payload.avatar_url = normalizeText(input.avatar_url);
  }

  if ('bio' in input) {
    payload.bio = normalizeText(input.bio);
  }

  return supabase
    .from('profiles')
    .update(payload)
    .eq('id', userId)
    .select(profileColumns)
    .single<UserProfile>();
}

export async function uploadAvatar(userId: string, uri: string) {
  const extension = getFileExtension(uri);
  const contentType = getContentType(extension);
  const filePath = `${userId}/avatar-${Date.now()}.${extension}`;
  const response = await fetch(uri);
  const arrayBuffer = await response.arrayBuffer();

  const { data, error } = await supabase.storage
    .from('avatars')
    .upload(filePath, arrayBuffer, {
      contentType,
      upsert: true,
    });

  if (error) {
    return { data: null, error };
  }

  const { data: publicUrlData } = supabase.storage.from('avatars').getPublicUrl(data.path);

  return {
    data: {
      path: data.path,
      publicUrl: publicUrlData.publicUrl,
    },
    error: null,
  };
}
