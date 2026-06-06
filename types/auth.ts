import { Session, User } from '@supabase/supabase-js';

import { UserProfile, UserRole } from './profile';

export type { UserProfile, UserRole };

export type AuthCredentials = {
  email: string;
  password: string;
};

export type AuthActionResult = {
  success: boolean;
  message?: string;
};

export type AuthStateSnapshot = {
  session: Session | null;
  user: User | null;
  profile: UserProfile | null;
};
