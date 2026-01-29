import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

export const NotificationService = {
    async requestPermissions() {
        const { status: existingStatus } = await Notifications.getPermissionsAsync();
        let finalStatus = existingStatus;

        if (existingStatus !== 'granted') {
            const { status } = await Notifications.requestPermissionsAsync();
            finalStatus = status;
        }

        return finalStatus === 'granted';
    },

    async setupNotificationChannel() {
        if (Platform.OS === 'android') {
            await Notifications.setNotificationChannelAsync('alarm-channel', {
                name: 'Alarm Channel',
                importance: Notifications.AndroidImportance.MAX,
                vibrationPattern: [0, 250, 250, 250],
                lightColor: '#FF231F7C',
                lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
                bypassDnd: true,
                sound: 'default' // We handle sound via AudioService for looping
            });
        }
    },

    configure() {
        Notifications.setNotificationHandler({
            // @ts-ignore
            handleNotification: async () => ({
                shouldShowAlert: true,
                shouldPlaySound: false, // We play our own looping sound
                shouldSetBadge: false,
            }),
        });
    },
};
