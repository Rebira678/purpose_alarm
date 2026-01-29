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
      await NotificationService.requestPermissions();
      await NotificationService.setupNotificationChannel();
      NotificationService.configure();
    }
    setup();

    // Listen for notification interaction (tap or full screen intent)
    const subscription = Notifications.addNotificationResponseReceivedListener(response => {
      const { alarmId } = response.notification.request.content.data;
      if (alarmId && navigationRef.current) {
        navigationRef.current.navigate('AlarmTrigger', { alarmId });
      }
    });

    return () => {
      subscription.remove();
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
