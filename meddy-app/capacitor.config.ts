import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.muddybuddy.app',
  appName: 'MEDDY BUDDY',
  webDir: 'dist',
  backgroundColor: '#08090D',
  plugins: {
    SplashScreen: {
      launchShowDuration: 800,
      backgroundColor: '#08090D',
      showSpinner: false,
    },
  },
};

export default config;