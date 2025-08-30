// MainDrawer.tsx - Customer Navigation Drawer
import React from 'react';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import HomeScreen from '../user/HomeScreen';
import OrderHistory from '../user/OrderHistory';
import ChatRoom from '../user/ChatRoom';
import Profile from '../user/Profile';
import ShoppingCart from '../user/ShoppingCart';
import PaymentScreen from '../user/PaymentScreen';
import Receipt from '../user/Receipt';

import Entypo from 'react-native-vector-icons/Entypo';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Ionicons from 'react-native-vector-icons/Ionicons';

import Logout from './Logout';

const Drawer = createDrawerNavigator();
const Stack = createNativeStackNavigator();

// 🛒 Cart Stack - Shopping Cart + Payment + Receipt
const CartStack = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="ShoppingCart" component={ShoppingCart} />
      <Stack.Screen name="PaymentScreen" component={PaymentScreen} />
      <Stack.Screen name="Receipt" component={Receipt} />
    </Stack.Navigator>
  );
};

// 🏠 Home Stack - Home + Quick Actions
const HomeStack = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="HomeScreen" component={HomeScreen} />
    </Stack.Navigator>
  );
};

// 📋 Orders Stack - Order History + Order Details
const OrdersStack = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="OrderHistory" component={OrderHistory} />
    </Stack.Navigator>
  );
};

// 👤 Profile Stack - User Profile + Settings
const ProfileStack = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Profile" component={Profile} />
    </Stack.Navigator>
  );
};

// 💬 Chat Stack - Customer Support Chat
const ChatStack = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="ChatRoom" component={ChatRoom} />
    </Stack.Navigator>
  );
};

const MainDrawer = () => {
  return (
    <Drawer.Navigator
      drawerContent={(props) => <Logout {...props} />}
      screenOptions={{
        headerShown: false,
        drawerActiveTintColor: '#007AFF',
        drawerInactiveTintColor: '#666',
        drawerLabelStyle: {
          fontSize: 16,
          fontWeight: '500',
        },
        drawerItemStyle: {
          marginVertical: 2,
        },
      }}
    >
      {/* 🏠 Home */}
      <Drawer.Screen
        name="Home"
        component={HomeStack}
        options={{
          title: 'Home',
          drawerIcon: ({ color, size }) => (
            <Entypo name="home" size={size} color={color} />
          ),
        }}
      />

      {/* 🛒 Shopping Cart */}
      <Drawer.Screen
        name="Cart"
        component={CartStack}
        options={{
          title: 'Shopping Cart',
          drawerIcon: ({ color, size }) => (
            <Ionicons name="cart" size={size} color={color} />
          ),
        }}
      />

      {/* 📋 Order History */}
      <Drawer.Screen
        name="Orders"
        component={OrdersStack}
        options={{
          title: 'My Orders',
          drawerIcon: ({ color, size }) => (
            <Entypo name="list" size={size} color={color} />
          ),
        }}
      />

      {/* 👤 Profile */}
      <Drawer.Screen
        name="Profile"
        component={ProfileStack}
        options={{
          title: 'My Profile',
          drawerIcon: ({ color, size }) => (
            <FontAwesome name="user-circle" size={size} color={color} />
          ),
        }}
      />

      {/* 💬 Support Chat */}
      <Drawer.Screen
        name="Support"
        component={ChatStack}
        options={{
          title: 'Customer Support',
          drawerIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="chat" size={size} color={color} />
          ),
        }}
      />
    </Drawer.Navigator>
  );
};

export default MainDrawer;
