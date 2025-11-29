import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { COLORS } from '../../src/constants/AppConfigs';

export default function TabLayout() {
  return (
    <Tabs screenOptions={{ 
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.gray,
        tabBarStyle: {
            height: 60,
            paddingBottom: 10,
            paddingTop: 10,
        },
        tabBarLabelStyle: {
            fontSize: 12,
            fontWeight: '500'
        }
    }}>
      {/* Tab 1: Tin nhắn (Trang chủ) */}
      <Tabs.Screen 
        name="index" 
        options={{ 
            title: 'Tin nhắn',
            tabBarIcon: ({ color, focused }) => (
                <Ionicons name={focused ? "chatbubble" : "chatbubble-outline"} size={24} color={color} />
            )
        }} 
      />

      {/* Tab 2: Danh bạ */}
      <Tabs.Screen 
        name="friends" 
        options={{ 
            title: 'Danh bạ',
            tabBarIcon: ({ color, focused }) => (
                <Ionicons name={focused ? "people" : "people-outline"} size={24} color={color} />
            )
        }} 
      />

      {/* Tab 3: Cá nhân */}
      <Tabs.Screen 
        name="profile" 
        options={{ 
            title: 'Cá nhân',
            tabBarIcon: ({ color, focused }) => (
                <Ionicons name={focused ? "person" : "person-outline"} size={24} color={color} />
            )
        }} 
      />
    </Tabs>
  );
}