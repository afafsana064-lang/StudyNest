import React, { useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { AuthProvider, useAuth } from './src/auth';
import { DataProvider } from './src/store';
import { setupNotifications } from './src/notifications';
import { C } from './src/theme';
import AuthScreen from './src/screens/AuthScreen';
import HomeScreen from './src/screens/HomeScreen';
import TimetableScreen from './src/screens/TimetableScreen';
import TasksScreen from './src/screens/TasksScreen';
import NotebookScreen from './src/screens/NotebookScreen';
import ProgressScreen from './src/screens/ProgressScreen';
import RemindersScreen from './src/screens/RemindersScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import NotebookDetailScreen from './src/screens/NotebookDetailScreen';
import NoteEditorScreen from './src/screens/NoteEditorScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
const theme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: C.bg, primary: C.primary } };

const ICONS = { Home: 'home', Timetable: 'calendar', Tasks: 'checkbox', Notebook: 'book', Progress: 'stats-chart' };

function Tabs() {
  const insets = useSafeAreaInsets();
  return (
    <Tab.Navigator screenOptions={({ route }) => ({
      headerShown: false,
      tabBarActiveTintColor: C.primary,
      tabBarInactiveTintColor: C.muted,
      tabBarLabelStyle: { fontWeight: '700', fontSize: 11 },
      tabBarStyle: { height: 62 + insets.bottom, paddingTop: 6, paddingBottom: insets.bottom + 6, borderTopColor: C.line, backgroundColor: '#fff' },
      tabBarIcon: ({ color, focused }) => <Ionicons name={focused ? ICONS[route.name] : ICONS[route.name] + '-outline'} size={23} color={color} />,
    })}>
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Timetable" component={TimetableScreen} />
      <Tab.Screen name="Tasks" component={TasksScreen} />
      <Tab.Screen name="Notebook" component={NotebookScreen} />
      <Tab.Screen name="Progress" component={ProgressScreen} />
    </Tab.Navigator>
  );
}

function Main() {
  const { user, loading } = useAuth();
  useEffect(() => { if (user) setupNotifications(); }, [user && user.id]);
  if (loading) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.navy }}><ActivityIndicator color="#fff" size="large" /></View>;
  if (!user) return <><StatusBar style="light" /><AuthScreen /></>;
  return (
    <DataProvider user={user} key={user.id}>
      <StatusBar style="dark" />
      <NavigationContainer theme={theme}>
        <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
          <Stack.Screen name="Tabs" component={Tabs} />
          <Stack.Screen name="NotebookDetail" component={NotebookDetailScreen} />
          <Stack.Screen name="NoteEditor" component={NoteEditorScreen} />
          <Stack.Screen name="Reminders" component={RemindersScreen} />
          <Stack.Screen name="Profile" component={ProfileScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </DataProvider>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      
      <AuthProvider><Main /></AuthProvider>
    </SafeAreaProvider>
  );
}
