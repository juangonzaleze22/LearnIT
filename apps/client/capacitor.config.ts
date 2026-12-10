import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.learnit.app',
  appName: 'LearnIt',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    allowMixedContent: process.env.CAPACITOR_ANDROID_ALLOW_MIXED_CONTENT === 'true',
  },
};

export default config;
