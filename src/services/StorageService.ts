import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alarm } from '../models/Alarm';

const ALARMS_KEY = '@purpose_alarm_alarms';
const HISTORY_KEY = '@purpose_alarm_history';

export const StorageService = {
    async getAlarms(): Promise<Alarm[]> {
        try {
            const json = await AsyncStorage.getItem(ALARMS_KEY);
            return json ? JSON.parse(json) : [];
        } catch (e) {
            console.error('Failed to load alarms', e);
            return [];
        }
    },

    async saveAlarms(alarms: Alarm[]): Promise<void> {
        try {
            await AsyncStorage.setItem(ALARMS_KEY, JSON.stringify(alarms));
        } catch (e) {
            console.error('Failed to save alarms', e);
        }
    },

    async addAlarm(alarm: Alarm): Promise<void> {
        const alarms = await this.getAlarms();
        alarms.push(alarm);
        await this.saveAlarms(alarms);
    },

    async updateAlarm(updatedAlarm: Alarm): Promise<void> {
        const alarms = await this.getAlarms();
        const index = alarms.findIndex((a) => a.id === updatedAlarm.id);
        if (index !== -1) {
            alarms[index] = updatedAlarm;
            await this.saveAlarms(alarms);
        }
    },

    async deleteAlarm(id: string): Promise<void> {
        const alarms = await this.getAlarms();
        const filtered = alarms.filter((a) => a.id !== id);
        await this.saveAlarms(filtered);
    },

    async saveHistory(entry: any): Promise<void> {
        try {
            const json = await AsyncStorage.getItem(HISTORY_KEY);
            const history = json ? JSON.parse(json) : [];
            history.push(entry);
            await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(history));
        } catch (e) {
            console.error('Failed to save history', e);
        }
    }
};
