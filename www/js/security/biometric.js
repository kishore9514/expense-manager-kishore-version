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

// Face unlock can succeed almost at once, while the app window is still opening or coming back, which can
// leave a black screen. A short pause before and after the prompt lets the page draw.
const SETTLE_MS = 350;
const settle = () => new Promise((resolve) => setTimeout(resolve, SETTLE_MS));

// Resolves true only when the user passes the biometric check.
// Cancelling, lockout, no enrolment, or a sensor error all resolve false, and the PIN remains available.
export async function biometricPrompt(reason) {
  try {
    await settle();
    await BiometricAuth.authenticate({
      reason,
      androidTitle: 'Unlock Expenses',
      cancelTitle: 'Use PIN',
      allowDeviceCredential: false,
      iosFallbackTitle: '',
      androidBiometryStrength: AndroidBiometryStrength.weak,
      androidConfirmationRequired: false,
    });
    await settle();
    return true;
  } catch (e) {
    return false;
  }
}
