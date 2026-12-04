/**
 * SocietyPro Mobile App Configuration
 * Supports multiple environments: development, staging, production
 * 
 * Usage:
 *   Development: EXPO_PUBLIC_ENV=development expo start
 *   Staging:     EXPO_PUBLIC_ENV=staging expo start
 *   Production:  EXPO_PUBLIC_ENV=production expo start
 */

const ENV = process.env.EXPO_PUBLIC_ENV || 'development';

const environments = {
  development: {
    apiBaseUrl: process.env.EXPO_PUBLIC_API_URL || 'http://192.168.1.100:5000',
    apiTimeout: 30000,
    enableDevTools: true,
    enableDebugMode: true,
    otpBypass: true, // Allow any OTP in development
    
    // Payment Gateway (Test Mode)
    razorpayKeyId: 'rzp_test_DUMMY_KEY',
    paymentMode: 'test',
    
    // Analytics
    enableAnalytics: false,
    enableCrashReporting: false,
    
    // Features
    features: {
      rentPayments: true,
      maintenancePayments: true,
      visitorManagement: true,
      serviceRequests: true,
      announcements: true,
      feedbacks: true,
    },
  },
  
  staging: {
    apiBaseUrl: process.env.EXPO_PUBLIC_API_URL || 'https://api-staging.societypro.yourdomain.com',
    apiTimeout: 15000,
    enableDevTools: false,
    enableDebugMode: true,
    otpBypass: false,
    
    // Payment Gateway (Test Mode)
    razorpayKeyId: process.env.EXPO_PUBLIC_RAZORPAY_KEY || 'rzp_test_STAGING_KEY',
    paymentMode: 'test',
    
    // Analytics
    enableAnalytics: true,
    enableCrashReporting: true,
    
    // Features
    features: {
      rentPayments: true,
      maintenancePayments: true,
      visitorManagement: true,
      serviceRequests: true,
      announcements: true,
      feedbacks: true,
    },
  },
  
  production: {
    apiBaseUrl: process.env.EXPO_PUBLIC_API_URL || 'https://api.societypro.yourdomain.com',
    apiTimeout: 15000,
    enableDevTools: false,
    enableDebugMode: false,
    otpBypass: false,
    
    // Payment Gateway (Live Mode)
    razorpayKeyId: process.env.EXPO_PUBLIC_RAZORPAY_KEY || 'rzp_live_PRODUCTION_KEY',
    paymentMode: 'live',
    
    // Analytics
    enableAnalytics: true,
    enableCrashReporting: true,
    googleAnalyticsId: process.env.EXPO_PUBLIC_GA_ID || '',
    
    // Features
    features: {
      rentPayments: true,
      maintenancePayments: true,
      visitorManagement: true,
      serviceRequests: true,
      announcements: true,
      feedbacks: true,
    },
  },
};

const currentEnv = environments[ENV] || environments.development;

export default {
  name: ENV === 'production' ? 'SocietyPro' : `SocietyPro ${ENV.toUpperCase()}`,
  slug: 'societypro',
  version: '2.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'light',
  splash: {
    image: './assets/splash.png',
    resizeMode: 'contain',
    backgroundColor: '#1a237e',
  },
  
  // Environment-specific configuration
  extra: {
    env: ENV,
    ...currentEnv,
    
    // App Info
    appVersion: '2.0.0',
    buildNumber: '1',
    
    // Deep Linking
    scheme: 'societypro',
    
    // Update Config
    updates: {
      enabled: ENV === 'production',
      checkAutomatically: 'ON_LOAD',
      fallbackToCacheTimeout: 0,
    },
  },
  
  // iOS Configuration
  ios: {
    bundleIdentifier: ENV === 'production' 
      ? 'com.societypro.app' 
      : `com.societypro.app.${ENV}`,
    supportsTablet: true,
    infoPlist: {
      NSCameraUsageDescription: 'SocietyPro needs camera access to scan QR codes for visitor entry.',
      NSPhotoLibraryUsageDescription: 'SocietyPro needs photo library access to upload documents.',
    },
  },
  
  // Android Configuration
  android: {
    package: ENV === 'production' 
      ? 'com.societypro.app' 
      : `com.societypro.app.${ENV}`,
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#1a237e',
    },
    permissions: [
      'CAMERA',
      'READ_EXTERNAL_STORAGE',
      'WRITE_EXTERNAL_STORAGE',
      'NOTIFICATIONS',
    ],
    googleServicesFile: ENV === 'production'
      ? './google-services-prod.json'
      : './google-services-dev.json',
  },
  
  // Web Configuration
  web: {
    favicon: './assets/favicon.png',
    bundler: 'metro',
  },
  
  // Plugins
  plugins: [
    'expo-router',
    [
      'expo-build-properties',
      {
        android: {
          compileSdkVersion: 34,
          targetSdkVersion: 34,
          buildToolsVersion: '34.0.0',
        },
        ios: {
          deploymentTarget: '13.4',
        },
      },
    ],
  ],
  
  // EAS Build Configuration
  updates: {
    url: 'https://u.expo.dev/YOUR_PROJECT_ID',
  },
  runtimeVersion: {
    policy: 'sdkVersion',
  },
};
