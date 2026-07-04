import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/colors';

import WorkerHomeScreen from '../screens/worker/WorkerHomeScreen';
import NearbyJobsScreen from '../screens/home/NearbyJobsScreen';
import WorkerHistoryScreen from '../screens/worker/WorkerHistoryScreen';
import WorkerEarningsScreen from '../screens/worker/WorkerEarningsScreen';
import WorkerProfileScreen from '../screens/worker/WorkerProfileScreen';

const Tab = createBottomTabNavigator();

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

export default function BottomTabNavigator() {
  return (
    <Tab.Navigator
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
      <Tab.Screen
        name="HomeTab"
        component={WorkerHomeScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon icon="home" label="Home" focused={focused} />
          ),
        }}
      />
      <Tab.Screen
        name="ApplyTab"
        component={WorkerHistoryScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon icon="checkmark-done-circle" label="Apply" focused={focused} />
          ),
        }}
      />
      <Tab.Screen
        name="EarningsTab"
        component={WorkerEarningsScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon icon="cash" label="Earnings" focused={focused} />
          ),
        }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={WorkerProfileScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon icon="person" label="Profile" focused={focused} />
          ),
        }}
      />
    </Tab.Navigator>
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