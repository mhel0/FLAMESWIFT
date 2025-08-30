// app/user/OrderHistory.tsx
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  SafeAreaView,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  Alert,
} from "react-native";
import { DrawerActions, useNavigation } from "@react-navigation/native";
import Icon from "react-native-vector-icons/Feather";
import { supabase } from "../../supabaseClient";
import { useRouter } from "expo-router";

const OrderHistory = () => {
  const navigation = useNavigation();
  const router = useRouter();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<string[]>([]);
  const [selectAll, setSelectAll] = useState(false);

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    setLoading(true);
    const { data: { user }, error: userError } = await supabase.auth.getUser();

    if (userError || !user) {
      console.log("No user logged in");
      setLoading(false);
      return;
    }

    // Fetch orders with their items
    const { data: ordersData, error: ordersError } = await supabase
      .from("orders")
      .select(`
        *,
        order_items (
          id,
          quantity,
          price,
          option,
          product:products (
            id,
            name,
            weight,
            image_url
          )
        )
      `)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (ordersError) {
      console.log("Error fetching orders:", ordersError.message);
    } else {
      setOrders(ordersData || []);
    }
    setLoading(false);
  };

  const toggleSelect = (id: string) => {
    if (selected.includes(id)) {
      setSelected(selected.filter((item) => item !== id));
    } else {
      setSelected([...selected, id]);
    }
  };

  const toggleSelectAll = () => {
    if (selectAll) setSelected([]);
    else setSelected(orders.map((item) => item.id));
    setSelectAll(!selectAll);
  };

  const deleteSelected = async () => {
    if (!selected.length) {
      Alert.alert("No orders selected", "Please select orders to delete.");
      return;
    }

    const { error } = await supabase
      .from("orders")
      .delete()
      .in("id", selected);

    if (error) Alert.alert("Error", error.message);
    else {
      Alert.alert("Deleted", "Selected orders deleted.");
      setOrders(orders.filter((o) => !selected.includes(o.id)));
      setSelected([]);
      setSelectAll(false);
    }
  };

  const deleteOne = async (id: string) => {
    const { error } = await supabase.from("orders").delete().eq("id", id);
    if (error) Alert.alert("Error", error.message);
    else {
      Alert.alert("Deleted", "Order deleted.");
      setOrders(orders.filter((o) => o.id !== id));
      setSelected(selected.filter((s) => s !== id));
    }
  };

  const renderItem = ({ item }: { item: any }) => (
    <View
      style={[
        styles.card,
        selected.includes(item.id) && { backgroundColor: "#ffe5e5" },
      ]}
    >
      <View style={{ flex: 1 }}>
        <View style={styles.orderHeader}>
          <Text style={styles.orderId}>Order #{item.id.substring(0, 8)}</Text>
          <Text style={[styles.statusBadge, getStatusStyle(item.status)]}>
            {item.status.toUpperCase()}
          </Text>
        </View>

        <Text style={styles.totalAmount}>Total: ₱{item.total_amount.toFixed(2)}</Text>
        <Text style={styles.paymentMethod}>Payment: {item.payment_method.toUpperCase()}</Text>

        {/* Display order items */}
        {item.order_items && item.order_items.length > 0 && (
          <View style={styles.itemsContainer}>
            <Text style={styles.itemsTitle}>Items:</Text>
            {item.order_items.map((orderItem: any, index: number) => (
              <View key={index} style={styles.itemRow}>
                <Text style={styles.itemName}>
                  {orderItem.product?.name || 'Product'}
                </Text>
                <Text style={styles.itemDetails}>
                  {orderItem.product?.weight || ''} • Qty: {orderItem.quantity} • ₱{(orderItem.price * orderItem.quantity).toLocaleString()}
                </Text>
              </View>
            ))}
          </View>
        )}

        <Text style={styles.deliveryAddress}>
          Delivery: {item.delivery_address}
        </Text>

        <Text style={styles.date}>
          Ordered: {new Date(item.created_at).toLocaleString()}
        </Text>

        <TouchableOpacity
          style={styles.receiptButton}
          onPress={() =>
            router.push({
              pathname: "/user/Receipt",
              params: { order_id: item.id },
            })
          }
        >
          <Text style={styles.receiptButtonText}>View Receipt</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity onPress={() => deleteOne(item.id)} style={{ marginLeft: 10 }}>
        <Icon name="trash-2" size={22} color="red" />
      </TouchableOpacity>
    </View>
  );

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'pending': return { backgroundColor: '#FFC107', color: '#000' };
      case 'confirmed': return { backgroundColor: '#2196F3', color: '#fff' };
      case 'preparing': return { backgroundColor: '#FF9800', color: '#fff' };
      case 'out_for_delivery': return { backgroundColor: '#9C27B0', color: '#fff' };
      case 'delivered': return { backgroundColor: '#4CAF50', color: '#fff' };
      case 'cancelled': return { backgroundColor: '#F44336', color: '#fff' };
      default: return { backgroundColor: '#666', color: '#fff' };
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <TouchableOpacity
        style={{ alignItems: "baseline", margin: 16 }}
        onPress={() => navigation.dispatch(DrawerActions.openDrawer())}
      >
        <Icon name="menu" size={24} color="#000" />
      </TouchableOpacity>

      <View style={{ flex: 1, marginTop: 10, paddingHorizontal: 16 }}>
        <Text style={styles.title}>Order History</Text>

        {orders.length > 0 && (
          <View style={styles.controls}>
            <TouchableOpacity style={styles.button} onPress={toggleSelectAll}>
              <Text style={styles.buttonText}>
                {selectAll ? "Unselect All" : "Select All"}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.button, { backgroundColor: "red" }]}
              onPress={deleteSelected}
            >
              <Text style={[styles.buttonText, { color: "#fff" }]}>
                Delete Selected
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {loading ? (
          <ActivityIndicator size="large" color="#000" style={{ marginTop: 20 }} />
        ) : orders.length === 0 ? (
          <Text style={{ textAlign: "center", marginTop: 20 }}>
            No orders found.
          </Text>
        ) : (
          <FlatList
            data={orders}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            contentContainerStyle={{ paddingBottom: 20 }}
          />
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F0F0F0" },
  title: { fontSize: 22, fontWeight: "600", marginBottom: 16, textAlign: "center" },
  controls: { flexDirection: "row", justifyContent: "space-between", marginBottom: 16 },
  button: { padding: 10, backgroundColor: "#ddd", borderRadius: 8 },
  buttonText: { fontWeight: "600", color: "#000" },
  card: {
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 3,
  },
  orderHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  orderId: { fontSize: 16, fontWeight: "bold", color: "#333" },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    fontSize: 12,
    fontWeight: "bold",
  },
  totalAmount: { fontSize: 16, fontWeight: "bold", color: "#007AFF", marginBottom: 4 },
  paymentMethod: { fontSize: 14, color: "#666", marginBottom: 8 },
  itemsContainer: { marginBottom: 8 },
  itemsTitle: { fontSize: 14, fontWeight: "600", color: "#333", marginBottom: 4 },
  itemRow: { marginBottom: 4 },
  itemName: { fontSize: 14, fontWeight: "600", color: "#333" },
  itemDetails: { fontSize: 12, color: "#666" },
  deliveryAddress: { fontSize: 14, color: "#666", marginBottom: 4 },
  date: { fontSize: 12, color: "#999", fontStyle: "italic" },
  receiptButton: {
    marginTop: 8,
    backgroundColor: "#2e86de",
    paddingVertical: 6,
    borderRadius: 6,
    alignItems: "center",
  },
  receiptButtonText: { color: "#fff", fontWeight: "bold" },
});

export default OrderHistory;
