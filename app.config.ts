import { ExpoConfig, ConfigContext } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => ({
    ...config,
    name: 'Purpose Alarm',
    slug: 'purpose-alarm',
    version: '1.0.0',
    orientation: 'portrait',
    icon: './assets/icon.png',
    userInterfaceStyle: 'dark',
    splash: {
        image: './assets/splash.png',
        resizeMode: 'contain',
        backgroundColor: '#000000',
    },
    assetBundlePatterns: ['**/*'],
    ios: {
        supportsTablet: true,
    },
    android: {
        adaptiveIcon: {
            foregroundImage: './assets/adaptive-icon.png',
            backgroundColor: '#000000',
        },
        package: 'com.yourname.purposealarm',
        permissions: [
            'android.permission.SCHEDULE_EXACT_ALARM',
            'android.permission.USE_FULL_SCREEN_INTENT',
            'android.permission.VIBRATE',
            'android.permission.WAKE_LOCK',
            'android.permission.Receive_BOOT_COMPLETED',
            'android.permission.FOREGROUND_SERVICE',
        ],
    },
    web: {
        favicon: './assets/favicon.png',
    },
    plugins: [
        [
            'expo-notifications',
            {
                icon: './assets/notification-icon.png',
                color: '#ffffff',
            },
        ],
    ],
});
