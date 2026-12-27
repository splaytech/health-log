import React, { useEffect } from 'react';
import { AppState } from 'react-native';
import { NavigationContainer, useNavigationContainerRef } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTheme, colors as themeColors } from '../context/ThemeContext';

import Dashboard from '../screens/Dashboard';
import Mindfulness from '../screens/Mindfulness';
import Activity from '../screens/Activity';
import HealthMetrics from '../screens/HealthMetrics';
import Settings from '../screens/Settings';
import Food from '../screens/Food';
import Water from '../screens/Water';
import About from '../screens/About';
import HealthSync from '../screens/HealthSync';
import health from '../../modules/health-connect';
import MetricHistory from '../screens/MetricHistory';
import { HISTORY_TITLES, type RootStackParamList } from './types';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator<RootStackParamList>();

function Tabs() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: themeColors.primary.main,
        tabBarInactiveTintColor: colors.textMuted,
        headerShown: true,
        headerStyle: {
          backgroundColor: colors.surface,
          elevation: 0,
          shadowOpacity: 0,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
        },
        headerTitleStyle: {
          fontWeight: '600',
          color: colors.text,
        },
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          paddingTop: 4,
          // The system navigation bar overlaps the app, so make room for it
          height: 62 + insets.bottom,
          paddingBottom: insets.bottom,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '500',
          marginBottom: 6,
        },
      }}
    >
      <Tab.Screen
        name="Home"
        component={Dashboard}
        options={{
          headerTitle: 'Dashboard',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="view-dashboard" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Activity"
        component={Activity}
        options={{
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="run" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Metrics"
        component={HealthMetrics}
        options={{
          headerTitle: 'Health Metrics',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="heart-pulse" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Mindfulness"
        component={Mindfulness}
        options={{
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="meditation" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Settings"
        component={Settings}
        options={{
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="cog" size={size} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const { navigationTheme, colors } = useTheme();
  const navigation = useNavigationContainerRef<RootStackParamList>();

  // Health Connect's privacy policy link opens the app. Show the policy then.
  const showPrivacyIfAsked = () => {
    if (navigation.isReady() && health.takePrivacyRequest()) navigation.navigate('About');
  };
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') showPrivacyIfAsked();
    });
    return () => subscription.remove();
  }, []);

  return (
    <NavigationContainer ref={navigation} theme={navigationTheme} onReady={showPrivacyIfAsked}>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: colors.surface },
          headerTitleStyle: { fontWeight: '600', color: colors.text },
          headerTintColor: colors.text,
        }}
      >
        <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
        <Stack.Screen name="Food" component={Food} options={{ title: 'Food Log' }} />
        <Stack.Screen name="Water" component={Water} options={{ title: 'Water Intake' }} />
        <Stack.Screen name="About" component={About} options={{ title: 'Privacy & Safety' }} />
        <Stack.Screen
          name="HealthSync"
          component={HealthSync}
          options={{ title: 'Health Connect' }}
        />
        <Stack.Screen
          name="History"
          component={MetricHistory}
          options={({ route }) => ({ title: `${HISTORY_TITLES[route.params.metric]} History` })}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
