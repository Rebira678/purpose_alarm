export interface Alarm {
    id: string;
    time: string; // ISO Date string for the time (ignoring date part for repetition)
    purpose: string;
    days: number[]; // 0 = Sunday, 1 = Monday, etc.
    active: boolean;
    snoozesLeft: number;
    lastTriggered?: string; // ISO Date string of last ring
    soundUri?: string; // URI of custom sound file
    soundName?: string; // Display name of the sound
}

export const MAX_SNOOZES = 2;
export const SNOOZE_DURATION_MINUTES = 5;
