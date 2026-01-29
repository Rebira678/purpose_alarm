import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Colors } from '../constants/Theme';

// Import Screens (Placeholders for now)
import HomeScreen from '../screens/HomeScreen';
import AddEditAlarmScreen from '../screens/AddEditAlarmScreen';
import AlarmTriggerScreen from '../screens/AlarmTriggerScreen';

export type RootStackParamList = {
    Home: undefined;
    AddEditAlarm: { alarmId?: string };
    AlarmTrigger: { alarmId: string };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function AppNavigator() {
    return (
        <NavigationContainer>
            <Stack.Navigator
                screenOptions={{
                    headerStyle: { backgroundColor: Colors.background },
                    headerTintColor: Colors.text,
                    contentStyle: { backgroundColor: Colors.background },
                    headerTitleStyle: { fontWeight: 'bold' },
                }}
            >
                <Stack.Screen name="Home" component={HomeScreen} options={{ title: 'Purpose Alarm' }} />
                <Stack.Screen
                    name="AddEditAlarm"
                    component={AddEditAlarmScreen}
                    options={{ title: 'Set Alarm' }} // Dynamic title handled in screen?
                />
                <Stack.Screen
                    name="AlarmTrigger"
                    component={AlarmTriggerScreen}
                    options={{
                        headerShown: false,
                        gestureEnabled: false, // Prevent swiping back
                    }}
                />
            </Stack.Navigator>
        </NavigationContainer>
    );
}
