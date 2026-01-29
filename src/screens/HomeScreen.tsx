import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl, Alert, Platform } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Alarm } from '../models/Alarm';
import { AlarmService } from '../services/AlarmService';
import { StorageService } from '../services/StorageService';
import { Colors, Spacing, FontSize } from '../constants/Theme';
import { RootStackParamList } from '../navigation/AppNavigator';
import { Plus, Trash2, Clock, Calendar } from 'lucide-react-native';
import dayjs from 'dayjs';

import { LinearGradient } from 'expo-linear-gradient';

type HomeScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Home'>;

export default function HomeScreen() {
    const navigation = useNavigation<HomeScreenNavigationProp>();
    const [alarms, setAlarms] = useState<Alarm[]>([]);
    const [loading, setLoading] = useState(false);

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

    useFocusEffect(
        useCallback(() => {
            loadAlarms();
        }, [])
    );

    const toggleAlarm = async (id: string, currentValue: boolean) => {
        await AlarmService.toggleAlarm(id, !currentValue);
        loadAlarms();
    };

    const deleteAlarm = (id: string) => {
        if (Platform.OS === 'web') {
            // @ts-ignore
            if (window.confirm("Are you sure you want to delete this alarm?")) {
                AlarmService.deleteAlarm(id).then(() => loadAlarms());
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

    const renderItem = ({ item }: { item: Alarm }) => (
        <TouchableOpacity
            style={styles.card}
            onPress={() => navigation.navigate('AddEditAlarm', { alarmId: item.id })}
        >
            <View style={styles.cardHeader}>
                <Text style={styles.time}>{dayjs(item.time).format('h:mm A')}</Text>
                <TouchableOpacity onPress={() => toggleAlarm(item.id, item.active)}>
                    {/* Using a simple switch visualization */}
                    <View style={[styles.switch, item.active && styles.switchActive]}>
                        <View style={[styles.switchThumb, item.active && styles.switchThumbActive]} />
                    </View>
                </TouchableOpacity>
            </View>

            <Text style={styles.purpose} numberOfLines={1}>{item.purpose}</Text>

            <View style={styles.footer}>
                <View style={styles.daysContainer}>
                    {item.days.length === 0 ? <Text style={styles.dayText}>Once</Text> :
                        [0, 1, 2, 3, 4, 5, 6].map(day => (
                            <Text key={day} style={[styles.dayText, item.days.includes(day) && styles.dayTextActive]}>
                                {['S', 'M', 'T', 'W', 'T', 'F', 'S'][day]}
                            </Text>
                        ))
                    }
                </View>
                <TouchableOpacity onPress={() => deleteAlarm(item.id)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                    <Trash2 size={24} color={Colors.error} />
                </TouchableOpacity>
            </View>
        </TouchableOpacity>
    );

    return (
        <LinearGradient
            colors={[Colors.background, Colors.primaryDark]}
            style={styles.container}
        >
            <FlatList
                data={alarms}
                renderItem={renderItem}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.list}
                refreshControl={<RefreshControl refreshing={loading} onRefresh={loadAlarms} tintColor={Colors.primary} />}
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Clock size={48} color={Colors.textSecondary} />
                        <Text style={styles.emptyText}>No alarms set.</Text>
                        <Text style={styles.emptySubText}>Add one to wake up with purpose.</Text>
                    </View>
                }
            />

            <TouchableOpacity
                onPress={() => navigation.navigate('AddEditAlarm', {})}
                activeOpacity={0.8}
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
        paddingTop: 80, // Space for the header if we add a custom one
    },
    card: {
        backgroundColor: 'rgba(30, 41, 59, 0.4)', // Deeper glassmorphism
        borderRadius: 24,
        padding: Spacing.xl,
        marginBottom: Spacing.lg,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.1)',
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.4,
        shadowRadius: 12,
        elevation: 10,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: Spacing.sm,
    },
    time: {
        fontSize: 42,
        fontWeight: '900',
        color: '#FFF',
        letterSpacing: -1,
    },
    purpose: {
        fontSize: FontSize.lg,
        color: Colors.textSecondary,
        marginTop: Spacing.xs,
        marginBottom: Spacing.xl,
        fontWeight: '500',
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    daysContainer: {
        flexDirection: 'row',
    },
    dayText: {
        color: Colors.textSecondary,
        marginRight: Spacing.xs,
        fontSize: FontSize.sm,
    },
    dayTextActive: {
        color: Colors.primary,
        fontWeight: 'bold',
    },
    fab: {
        position: 'absolute',
        bottom: Spacing.xl,
        right: Spacing.xl,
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
        marginTop: 150,
        opacity: 0.6,
    },
    emptyText: {
        color: Colors.text,
        fontSize: 24,
        marginTop: Spacing.xl,
        fontWeight: 'bold',
        letterSpacing: 1,
    },
    emptySubText: {
        color: Colors.textSecondary,
        fontSize: FontSize.md,
        marginTop: Spacing.sm,
        textAlign: 'center',
    },
    switch: {
        width: 56,
        height: 32,
        borderRadius: 16,
        backgroundColor: 'rgba(255,255,255,0.1)',
        justifyContent: 'center',
        padding: 3,
    },
    switchActive: {
        backgroundColor: Colors.secondary, // Cyan accent for active
    },
    switchThumb: {
        width: 26,
        height: 26,
        borderRadius: 13,
        backgroundColor: '#FFF',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 3,
    },
    switchThumbActive: {
        alignSelf: 'flex-end',
    }
});
