import { supabase } from '@/lib/supabase';
import { AppSettings, UpdateAppSettingsInput } from '@/types/settings';

const settingsColumns =
  'id,app_name,maintenance_mode,allow_registration,support_email,app_version,created_at,updated_at';

function normalizeOptionalText(value: string | null | undefined) {
  const nextValue = value?.trim();
  return nextValue ? nextValue : null;
}

export async function getAppSettings() {
  return supabase
    .from('app_settings')
    .select(settingsColumns)
    .eq('id', 'default')
    .single<AppSettings>();
}

export async function updateAppSettings(input: UpdateAppSettingsInput) {
  const payload: UpdateAppSettingsInput & { id: 'default' } = {
    id: 'default',
    app_name: input.app_name?.trim() || 'LifeNeast',
    maintenance_mode: Boolean(input.maintenance_mode),
    allow_registration: Boolean(input.allow_registration),
    support_email: normalizeOptionalText(input.support_email),
    app_version: normalizeOptionalText(input.app_version),
  };

  return supabase
    .from('app_settings')
    .upsert(payload, { onConflict: 'id' })
    .select(settingsColumns)
    .single<AppSettings>();
}
