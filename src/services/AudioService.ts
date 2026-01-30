import { Audio } from 'expo-av';
import { Platform } from 'react-native';
import { Alarm } from '../models/Alarm';

let soundObject: Audio.Sound | null = null;
let webAudioElement: HTMLAudioElement | null = null;

export const AudioService = {
    async playAlarm(alarm?: Alarm) {
        try {
            // Stop any existing audio first
            await this.stopAlarm();

            if (Platform.OS === 'web') {
                // Use HTML5 Audio for web platform (more reliable)
                await this.playWebAudio(alarm);
            } else {
                // Use expo-av for native platforms
                await this.playNativeAudio(alarm);
            }
        } catch (error) {
            console.log('Error playing alarm sound:', error);
            // Try web fallback if native fails
            if (Platform.OS === 'web') {
                await this.playWebAudio(alarm);
            }
        }
    },

    async playNativeAudio(alarm?: Alarm) {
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
    },

    async playWebAudio(alarm?: Alarm) {
        try {
            // For web, we use Web Audio API to generate alarm sound
            // This is more reliable than trying to load audio files
            // @ts-ignore - This is web-only code
            if (typeof window !== 'undefined') {
                // Try loading audio file first
                if (alarm?.soundUri) {
                    // @ts-ignore
                    webAudioElement = new window.Audio(alarm.soundUri);
                    webAudioElement.loop = true;
                    webAudioElement.volume = 1.0;

                    try {
                        await webAudioElement.play();
                        return; // Success with custom audio
                    } catch (e) {
                        console.log('Custom audio failed, using fallback');
                    }
                }

                // Use Web Audio API to create alarm beep sound
                // @ts-ignore
                const AudioContext = window.AudioContext || window.webkitAudioContext;
                if (AudioContext) {
                    const audioContext = new AudioContext();

                    // Create an oscillator-based alarm sound
                    const createBeep = () => {
                        const oscillator = audioContext.createOscillator();
                        const gainNode = audioContext.createGain();

                        oscillator.connect(gainNode);
                        gainNode.connect(audioContext.destination);

                        oscillator.frequency.value = 800; // Hz
                        oscillator.type = 'square';
                        gainNode.gain.value = 0.3;

                        oscillator.start();

                        // Beep pattern: 200ms on, 200ms off
                        setTimeout(() => {
                            oscillator.stop();
                        }, 200);
                    };

                    // Start beeping pattern
                    createBeep();
                    const beepInterval = setInterval(createBeep, 400);

                    // Store reference to stop later
                    // @ts-ignore
                    window._alarmBeepInterval = beepInterval;
                    // @ts-ignore
                    window._alarmAudioContext = audioContext;
                }
            }
        } catch (error) {
            console.log('Error with web audio:', error);
        }
    },

    async stopAlarm() {
        try {
            // Stop expo-av sound
            if (soundObject) {
                await soundObject.stopAsync();
                await soundObject.unloadAsync();
                soundObject = null;
            }

            // Stop web audio element
            if (webAudioElement) {
                webAudioElement.pause();
                webAudioElement.currentTime = 0;
                webAudioElement = null;
            }

            // Stop Web Audio API beep
            // @ts-ignore
            if (typeof window !== 'undefined') {
                // @ts-ignore
                if (window._alarmBeepInterval) {
                    // @ts-ignore
                    clearInterval(window._alarmBeepInterval);
                    // @ts-ignore
                    window._alarmBeepInterval = null;
                }
                // @ts-ignore
                if (window._alarmAudioContext) {
                    // @ts-ignore
                    window._alarmAudioContext.close();
                    // @ts-ignore
                    window._alarmAudioContext = null;
                }
            }
        } catch (error) {
            console.log('Error stopping alarm sound:', error);
        }
    },
};
