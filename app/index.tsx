import AppLoading from 'expo-app-loading';
import { useFonts } from "expo-font";
import { useRouter } from 'expo-router';
import React from 'react';
import { ActivityIndicator, Image, ImageBackground, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useAuth } from '../src/contexts/AuthContext';

function Index(){
  const [fontsLoaded] = useFonts({
    'Poppins-Bold': require('./../assets/fonts/Poppins-Bold.ttf')
  });

  const { isAuthenticated, user, isLoading } = useAuth();
  const router = useRouter();

  // Early return if fonts are not loaded
  if (!fontsLoaded) {
    return <AppLoading />;
  }

  // Show loading while checking authentication
  if (isLoading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#4189C8" />
      </View>
    );
  }

  const handleContinue = () => {
    if (isAuthenticated && user) {
      // Redirect based on user role
      if (user.role === 'admin') {
        router.push('./tabs/BottomTab');
      } else {
        router.push('./Components/MainDrawer');
      }
    } else {
      // Not authenticated, go to auth screen
      router.push('./screen/AuthScreen');
    }
  };

  return (
    <TouchableOpacity style={styles.container} onPress={handleContinue} activeOpacity={1}>
      <ImageBackground source={require("./solane.png")} resizeMode="contain" style={styles.background}>
      </ImageBackground>
      <Image source={require("./image 2.png")} style={styles.logo} />
      <Text style={styles.mainText}>Culing's LPG Outlet</Text>
      <View style={styles.textContainer}>
        <Text style={styles.touchableText}>
          {isAuthenticated ? 'Continue to App' : 'Click to Continue'}
        </Text>
      </View>
    </TouchableOpacity>
  );
}


export default Index;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  textStyle: {
    color: "#ffffff",
    backgroundColor: "#00000099",
    padding: 16
  },
  logo: {
    width: 40,
    height: 60,
    position: 'absolute',
    top: 180
  },
  background: {
    width: 180.25,
    height: 362.41,
    position: 'absolute',
    top: 205,
  },
  mainText: {
    fontWeight: 'bold',
    color: '#4189C8',
    fontSize: 33,
    fontFamily: 'Poppins-Bold',
    textAlign: 'center',
    marginBottom: 20,
  },
  textContainer: {
    position: 'absolute',
    bottom: 100,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  touchableText: {
    color: '#4189C8',
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    padding: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 10,
    minWidth: 200,
  }
});
