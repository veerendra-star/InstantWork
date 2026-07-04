import React from 'react';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

export const navigationRef = createNavigationContainerRef();
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/colors';

import SplashScreen from '../screens/auth/SplashScreen';
import LoginScreen from '../screens/auth/LoginScreen';
import RegisterScreen from '../screens/auth/RegisterScreen';
import RoleScreen from '../screens/auth/RoleScreen';

// Owner Screens
import OwnerHomeScreen from '../screens/owner/OwnerHomeScreen';
import PostJobScreen from '../screens/owner/PostJobScreen';
import MapPickerScreen from '../screens/owner/MapPickerScreen';
import ManageJobsScreen from '../screens/owner/ManageJobsScreen';
import OwnerProfileScreen from '../screens/owner/OwnerProfileScreen';
import OwnerPaymentScreen from '../screens/owner/OwnerPaymentScreen';
import OwnerPaymentHistoryScreen from '../screens/owner/OwnerPaymentHistoryScreen';
import OwnerPublicProfileScreen from '../screens/owner/OwnerPublicProfileScreen';
import OwnerApplicantsScreen from '../screens/owner/OwnerApplicantsScreen';
import AcceptedWorkerScreen from '../screens/owner/AcceptedWorkerScreen';

// Worker Screens
import WorkerHomeScreen from '../screens/worker/WorkerHomeScreen';
import JobDetailScreen from '../screens/job/JobDetailScreen';
import WorkerProfileScreen from '../screens/worker/WorkerProfileScreen';
import WorkerPublicProfileScreen from '../screens/worker/WorkerPublicProfileScreen';
import WorkerChatScreen from '../screens/worker/WorkerChatScreen';
import WorkerEarningsScreen from '../screens/worker/WorkerEarningsScreen';
import WorkerPaymentScreen from '../screens/worker/WorkerPaymentScreen';
import KYCScreen from '../screens/worker/KYCScreen';

// Common Screens
import SOSScreen from '../screens/emergency/SOSScreen';
import NotificationsScreen from '../screens/notifications/NotificationsScreen';

import BottomTabNavigator from './BottomTabNavigator';

import BookingScreen from '../screens/booking/BookingScreen';
import ChatConversationScreen from '../screens/chat/ChatConversationScreen';

const Stack = createNativeStackNavigator();
const OwnerTab = createBottomTabNavigator();

const TabIcon = ({ icon, label, focused }) => (
  <View style={styles.tabItem}>
    <View style={[styles.tabIconWrap, focused && styles.tabIconWrapActive]}>
      <Ionicons name={icon} size={20} color={focused ? COLORS.primary : COLORS.textSecondary} />
    </View>
    <Text style={[styles.tabLabel, focused && styles.tabLabelActive]} numberOfLines={1}>
      {label}
    </Text>
  </View>
);

function OwnerTabNavigator() {
  return (
    <OwnerTab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: COLORS.card,
          borderTopColor: COLORS.border,
          borderTopWidth: 1,
          height: 68,
          paddingBottom: 8,
          paddingTop: 6,
          paddingHorizontal: 4,
        },
        tabBarShowLabel: false,
      }}
    >
      <OwnerTab.Screen
        name="OwnerHomeTab"
        component={OwnerHomeScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon icon="home" label="Home" focused={focused} />
          ),
        }}
      />
      <OwnerTab.Screen
        name="ApplicantsTab"
        component={OwnerApplicantsScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon icon="people" label="Apply" focused={focused} />
          ),
        }}
      />
      <OwnerTab.Screen
        name="PaymentTab"
        component={OwnerPaymentScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon icon="cash" label="Pay" focused={focused} />
          ),
        }}
      />
      <OwnerTab.Screen
        name="ProfileTab"
        component={OwnerProfileScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon icon="person" label="Profile" focused={focused} />
          ),
        }}
      />
    </OwnerTab.Navigator>
  );
}

export default function AppNavigator() {
  return (
    <NavigationContainer ref={navigationRef}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>

        {/* Auth */}
        <Stack.Screen name="Splash" component={SplashScreen} />
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Register" component={RegisterScreen} />
        <Stack.Screen name="Role" component={RoleScreen} />

        {/* Owner */}
        <Stack.Screen name="OwnerHome" component={OwnerTabNavigator} />
        <Stack.Screen name="PostJob" component={PostJobScreen} />
        <Stack.Screen name="MapPicker" component={MapPickerScreen} />
        <Stack.Screen name="OwnerPublicProfile" component={OwnerPublicProfileScreen} />
        <Stack.Screen name="AcceptedWorker" component={AcceptedWorkerScreen} />
        <Stack.Screen name="WorkerPublicProfile" component={WorkerPublicProfileScreen} />
        <Stack.Screen name="OwnerPaymentHistory" component={OwnerPaymentHistoryScreen} />
        <Stack.Screen name="OwnerChat" component={WorkerChatScreen} />

        {/* Worker */}
        <Stack.Screen name="WorkerHome" component={BottomTabNavigator} />
        <Stack.Screen name="JobDetail" component={JobDetailScreen} />
        <Stack.Screen name="WorkerProfile" component={WorkerProfileScreen} />
        <Stack.Screen name="WorkerChat" component={WorkerChatScreen} />
        <Stack.Screen name="WorkerEarnings" component={WorkerEarningsScreen} />
        <Stack.Screen name="WorkerPayment" component={WorkerPaymentScreen} />
        <Stack.Screen name="KYC" component={KYCScreen} />

        {/* Common */}
        <Stack.Screen name="SOS" component={SOSScreen} />
        <Stack.Screen name="Notifications" component={NotificationsScreen} />

        <Stack.Screen name="Booking" component={BookingScreen} />
        <Stack.Screen name="ChatConversation" component={ChatConversationScreen} />

      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    minWidth: 50,
  },
  tabIconWrap: {
    width: 38,
    height: 28,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabIconWrapActive: {
    backgroundColor: COLORS.primary + '28',
  },
  tabEmoji: {
    fontSize: 19,
  },
  tabLabel: {
    fontSize: 9,
    color: COLORS.textSecondary,
    fontWeight: '500',
    textAlign: 'center',
  },
  tabLabelActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
});
