import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.meddybuddy.app',
  appName: 'MEDDY BUDDY',
  webDir: 'dist',
  backgroundColor: '#EAF3FF',
  android: {
    backgroundColor: '#EAF3FF',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 800,
      backgroundColor: '#EAF3FF',
      showSpinner: false,
      splashFullScreen: false,
      splashImmersive: false,
    },
    SystemBars: {
      // viewport-fit=cover في index.html + نظام الحواف الآمن (safe areas) في الويب.
      insetsHandling: 'native',
      initialViewportFitValueHint: 'cover',
    },
    LocalNotifications: {
      smallIcon: 'ic_stat_meddy',
      iconColor: '#2563EB',
    },
  },
};

export default config;