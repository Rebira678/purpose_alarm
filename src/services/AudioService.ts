import { Audio } from 'expo-av';
import { Alarm } from '../models/Alarm';

let soundObject: Audio.Sound | null = null;

export const AudioService = {
    async playAlarm(alarm?: Alarm) {
        try {
            if (soundObject) {
                await soundObject.unloadAsync();
            }

            await Audio.setAudioModeAsync({
                staysActiveInBackground: true,
                shouldDuckAndroid: true,
                playThroughEarpieceAndroid: false,
            });

            const source = alarm?.soundUri
                ? { uri: alarm.soundUri }
                : require('../../assets/alarm.mp3');

            const { sound } = await Audio.Sound.createAsync(
                source,
                { shouldPlay: true, isLooping: true, volume: 1.0 }
            );

            soundObject = sound;
            await sound.playAsync();
        } catch (error) {
            console.log('Error playing alarm sound:', error);
        }
    },

    async stopAlarm() {
        try {
            if (soundObject) {
                await soundObject.stopAsync();
                await soundObject.unloadAsync();
                soundObject = null;
            }
        } catch (error) {
            console.log('Error stopping alarm sound:', error);
        }
    },
};
