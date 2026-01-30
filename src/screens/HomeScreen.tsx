import React, { useCallback, useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl, Alert, Platform, Animated, Image } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Alarm } from '../models/Alarm';
import { AlarmService } from '../services/AlarmService';
import { StorageService } from '../services/StorageService';
import { Colors, Spacing, FontSize } from '../constants/Theme';
import { RootStackParamList } from '../navigation/AppNavigator';
import { Plus, Trash2, Clock, Sun, Moon, Zap, Target, Bell } from 'lucide-react-native';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import { LinearGradient } from 'expo-linear-gradient';

dayjs.extend(relativeTime);

type HomeScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Home'>;

export default function HomeScreen() {
    const navigation = useNavigation<HomeScreenNavigationProp>();
    const [alarms, setAlarms] = useState<Alarm[]>([]);
    const [loading, setLoading] = useState(false);
    const [currentTime, setCurrentTime] = useState(dayjs());
    const [pulseAnim] = useState(new Animated.Value(1));

    // Update current time every second
    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentTime(dayjs());
        }, 1000);
        return () => clearInterval(timer);
    }, []);

    // Pulse animation for next alarm
    useEffect(() => {
        Animated.loop(
            Animated.sequence([
                Animated.timing(pulseAnim, { toValue: 1.05, duration: 1000, useNativeDriver: true }),
                Animated.timing(pulseAnim, { toValue: 1, duration: 1000, useNativeDriver: true }),
            ])
        ).start();
    }, []);

    const loadAlarms = async () => {
        setLoading(true);
        const data = await StorageService.getAlarms();
        // Sort by time
        data.sort((a, b) => {
            const dateA = dayjs(a.time);
            const dateB = dayjs(b.time);
            return dateA.diff(dateB);
        });
        setAlarms(data);
        setLoading(false);
    };

    // Track alarms that have been triggered to prevent double-triggering
    const triggeredAlarmsRef = useRef<Set<string>>(new Set());

    // Check if any alarm should trigger (runs every 10 seconds)
    const checkAlarms = useCallback(() => {
        const now = dayjs();
        const currentMinute = now.format('HH:mm');
        const currentDay = now.day(); // 0-6 (Sun-Sat)

        for (const alarm of alarms) {
            if (!alarm.active) continue;

            const alarmTime = dayjs(alarm.time);
            const alarmMinute = alarmTime.format('HH:mm');

            // Check if the time matches
            if (alarmMinute !== currentMinute) continue;

            // Check if we already triggered this alarm this minute
            const triggerKey = `${alarm.id}-${currentMinute}`;
            if (triggeredAlarmsRef.current.has(triggerKey)) continue;

            // Check day restrictions
            if (alarm.days.length > 0 && !alarm.days.includes(currentDay)) continue;

            // Trigger the alarm!
            console.log('Alarm triggered:', alarm.purpose);
            triggeredAlarmsRef.current.add(triggerKey);

            // Clean up old trigger keys (keep only last 10 minutes)
            const keysToRemove: string[] = [];
            triggeredAlarmsRef.current.forEach(key => {
                const keyMinute = key.split('-').pop();
                if (keyMinute !== currentMinute) {
                    keysToRemove.push(key);
                }
            });
            keysToRemove.forEach(key => triggeredAlarmsRef.current.delete(key));

            // Navigate to trigger screen
            navigation.navigate('AlarmTrigger', { alarmId: alarm.id });
            break; // Only trigger one alarm at a time
        }
    }, [alarms, navigation]);

    // Start alarm checking interval when screen is focused
    useFocusEffect(
        useCallback(() => {
            loadAlarms();

            // Check for alarms every 10 seconds
            const alarmCheckInterval = setInterval(() => {
                checkAlarms();
            }, 10000);

            // Also check immediately when screen comes into focus
            const immediateCheck = setTimeout(() => {
                checkAlarms();
            }, 1000);

            return () => {
                clearInterval(alarmCheckInterval);
                clearTimeout(immediateCheck);
            };
        }, [checkAlarms])
    );

    const toggleAlarm = async (id: string, currentValue: boolean) => {
        await AlarmService.toggleAlarm(id, !currentValue);
        loadAlarms();
    };

    const handleDeleteAlarm = async (id: string) => {
        console.log('Attempting to delete alarm:', id);
        if (Platform.OS === 'web') {
            // @ts-ignore
            if (window.confirm("Are you sure you want to delete this alarm?")) {
                await AlarmService.deleteAlarm(id);
                console.log('Alarm deleted successfully');
                loadAlarms();
            }
        } else {
            Alert.alert(
                "Delete Alarm",
                "Are you sure you want to delete this alarm?",
                [
                    { text: "Cancel", style: "cancel" },
                    {
                        text: "Delete",
                        style: "destructive",
                        onPress: async () => {
                            await AlarmService.deleteAlarm(id);
                            loadAlarms();
                        }
                    }
                ]
            );
        }
    };

    const getGreeting = () => {
        const hour = currentTime.hour();
        if (hour < 12) return { text: 'Good Morning', icon: Sun, color: '#FDB813' };
        if (hour < 18) return { text: 'Good Afternoon', icon: Sun, color: '#FF8C00' };
        return { text: 'Good Evening', icon: Moon, color: '#A78BFA' };
    };

    const getNextAlarm = () => {
        const activeAlarms = alarms.filter(a => a.active);
        if (activeAlarms.length === 0) return null;

        const now = dayjs();
        let nextAlarm: { alarm: Alarm; triggerTime: dayjs.Dayjs } | null = null;

        for (const alarm of activeAlarms) {
            const alarmTime = dayjs(alarm.time);
            let triggerDate = now.hour(alarmTime.hour()).minute(alarmTime.minute()).second(0);

            if (alarm.days.length === 0) {
                // One-time alarm
                if (triggerDate.isBefore(now)) {
                    triggerDate = triggerDate.add(1, 'day');
                }
            } else {
                // Recurring alarm - find next occurrence
                for (let i = 0; i < 7; i++) {
                    const checkDate = triggerDate.add(i, 'day');
                    const checkDay = checkDate.day();
                    if (alarm.days.includes(checkDay)) {
                        if (i === 0 && checkDate.isBefore(now)) continue;
                        triggerDate = checkDate;
                        break;
                    }
                }
            }

            if (!nextAlarm || triggerDate.isBefore(nextAlarm.triggerTime)) {
                nextAlarm = { alarm, triggerTime: triggerDate };
            }
        }

        return nextAlarm;
    };

    const greeting = getGreeting();
    const GreetingIcon = greeting.icon;
    const nextAlarm = getNextAlarm();
    const activeCount = alarms.filter(a => a.active).length;

    const renderAlarmCard = ({ item }: { item: Alarm }) => (
        <View style={styles.card}>
            {/* Main card content - tappable for edit */}
            <TouchableOpacity
                style={styles.cardContent}
                activeOpacity={0.7}
                onPress={() => navigation.navigate('AddEditAlarm', { alarmId: item.id })}
            >
                <View style={styles.cardHeader}>
                    <View style={styles.timeContainer}>
                        <Text style={styles.time}>{dayjs(item.time).format('h:mm')}</Text>
                        <Text style={styles.ampm}>{dayjs(item.time).format('A')}</Text>
                    </View>
                    <TouchableOpacity
                        onPress={() => toggleAlarm(item.id, item.active)}
                        style={styles.switchContainer}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                        <View style={[styles.switch, item.active && styles.switchActive]}>
                            <View style={[styles.switchThumb, item.active && styles.switchThumbActive]} />
                        </View>
                    </TouchableOpacity>
                </View>

                <View style={styles.purposeRow}>
                    <Target size={16} color={Colors.primary} style={{ marginRight: 8 }} />
                    <Text style={styles.purpose} numberOfLines={1}>{item.purpose}</Text>
                </View>

                <View style={styles.daysContainer}>
                    {item.days.length === 0 ? (
                        <View style={styles.onceBadge}>
                            <Text style={styles.onceBadgeText}>Once</Text>
                        </View>
                    ) : (
                        [0, 1, 2, 3, 4, 5, 6].map(day => (
                            <View key={day} style={[styles.dayCircle, item.days.includes(day) && styles.dayCircleActive]}>
                                <Text style={[styles.dayText, item.days.includes(day) && styles.dayTextActive]}>
                                    {['S', 'M', 'T', 'W', 'T', 'F', 'S'][day]}
                                </Text>
                            </View>
                        ))
                    )}
                </View>
            </TouchableOpacity>

            {/* Delete button - completely separate from card content */}
            <TouchableOpacity
                style={styles.deleteButton}
                onPress={() => handleDeleteAlarm(item.id)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
                <Trash2 size={20} color={Colors.error} />
            </TouchableOpacity>
        </View>
    );

    const ListHeader = () => (
        <View style={styles.headerContainer}>
            {/* App Brand Section */}
            <View style={styles.brandSection}>
                <Image
                    source={require('../../assets/logo.png')}
                    style={styles.logo}
                    resizeMode="contain"
                />
                <View style={styles.brandTitleContainer}>
                    <Text style={styles.brandPurpose}>PURPOSE</Text>
                    <Text style={styles.brandAlarm}>ALARM</Text>
                </View>
            </View>

            {/* Greeting Section */}
            <View style={styles.greetingSection}>
                <View style={styles.greetingRow}>
                    <GreetingIcon size={28} color={greeting.color} />
                    <Text style={styles.greetingText}>{greeting.text}</Text>
                </View>
                <Text style={styles.currentTime}>{currentTime.format('h:mm:ss A')}</Text>
                <Text style={styles.currentDate}>{currentTime.format('dddd, MMMM D, YYYY')}</Text>
            </View>

            {/* Next Alarm Widget */}
            {nextAlarm && (
                <Animated.View style={[styles.nextAlarmCard, { transform: [{ scale: pulseAnim }] }]}>
                    <LinearGradient
                        colors={[Colors.primary, Colors.secondary]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.nextAlarmGradient}
                    >
                        <View style={styles.nextAlarmHeader}>
                            <Bell size={20} color="#FFF" />
                            <Text style={styles.nextAlarmLabel}>NEXT ALARM</Text>
                        </View>
                        <Text style={styles.nextAlarmTime}>
                            {dayjs(nextAlarm.alarm.time).format('h:mm A')}
                        </Text>
                        <Text style={styles.nextAlarmPurpose} numberOfLines={1}>
                            {nextAlarm.alarm.purpose}
                        </Text>
                        <Text style={styles.nextAlarmCountdown}>
                            {nextAlarm.triggerTime.fromNow()}
                        </Text>
                    </LinearGradient>
                </Animated.View>
            )}

            {/* Stats Section */}
            <View style={styles.statsContainer}>
                <View style={styles.statCard}>
                    <View style={styles.statIconBg}>
                        <Clock size={20} color={Colors.primary} />
                    </View>
                    <Text style={styles.statNumber}>{alarms.length}</Text>
                    <Text style={styles.statLabel}>Total Alarms</Text>
                </View>
                <View style={styles.statCard}>
                    <View style={[styles.statIconBg, { backgroundColor: 'rgba(0, 255, 163, 0.15)' }]}>
                        <Zap size={20} color={Colors.secondary} />
                    </View>
                    <Text style={styles.statNumber}>{activeCount}</Text>
                    <Text style={styles.statLabel}>Active</Text>
                </View>
            </View>

            {/* Alarms List Header */}
            {alarms.length > 0 && (
                <View style={styles.listHeader}>
                    <Text style={styles.listHeaderText}>Your Alarms</Text>
                </View>
            )}
        </View>
    );

    return (
        <LinearGradient
            colors={['#020617', '#1E1B4B', '#312E81']}
            style={styles.container}
        >
            <FlatList
                data={alarms}
                renderItem={renderAlarmCard}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.list}
                refreshControl={<RefreshControl refreshing={loading} onRefresh={loadAlarms} tintColor={Colors.primary} />}
                ListHeaderComponent={ListHeader}
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <View style={styles.emptyIconContainer}>
                            <Clock size={64} color={Colors.textSecondary} />
                        </View>
                        <Text style={styles.emptyText}>No alarms yet</Text>
                        <Text style={styles.emptySubText}>Tap the + button to create{'\n'}your first purpose-driven alarm</Text>
                    </View>
                }
            />

            <TouchableOpacity
                onPress={() => navigation.navigate('AddEditAlarm', {})}
                activeOpacity={0.8}
                style={styles.fabContainer}
            >
                <LinearGradient
                    colors={[Colors.primary, Colors.secondary]}
                    style={styles.fab}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                >
                    <Plus size={32} color="#FFF" />
                </LinearGradient>
            </TouchableOpacity>
        </LinearGradient>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    list: {
        padding: Spacing.lg,
        paddingTop: 60,
        paddingBottom: 100,
    },
    headerContainer: {
        marginBottom: Spacing.lg,
    },
    brandSection: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: Spacing.xl,
        marginTop: Spacing.sm,
    },
    logo: {
        width: 50,
        height: 50,
        marginRight: Spacing.md,
    },
    brandTitleContainer: {
        justifyContent: 'center',
    },
    brandPurpose: {
        fontSize: 18,
        fontWeight: '900',
        color: Colors.secondary,
        letterSpacing: 4,
        lineHeight: 20,
    },
    brandAlarm: {
        fontSize: 24,
        fontWeight: '300',
        color: '#FFF',
        letterSpacing: 8,
        marginTop: -2,
    },
    greetingSection: {
        marginBottom: Spacing.xl,
    },
    greetingRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: Spacing.sm,
    },
    greetingText: {
        fontSize: 24,
        fontWeight: '700',
        color: Colors.text,
        marginLeft: Spacing.sm,
    },
    currentTime: {
        fontSize: 48,
        fontWeight: '900',
        color: '#FFF',
        letterSpacing: -2,
    },
    currentDate: {
        fontSize: FontSize.md,
        color: Colors.textSecondary,
        marginTop: Spacing.xs,
    },
    nextAlarmCard: {
        marginBottom: Spacing.xl,
        borderRadius: 20,
        overflow: 'hidden',
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.4,
        shadowRadius: 16,
        elevation: 12,
    },
    nextAlarmGradient: {
        padding: Spacing.lg,
        borderRadius: 20,
    },
    nextAlarmHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: Spacing.sm,
    },
    nextAlarmLabel: {
        color: 'rgba(255,255,255,0.8)',
        fontSize: FontSize.sm,
        fontWeight: '600',
        marginLeft: Spacing.xs,
        letterSpacing: 2,
    },
    nextAlarmTime: {
        fontSize: 42,
        fontWeight: '900',
        color: '#FFF',
        letterSpacing: -1,
    },
    nextAlarmPurpose: {
        fontSize: FontSize.lg,
        color: 'rgba(255,255,255,0.9)',
        marginTop: Spacing.xs,
        fontWeight: '500',
    },
    nextAlarmCountdown: {
        fontSize: FontSize.md,
        color: 'rgba(255,255,255,0.7)',
        marginTop: Spacing.sm,
        fontStyle: 'italic',
    },
    statsContainer: {
        flexDirection: 'row',
        gap: Spacing.md,
        marginBottom: Spacing.xl,
    },
    statCard: {
        flex: 1,
        backgroundColor: 'rgba(255, 255, 255, 0.03)',
        borderRadius: 16,
        padding: Spacing.lg,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.05)',
    },
    statIconBg: {
        width: 44,
        height: 44,
        borderRadius: 12,
        backgroundColor: 'rgba(139, 92, 246, 0.15)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: Spacing.sm,
    },
    statNumber: {
        fontSize: 32,
        fontWeight: '900',
        color: '#FFF',
    },
    statLabel: {
        fontSize: FontSize.sm,
        color: Colors.textSecondary,
        marginTop: Spacing.xs,
    },
    listHeader: {
        marginBottom: Spacing.md,
    },
    listHeaderText: {
        fontSize: FontSize.lg,
        fontWeight: '700',
        color: Colors.text,
        letterSpacing: 0.5,
    },
    card: {
        backgroundColor: 'rgba(255, 255, 255, 0.04)',
        borderRadius: 24,
        marginBottom: Spacing.md,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.05)',
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.3,
        shadowRadius: 20,
        elevation: 6,
        flexDirection: 'row',
        overflow: 'hidden',
    },
    cardContent: {
        flex: 1,
        padding: Spacing.lg,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: Spacing.sm,
    },
    timeContainer: {
        flexDirection: 'row',
        alignItems: 'baseline',
    },
    time: {
        fontSize: 36,
        fontWeight: '900',
        color: '#FFF',
        letterSpacing: -1,
    },
    ampm: {
        fontSize: FontSize.md,
        fontWeight: '600',
        color: Colors.textSecondary,
        marginLeft: Spacing.xs,
    },
    switchContainer: {
        padding: 4,
    },
    switch: {
        width: 52,
        height: 28,
        borderRadius: 14,
        backgroundColor: 'rgba(255,255,255,0.15)',
        justifyContent: 'center',
        padding: 2,
    },
    switchActive: {
        backgroundColor: Colors.secondary,
    },
    switchThumb: {
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: '#FFF',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 3,
    },
    switchThumbActive: {
        alignSelf: 'flex-end',
    },
    purposeRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: Spacing.md,
    },
    purpose: {
        fontSize: FontSize.md,
        color: Colors.textSecondary,
        flex: 1,
        fontWeight: '500',
    },
    daysContainer: {
        flexDirection: 'row',
        gap: 6,
    },
    dayCircle: {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: 'rgba(255,255,255,0.08)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    dayCircleActive: {
        backgroundColor: Colors.primary,
    },
    dayText: {
        color: Colors.textSecondary,
        fontSize: 12,
        fontWeight: '600',
    },
    dayTextActive: {
        color: '#FFF',
    },
    onceBadge: {
        backgroundColor: 'rgba(139, 92, 246, 0.2)',
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.xs,
        borderRadius: 12,
    },
    onceBadgeText: {
        color: Colors.primary,
        fontSize: FontSize.sm,
        fontWeight: '600',
    },
    deleteButton: {
        width: 56,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(239, 68, 68, 0.1)',
        borderLeftWidth: 1,
        borderLeftColor: 'rgba(255,255,255,0.05)',
    },
    fabContainer: {
        position: 'absolute',
        bottom: Spacing.xl,
        right: Spacing.xl,
    },
    fab: {
        width: 64,
        height: 64,
        borderRadius: 32,
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 8,
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.5,
        shadowRadius: 8,
    },
    emptyContainer: {
        alignItems: 'center',
        marginTop: 60,
        padding: Spacing.xl,
    },
    emptyIconContainer: {
        width: 120,
        height: 120,
        borderRadius: 60,
        backgroundColor: 'rgba(255,255,255,0.05)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: Spacing.xl,
    },
    emptyText: {
        color: Colors.text,
        fontSize: 24,
        fontWeight: 'bold',
        letterSpacing: 0.5,
    },
    emptySubText: {
        color: Colors.textSecondary,
        fontSize: FontSize.md,
        marginTop: Spacing.md,
        textAlign: 'center',
        lineHeight: 24,
    },
});
