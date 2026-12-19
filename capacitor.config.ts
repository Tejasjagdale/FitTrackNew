import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.tejas.fittrack',
  appName: 'FitTrack',
  webDir: process.env.FITTRACK_PRIVATE_WEB || 'dist',
  android: {
    // Keep Android 15+ system bars and display cutouts outside the WebView.
    adjustMarginsForEdgeToEdge: 'auto'
  },
  plugins: {
    StatusBar: {
      overlaysWebView: false,
      style: 'DARK',
      backgroundColor: '#091120'
    }
  }
};

export default config;
