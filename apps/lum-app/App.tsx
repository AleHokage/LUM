import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { I18nextProvider } from 'react-i18next';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import i18n from './src/i18n';
import HomeScreen from './src/screens/HomeScreen';
import RecordScreen from './src/screens/RecordScreen';
import TasksScreen from './src/screens/TasksScreen';
import ExportScreen from './src/screens/ExportScreen';

const Stack = createStackNavigator();

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <I18nextProvider i18n={i18n}>
          <NavigationContainer>
            <StatusBar style="light" backgroundColor="#172026" />
            <Stack.Navigator
              initialRouteName="Home"
              screenOptions={{
                headerStyle: {
                  backgroundColor: '#172026',
                },
                headerTintColor: '#FFD700',
                headerTitleStyle: {
                  fontWeight: 'bold',
                },
              }}
            >
              <Stack.Screen 
                name="Home" 
                component={HomeScreen}
                options={{ title: 'LUM Copilot IA' }}
              />
              <Stack.Screen 
                name="Record" 
                component={RecordScreen}
                options={{ title: 'Grabar Audio' }}
              />
              <Stack.Screen 
                name="Tasks" 
                component={TasksScreen}
                options={{ title: 'Tareas Detectadas' }}
              />
              <Stack.Screen 
                name="Export" 
                component={ExportScreen}
                options={{ title: 'Exportar' }}
              />
            </Stack.Navigator>
          </NavigationContainer>
        </I18nextProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
