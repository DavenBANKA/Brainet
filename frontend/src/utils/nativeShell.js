// Détection du shell natif (app Flutter qui wrappe la PWA).
//
// Pourquoi : Apple Guideline 4.8 exige Sign in with Apple si on propose un
// service de login tiers (Google). Plutôt qu'ajouter Sign in with Apple, on
// masque Google Sign-In uniquement quand l'app tourne dans le WebView iOS.
//
// Sources de vérité (UA d'abord car synchrone au premier render) :
//   - User-Agent contient `BrainetApp-ios/` ou `BrainetApp-android/`
//   - window.__BRAINET_NATIVE__.os (peut arriver après le 1er render)

const getUA = () =>
  typeof navigator !== 'undefined' && navigator.userAgent
    ? navigator.userAgent
    : '';

const getNativeBridge = () =>
  typeof window !== 'undefined' ? window.__BRAINET_NATIVE__ : undefined;

export const isNativeShell = () =>
  /BrainetApp-(ios|android)\//i.test(getUA()) ||
  getNativeBridge()?.platform === 'flutter';

export const isIOSNativeShell = () =>
  /BrainetApp-ios\//i.test(getUA()) || getNativeBridge()?.os === 'ios';

export const isAndroidNativeShell = () =>
  /BrainetApp-android\//i.test(getUA()) || getNativeBridge()?.os === 'android';
