import React, { Suspense } from 'react';
import { View, ActivityIndicator, Text, StyleSheet } from 'react-native';

interface LazyWrapperProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
  loadingText?: string;
}

const LazyWrapper: React.FC<LazyWrapperProps> = ({
  children,
  fallback,
  loadingText = "Loading..."
}) => {
  const defaultFallback = (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color="#007AFF" />
      <Text style={styles.loadingText}>{loadingText}</Text>
    </View>
  );

  return (
    <Suspense fallback={fallback || defaultFallback}>
      {children}
    </Suspense>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
});

export default LazyWrapper;