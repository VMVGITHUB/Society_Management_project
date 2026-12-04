import React, { useEffect } from 'react';
import { StatusBar, View, ActivityIndicator, Text } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useAuthStore } from './src/store/authStore';
import { Colors, roleColor } from './src/components/UI';
import { BASE_URL } from './src/api/client';

// ── Screens ────────────────────────────────────────────────────────────────────
import LoginScreen from './src/screens/auth/LoginScreen';
import AdminDashboard from './src/screens/admin/AdminDashboard';
import FlatsScreen from './src/screens/admin/FlatsScreen';
import MaintenanceScreen from './src/screens/admin/MaintenanceScreen';
import VisitorsScreen from './src/screens/admin/VisitorsScreen';
import FeedbackScreen from './src/screens/admin/FeedbackScreen';
import AnnouncementsScreen from './src/screens/admin/AnnouncementsScreen';
import BankScreen from './src/screens/admin/BankScreen';
import GuardsScreen from './src/screens/admin/GuardsScreen';
import OwnerHome from './src/screens/owner/OwnerHome';
import PaymentScreen from './src/screens/owner/PaymentScreen';
import { GuardDashboard, LogVisitorScreen } from './src/screens/guard/GuardScreens';
import SuperAdminDashboard from './src/screens/admin/SuperAdminDashboard';
import ProfileScreen from './src/screens/ProfileScreen';

const RootStack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
const AdminStack = createNativeStackNavigator();
const ResidentStack = createNativeStackNavigator();
const GuardStack = createNativeStackNavigator();
const SAStack = createNativeStackNavigator();

// Tab icon component using text (no icon library needed for Expo Go)
function TabIcon({ emoji, focused, color }: { emoji: string; focused: boolean; color: string }) {
  return (
    <View style={{ alignItems: 'center' }}>
      <Text style={{ fontSize: 18, opacity: focused ? 1 : 0.6 }}>{emoji}</Text>
    </View>
  );
}

// ── SUPER_ADMIN Navigator ──────────────────────────────────────────────────────
function SuperAdminNavigator() {
  const accent = '#880E4F';
  return (
    <SAStack.Navigator screenOptions={{ headerTintColor: accent, headerBackTitle: '' }}>
      <SAStack.Screen name="SATabs" options={{ headerShown: false }}>
        {() => (
          <Tab.Navigator screenOptions={({ route }) => ({
            headerShown: false,
            tabBarActiveTintColor: accent,
            tabBarInactiveTintColor: Colors.text3,
            tabBarLabelStyle: { fontSize: 10, fontWeight: '600' },
            tabBarIcon: ({ focused, color }) => {
              const icons: Record<string, string> = {
                SAHome: '🌐', SAFlats: '🏠', SAVisitors: '👤', SAProfile: '👤',
              };
              return <TabIcon emoji={icons[route.name] ?? '◉'} focused={focused} color={color} />;
            },
          })}>
            <Tab.Screen name="SAHome" component={SuperAdminDashboard} options={{ title: 'Platform' }} />
            <Tab.Screen name="SAFlats" component={FlatsScreen} options={{ title: 'Flats' }} />
            <Tab.Screen name="SAVisitors" component={VisitorsScreen} options={{ title: 'Visitors' }} />
            <Tab.Screen name="SAProfile" component={ProfileScreen} options={{ title: 'Profile' }} />
          </Tab.Navigator>
        )}
      </SAStack.Screen>
      <SAStack.Screen name="Feedback" component={FeedbackScreen} options={{ title: 'Feedback' }} />
      <SAStack.Screen name="Announcements" component={AnnouncementsScreen} options={{ title: 'Announcements' }} />
      <SAStack.Screen name="Guards" component={GuardsScreen} options={{ title: 'Guards' }} />
      <SAStack.Screen name="Bank" component={BankScreen} options={{ title: 'Bank Account' }} />
      <SAStack.Screen name="Maintenance" component={MaintenanceScreen} options={{ title: 'Maintenance' }} />
    </SAStack.Navigator>
  );
}

// ── SOCIETY_ADMIN Navigator ────────────────────────────────────────────────────
function AdminNavigator() {
  const accent = Colors.admin;
  return (
    <AdminStack.Navigator screenOptions={{ headerTintColor: accent, headerBackTitle: '' }}>
      <AdminStack.Screen name="AdminTabs" options={{ headerShown: false }}>
        {() => (
          <Tab.Navigator screenOptions={({ route }) => ({
            headerShown: false,
            tabBarActiveTintColor: accent,
            tabBarInactiveTintColor: Colors.text3,
            tabBarLabelStyle: { fontSize: 10, fontWeight: '600' },
            tabBarIcon: ({ focused, color }) => {
              const icons: Record<string, string> = {
                Dashboard: '⊞', Flats: '🏠', Maintenance: '📋', Visitors: '👤', Profile: '👤',
              };
              return <TabIcon emoji={icons[route.name] ?? '◉'} focused={focused} color={color} />;
            },
          })}>
            <Tab.Screen name="Dashboard" component={AdminDashboard} options={{ title: 'Dashboard' }} />
            <Tab.Screen name="Flats" component={FlatsScreen} options={{ title: 'Flats' }} />
            <Tab.Screen name="Maintenance" component={MaintenanceScreen} options={{ title: 'Bills' }} />
            <Tab.Screen name="Visitors" component={VisitorsScreen} options={{ title: 'Visitors' }} />
            <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: 'Profile' }} />
          </Tab.Navigator>
        )}
      </AdminStack.Screen>
      <AdminStack.Screen name="Feedback" component={FeedbackScreen} options={{ title: 'Feedback & Complaints' }} />
      <AdminStack.Screen name="Announcements" component={AnnouncementsScreen} options={{ title: 'Announcements' }} />
      <AdminStack.Screen name="Bank" component={BankScreen} options={{ title: 'Bank Account' }} />
      <AdminStack.Screen name="Guards" component={GuardsScreen} options={{ title: 'Guard Roster' }} />
    </AdminStack.Navigator>
  );
}

// ── OWNER / TENANT Navigator ───────────────────────────────────────────────────
function ResidentNavigator({ role }: { role: string }) {
  const accent = roleColor(role);
  return (
    <ResidentStack.Navigator screenOptions={{ headerTintColor: accent, headerBackTitle: '' }}>
      <ResidentStack.Screen name="ResidentTabs" options={{ headerShown: false }}>
        {() => (
          <Tab.Navigator screenOptions={({ route }) => ({
            headerShown: false,
            tabBarActiveTintColor: accent,
            tabBarInactiveTintColor: Colors.text3,
            tabBarLabelStyle: { fontSize: 10, fontWeight: '600' },
            tabBarIcon: ({ focused, color }) => {
              const icons: Record<string, string> = {
                Home: '🏠', Payment: '💳', Visitors: '👤', Feedback: '💬', Profile: '👤',
              };
              return <TabIcon emoji={icons[route.name] ?? '◉'} focused={focused} color={color} />;
            },
          })}>
            <Tab.Screen name="Home" component={OwnerHome} options={{ title: 'My Flat' }} />
            <Tab.Screen name="Payment" component={PaymentScreen} options={{ title: 'Pay' }} />
            <Tab.Screen name="Visitors" component={VisitorsScreen} options={{ title: 'Visitors' }} />
            <Tab.Screen name="Feedback" component={FeedbackScreen} options={{ title: 'Complaints' }} />
            <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: 'Profile' }} />
          </Tab.Navigator>
        )}
      </ResidentStack.Screen>
      <ResidentStack.Screen name="Announcements" component={AnnouncementsScreen} options={{ title: 'Notices' }} />
    </ResidentStack.Navigator>
  );
}

// ── GUARD Navigator ────────────────────────────────────────────────────────────
function GuardNavigator() {
  const accent = Colors.guard;
  return (
    <GuardStack.Navigator screenOptions={{ headerTintColor: accent, headerBackTitle: '' }}>
      <GuardStack.Screen name="GuardTabs" options={{ headerShown: false }}>
        {() => (
          <Tab.Navigator screenOptions={({ route }) => ({
            headerShown: false,
            tabBarActiveTintColor: accent,
            tabBarInactiveTintColor: Colors.text3,
            tabBarLabelStyle: { fontSize: 10, fontWeight: '600' },
            tabBarIcon: ({ focused, color }) => {
              const icons: Record<string, string> = {
                GuardDash: '🛡', GuardVisitors: '👤', LogVisitor: '➕', Profile: '👤',
              };
              return <TabIcon emoji={icons[route.name] ?? '◉'} focused={focused} color={color} />;
            },
          })}>
            <Tab.Screen name="GuardDash" component={GuardDashboard} options={{ title: 'Dashboard' }} />
            <Tab.Screen name="GuardVisitors" component={VisitorsScreen} options={{ title: 'Visitors' }} />
            <Tab.Screen name="LogVisitor" component={LogVisitorScreen} options={{ title: 'Log Entry' }} />
            <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: 'Profile' }} />
          </Tab.Navigator>
        )}
      </GuardStack.Screen>
    </GuardStack.Navigator>
  );
}

// ── Root ───────────────────────────────────────────────────────────────────────
export default function App() {
  const { init, isLoading, isAuthenticated, user } = useAuthStore();

  useEffect(() => { init(); }, []);

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#1a237e' }}>
        <ActivityIndicator size="large" color="#fff" />
        <Text style={{ color: 'rgba(255,255,255,0.7)', marginTop: 16, fontSize: 13 }}>
          Connecting to {BASE_URL}…
        </Text>
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.white} />
      <NavigationContainer>
        <RootStack.Navigator screenOptions={{ headerShown: false }}>
          {!isAuthenticated ? (
            <RootStack.Screen name="Login" component={LoginScreen} />
          ) : user?.role === 'SUPER_ADMIN' ? (
            <RootStack.Screen name="SuperAdmin" component={SuperAdminNavigator} />
          ) : user?.role === 'SOCIETY_ADMIN' ? (
            <RootStack.Screen name="Admin" component={AdminNavigator} />
          ) : user?.role === 'GUARD' ? (
            <RootStack.Screen name="Guard" component={GuardNavigator} />
          ) : (
            <RootStack.Screen name="Resident">
              {() => <ResidentNavigator role={user?.role ?? 'OWNER'} />}
            </RootStack.Screen>
          )}
        </RootStack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
