import React, { useEffect, useRef } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import * as Notifications from 'expo-notifications';
import { LogBox } from 'react-native';

import { Colors } from './src/constants/Theme';
import { NotificationService } from './src/services/NotificationService';
import HomeScreen from './src/screens/HomeScreen';
import AddEditAlarmScreen from './src/screens/AddEditAlarmScreen';
import AlarmTriggerScreen from './src/screens/AlarmTriggerScreen';

// Ignore some non-critical warnings
LogBox.ignoreLogs(['new NativeEventEmitter']);

export type RootStackParamList = {
  Home: undefined;
  AddEditAlarm: { alarmId?: string };
  AlarmTrigger: { alarmId: string };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  const navigationRef = useRef<any>(null);

  useEffect(() => {
    async function setup() {
      const granted = await NotificationService.requestPermissions();
      if (!granted) {
        // Log to console instead of Alert to avoid blocking startup, 
        // but it's important for the user to know. 
        // For a real app, we'd show a custom UI here.
        console.warn('Notification permissions not granted. Alarms may not ring in background.');
      }
      await NotificationService.setupNotificationChannel();
      NotificationService.configure();
    }
    setup();

    // Listen for when notification is received (alarm time reached) - auto-trigger alarm
    const receivedSubscription = Notifications.addNotificationReceivedListener(notification => {
      const { alarmId } = notification.request.content.data as { alarmId?: string };
      if (alarmId && navigationRef.current) {
        navigationRef.current.navigate('AlarmTrigger', { alarmId });
      }
    });

    // Listen for notification interaction (tap or full screen intent)
    const responseSubscription = Notifications.addNotificationResponseReceivedListener(response => {
      const { alarmId } = response.notification.request.content.data as { alarmId?: string };
      if (alarmId && navigationRef.current) {
        navigationRef.current.navigate('AlarmTrigger', { alarmId });
      }
    });

    return () => {
      receivedSubscription.remove();
      responseSubscription.remove();
    };
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <NavigationContainer ref={navigationRef}>
        <Stack.Navigator
          screenOptions={{
            headerStyle: { backgroundColor: Colors.background },
            headerTintColor: Colors.text,
            contentStyle: { backgroundColor: Colors.background },
            headerTitleStyle: { fontWeight: 'bold' },
            headerShadowVisible: false,
            headerTransparent: true,
          }}
        >
          <Stack.Screen name="Home" component={HomeScreen} options={{ title: 'Purpose Alarm' }} />
          <Stack.Screen
            name="AddEditAlarm"
            component={AddEditAlarmScreen}
            options={{ title: 'Set Alarm' }}
          />
          <Stack.Screen
            name="AlarmTrigger"
            component={AlarmTriggerScreen}
            options={{
              headerShown: false,
              gestureEnabled: false,
            }}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
