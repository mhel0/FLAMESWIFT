// AdminDrawer.tsx - Admin Navigation Drawer
import React from 'react';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import Dashboard from '../tabs/Dashboard';
import Orders from '../tabs/Orders';
import Products from '../tabs/Products';
import AdminProfile from '../user/AdminProfile';
import ChatsList from '../tabs/ChatsList';
import ChatWithCustomer from '../tabs/ChatWithCustomer';

import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import Entypo from 'react-native-vector-icons/Entypo';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import FontAwesome5 from 'react-native-vector-icons/FontAwesome5';

import Logout from './Logout';

const Drawer = createDrawerNavigator();
const Stack = createNativeStackNavigator();

// 📊 Dashboard Stack
const DashboardStack = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Dashboard" component={Dashboard} />
    </Stack.Navigator>
  );
};

// 📦 Products Stack
const ProductsStack = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Products" component={Products} />
    </Stack.Navigator>
  );
};

// 📋 Orders Stack
const OrdersStack = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Orders" component={Orders} />
    </Stack.Navigator>
  );
};

// 👥 Admin Profile Stack
const AdminProfileStack = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="AdminProfile" component={AdminProfile} />
    </Stack.Navigator>
  );
};

// 💬 Customer Chats Stack
const CustomerChatsStack = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="ChatsList" component={ChatsList} />
      <Stack.Screen name="ChatWithCustomer" component={ChatWithCustomer} />
    </Stack.Navigator>
  );
};

const AdminDrawer = () => {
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
      {/* 📊 Dashboard */}
      <Drawer.Screen
        name="Dashboard"
        component={DashboardStack}
        options={{
          title: 'Dashboard',
          drawerIcon: ({ color, size }) => (
            <MaterialIcons name="dashboard" size={size} color={color} />
          ),
        }}
      />

      {/* 📦 Products Management */}
      <Drawer.Screen
        name="Products"
        component={ProductsStack}
        options={{
          title: 'Products',
          drawerIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="package-variant" size={size} color={color} />
          ),
        }}
      />

      {/* 📋 Orders Management */}
      <Drawer.Screen
        name="Orders"
        component={OrdersStack}
        options={{
          title: 'Orders',
          drawerIcon: ({ color, size }) => (
            <Entypo name="shopping-cart" size={size} color={color} />
          ),
        }}
      />

      {/* 👥 Customer Chats */}
      <Drawer.Screen
        name="CustomerChats"
        component={CustomerChatsStack}
        options={{
          title: 'Customer Support',
          drawerIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="chat" size={size} color={color} />
          ),
        }}
      />

      {/* 👤 Admin Profile */}
      <Drawer.Screen
        name="AdminProfile"
        component={AdminProfileStack}
        options={{
          title: 'Admin Profile',
          drawerIcon: ({ color, size }) => (
            <FontAwesome5 name="user-shield" size={size} color={color} />
          ),
        }}
      />
    </Drawer.Navigator>
  );
};

export default AdminDrawer;