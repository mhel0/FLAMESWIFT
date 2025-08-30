import React, { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { LocationData, useLocation } from '../hooks/useLocation';

interface LocationTrackerProps {
  orderId: string;
  customerName: string;
  deliveryAddress: string;
  onLocationUpdate?: (location: LocationData) => void;
}

export const LocationTracker: React.FC<LocationTrackerProps> = ({
  orderId,
  customerName,
  deliveryAddress,
  onLocationUpdate,
}) => {
  const {
    location,
    loading,
    error,
    getCurrentLocation,
    startLocationTracking,
    getLocationHistory,
    watchLocation,
  } = useLocation(orderId);

  const [locationHistory, setLocationHistory] = useState<LocationData[]>([]);
  const [isTracking, setIsTracking] = useState(false);
  const [locationSubscription, setLocationSubscription] = useState<any>(null);

  // Load location history on mount
  useEffect(() => {
    loadLocationHistory();
  }, [orderId]);

  // Notify parent of location updates
  useEffect(() => {
    if (location && onLocationUpdate) {
      onLocationUpdate(location);
    }
  }, [location]);

  const loadLocationHistory = async () => {
    try {
      const history = await getLocationHistory(orderId);
      const formattedHistory: LocationData[] = history.map(item => ({
        latitude: parseFloat(item.latitude),
        longitude: parseFloat(item.longitude),
        timestamp: new Date(item.timestamp),
        orderId: item.order_id,
      }));
      setLocationHistory(formattedHistory);
    } catch (err) {
      console.error('Failed to load location history:', err);
    }
  };

  const handleStartTracking = async () => {
    try {
      setIsTracking(true);

      // Start continuous location tracking
      const stopTracking = await startLocationTracking(30000); // Update every 30 seconds

      // Also start watching for position changes
      const subscription = await watchLocation();
      setLocationSubscription(subscription);

      Alert.alert(
        'Location Tracking Started',
        `Now tracking delivery location for ${customerName}`,
        [{ text: 'OK' }]
      );

      return () => {
        if (stopTracking) stopTracking();
        if (subscription) subscription.remove();
      };
    } catch (err) {
      console.error('Failed to start tracking:', err);
      setIsTracking(false);
      Alert.alert('Error', 'Failed to start location tracking');
    }
  };

  const handleStopTracking = () => {
    setIsTracking(false);
    if (locationSubscription) {
      locationSubscription.remove();
      setLocationSubscription(null);
    }
    Alert.alert(
      'Location Tracking Stopped',
      `Stopped tracking delivery location for ${customerName}`,
      [{ text: 'OK' }]
    );
  };

  const handleGetCurrentLocation = async () => {
    const currentLoc = await getCurrentLocation();
    if (currentLoc) {
      Alert.alert(
        'Current Location',
        `Lat: ${currentLoc.latitude.toFixed(6)}\nLng: ${currentLoc.longitude.toFixed(6)}`,
        [{ text: 'OK' }]
      );
    }
  };

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Location Error: {error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={handleGetCurrentLocation}>
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Delivery Tracking</Text>
        <Text style={styles.subtitle}>{customerName}</Text>
        <Text style={styles.address}>{deliveryAddress}</Text>
      </View>

      <View style={styles.mapContainer}>
        {location ? (
          <MapView
            style={styles.map}
            initialRegion={{
              latitude: location.latitude,
              longitude: location.longitude,
              latitudeDelta: 0.005, // More zoomed in for better accuracy
              longitudeDelta: 0.005,
            }}
            showsUserLocation={true}
            showsMyLocationButton={true}
            showsCompass={true}
            showsScale={true}
            zoomEnabled={true}
            scrollEnabled={true}
            rotateEnabled={true}
            pitchEnabled={false}
          >
            {/* Current location marker */}
            <Marker
              coordinate={{
                latitude: location.latitude,
                longitude: location.longitude,
              }}
              title="🚚 Delivery Location"
              description={`Last updated: ${location.timestamp.toLocaleTimeString()}\nAccuracy: ±${location.accuracy?.toFixed(1) || 'N/A'}m`}
              pinColor="blue"
            />

            {/* Delivery address marker (if different from current location) */}
            {deliveryAddress && (
              <Marker
                coordinate={{
                  latitude: location.latitude + 0.001, // Slight offset for visibility
                  longitude: location.longitude + 0.001,
                }}
                title="📍 Delivery Address"
                description={deliveryAddress}
                pinColor="red"
              />
            )}

            {/* Location history polyline */}
            {locationHistory.length > 1 && (
              <Polyline
                coordinates={locationHistory.map(loc => ({
                  latitude: loc.latitude,
                  longitude: loc.longitude,
                }))}
                strokeColor="#007AFF"
                strokeWidth={4}
                lineDashPattern={[5, 5]} // Dashed line for history
              />
            )}

            {/* History markers */}
            {locationHistory.slice(0, 10).map((loc, index) => ( // Limit to last 10 points
              <Marker
                key={index}
                coordinate={{
                  latitude: loc.latitude,
                  longitude: loc.longitude,
                }}
                title={`📍 Stop ${index + 1}`}
                description={loc.timestamp.toLocaleString()}
                pinColor="gray"
                opacity={0.7}
              />
            ))}
          </MapView>
        ) : (
          <View style={styles.noLocationContainer}>
            <Text style={styles.noLocationText}>
              {loading ? '🔄 Getting accurate location...' : '❌ No location data available'}
            </Text>
            {loading && (
              <Text style={styles.loadingSubtext}>
                This may take a few seconds for high accuracy
              </Text>
            )}
          </View>
        )}
      </View>

      <View style={styles.controls}>
        <TouchableOpacity
          style={[styles.button, isTracking && styles.buttonDisabled]}
          onPress={handleStartTracking}
          disabled={isTracking}
        >
          <Text style={[styles.buttonText, isTracking && styles.buttonTextDisabled]}>
            {isTracking ? 'Tracking...' : 'Start Tracking'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.stopButton, !isTracking && styles.buttonDisabled]}
          onPress={handleStopTracking}
          disabled={!isTracking}
        >
          <Text style={[styles.buttonText, !isTracking && styles.buttonTextDisabled]}>
            Stop Tracking
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.locationButton]}
          onPress={handleGetCurrentLocation}
        >
          <Text style={styles.buttonText}>Get Location</Text>
        </TouchableOpacity>
      </View>

      {location && (
        <View style={styles.locationInfo}>
          <View style={styles.locationRow}>
            <Text style={styles.locationLabel}>Latitude:</Text>
            <Text style={styles.locationValue}>{location.latitude.toFixed(8)}</Text>
          </View>
          <View style={styles.locationRow}>
            <Text style={styles.locationLabel}>Longitude:</Text>
            <Text style={styles.locationValue}>{location.longitude.toFixed(8)}</Text>
          </View>
          <View style={styles.locationRow}>
            <Text style={styles.locationLabel}>Updated:</Text>
            <Text style={styles.locationValue}>{location.timestamp.toLocaleString()}</Text>
          </View>
          {location.accuracy && (
            <View style={styles.locationRow}>
              <Text style={styles.locationLabel}>Accuracy:</Text>
              <View style={styles.accuracyContainer}>
                <Text style={[
                  styles.locationValue,
                  location.accuracy > 50 ? styles.lowAccuracy : styles.highAccuracy
                ]}>
                  ±{location.accuracy.toFixed(1)}m
                </Text>
                {location.accuracy > 50 && (
                  <Text style={styles.accuracyWarning}>⚠️ Low accuracy</Text>
                )}
              </View>
            </View>
          )}
          <View style={styles.locationRow}>
            <Text style={styles.locationLabel}>Status:</Text>
            <Text style={[styles.locationValue, isTracking ? styles.trackingActive : styles.trackingInactive]}>
              {isTracking ? '🔴 Tracking Active' : '⚪ Tracking Inactive'}
            </Text>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#f8fafc',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1f2937',
    marginBottom: 6,
    letterSpacing: 0.3,
  },
  subtitle: {
    fontSize: 16,
    color: '#4b5563',
    marginBottom: 4,
    fontWeight: '600',
  },
  address: {
    fontSize: 14,
    color: '#6b7280',
    lineHeight: 20,
  },
  mapContainer: {
    flex: 1,
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  map: {
    flex: 1,
  },
  noLocationContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
    padding: 20,
  },
  noLocationText: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 8,
  },
  loadingSubtext: {
    fontSize: 14,
    color: '#9ca3af',
    textAlign: 'center',
    lineHeight: 20,
  },
  controls: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
    backgroundColor: '#f8fafc',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  button: {
    flex: 1,
    backgroundColor: '#4189C8',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#4189C8',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  buttonDisabled: {
    backgroundColor: '#d1d5db',
    shadowOpacity: 0,
    elevation: 0,
  },
  stopButton: {
    backgroundColor: '#ef4444',
    shadowColor: '#ef4444',
  },
  locationButton: {
    backgroundColor: '#10b981',
    shadowColor: '#10b981',
  },
  buttonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  buttonTextDisabled: {
    color: '#9ca3af',
  },
  locationInfo: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#f8fafc',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  locationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  locationLabel: {
    fontSize: 13,
    color: '#6b7280',
    fontWeight: '600',
    flex: 1,
    letterSpacing: 0.2,
  },
  locationValue: {
    fontSize: 13,
    color: '#1f2937',
    fontWeight: '700',
    textAlign: 'right',
    flex: 2,
    fontFamily: 'monospace',
  },
  accuracyContainer: {
    flex: 2,
    alignItems: 'flex-end',
  },
  highAccuracy: {
    color: '#4CAF50',
  },
  lowAccuracy: {
    color: '#FF9800',
  },
  accuracyWarning: {
    fontSize: 10,
    color: '#FF9800',
    marginTop: 2,
  },
  trackingActive: {
    color: '#dc3545',
  },
  trackingInactive: {
    color: '#6c757d',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    fontSize: 16,
    color: '#dc3545',
    textAlign: 'center',
    marginBottom: 16,
  },
  retryButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});