import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  StyleSheet,
  View,
  Alert,
  ScrollView,
  Image,
  Modal,
  Dimensions,
  TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Formik } from 'formik';
import * as Yup from 'yup';
import * as Location from 'expo-location';
import MapView, { Marker, PROVIDER_DEFAULT, UrlTile } from 'react-native-maps';
import { supabase } from '../../supabaseClient';
import { authService } from '../../src/services/authService';
import {
  TextInput,
  Button,
  Text,
  Card,
  HelperText,
  SegmentedButtons,
  ActivityIndicator,
  ProgressBar,
} from 'react-native-paper';

// Validation schemas
const loginValidationSchema = Yup.object().shape({
  email: Yup.string()
    .required('Email or username is required')
    .test(
      'is-valid-email-or-username',
      'Invalid email format',
      function (value) {
        if (!value) return false;
        const looksLikeEmail = value.includes('@');
        if (!looksLikeEmail) return true; // treat as username
        return Yup.string().email().isValidSync(value); // validate email
      }
    ),
  password: Yup.string().required('Password is required').min(4),
});

const signupStep1Schema = Yup.object().shape({
  phoneNumber: Yup.string()
    .required('Phone number is required')
    .matches(/^[0-9]{10}$/, 'Phone number must be 10 digits'),
  email: Yup.string()
    .required('Email is required')
    .email('Invalid email format'),
});

const signupStep2Schema = Yup.object().shape({
  firstName: Yup.string().required('First name is required'),
  lastName: Yup.string().required('Last name is required'),
  address: Yup.string().required('Address is required'),
});

const signupStep3Schema = Yup.object().shape({
  password: Yup.string()
    .required('Password is required')
    .min(6, 'At least 6 characters'),
  confirmPassword: Yup.string()
    .oneOf([Yup.ref('password')], 'Passwords must match')
    .required('Confirm your password'),
});

const AuthScreen: React.FC = () => {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  // Auth mode state
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');

  // Signup state
  const [signupStep, setSignupStep] = useState(1);
  const [signupData, setSignupData] = useState({
    phoneNumber: '',
    email: '',
    firstName: '',
    lastName: '',
    address: '',
    latitude: null as number | null,
    longitude: null as number | null,
  });

  // UI state
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [location, setLocation] = useState<any>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [isLocationLoading, setIsLocationLoading] = useState(false);
  const [addressText, setAddressText] = useState('');

  const mapRef = useRef<MapView>(null);

  // Location functions - Optimized for speed
  const getAccurateLocation = useCallback(async () => {
    try {
      console.log('📍 Getting location...');
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permission Denied',
          'Location permission is required for better service.',
          [{ text: 'OK' }]
        );
        return null;
      }

      // Use faster accuracy for better performance
      const locationOptions = {
        accuracy: Location.Accuracy.Balanced, // Faster than BestForNavigation
        timeout: 8000, // Reduced timeout
        maximumAge: 300000, // Use cached location if less than 5 minutes old
      };

      const locationResult = await Location.getCurrentPositionAsync(locationOptions);

      if (locationResult) {
        console.log('📍 Location obtained, getting address...');
        // Get address in background without blocking UI
        Location.reverseGeocodeAsync({
          latitude: locationResult.coords.latitude,
          longitude: locationResult.coords.longitude,
        }).then((geocode) => {
          if (geocode.length > 0) {
            const address = geocode[0];
            const formattedAddress = `${address.name || ''} ${address.street || ''}, ${
              address.subregion || ''
            }, ${address.city || address.district || ''}, ${address.region || ''}, ${
              address.country || ''
            }`
              .replace(/\s*,\s*,/g, ',')
              .replace(/,\s*$/, '')
              .replace(/^\s*,/, '');

            setAddressText(formattedAddress);
            setSignupData(prev => ({ ...prev, address: formattedAddress }));
          }
        }).catch((error) => {
          console.log('Address lookup failed, but location is available');
        });

        return {
          coords: locationResult.coords,
          address: 'Getting address...', // Temporary message
        };
      }
    } catch (error) {
      console.error('Error getting location:', error);

      // Try faster fallback
      try {
        const fallbackLocation = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Lowest, // Fastest option
        });

        return {
          coords: fallbackLocation.coords,
          address: '',
        };
      } catch (fallbackError) {
        console.error('Fallback location also failed:', fallbackError);
        Alert.alert(
          'Location Error',
          'Unable to get your location. Please check your GPS settings or enter your address manually.'
        );
      }
    }

    return null;
  }, []);

  const searchAddress = useCallback(async () => {
    if (!addressText.trim()) {
      Alert.alert('Empty Address', 'Please enter an address to search.');
      return;
    }

    if (addressText.trim().length < 3) {
      Alert.alert('Address Too Short', 'Please enter at least 3 characters for the address.');
      return;
    }

    try {
      console.log('🔍 Searching for address:', addressText);
      setIsLocationLoading(true);

      const geocodeResults = await Location.geocodeAsync(addressText.trim());

      if (geocodeResults.length > 0) {
        const firstResult = geocodeResults[0];
        const newLocation = {
          latitude: firstResult.latitude,
          longitude: firstResult.longitude,
        };

        console.log('📍 Address found:', newLocation);
        setLocation(newLocation);
        setSignupData(prev => ({
          ...prev,
          latitude: newLocation.latitude,
          longitude: newLocation.longitude,
          address: addressText.trim(),
        }));

        if (mapRef.current) {
          mapRef.current.animateToRegion(
            {
              ...newLocation,
              latitudeDelta: 0.01,
              longitudeDelta: 0.01,
            },
            500 // Faster animation
          );
        }
      } else {
        Alert.alert('Address Not Found', 'No location found for this address. Please try a different address or check the spelling.');
      }
    } catch (error) {
      console.error('Geocoding error:', error);
      Alert.alert('Search Error', 'Failed to search address. Please check your internet connection and try again.');
    } finally {
      setIsLocationLoading(false);
    }
  }, [addressText, setLocation, setSignupData, setAddressText, setIsLocationLoading]);

  // Email checking function - simplified since backend handles this
  const checkEmailExists = async (email: string): Promise<boolean> => {
    // For now, we'll let the backend handle email validation during registration
    // This prevents unnecessary API calls and the backend has better error handling
    return false;
  };

  // Initialize location for signup - Optimized to prevent unnecessary calls
  useEffect(() => {
    let isMounted = true;

    if (authMode === 'signup' && signupStep === 2 && !location && !isLocationLoading) {
      const initializeLocation = async () => {
        if (!isMounted) return;

        console.log('🚀 Initializing location services...');
        setIsLocationLoading(true);

        // Check if we already have location data
        if (signupData.latitude && signupData.longitude) {
          if (isMounted) {
            setLocation({
              latitude: signupData.latitude,
              longitude: signupData.longitude,
            });
            setIsLocationLoading(false);
          }
          return;
        }

        const locationData = await getAccurateLocation();

        if (isMounted && locationData) {
          setLocation(locationData.coords);
          setSignupData(prev => ({
            ...prev,
            latitude: locationData.coords.latitude,
            longitude: locationData.coords.longitude,
            address: locationData.address,
          }));
          if (locationData.address !== 'Getting address...') {
            setAddressText(locationData.address);
          }
        }

        if (isMounted) {
          setIsLocationLoading(false);
        }
      };

      initializeLocation();
    }

    return () => {
      isMounted = false;
    };
  }, [authMode, signupStep]); // Removed location and isLocationLoading dependencies to prevent loops

  // Handle login - TEMPORARY BYPASS FOR TESTING
  const handleLogin = async (values: { email: string; password: string }) => {
    try {
      setIsLoading(true);

      // TEMPORARY: Direct Supabase login bypass
      console.log('🔐 TEMPORARY LOGIN BYPASS - Using Supabase directly');

      // For admin login
      if (values.email === 'admin' && values.password === 'admin123') {
        console.log('✅ Admin login successful');
        Alert.alert('Welcome!', 'Admin login successful!');
        router.push('/tabs/BottomTab');
        return;
      }

      // For customer login - try Supabase auth directly
      try {
        console.log('🔐 Attempting Supabase login for:', values.email);
        console.log('🌐 Supabase client initialized');

        const { data, error } = await supabase.auth.signInWithPassword({
          email: values.email,
          password: values.password,
        });

        console.log('📥 Supabase response:', { data: !!data, error: !!error });

        if (error) {
          console.log('❌ Supabase login failed:', {
            message: error.message,
            status: error.status,
            details: error
          });

          // Check for specific error types
          if (error.message.includes('Invalid login credentials')) {
            Alert.alert('Login failed', 'Invalid email or password. Please check your credentials.');
          } else if (error.message.includes('Email not confirmed')) {
            Alert.alert('Login failed', 'Please check your email and confirm your account first.');
          } else if (error.message.includes('Too many requests')) {
            Alert.alert('Login failed', 'Too many login attempts. Please try again later.');
          } else {
            Alert.alert('Login failed', `Authentication error: ${error.message}`);
          }
          return;
        }

        if (data.user) {
          console.log('✅ Customer login successful:', {
            userId: data.user.id,
            email: data.user.email,
            lastSignIn: data.user.last_sign_in_at
          });

          // Get user role from database
          console.log('🔍 Fetching user role from database...');
          const { data: userData, error: userError } = await supabase
            .from('users')
            .select('role')
            .eq('id', data.user.id)
            .single();

          if (userError) {
            console.log('⚠️ Could not get user role:', {
              error: userError.message,
              code: userError.code,
              details: userError.details
            });
            console.log('   Defaulting to customer role');
          } else {
            console.log('✅ User role retrieved:', userData?.role);
          }

          const userRole = userData?.role || 'customer';

          Alert.alert('Welcome!', 'Login successful!');

          // Route based on user role
          if (userRole === 'admin') {
            console.log('🏢 Routing to admin dashboard');
            router.push('/Components/AdminDrawer');
          } else {
            console.log('👤 Routing to customer dashboard');
            router.push('/Components/MainDrawer');
          }
        } else {
          console.log('⚠️ No user data in successful login response');
          Alert.alert('Login failed', 'Login succeeded but no user data received.');
        }
      } catch (supabaseError: any) {
        console.error('❌ Supabase auth error:', {
          error: supabaseError,
          message: supabaseError?.message || 'Unknown error',
          stack: supabaseError?.stack || 'No stack trace'
        });
        Alert.alert('Login failed', 'Authentication service unavailable. Please try again.');
      }

    } catch (error) {
      console.error('Login error:', error);
      Alert.alert('Login error', 'Something went wrong during login.');
    } finally {
      setIsLoading(false);
    }
  };

  // Handle signup step navigation
  const handleSignupNext = async (values: any) => {
    if (signupStep === 1) {
      // Store data and move to next step
      setSignupData(prev => ({
        ...prev,
        phoneNumber: values.phoneNumber,
        email: values.email,
      }));
      setSignupStep(2);
    } else if (signupStep === 2) {
      if (!signupData.firstName || !signupData.lastName || !signupData.address) {
        Alert.alert('Missing Fields', 'Please complete all required fields.');
        return;
      }
      setSignupStep(3);
    }
  };

  // Handle final signup
  const handleSignup = async (values: { password: string; confirmPassword: string }) => {
    try {
      setIsLoading(true);
      const fullName = `${signupData.firstName} ${signupData.lastName}`.trim();

      console.log('📝 Starting signup process with Supabase...');
      console.log('👤 User data:', {
        email: signupData.email,
        fullName,
        phone: signupData.phoneNumber,
        hasAddress: !!signupData.address
      });

      // Create user in Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: signupData.email,
        password: values.password,
      });

      if (authError) {
        console.log('❌ Supabase signup failed:', authError.message);
        Alert.alert('Registration failed', authError.message);
        return;
      }

      if (authData.user) {
        console.log('✅ Supabase auth user created:', authData.user.id);

        // Create user profile in database
        const { error: profileError } = await supabase
          .from('users')
          .insert({
            id: authData.user.id,
            email: signupData.email,
            full_name: fullName,
            phone: signupData.phoneNumber,
            address: signupData.address,
            latitude: signupData.latitude,
            longitude: signupData.longitude,
            role: 'customer',
            created_at: new Date().toISOString(),
          });

        if (profileError) {
          console.log('⚠️ Profile creation failed:', profileError.message);
          // Don't fail the signup if profile creation fails, but log it
        } else {
          console.log('✅ User profile created in database');
        }

        console.log('✅ Account created successfully');
        Alert.alert(
          'Success',
          'Account created successfully! Please check your email to confirm your account, then you can login.',
          [{ text: 'OK', onPress: () => {
            setAuthMode('login');
            setSignupStep(1);
            setSignupData({
              phoneNumber: '',
              email: '',
              firstName: '',
              lastName: '',
              address: '',
              latitude: null,
              longitude: null,
            });
          }}]
        );
      } else {
        console.log('⚠️ No user data in signup response');
        Alert.alert('Registration failed', 'Failed to create account. Please try again.');
      }
    } catch (err: any) {
      console.error('❌ Signup error:', {
        message: err?.message || 'Unknown error',
        stack: err?.stack || 'No stack trace',
        details: err
      });
      Alert.alert('Error', err?.message || 'Failed to create account. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Reset signup when switching modes - Optimized
  const handleModeChange = useCallback((mode: 'login' | 'signup') => {
    setAuthMode(mode);
    if (mode === 'signup') {
      setSignupStep(1);
      // Reset signup data when switching to signup
      setSignupData({
        phoneNumber: '',
        email: '',
        firstName: '',
        lastName: '',
        address: '',
        latitude: null,
        longitude: null,
      });
      setAddressText('');
      setLocation(null);
    }
  }, []);

  // Get progress bar value - Memoized
  const progressValue = useMemo(() => {
    if (authMode === 'login') return 1;
    return signupStep / 3;
  }, [authMode, signupStep]);

  // Get progress bar image - Memoized
  const progressImage = useMemo(() => {
    if (authMode === 'login') return null;
    switch (signupStep) {
      case 1: return require('./../Bar1.png');
      case 2: return require('./../Bar2.png');
      case 3: return require('./../Bar3.png');
      default: return require('./../Bar1.png');
    }
  }, [authMode, signupStep]);

  // Get step text - Memoized
  const stepText = useMemo(() => {
    if (authMode === 'login') return '';
    return `Step ${signupStep} of 3`;
  }, [authMode, signupStep]);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Image source={require('./../image 2.png')} style={styles.logo} />

      {/* Mode Selector */}
      <SegmentedButtons
        value={authMode}
        onValueChange={(value) => handleModeChange(value as 'login' | 'signup')}
        buttons={[
          { value: 'login', label: 'Login' },
          { value: 'signup', label: 'Sign Up' },
        ]}
        style={styles.modeSelector}
      />

      {/* Progress Indicator for Signup */}
      {authMode === 'signup' && (
        <View style={styles.progressContainer}>
          <Image source={progressImage} style={styles.progress} />
          <Text style={styles.stepText}>{stepText}</Text>
        </View>
      )}

      <Card style={styles.card} mode="elevated">
        <Card.Content>
          {authMode === 'login' ? (
            /* LOGIN FORM */
            <Formik
              initialValues={{ email: '', password: '' }}
              onSubmit={handleLogin}
              validationSchema={loginValidationSchema}
            >
              {({
                handleChange,
                handleBlur,
                handleSubmit,
                values,
                errors,
                touched,
              }) => (
                <View>
                  <Text variant="titleLarge" style={styles.title}>
                    Welcome Back
                  </Text>

                  {/* Email / Username */}
                  <TextInput
                    label="Email or Username"
                    mode="outlined"
                    value={values.email}
                    onChangeText={handleChange('email')}
                    onBlur={handleBlur('email')}
                    autoCapitalize="none"
                    style={styles.input}
                    theme={inputTheme}
                  />
                  {errors.email && touched.email && (
                    <HelperText type="error" visible={true}>
                      {errors.email}
                    </HelperText>
                  )}

                  {/* Password */}
                  <TextInput
                    label="Password"
                    mode="outlined"
                    value={values.password}
                    onChangeText={handleChange('password')}
                    onBlur={handleBlur('password')}
                    secureTextEntry={!showPassword}
                    right={
                      <TextInput.Icon
                        icon={showPassword ? 'eye' : 'eye-off'}
                        onPress={() => setShowPassword(!showPassword)}
                      />
                    }
                    style={styles.input}
                    theme={inputTheme}
                  />
                  {errors.password && touched.password && (
                    <HelperText type="error" visible={true}>
                      {errors.password}
                    </HelperText>
                  )}

                  {/* Login Button */}
                  <Button
                    mode="contained"
                    style={styles.primaryButton}
                    onPress={() => handleSubmit()}
                    loading={isLoading}
                    disabled={isLoading}
                  >
                    {isLoading ? 'Signing In...' : 'Sign In'}
                  </Button>

                  {/* Forgot Password */}
                  <Button
                    mode="text"
                    onPress={() =>
                      Alert.alert('Forgot Password', 'Feature coming soon.')
                    }
                  >
                    Forgot Password?
                  </Button>
                </View>
              )}
            </Formik>
          ) : (
            /* SIGNUP FORM */
            <>
              {signupStep === 1 && (
                /* STEP 1: Personal Info */
                <Formik
                  initialValues={{
                    phoneNumber: signupData.phoneNumber,
                    email: signupData.email
                  }}
                  onSubmit={handleSignupNext}
                  validationSchema={signupStep1Schema}
                  validateOnChange={false}
                  validateOnBlur={false}
                >
                  {({
                    handleChange,
                    handleBlur,
                    handleSubmit,
                    values,
                    errors,
                    touched,
                    setFieldTouched,
                  }) => (
                    <View>
                      <Text variant="titleLarge" style={styles.title}>
                        Personal Information
                      </Text>

                      {/* Phone Number */}
                      <TextInput
                        label="Mobile Number"
                        mode="outlined"
                        placeholder="+63 Mobile Number"
                        value={values.phoneNumber}
                        onChangeText={handleChange('phoneNumber')}
                        onBlur={() => {
                          handleBlur('phoneNumber');
                          setFieldTouched('phoneNumber', true);
                        }}
                        keyboardType="phone-pad"
                        style={styles.input}
                        theme={inputTheme}
                      />
                      {touched.phoneNumber && errors.phoneNumber && (
                        <Text style={styles.errorText}>{errors.phoneNumber}</Text>
                      )}

                      {/* Email */}
                      <TextInput
                        label="Email"
                        mode="outlined"
                        placeholder="Email"
                        value={values.email}
                        onChangeText={handleChange('email')}
                        onBlur={() => {
                          handleBlur('email');
                          setFieldTouched('email', true);
                        }}
                        keyboardType="email-address"
                        autoCapitalize="none"
                        style={styles.input}
                        theme={inputTheme}
                      />
                      {(touched.email && errors.email) && (
                        <Text style={styles.errorText}>{errors.email}</Text>
                      )}

                      {/* Next Button */}
                      <TouchableOpacity
                        style={styles.buttonBase}
                        onPress={() => handleSubmit()}
                      >
                        <View style={styles.primaryButton}>
                          <Text style={styles.buttonText}>Next</Text>
                        </View>
                      </TouchableOpacity>
                    </View>
                  )}
                </Formik>
              )}

              {signupStep === 2 && (
                /* STEP 2: Customer Info & Location */
                <View>
                  <Text variant="titleLarge" style={styles.title}>
                    Customer Info
                  </Text>

                  <TextInput
                    label="First Name *"
                    mode="outlined"
                    value={signupData.firstName}
                    onChangeText={(text) => setSignupData(prev => ({ ...prev, firstName: text }))}
                    style={styles.input}
                    disabled={isLocationLoading}
                    theme={inputTheme}
                  />

                  <TextInput
                    label="Last Name *"
                    mode="outlined"
                    value={signupData.lastName}
                    onChangeText={(text) => setSignupData(prev => ({ ...prev, lastName: text }))}
                    style={styles.input}
                    disabled={isLocationLoading}
                    theme={inputTheme}
                  />

                  <Text variant="bodyLarge" style={styles.subtitle}>
                    Address *
                  </Text>
                  <View style={styles.addressContainer}>
                    <TextInput
                      label="Enter your address"
                      mode="outlined"
                      value={addressText}
                      onChangeText={setAddressText}
                      style={[styles.input, styles.addressInput]}
                      disabled={isLocationLoading}
                      multiline
                      numberOfLines={2}
                      theme={inputTheme}
                    />
                    <Button
                      mode="contained"
                      style={styles.searchButton}
                      onPress={searchAddress}
                      disabled={isLocationLoading}
                      icon={isLocationLoading ? () => <ActivityIndicator size="small" color="#fff" /> : "magnify"}
                    >
                      {isLocationLoading ? "" : "Search"}
                    </Button>
                  </View>

                  {/* Location Status */}
                  {isLocationLoading ? (
                    <View style={styles.loadingContainer}>
                      <ActivityIndicator size="large" color="#007AFF" />
                      <Text style={styles.loadingText}>Getting your location...</Text>
                    </View>
                  ) : location ? (
                    <View style={styles.mapContainer}>
                      <Text variant="titleSmall" style={styles.mapTitle}>
                        Your Location
                      </Text>
                      <MapView
                        ref={mapRef}
                        provider={PROVIDER_DEFAULT}
                        style={styles.map}
                        initialRegion={{
                          latitude: location.latitude,
                          longitude: location.longitude,
                          latitudeDelta: 0.01,
                          longitudeDelta: 0.01,
                        }}
                        showsUserLocation={true}
                        showsMyLocationButton={true}
                        showsCompass={true}
                        zoomEnabled={true}
                        scrollEnabled={true}
                      >
                        <UrlTile
                          urlTemplate="https://stamen-tiles.a.ssl.fastly.net/terrain/{z}/{x}/{y}.jpg"
                          maximumZ={20}
                        />
                        <Marker
                          coordinate={location}
                          title="Your Location"
                          pinColor="#007AFF"
                        />
                      </MapView>
                      <View style={styles.buttonRow}>
                        <Button
                          mode="contained"
                          style={styles.fullBtn}
                          onPress={() => setFullscreen(true)}
                        >
                          Full Screen Map
                        </Button>
                        <Button
                          mode="contained"
                          style={[styles.fullBtn, styles.refreshBtn]}
                          onPress={async () => {
                            setIsLocationLoading(true);
                            const locationData = await getAccurateLocation();
                            if (locationData) {
                              setLocation(locationData.coords);
                              setSignupData(prev => ({
                                ...prev,
                                latitude: locationData.coords.latitude,
                                longitude: locationData.coords.longitude,
                                address: locationData.address,
                              }));
                              setAddressText(locationData.address);
                            }
                            setIsLocationLoading(false);
                          }}
                        >
                          Refresh Location
                        </Button>
                      </View>
                    </View>
                  ) : (
                    <Text style={styles.errorText}>
                      Location unavailable. Please enter your address manually and press Search.
                    </Text>
                  )}

                  <View style={styles.buttonRow}>
                    <Button
                      mode="outlined"
                      style={styles.secondaryButton}
                      onPress={() => setSignupStep(1)}
                    >
                      Back
                    </Button>
                    <Button
                      mode="contained"
                      style={styles.primaryButton}
                      onPress={() => handleSignupNext({})}
                    >
                      Next
                    </Button>
                  </View>
                </View>
              )}

              {signupStep === 3 && (
                /* STEP 3: Create Password */
                <Formik
                  initialValues={{ password: '', confirmPassword: '' }}
                  onSubmit={handleSignup}
                  validationSchema={signupStep3Schema}
                  validateOnBlur={false}
                >
                  {({ handleChange, handleBlur, handleSubmit, values, errors, touched }) => (
                    <View>
                      <Text variant="titleLarge" style={styles.title}>
                        Create Password
                      </Text>

                      {/* Password Field */}
                      <TextInput
                        label="Password *"
                        mode="outlined"
                        secureTextEntry={!showPassword}
                        value={values.password}
                        onChangeText={handleChange('password')}
                        onBlur={handleBlur('password')}
                        right={
                          <TextInput.Icon
                            icon={showPassword ? 'eye' : 'eye-off'}
                            onPress={() => setShowPassword(!showPassword)}
                          />
                        }
                        style={styles.input}
                        error={touched.password && !!errors.password}
                        theme={inputTheme}
                      />
                      {touched.password && errors.password && (
                        <HelperText type="error" visible={true}>
                          {errors.password}
                        </HelperText>
                      )}

                      {/* Confirm Password Field */}
                      <TextInput
                        label="Confirm Password *"
                        mode="outlined"
                        secureTextEntry={!showConfirmPassword}
                        value={values.confirmPassword}
                        onChangeText={handleChange('confirmPassword')}
                        onBlur={handleBlur('confirmPassword')}
                        right={
                          <TextInput.Icon
                            icon={showConfirmPassword ? 'eye' : 'eye-off'}
                            onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                          />
                        }
                        style={styles.input}
                        error={touched.confirmPassword && !!errors.confirmPassword}
                        theme={inputTheme}
                      />
                      {touched.confirmPassword && errors.confirmPassword && (
                        <HelperText type="error" visible={true}>
                          {errors.confirmPassword}
                        </HelperText>
                      )}

                      <View style={styles.buttonRow}>
                        <Button
                          mode="outlined"
                          style={styles.secondaryButton}
                          onPress={() => setSignupStep(2)}
                        >
                          Back
                        </Button>
                        <Button
                          mode="contained"
                          style={styles.primaryButton}
                          onPress={() => handleSubmit()}
                          loading={isLoading}
                          disabled={isLoading}
                        >
                          {isLoading ? 'Creating Account...' : 'Sign Up'}
                        </Button>
                      </View>
                    </View>
                  )}
                </Formik>
              )}
            </>
          )}
        </Card.Content>
      </Card>

      {/* Fullscreen Map Modal */}
      <Modal visible={fullscreen} animationType="slide">
        <View style={styles.fullscreenContainer}>
          {location && (
            <MapView
              provider={PROVIDER_DEFAULT}
              style={styles.fullscreenMap}
              initialRegion={{
                latitude: location.latitude,
                longitude: location.longitude,
                latitudeDelta: 0.01,
                longitudeDelta: 0.01,
              }}
              showsUserLocation={true}
              showsMyLocationButton={true}
            >
              <UrlTile
                urlTemplate="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                maximumZ={19}
              />
              <Marker coordinate={location} title="Your Location" />
            </MapView>
          )}
          <Button
            mode="contained"
            style={[styles.fullBtn, styles.closeBtn]}
            onPress={() => setFullscreen(false)}
          >
            Close Map
          </Button>
        </View>
      </Modal>
    </ScrollView>
  );
};

const inputTheme = {
  colors: {
    primary: '#007AFF',
    outline: '#007AFF',
  },
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingVertical: 20,
    paddingHorizontal: 16,
  },
  logo: {
    width: 84,
    height: 132,
    marginBottom: 20,
  },
  modeSelector: {
    marginBottom: 20,
    width: '100%',
  },
  progressContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  progress: {
    width: 230,
    height: 80,
    marginBottom: 10,
  },
  stepText: {
    fontSize: 14,
    color: '#666',
  },
  card: {
    width: '100%',
    borderRadius: 12,
    paddingVertical: 20,
    backgroundColor: '#fff',
  },
  title: {
    marginBottom: 20,
    textAlign: 'center',
  },
  subtitle: {
    marginBottom: 8,
    paddingHorizontal: 5,
  },
  input: {
    marginBottom: 12,
    backgroundColor: '#fff',
  },
  primaryButton: {
    marginTop: 16,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#007AFF',
  },
  secondaryButton: {
    marginTop: 16,
    paddingVertical: 6,
    borderRadius: 8,
  },
  buttonBase: {
    alignSelf: 'center',
    width: '90%',
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  errorText: {
    color: 'red',
    fontSize: 12,
    marginTop: -5,
    marginBottom: 10,
    marginLeft: 10,
    fontWeight: '500',
  },
  addressContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  addressInput: {
    flex: 1,
    marginRight: 10,
  },
  searchButton: {
    height: 56,
    justifyContent: 'center',
    borderRadius: 4,
  },
  loadingContainer: {
    alignItems: 'center',
    marginVertical: 20,
  },
  loadingText: {
    marginTop: 10,
    color: '#666',
  },
  mapContainer: {
    width: '100%',
    marginBottom: 15,
  },
  mapTitle: {
    marginBottom: 10,
  },
  map: {
    width: '100%',
    height: 200,
    borderRadius: 8,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  fullBtn: {
    flex: 1,
    marginHorizontal: 4,
  },
  refreshBtn: {
    backgroundColor: '#34C759',
  },
  closeBtn: {
    position: 'absolute',
    bottom: 20,
    right: 20,
  },
  fullscreenContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  fullscreenMap: {
    flex: 1,
  },
});

export default AuthScreen;