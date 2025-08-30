import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import MapView, { Callout, Marker } from 'react-native-maps';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../../supabaseClient';
import { RequireAdmin } from './AuthGuard';

interface OrderWithLocation {
  id: string;
  user_id: string;
  total_amount: number;
  status: string;
  delivery_address: string;
  created_at: string;
  customer_name?: string;
  customer_phone?: string;
  current_location?: {
    latitude: number;
    longitude: number;
    timestamp: string;
    accuracy?: number;
  };
}

interface CustomerLocation {
  user_id: string;
  customer_name: string;
  latitude: number;
  longitude: number;
  last_updated: string;
  accuracy?: number;
  order_id: string;
  status: string;
  delivery_address: string;
}

const AdminLocationTracker: React.FC = () => {
  const [orders, setOrders] = useState<OrderWithLocation[]>([]);
  const [customerLocations, setCustomerLocations] = useState<CustomerLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<OrderWithLocation | null>(null);
  const [mapRegion, setMapRegion] = useState({
    latitude: 14.5995, // Default to Manila area
    longitude: 120.9842,
    latitudeDelta: 0.1,
    longitudeDelta: 0.1,
  });

  // Fetch active orders with location data
  const fetchActiveOrders = async () => {
    try {
      setLoading(true);

      // Fetch orders that are in delivery status
      const { data: ordersData, error: ordersError } = await supabase
        .from('orders')
        .select(`
          id,
          user_id,
          total_amount,
          status,
          delivery_address,
          created_at,
          users:user_id (
            full_name,
            phone
          )
        `)
        .in('status', ['confirmed', 'preparing', 'out_for_delivery'])
        .order('created_at', { ascending: false });

      if (ordersError) throw ordersError;

      // Fetch latest location for each order
      const ordersWithLocations = await Promise.all(
        (ordersData || []).map(async (order: any) => {
          const { data: locationData } = await supabase
            .from('locations')
            .select('*')
            .eq('order_id', order.id)
            .order('timestamp', { ascending: false })
            .limit(1)
            .single();

          return {
            ...order,
            customer_name: order.users?.full_name || 'Unknown Customer',
            customer_phone: order.users?.phone || 'N/A',
            current_location: locationData ? {
              latitude: parseFloat(locationData.latitude),
              longitude: parseFloat(locationData.longitude),
              timestamp: locationData.timestamp,
              accuracy: locationData.accuracy ? parseFloat(locationData.accuracy) : undefined,
            } : undefined,
          };
        })
      );

      setOrders(ordersWithLocations);

      // Create customer locations array for map display
      const locations: CustomerLocation[] = ordersWithLocations
        .filter(order => order.current_location)
        .map(order => ({
          user_id: order.user_id,
          customer_name: order.customer_name || 'Unknown',
          latitude: order.current_location!.latitude,
          longitude: order.current_location!.longitude,
          last_updated: order.current_location!.timestamp,
          accuracy: order.current_location!.accuracy,
          order_id: order.id,
          status: order.status,
          delivery_address: order.delivery_address,
        }));

      setCustomerLocations(locations);

      // Auto-fit map to show all locations
      if (locations.length > 0) {
        fitMapToLocations(locations);
      }

    } catch (error) {
      console.error('Error fetching orders:', error);
      Alert.alert('Error', 'Failed to load delivery locations');
    } finally {
      setLoading(false);
    }
  };

  // Fit map to show all customer locations
  const fitMapToLocations = (locations: CustomerLocation[]) => {
    if (locations.length === 0) return;

    let minLat = locations[0].latitude;
    let maxLat = locations[0].latitude;
    let minLng = locations[0].longitude;
    let maxLng = locations[0].longitude;

    locations.forEach(location => {
      minLat = Math.min(minLat, location.latitude);
      maxLat = Math.max(maxLat, location.latitude);
      minLng = Math.min(minLng, location.longitude);
      maxLng = Math.max(maxLng, location.longitude);
    });

    const latitudeDelta = Math.max((maxLat - minLat) * 1.5, 0.01);
    const longitudeDelta = Math.max((maxLng - minLng) * 1.5, 0.01);

    setMapRegion({
      latitude: (minLat + maxLat) / 2,
      longitude: (minLng + maxLng) / 2,
      latitudeDelta,
      longitudeDelta,
    });
  };

  // Get status color
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmed': return '#FFC107';
      case 'preparing': return '#FF9800';
      case 'out_for_delivery': return '#2196F3';
      case 'delivered': return '#4CAF50';
      default: return '#6c757d';
    }
  };

  // Get status icon
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'confirmed': return '📋';
      case 'preparing': return '👨‍🍳';
      case 'out_for_delivery': return '🚚';
      case 'delivered': return '✅';
      default: return '❓';
    }
  };

  useEffect(() => {
    fetchActiveOrders();

    // Set up real-time subscriptions
    const ordersChannel = supabase
      .channel('admin-orders')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, fetchActiveOrders)
      .subscribe();

    const locationsChannel = supabase
      .channel('admin-locations')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'locations' }, fetchActiveOrders)
      .subscribe();

    return () => {
      supabase.removeChannel(ordersChannel);
      supabase.removeChannel(locationsChannel);
    };
  }, []);

  if (loading) {
    return (
      <SafeAreaProvider>
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#4189C8" />
            <Text style={styles.loadingText}>Loading delivery locations...</Text>
          </View>
        </SafeAreaView>
      </SafeAreaProvider>
    );
  }

  return (
    <RequireAdmin>
      <SafeAreaProvider>
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>📍 Customer Location Tracker</Text>
            <TouchableOpacity
              style={styles.refreshButton}
              onPress={fetchActiveOrders}
            >
              <Text style={styles.refreshButtonText}>🔄 Refresh</Text>
            </TouchableOpacity>
          </View>

          {/* Map View */}
          <View style={styles.mapContainer}>
            <MapView
              style={styles.map}
              region={mapRegion}
              showsUserLocation={false}
              showsMyLocationButton={false}
              showsCompass={true}
              showsScale={true}
              zoomEnabled={true}
              scrollEnabled={true}
              rotateEnabled={true}
            >
              {customerLocations.map((location, index) => (
                <Marker
                  key={`${location.order_id}-${index}`}
                  coordinate={{
                    latitude: location.latitude,
                    longitude: location.longitude,
                  }}
                  pinColor={getStatusColor(location.status)}
                  onPress={() => setSelectedOrder(orders.find(o => o.id === location.order_id) || null)}
                >
                  <Callout>
                    <View style={styles.calloutContainer}>
                      <Text style={styles.calloutTitle}>{location.customer_name}</Text>
                      <Text style={styles.calloutAddress}>{location.delivery_address}</Text>
                      <Text style={styles.calloutStatus}>
                        {getStatusIcon(location.status)} {location.status.replace('_', ' ').toUpperCase()}
                      </Text>
                      <Text style={styles.calloutTime}>
                        Updated: {new Date(location.last_updated).toLocaleTimeString()}
                      </Text>
                      {location.accuracy && (
                        <Text style={styles.calloutAccuracy}>
                          Accuracy: ±{location.accuracy.toFixed(1)}m
                        </Text>
                      )}
                    </View>
                  </Callout>
                </Marker>
              ))}
            </MapView>
          </View>

          {/* Orders List */}
          <View style={styles.listContainer}>
            <Text style={styles.listTitle}>Active Deliveries ({orders.length})</Text>
            <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
              {orders.map((order) => (
                <TouchableOpacity
                  key={order.id}
                  style={[
                    styles.orderCard,
                    selectedOrder?.id === order.id && styles.selectedOrderCard
                  ]}
                  onPress={() => setSelectedOrder(order)}
                >
                  <View style={styles.orderHeader}>
                    <Text style={styles.customerName}>{order.customer_name}</Text>
                    <View style={[styles.statusBadge, { backgroundColor: getStatusColor(order.status) }]}>
                      <Text style={styles.statusText}>
                        {getStatusIcon(order.status)} {order.status.replace('_', ' ')}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.deliveryAddress}>{order.delivery_address}</Text>
                  <Text style={styles.orderAmount}>₱{order.total_amount.toLocaleString()}</Text>

                  {order.current_location ? (
                    <View style={styles.locationInfo}>
                      <Text style={styles.locationText}>
                        📍 Lat: {order.current_location.latitude.toFixed(6)}
                      </Text>
                      <Text style={styles.locationText}>
                        📍 Lng: {order.current_location.longitude.toFixed(6)}
                      </Text>
                      <Text style={styles.lastUpdate}>
                        🕒 {new Date(order.current_location.timestamp).toLocaleString()}
                      </Text>
                    </View>
                  ) : (
                    <Text style={styles.noLocationText}>📍 Location not available</Text>
                  )}
                </TouchableOpacity>
              ))}

              {orders.length === 0 && (
                <View style={styles.emptyContainer}>
                  <Text style={styles.emptyText}>No active deliveries</Text>
                </View>
              )}
            </ScrollView>
          </View>
        </SafeAreaView>
      </SafeAreaProvider>
    </RequireAdmin>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1f2937',
    letterSpacing: 0.5,
  },
  refreshButton: {
    backgroundColor: '#4189C8',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    shadowColor: '#4189C8',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  refreshButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  mapContainer: {
    height: Dimensions.get('window').height * 0.45,
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 8,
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
  listContainer: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  listTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1f2937',
    marginBottom: 16,
    letterSpacing: 0.3,
  },
  scrollView: {
    flex: 1,
  },
  orderCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    borderWidth: 1,
    borderColor: '#f3f4f6',
  },
  selectedOrderCard: {
    borderWidth: 2,
    borderColor: '#4189C8',
    elevation: 5,
    shadowOpacity: 0.2,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  customerName: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1f2937',
    flex: 1,
    letterSpacing: 0.2,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  deliveryAddress: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 8,
    lineHeight: 20,
  },
  orderAmount: {
    fontSize: 16,
    fontWeight: '700',
    color: '#4189C8',
    marginBottom: 12,
    letterSpacing: 0.3,
  },
  locationInfo: {
    backgroundColor: '#f8fafc',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  locationText: {
    fontSize: 13,
    color: '#4b5563',
    marginBottom: 4,
    fontFamily: 'monospace',
  },
  lastUpdate: {
    fontSize: 12,
    color: '#9ca3af',
    fontStyle: 'italic',
    marginTop: 4,
  },
  noLocationText: {
    fontSize: 13,
    color: '#f59e0b',
    fontStyle: 'italic',
    textAlign: 'center',
    paddingVertical: 8,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 20,
  },
  emptyText: {
    fontSize: 16,
    color: '#9ca3af',
    textAlign: 'center',
    lineHeight: 24,
  },
  calloutContainer: {
    width: 220,
    padding: 12,
    backgroundColor: '#fff',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  calloutTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1f2937',
    marginBottom: 6,
    letterSpacing: 0.2,
  },
  calloutAddress: {
    fontSize: 13,
    color: '#6b7280',
    marginBottom: 6,
    lineHeight: 18,
  },
  calloutStatus: {
    fontSize: 13,
    color: '#374151',
    marginBottom: 4,
    fontWeight: '600',
  },
  calloutTime: {
    fontSize: 11,
    color: '#9ca3af',
    marginBottom: 4,
    fontStyle: 'italic',
  },
  calloutAccuracy: {
    fontSize: 11,
    color: '#059669',
    fontWeight: '600',
  },
});

export default AdminLocationTracker;