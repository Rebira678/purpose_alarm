import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { Alarm } from '../models/Alarm';
import { StorageService } from './StorageService';
import dayjs from 'dayjs';
import 'react-native-get-random-values';
import { v4 as uuidv4 } from 'uuid';

export const AlarmService = {
    async createAlarm(time: Date, purpose: string, days: number[], soundUri?: string, soundName?: string): Promise<void> {
        const alarm: Alarm = {
            id: uuidv4(),
            time: time.toISOString(),
            purpose,
            days,
            active: true,
            snoozesLeft: 2,
            soundUri,
            soundName,
        };
        await StorageService.addAlarm(alarm);
        await this.scheduleAlarm(alarm);
    },

    async toggleAlarm(id: string, active: boolean): Promise<void> {
        const alarms = await StorageService.getAlarms();
        const alarm = alarms.find((a) => a.id === id);
        if (alarm) {
            alarm.active = active;
            await StorageService.updateAlarm(alarm);
            if (active) {
                await this.scheduleAlarm(alarm);
            } else {
                await this.cancelAlarm(alarm.id);
            }
        }
    },

    async deleteAlarm(id: string): Promise<void> {
        await this.cancelAlarm(id);
        await StorageService.deleteAlarm(id);
    },

    async scheduleAlarm(alarm: Alarm) {
        // Cancel existing notifications for this alarm to avoid duplicates
        await this.cancelAlarm(alarm.id);

        if (!alarm.active) return;

        const time = dayjs(alarm.time);

        // If no days selected, schedule for the next occurrence of time
        if (alarm.days.length === 0) {
            let triggerDate = dayjs();
            triggerDate = triggerDate.hour(time.hour()).minute(time.minute()).second(0);

            if (triggerDate.isBefore(dayjs())) {
                triggerDate = triggerDate.add(1, 'day');
            }

            if (Platform.OS === 'web') return;

            await Notifications.scheduleNotificationAsync({
                content: {
                    title: '⏰ ' + alarm.purpose, // Purpose as title - shown prominently
                    body: 'Time to wake up! Solve puzzles to dismiss.',
                    data: { alarmId: alarm.id, purpose: alarm.purpose },
                    categoryIdentifier: 'ALARM',
                    sound: 'default', // Use default sound as backup
                    priority: Notifications.AndroidNotificationPriority.MAX,
                    sticky: true, // Cannot be dismissed by swiping
                    autoDismiss: false, // Don't auto-dismiss
                },
                trigger: {
                    date: triggerDate.toDate(),
                    channelId: 'alarm-channel',
                },
                identifier: alarm.id,
            });
        } else {
            // Schedule for each repeated day
            for (const day of alarm.days) {
                // days are 0-6 (Sun-Sat). Notification trigger assumes 1-7 (Sun-Sat) or similar? 
                // Expo 'weekday' trigger is 1 (Sunday) to 7 (Saturday).
                // Our model is 0 (Sunday) to 6 (Saturday). So day + 1.

                await Notifications.scheduleNotificationAsync({
                    content: {
                        title: '⏰ ' + alarm.purpose,
                        body: 'Time to wake up! Solve puzzles to dismiss.',
                        data: { alarmId: alarm.id, purpose: alarm.purpose },
                        categoryIdentifier: 'ALARM',
                        sound: 'default',
                        priority: Notifications.AndroidNotificationPriority.MAX,
                        sticky: true,
                        autoDismiss: false,
                    },
                    trigger: {
                        weekday: day + 1,
                        hour: time.hour(),
                        minute: time.minute(),
                        channelId: 'alarm-channel',
                        repeats: true,
                    },
                    identifier: `${alarm.id}-${day}`,
                });
            }
        }
    },

    async cancelAlarm(alarmId: string) {
        if (Platform.OS === 'web') return;

        // We used alarmId as identifier for single, and alarmId-day for repeating
        // Best way is to cancel all notifications that start with alarmId?
        // Expo doesn't support wildcard cancel.
        // So we just try to cancel all possible variants.

        try {
            await Notifications.cancelScheduledNotificationAsync(alarmId);
            for (let i = 0; i < 7; i++) {
                await Notifications.cancelScheduledNotificationAsync(`${alarmId}-${i}`);
            }
        } catch (error) {
            console.log('Error canceling notification:', error);
        }
    },

    async snoozeAlarm(alarm: Alarm) {
        if (alarm.snoozesLeft > 0) {
            alarm.snoozesLeft -= 1;
            await StorageService.updateAlarm(alarm);

            // Schedule snooze for now + 5 mins
            const triggerDate = dayjs().add(5, 'minute');

            await Notifications.scheduleNotificationAsync({
                content: {
                    title: 'Snoozed: ' + alarm.purpose,
                    body: 'Get up! You promise!',
                    data: { alarmId: alarm.id, purpose: alarm.purpose, snooze: true },
                    categoryIdentifier: 'ALARM',
                    sound: false,
                    priority: Notifications.AndroidNotificationPriority.MAX,
                },
                trigger: {
                    date: triggerDate.toDate(),
                    channelId: 'alarm-channel',
                }
            });
        }
    },

    async resetSnoozes(alarm: Alarm) {
        alarm.snoozesLeft = 2; // Reset using constant if imported
        await StorageService.updateAlarm(alarm);
    }
};
