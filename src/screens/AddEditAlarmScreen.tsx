import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, ScrollView, Platform } from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as DocumentPicker from 'expo-document-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { AlarmService } from '../services/AlarmService';
import { StorageService } from '../services/StorageService';
import { Colors, Spacing, FontSize } from '../constants/Theme';
import { RootStackParamList } from '../navigation/AppNavigator';
import { Alarm } from '../models/Alarm';
import dayjs from 'dayjs';
import { ArrowLeft, Check, Music, Clock, Calendar } from 'lucide-react-native';

type AddEditScreenRouteProp = RouteProp<RootStackParamList, 'AddEditAlarm'>;

export default function AddEditAlarmScreen() {
    const navigation = useNavigation();
    const route = useRoute<AddEditScreenRouteProp>();
    const alarmId = route.params?.alarmId;

    const [date, setDate] = useState(new Date());
    const [purpose, setPurpose] = useState('');
    const [days, setDays] = useState<number[]>([]);
    const [soundUri, setSoundUri] = useState<string | undefined>(undefined);
    const [soundName, setSoundName] = useState<string | undefined>(undefined);

    // Time Picker State
    const [showPicker, setShowPicker] = useState(false);
    const [isEditing, setIsEditing] = useState(false);

    useEffect(() => {
        if (alarmId) {
            setIsEditing(true);
            loadAlarm(alarmId);
        }
    }, [alarmId]);

    const loadAlarm = async (id: string) => {
        const alarms = await StorageService.getAlarms();
        const alarm = alarms.find((a) => a.id === id);
        if (alarm) {
            setDate(new Date(alarm.time));
            setPurpose(alarm.purpose);
            setDays(alarm.days);
            setSoundUri(alarm.soundUri);
            setSoundName(alarm.soundName);
        }
    };

    const toggleDay = (day: number) => {
        if (days.includes(day)) {
            setDays(days.filter((d) => d !== day));
        } else {
            setDays([...days, day].sort());
        }
    };

    const handlePickSound = async () => {
        try {
            const result = await DocumentPicker.getDocumentAsync({
                type: 'audio/*',
                copyToCacheDirectory: true,
            });

            if (!result.canceled && result.assets && result.assets.length > 0) {
                const asset = result.assets[0];
                setSoundUri(asset.uri);
                setSoundName(asset.name);
            }
        } catch (err) {
            Alert.alert('Error', 'Failed to pick audio file');
        }
    };

    const handleSave = async () => {
        if (!purpose.trim()) {
            Alert.alert('Purpose Required', 'Please enter a purpose for your alarm.');
            return;
        }

        try {
            if (isEditing && alarmId) {
                const alarms = await StorageService.getAlarms();
                const existing = alarms.find((a: Alarm) => a.id === alarmId);
                if (existing) {
                    const updated: Alarm = {
                        ...existing,
                        time: date.toISOString(),
                        purpose,
                        days,
                        soundUri,
                        soundName,
                    };
                    await AlarmService.toggleAlarm(alarmId, false);
                    await StorageService.updateAlarm(updated);
                    if (updated.active) {
                        await AlarmService.scheduleAlarm(updated);
                    }
                }
            } else {
                // Modified createAlarm signature would be ideal, but for now we manually add props if needed
                // OR we update AlarmService.createAlarm to accept sound.
                // For now, let's just create it via service and then patch it if needed, OR update service.
                // Better approach: Let's assume we update createAlarm or we simply construct the object here.
                // Since I can't easily change `createAlarm` signature across all calls right now without checking, 
                // I'll manually construct the object to save via StorageService, then schedule.

                // ... Actually, safest is to use AlarmService.createAlarm and then update it immediately if we don't change the signature.
                // Let's change the signature of createAlarm in the next step. For now, I will use a direct Service call if I can, or just update the logic here.

                // Wait, I can just use `createAlarm` and pass extra params if I update the service.
                // Let's blindly pass them to a new createAlarmWithSound if needed, or simply update the object after creation.
                // Simplest fix: Update AlarmService.createAlarm next.

                // For this file build to pass, I will call a modified createAlarm.
                await AlarmService.createAlarm(date, purpose, days, soundUri, soundName);
            }
            navigation.goBack();
        } catch (e) {
            Alert.alert('Error', 'Failed to save alarm');
            console.error(e);
        }
    };

    const onChangeTime = (event: any, selectedDate?: Date) => {
        if (Platform.OS === 'android') {
            setShowPicker(false);
            if (event.type === 'set' && selectedDate) {
                setDate(selectedDate);
            }
            // if dismissed, do nothing
        } else {
            // iOS
            if (selectedDate) {
                setDate(selectedDate);
            }
        }
    };

    return (
        <LinearGradient
            colors={[Colors.background, Colors.primaryDark]}
            style={styles.container}
        >
            <ScrollView contentContainerStyle={styles.scrollContent}>

                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                        <ArrowLeft color={Colors.text} size={24} />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>{isEditing ? 'Edit Alarm' : 'Set Alarm'}</Text>
                    <View style={{ width: 24 }} />
                </View>

                {/* Time Selection */}
                <View style={styles.timeSection}>
                    <Text style={styles.label}>WAKE UP TIME</Text>

                    {Platform.OS === 'web' ? (
                        <TouchableOpacity onPress={() => {
                            // @ts-ignore
                            const input = window.prompt("Enter Time (e.g. 7:30 PM or 19:30)", dayjs(date).format('h:mm A'));
                            if (input) {
                                // Regex for HH:mm or H:mm with optional AM/PM
                                const match = input.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/i);
                                if (match) {
                                    let h = parseInt(match[1], 10);
                                    const m = parseInt(match[2] || '0', 10);
                                    const meridian = match[3] ? match[3].toLowerCase() : null;

                                    if (meridian === 'pm' && h < 12) h += 12;
                                    if (meridian === 'am' && h === 12) h = 0;

                                    if (h >= 0 && h < 24 && m >= 0 && m < 60) {
                                        const d = new Date(date);
                                        d.setHours(h);
                                        d.setMinutes(m);
                                        if (!isNaN(d.getTime())) setDate(d);
                                    }
                                }
                            }
                        }}>
                            <Text style={styles.timeDisplay}>{dayjs(date).format('h:mm A')}</Text>
                        </TouchableOpacity>
                    ) : Platform.OS === 'ios' ? (
                        <View style={styles.iosPickerContainer}>
                            <DateTimePicker
                                value={date}
                                mode="time"
                                is24Hour={false}
                                display="spinner"
                                onChange={onChangeTime}
                                textColor={Colors.text}
                            />
                        </View>
                    ) : (
                        <TouchableOpacity onPress={() => setShowPicker(true)}>
                            <Text style={styles.timeDisplay}>{dayjs(date).format('h:mm A')}</Text>
                        </TouchableOpacity>
                    )}

                    {Platform.OS === 'android' && showPicker && (
                        <DateTimePicker
                            value={date}
                            mode="time"
                            is24Hour={false}
                            display="default"
                            onChange={onChangeTime}
                        />
                    )}
                </View>

                {/* Purpose Input */}
                <View style={styles.card}>
                    <Text style={styles.label}>PURPOSE</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="Why must you wake up?"
                        placeholderTextColor={Colors.textSecondary}
                        value={purpose}
                        onChangeText={setPurpose}
                        multiline
                    />
                </View>

                {/* Repeat Days */}
                <View style={styles.card}>
                    <Text style={styles.label}>REPEAT</Text>
                    <View style={styles.daysContainer}>
                        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((dayChar, index) => (
                            <TouchableOpacity
                                key={index}
                                style={[styles.dayButton, days.includes(index) && styles.dayButtonActive]}
                                onPress={() => toggleDay(index)}
                            >
                                <Text style={[styles.dayText, days.includes(index) && styles.dayTextActive]}>{dayChar}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>

                {/* Sound Selection */}
                <View style={styles.card}>
                    <Text style={styles.label}>ALARM SOUND</Text>
                    <TouchableOpacity style={styles.soundButton} onPress={handlePickSound}>
                        <View style={styles.soundInfo}>
                            <Music color={Colors.secondary} size={24} />
                            <Text style={styles.soundName} numberOfLines={1}>
                                {soundName || 'Default Sound'}
                            </Text>
                        </View>
                        <Text style={styles.changeText}>Change</Text>
                    </TouchableOpacity>
                </View>

                {/* Action Buttons */}
                <View style={styles.footer}>
                    <TouchableOpacity style={styles.cancelButton} onPress={() => navigation.goBack()}>
                        <Text style={styles.cancelButtonText}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
                        <LinearGradient
                            colors={[Colors.primary, Colors.secondary]}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 0 }}
                            style={styles.gradientButton}
                        >
                            <Text style={styles.saveButtonText}>Save Alarm</Text>
                        </LinearGradient>
                    </TouchableOpacity>
                </View>

            </ScrollView>
        </LinearGradient>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    scrollContent: {
        padding: Spacing.lg,
        paddingBottom: Spacing.xxl * 2,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: Spacing.xl,
        marginTop: Spacing.md,
    },
    backButton: {
        padding: Spacing.sm,
        backgroundColor: Colors.surface,
        borderRadius: 12,
    },
    headerTitle: {
        fontSize: FontSize.xl,
        fontWeight: 'bold',
        color: Colors.text,
        letterSpacing: 1,
    },
    timeSection: {
        alignItems: 'center',
        marginBottom: Spacing.xl,
    },
    timeDisplay: {
        fontSize: 64,
        fontWeight: 'bold',
        color: Colors.text,
        textShadowColor: Colors.primary,
        textShadowOffset: { width: 0, height: 0 },
        textShadowRadius: 20,
    },
    iosPickerContainer: {
        width: '100%',
        alignItems: 'center',
    },
    label: {
        color: Colors.textSecondary,
        fontSize: FontSize.sm,
        fontWeight: 'bold',
        marginBottom: Spacing.md,
        letterSpacing: 1.5,
    },
    card: {
        backgroundColor: Colors.surface,
        borderRadius: 20,
        padding: Spacing.lg,
        marginBottom: Spacing.lg,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    input: {
        color: Colors.text,
        fontSize: FontSize.lg,
        minHeight: 50,
        textAlignVertical: 'top',
    },
    daysContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    dayButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: Colors.surfaceLight,
        justifyContent: 'center',
        alignItems: 'center',
    },
    dayButtonActive: {
        backgroundColor: Colors.primary,
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.5,
        shadowRadius: 8,
        elevation: 5,
    },
    dayText: {
        color: Colors.textSecondary,
        fontWeight: 'bold',
    },
    dayTextActive: {
        color: '#FFF',
    },
    soundButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: Spacing.sm,
    },
    soundInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    soundName: {
        color: Colors.text,
        fontSize: FontSize.md,
        marginLeft: Spacing.md,
        fontWeight: '500',
    },
    changeText: {
        color: Colors.secondary,
        fontWeight: 'bold',
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: Spacing.lg,
    },
    cancelButton: {
        flex: 1,
        marginRight: Spacing.md,
        padding: Spacing.md,
        alignItems: 'center',
        justifyContent: 'center',
    },
    cancelButtonText: {
        color: Colors.textSecondary,
        fontSize: FontSize.md,
        fontWeight: 'bold',
    },
    saveButton: {
        flex: 2,
    },
    gradientButton: {
        padding: Spacing.md,
        borderRadius: 16,
        alignItems: 'center',
    },
    saveButtonText: {
        color: '#FFF',
        fontSize: FontSize.lg,
        fontWeight: 'bold',
        letterSpacing: 1,
    },
});
