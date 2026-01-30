import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, BackHandler, Alert, Animated } from 'react-native';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import { RootStackParamList } from '../navigation/AppNavigator';
import { AudioService } from '../services/AudioService';
import { AlarmService } from '../services/AlarmService';
import { StorageService } from '../services/StorageService';
import { Alarm } from '../models/Alarm';
import { Colors, Spacing, FontSize } from '../constants/Theme';
import { TriangleAlert as AlertCircle } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';

type TriggerRouteProp = RouteProp<RootStackParamList, 'AlarmTrigger'>;

const MATH_QUESTIONS_COUNT = 3;

interface MathQuestion {
    text: string;
    answer: number;
}

export default function AlarmTriggerScreen() {
    const route = useRoute<TriggerRouteProp>();
    const navigation = useNavigation();
    const { alarmId } = route.params;

    const [alarm, setAlarm] = useState<Alarm | null>(null);
    const [questions, setQuestions] = useState<MathQuestion[]>([]);
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [answerInput, setAnswerInput] = useState('');
    const [solvedCount, setSolvedCount] = useState(0);
    const [scale] = useState(new Animated.Value(1));

    // Generate Questions
    const generateQuestions = () => {
        const qs: MathQuestion[] = [];
        for (let i = 0; i < MATH_QUESTIONS_COUNT; i++) {
            // Medium to Hard difficulty
            const op = Math.random() > 0.5 ? '*' : '+';
            let a, b, ans;

            if (op === '*') {
                a = Math.floor(Math.random() * 15) + 5;
                b = Math.floor(Math.random() * 15) + 5;
                ans = a * b;
            } else {
                a = Math.floor(Math.random() * 200) + 50;
                b = Math.floor(Math.random() * 200) + 50;
                ans = a + b;
            }
            qs.push({ text: `${a} ${op} ${b}`, answer: ans });
        }
        setQuestions(qs);
    };

    useEffect(() => {
        const backHandler = BackHandler.addEventListener('hardwareBackPress', () => true);
        return () => backHandler.remove();
    }, []);

    useEffect(() => {
        const load = async () => {
            const alarms = await StorageService.getAlarms();
            const found = alarms.find((a) => a.id === alarmId);
            if (found) {
                setAlarm(found);
                // Play alarm with the custom sound URI if present
                await AudioService.playAlarm(found);
            } else {
                // Fallback
                await AudioService.playAlarm();
            }
            generateQuestions();
        };
        load();

        // Heartbeat animation
        Animated.loop(
            Animated.sequence([
                Animated.timing(scale, { toValue: 1.1, duration: 500, useNativeDriver: true }),
                Animated.timing(scale, { toValue: 1.0, duration: 500, useNativeDriver: true }),
            ])
        ).start();

        return () => {
            // We don't stop here because navigate away stops it via handleDismiss/Snooze logic 
            // but strictly speaking, we should ensure it stops if unmounted unexpectedly.
            // However, handleDismiss usually calls stop.
            AudioService.stopAlarm();
        };
    }, [alarmId]);

    const handleCreateHistory = async (stopped: boolean) => {
        await StorageService.saveHistory({
            alarmId,
            timestamp: new Date().toISOString(),
            action: stopped ? 'STOPPED' : 'SNOOZED',
            purpose: alarm?.purpose
        });
    };

    const handleSnooze = async () => {
        if (alarm && alarm.snoozesLeft > 0) {
            await AudioService.stopAlarm();
            await AlarmService.snoozeAlarm(alarm);
            await handleCreateHistory(false);
            navigation.goBack();
        }
    };

    const handleSubmitAnswer = async () => {
        const currentQ = questions[currentQuestionIndex];
        if (parseInt(answerInput) === currentQ.answer) {
            // Correct
            const newSolved = solvedCount + 1;
            setSolvedCount(newSolved);
            setAnswerInput('');

            if (newSolved >= MATH_QUESTIONS_COUNT) {
                // All done
                await AudioService.stopAlarm();
                if (alarm) {
                    await AlarmService.resetSnoozes(alarm);
                    handleCreateHistory(true);
                }
                navigation.goBack();
            } else {
                setCurrentQuestionIndex(currentQuestionIndex + 1);
            }
        } else {
            Alert.alert('Incorrect', 'Try again! Wake up!');
            setAnswerInput('');
        }
    };

    if (!alarm) return <View style={styles.loadingContainer}><Text style={{ color: '#FFF' }}>Loading...</Text></View>;

    return (
        <LinearGradient
            colors={[Colors.background, Colors.error]}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1.5 }} // Stronger gradient at bottom
            style={styles.container}
        >
            <View style={styles.purposeContainer}>
                <Text style={styles.purposeLabel}>YOUR PURPOSE FOR TODAY:</Text>
                <Text style={styles.purposeText}>{alarm.purpose.toUpperCase()}</Text>
            </View>

            <View style={styles.header}>
                <Animated.View style={{ transform: [{ scale }] }}>
                    <AlertCircle size={60} color="#FFF" />
                </Animated.View>
                <Text style={styles.title}>IT IS TIME TO WAKE UP</Text>
            </View>

            <View style={styles.card}>
                <Text style={styles.challengeTitle}>
                    Solve to Dismiss ({solvedCount}/{MATH_QUESTIONS_COUNT})
                </Text>
                <Text style={styles.questionText}>
                    {questions[currentQuestionIndex]?.text} = ?
                </Text>
                <TextInput
                    style={styles.input}
                    keyboardType="numeric"
                    value={answerInput}
                    onChangeText={setAnswerInput}
                    placeholder="Answer"
                    placeholderTextColor={Colors.textSecondary}
                    autoFocus
                />
                <TouchableOpacity style={styles.submitButton} onPress={handleSubmitAnswer}>
                    <Text style={styles.submitText}>Submit Answer</Text>
                </TouchableOpacity>
            </View>

            {alarm.snoozesLeft > 0 && (
                <TouchableOpacity style={styles.snoozeButton} onPress={handleSnooze}>
                    <Text style={styles.snoozeText}>
                        Snooze (5m) - {alarm.snoozesLeft} left
                    </Text>
                </TouchableOpacity>
            )}
        </LinearGradient>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: Spacing.xl,
        justifyContent: 'center',
    },
    loadingContainer: {
        flex: 1,
        backgroundColor: Colors.background,
        justifyContent: 'center',
        alignItems: 'center',
    },
    header: {
        alignItems: 'center',
        marginBottom: Spacing.xl,
    },
    title: {
        color: '#FFF',
        fontSize: FontSize.xxl,
        fontWeight: '900',
        marginTop: Spacing.md,
        letterSpacing: 4,
    },
    purposeContainer: {
        alignItems: 'center',
        marginBottom: Spacing.xl,
        marginTop: Spacing.xl,
    },
    purposeLabel: {
        color: 'rgba(255,255,255,0.7)',
        fontSize: FontSize.xs,
        fontWeight: 'bold',
        marginBottom: Spacing.xs,
        letterSpacing: 2,
    },
    purposeText: {
        color: '#FFF',
        fontSize: 42,
        fontWeight: '900',
        textAlign: 'center',
        textShadowColor: 'rgba(0,0,0,0.5)',
        textShadowOffset: { width: 0, height: 2 },
        textShadowRadius: 10,
        paddingHorizontal: Spacing.md,
    },
    card: {
        backgroundColor: Colors.surface,
        padding: Spacing.lg,
        borderRadius: 20,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.3,
        shadowRadius: 20,
        elevation: 10,
    },
    challengeTitle: {
        color: Colors.textSecondary,
        fontSize: FontSize.md,
        marginBottom: Spacing.md,
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    questionText: {
        color: Colors.primary, // Using primary purple to contrast with the dark surface
        fontSize: 48,
        fontWeight: 'bold',
        marginBottom: Spacing.lg,
    },
    input: {
        backgroundColor: Colors.background,
        width: '100%',
        padding: Spacing.md,
        color: '#FFF',
        fontSize: FontSize.xl,
        borderRadius: 12,
        textAlign: 'center',
        marginBottom: Spacing.lg,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    submitButton: {
        backgroundColor: Colors.primary,
        paddingVertical: Spacing.md,
        paddingHorizontal: Spacing.xl,
        borderRadius: 12,
        width: '100%',
        alignItems: 'center',
    },
    submitText: {
        color: '#FFF',
        fontSize: FontSize.lg,
        fontWeight: 'bold',
    },
    snoozeButton: {
        alignItems: 'center',
        padding: Spacing.md,
        marginTop: Spacing.xl,
    },
    snoozeText: {
        color: '#FFF',
        fontSize: FontSize.md,
        opacity: 0.8,
    },
});
