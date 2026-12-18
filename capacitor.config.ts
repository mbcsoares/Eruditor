import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.eruditor.app',
  appName: 'Eruditor',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  },
  plugins: {
    CapacitorSQLite: {
      iosIsEncryption: false,
      iosKeychainPrefix: 'eruditor',
      iosBiometric: {
        biometricAuth: false
      },
      androidIsEncryption: false,
      androidBiometric: {
        biometricAuth: false
      }
    },
    Camera: {
    }
  }
};

export default config;
