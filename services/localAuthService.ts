import * as LocalAuthentication from 'expo-local-authentication';

export type BiometricSupport = {
  hasHardware: boolean;
  isEnrolled: boolean;
  supportedTypes: LocalAuthentication.AuthenticationType[];
  isAvailable: boolean;
};

export type LocalAuthResult = {
  success: boolean;
  error?: string;
  cancelled?: boolean;
};

export async function checkBiometricSupport(): Promise<BiometricSupport> {
  try {
    const [hasHardware, isEnrolled, supportedTypes] = await Promise.all([
      LocalAuthentication.hasHardwareAsync(),
      LocalAuthentication.isEnrolledAsync(),
      LocalAuthentication.supportedAuthenticationTypesAsync(),
    ]);

    return {
      hasHardware,
      isEnrolled,
      supportedTypes,
      isAvailable: hasHardware && isEnrolled,
    };
  } catch {
    return {
      hasHardware: false,
      isEnrolled: false,
      supportedTypes: [],
      isAvailable: false,
    };
  }
}

export async function authenticateWithBiometric(): Promise<LocalAuthResult> {
  const support = await checkBiometricSupport();

  if (!support.hasHardware) {
    return {
      success: false,
      error: 'Perangkat ini belum mendukung sidik jari/biometric.',
    };
  }

  if (!support.isEnrolled) {
    return {
      success: false,
      error: 'Aktifkan sidik jari atau PIN perangkat dari pengaturan HP dulu.',
    };
  }

  const result = await LocalAuthentication.authenticateAsync({
    cancelLabel: 'Batal',
    disableDeviceFallback: false,
    fallbackLabel: 'Gunakan PIN perangkat',
    promptMessage: 'Buka LifeNeast dengan sidik jari',
  });

  if (result.success) {
    return { success: true };
  }

  return {
    success: false,
    cancelled: result.error === 'user_cancel' || result.error === 'system_cancel',
    error: getAuthErrorMessage(result.error),
  };
}

export function getBiometricLabel(supportedTypes: LocalAuthentication.AuthenticationType[] = []) {
  if (supportedTypes.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
    return 'Face ID';
  }

  if (supportedTypes.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
    return 'Sidik Jari';
  }

  if (supportedTypes.includes(LocalAuthentication.AuthenticationType.IRIS)) {
    return 'Biometric';
  }

  return 'PIN Perangkat';
}

function getAuthErrorMessage(error?: string) {
  if (error === 'user_cancel' || error === 'system_cancel') {
    return 'Autentikasi dibatalkan.';
  }

  if (error === 'lockout') {
    return 'Terlalu banyak percobaan. Coba lagi nanti atau gunakan PIN perangkat.';
  }

  if (error === 'not_enrolled') {
    return 'Sidik jari atau PIN perangkat belum aktif.';
  }

  return 'Autentikasi gagal. Coba lagi.';
}
