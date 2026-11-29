import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.marius.lumenweave',
  appName: 'Lumen Weave',
  webDir: 'dist',
  backgroundColor: '#060613',
  android: {
    backgroundColor: '#060613',
    allowMixedContent: false,
  },
};

export default config;
