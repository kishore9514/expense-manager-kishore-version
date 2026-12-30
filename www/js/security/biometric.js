// Fingerprint / face unlock through @aparajita/capacitor-biometric-auth (v10 API).
// Biometrics are an extra way to unlock. The PIN always remains available as the fallback.
import { BiometricAuth, AndroidBiometryStrength } from '@aparajita/capacitor-biometric-auth';

// Weak (Class 2) biometrics are accepted so that face unlock works on phones that offer it to apps.
// Some of these can be fooled more easily than a fingerprint. The PIN remains the fallback.
export async function biometricAvailable() {
  try {
    const info = await BiometricAuth.checkBiometry();
    return { available: !!info.isAvailable, reason: info.reason || '' };
  } catch (e) {
    return { available: false, reason: String((e && e.message) || e) };
  }
}

// Resolves true only when the user passes the biometric check.
// Cancelling, lockout, no enrolment, or a sensor error all resolve false, and the PIN remains available.
export async function biometricPrompt(reason) {
  try {
    await BiometricAuth.authenticate({
      reason,
      androidTitle: 'Unlock Expenses',
      cancelTitle: 'Use PIN',
      allowDeviceCredential: false,
      iosFallbackTitle: '',
      androidBiometryStrength: AndroidBiometryStrength.weak,
    });
    return true;
  } catch (e) {
    return false;
  }
}
