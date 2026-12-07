import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useCart } from '../context/CartContext';

import HomeBrowseScreen from '../screens/HomeBrowseScreen';
import SellProductScreen from '../screens/SellProductScreen';
import CartCheckoutScreen from '../screens/CartCheckoutScreen';
import OrdersExchangesScreen from '../screens/OrdersExchangesScreen';
import ProfileScreen from '../screens/ProfileScreen';
import ProductDetailScreen from '../screens/ProductDetailScreen';
import ChatScreen from '../screens/ChatScreen';
import AuthScreen from '../screens/AuthScreen';
import AdminDashboardScreen from '../screens/AdminDashboardScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function MainTabs() {
  const { cartItems } = useCart();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarActiveTintColor: '#1B4332',
        tabBarInactiveTintColor: '#6B7280',
        headerStyle: { backgroundColor: '#1B4332' },
        headerTintColor: '#fff',
        tabBarIcon: ({ color, size }) => {
          const icons: Record<string, keyof typeof Ionicons.glyphMap> = {
            Browse: 'shirt-outline',
            Sell: 'add-circle-outline',
            Cart: 'cart-outline',
            Activity: 'swap-horizontal-outline',
            Profile: 'person-outline',
          };
          return <Ionicons name={icons[route.name] || 'ellipse'} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Browse" component={HomeBrowseScreen} options={{ title: 'ReWear' }} />
      <Tab.Screen name="Sell" component={SellProductScreen} options={{ title: 'Sell Item' }} />
      <Tab.Screen
        name="Cart"
        component={CartCheckoutScreen}
        options={{
          title: 'Cart',
          tabBarBadge: cartItems.length > 0 ? cartItems.length : undefined,
        }}
      />
      <Tab.Screen name="Activity" component={OrdersExchangesScreen} options={{ title: 'Activity' }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: 'Profile' }} />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: '#1B4332' },
          headerTintColor: '#fff',
        }}
      >
        <Stack.Screen name="Main" component={MainTabs} options={{ headerShown: false }} />
        <Stack.Screen name="ProductDetail" component={ProductDetailScreen} options={{ title: 'Item Details' }} />
        <Stack.Screen name="Chat" component={ChatScreen} options={{ title: 'Negotiation Chat' }} />
        <Stack.Screen name="Auth" component={AuthScreen} options={{ title: 'Account' }} />
        <Stack.Screen
          name="AdminDashboard"
          component={AdminDashboardScreen}
          options={{ title: 'Admin Dashboard' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
