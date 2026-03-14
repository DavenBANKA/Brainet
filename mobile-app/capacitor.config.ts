import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.brainet.app',
  appName: 'Brainet',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      launchAutoHide: true,
      launchFadeOutDuration: 1000,
      backgroundColor: "#2563eb",
      androidSplashResourceName: "splash",
      androidScaleType: "CENTER_CROP",
      showSpinner: false,
      androidSpinnerStyle: "large",
      iosSpinnerStyle: "small",
      spinnerColor: "#ffffff",
      splashFullScreen: true,
      splashImmersive: true,
      layoutName: "launch_screen",
      useDialog: true
    },
    StatusBar: {
      style: "dark",
      backgroundColor: "#2563eb"
    },
    Keyboard: {
      resize: "body",
      style: "dark",
      resizeOnFullScreen: true
    },
    PushNotifications: {
      presentationOptions: ["badge", "sound", "alert"]
    },
    App: {
      launchUrl: "https://www.lebrainet.com"
    },
    Network: {
      enabled: true
    },
    Storage: {
      enabled: true
    }
  },
  android: {
    buildOptions: {
      keystorePath: "keystore/brainet-release-key.keystore",
      keystoreAlias: "brainet-key",
      releaseType: "APK",
      signingType: "apksigner"
    },
    webContentsDebuggingEnabled: false,
    allowMixedContent: false,
    captureInput: true,
    webViewAssetLoader: true
  },
  ios: {
    scheme: "Brainet",
    contentInset: "automatic",
    scrollEnabled: true,
    backgroundColor: "#2563eb",
    handleApplicationURL: true,
    limitsNavigationsToAppBoundDomains: true
  }
};

export default config;