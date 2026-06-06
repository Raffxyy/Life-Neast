export type AppSettings = {
  id: 'default';
  app_name: string;
  maintenance_mode: boolean;
  allow_registration: boolean;
  support_email: string | null;
  app_version: string | null;
  created_at: string;
  updated_at: string | null;
};

export type UpdateAppSettingsInput = {
  app_name?: string;
  maintenance_mode?: boolean;
  allow_registration?: boolean;
  support_email?: string | null;
  app_version?: string | null;
};
