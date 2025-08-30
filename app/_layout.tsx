import { Stack } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { CartProvider } from "../src/components/CartContent";
import { AuthProvider } from "../src/contexts/AuthContext";

export default function RootLayout() {
  return (
    <AuthProvider>
      <CartProvider>
          <SafeAreaProvider>
            <Stack>
              <Stack.Screen name="index" options={{ headerShown: false }} />
              <Stack.Screen name="screen/AuthScreen" options={{ headerShown: false }} />
              <Stack.Screen name="tabs/BottomTab" options={{ headerShown: false }} />
              <Stack.Screen name="Components/MainDrawer" options={{ headerShown: false }} />
              <Stack.Screen name="user/HomeScreen" options={{ headerShown: false }} />
              <Stack.Screen name="user/ShoppingCart" options={{ headerShown: false }} />
              <Stack.Screen name="user/PaymentScreen" options={{ headerShown: false }} />
              <Stack.Screen name="user/Receipt" options={{ headerShown: false }} />
              <Stack.Screen name="tabs/ChatsList" options={{ headerTitle: "", headerShown: true }} />
              <Stack.Screen name="tabs/ChatWithCustomer" options={{ headerTitle: "",  headerShown: true }} />
              <Stack.Screen name="Components/AdminLocationTracker" options={{ headerTitle: "Customer Location Tracker", headerShown: true }} />
            </Stack>
          </SafeAreaProvider>
        </CartProvider>
    </AuthProvider>
  );
}
