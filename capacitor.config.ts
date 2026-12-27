import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.adilamjad.echoroom',
  appName: 'Echo Room',
  webDir: 'dist',
  backgroundColor: '#0c111b',
  server: {
    androidScheme: 'https',
  },
  android: {
    allowMixedContent: false,
    backgroundColor: '#0c111b',
  },
};

export default config;
