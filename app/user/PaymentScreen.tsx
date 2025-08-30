// app/user/PaymentScreen.tsx
import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  SafeAreaView,
  StyleSheet,
  Image,
  Modal,
  Alert,
  ActivityIndicator,
  ScrollView
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { supabase } from "../../supabaseClient";
import { useCart } from "../../src/components/CartContent";

const PaymentScreen = () => {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { cart } = useCart();

  const [selectedMethod, setSelectedMethod] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [orderId, setOrderId] = useState<string | null>(null);
  const [customerName, setCustomerName] = useState<string>("Customer");
  const [selectedItems, setSelectedItems] = useState<any[]>([]);

  // Extract selected indices from params
  const selectedIndices = params.selectedIndices ? JSON.parse(params.selectedIndices as string) : [];

  // Calculate order details from selected cart items
  const orderDetails = React.useMemo(() => {
    const items = selectedIndices.map((index: number) => cart[index]).filter(Boolean);
    setSelectedItems(items);

    const total = items.reduce((sum: number, item: any) => sum + (item.price * item.quantity), 0);
    return {
      items,
      total,
      itemCount: items.length
    };
  }, [selectedIndices, cart]);

  // Get current user and customer name
  useEffect(() => {
    const getUserAndProfile = async () => {
      try {
        // Get current user
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        if (userError || !user) {
          console.log("No user logged in");
          return;
        }

        setUserId(user.id);

        // Get customer name from users table
        const { data: userData, error: profileError } = await supabase
          .from("users")
          .select("full_name")
          .eq("id", user.id)
          .single();

        if (profileError) {
          console.log("Error fetching user:", profileError.message);
          setCustomerName("Customer");
        } else if (userData) {
          setCustomerName(userData.full_name || "Customer");
        }
      } catch (error) {
        console.error("Error in getUserAndProfile:", error);
      }
    };

    getUserAndProfile();
  }, []);

  const handleContinue = async () => {
    if (!selectedMethod) {
      Alert.alert("Select Payment", "Please select a payment method first.");
      return;
    }

    if (!userId) {
      Alert.alert("Error", "No user is signed in.");
      return;
    }

    if (orderDetails.items.length === 0) {
      Alert.alert("Error", "No items selected for purchase.");
      return;
    }

    setLoading(true);

    try {
      // Get delivery address from user profile
      const { data: userData, error: userError } = await supabase
        .from("users")
        .select("address")
        .eq("id", userId)
        .single();

      if (userError || !userData?.address) {
        Alert.alert("Error", "Please update your delivery address in your profile.");
        return;
      }

      // Prepare order data
      const orderData = {
        user_id: userId,
        total_amount: orderDetails.total,
        payment_method: selectedMethod,
        status: "pending",
        delivery_address: userData.address,
        notes: `Order with ${orderDetails.itemCount} item(s)`
      };

      console.log("Saving order data:", orderData);

      // Insert into orders table
      const { data: orderResult, error: orderError } = await supabase
        .from("orders")
        .insert([orderData])
        .select()
        .single();

      if (orderError) {
        console.error("Error saving order:", orderError);
        Alert.alert("Error", "Could not save order: " + orderError.message);
        return;
      }

      const orderId = orderResult.id;

      // Insert order items and update inventory
      for (const item of orderDetails.items) {
        // Find product by name to get product_id (this is a limitation of current cart structure)
        const { data: products, error: productError } = await supabase
          .from("products")
          .select("id, stock_quantity")
          .eq("name", item.name)
          .eq("is_active", true)
          .limit(1);

        if (productError || !products || products.length === 0) {
          console.error("Product not found:", item.name);
          continue;
        }

        const product = products[0];

        // Check stock availability
        if (product.stock_quantity < item.quantity) {
          Alert.alert("Error", `Insufficient stock for ${item.name}. Available: ${product.stock_quantity}`);
          return;
        }

        // Insert order item
        const { error: itemError } = await supabase
          .from("order_items")
          .insert({
            order_id: orderId,
            product_id: product.id,
            quantity: item.quantity,
            price: item.price,
            option: item.option
          });

        if (itemError) {
          console.error("Error saving order item:", itemError);
          continue;
        }

        // Update product stock
        const newStock = product.stock_quantity - item.quantity;
        const { error: stockError } = await supabase
          .from("products")
          .update({ stock_quantity: newStock })
          .eq("id", product.id);

        if (stockError) {
          console.error("Error updating stock:", stockError);
        }

        // Create stock alert if stock is low
        if (newStock <= 10) {
          await supabase
            .from("stock_alerts")
            .insert({
              product_id: product.id,
              product_name: item.name,
              current_stock: newStock,
              threshold: 10,
              alert_type: newStock <= 0 ? "out_of_stock" : "low_stock"
            });
        }
      }

      // Save the order ID
      setOrderId(orderId);

      // Clear the cart after successful order
      // Note: We can't call clearCart here because it's not in scope
      // The cart should be cleared when the user navigates back or in the success flow

      // Show success modal
      setShowModal(true);

    } catch (err: any) {
      console.error("Unexpected error:", err);
      Alert.alert("Error", "Something went wrong: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleModalOk = () => {
    setShowModal(false);

    // Clear the cart after successful order
    // Note: Since clearCart is not available here, we'll clear it in the Receipt screen
    // or the user can manually clear it from the cart

    // Navigate to receipt screen with order ID
    router.push({
      pathname: "/user/Receipt",
      params: {
        order_id: orderId,
        customer_name: customerName,
        payment_method: selectedMethod || "",
        clear_cart: "true"
      }
    });
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007bff" />
        <Text style={styles.loadingText}>Processing your order...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.header}>Choose Payment Method</Text>

        {/* Payment Options */}
        <View style={styles.paymentOptions}>
          {/* COD */}
          <TouchableOpacity
            style={[styles.optionBox, selectedMethod === "cod" && styles.selectedBox]}
            onPress={() => setSelectedMethod("cod")}
          >
            <Image source={require("../../assets/cod.png")} style={styles.icon} />
            <Text style={styles.optionText}>Cash on Delivery</Text>
          </TouchableOpacity>

          {/* GCash */}
          <TouchableOpacity
            style={[styles.optionBox, selectedMethod === "gcash" && styles.selectedBox]}
            onPress={() => setSelectedMethod("gcash")}
          >
            <Image source={require("../../assets/gcash.png")} style={styles.icon} />
            <Text style={styles.optionText}>GCash</Text>
          </TouchableOpacity>
        </View>

        {/* Order Summary */}
        <View style={styles.summaryBox}>
          <Text style={styles.summaryTitle}>Order Summary</Text>

          <Text style={styles.itemsCount}>{orderDetails.itemCount} item(s) selected</Text>

          {orderDetails.items.map((item: any, index: number) => (
            <View key={index} style={styles.itemRow}>
              <View style={styles.itemDetails}>
                <Text style={styles.itemName}>{item.name}</Text>
                <Text style={styles.itemInfo}>
                  {item.weight} • {item.option} • Qty: {item.quantity}
                </Text>
                <Text style={styles.itemPrice}>₱{(item.price * item.quantity).toLocaleString()}</Text>
              </View>
            </View>
          ))}

          <View style={styles.divider} />

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Total Amount:</Text>
            <Text style={styles.totalPrice}>₱{orderDetails.total.toFixed(2)}</Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Customer:</Text>
            <Text style={styles.detailValue}>{customerName}</Text>
          </View>
        </View>

        {/* Continue Button */}
        <TouchableOpacity 
          style={[styles.continueButton, (!selectedMethod || loading) && styles.disabledButton]} 
          onPress={handleContinue}
          disabled={!selectedMethod || loading}
        >
          <Text style={styles.continueText}>
            {loading ? "Processing..." : "Continue to Payment"}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Thank You Modal */}
      <Modal visible={showModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Thank you! 🎉</Text>
            <Text style={styles.modalMessage}>
              Your order with {orderDetails.itemCount} item(s) has been placed successfully.
            </Text>

            <TouchableOpacity
              style={styles.okButton}
              onPress={handleModalOk}
            >
              <Text style={styles.okText}>View Receipt</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },

  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#fff",
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: "#666",
  },
  header: {
    fontSize: 24,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 30,
    color: "#333",
  },
  paymentOptions: {
    marginBottom: 20,
  },
  optionBox: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#ddd",
    borderRadius: 12,
    padding: 15,
    marginBottom: 15,
    backgroundColor: "#fafafa",
  },
  selectedBox: {
    borderColor: "#007bff",
    backgroundColor: "#e6f2ff",
  },
  optionText: {
    fontSize: 16,
    fontWeight: "600",
    marginLeft: 12,
    color: "#333",
  },
  icon: {
    width: 35,
    height: 35,
    resizeMode: "contain",
  },
  summaryBox: {
    backgroundColor: "#f8f9fa",
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#e9ecef",
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 15,
    color: "#495057",
    textAlign: "center",
  },
  itemsCount: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
    marginBottom: 15,
  },
  itemRow: {
    marginBottom: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#e9ecef",
  },
  itemDetails: {
    flex: 1,
  },
  itemName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 4,
  },
  itemInfo: {
    fontSize: 14,
    color: "#666",
    marginBottom: 4,
  },
  itemPrice: {
    fontSize: 16,
    fontWeight: "600",
    color: "#007bff",
  },
  divider: {
    height: 1,
    backgroundColor: "#e9ecef",
    marginVertical: 15,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
    paddingVertical: 4,
  },
  detailLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#555",
  },
  detailValue: {
    fontSize: 14,
    color: "#333",
  },
  totalPrice: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#007bff",
  },
  continueButton: {
    backgroundColor: "#007bff",
    paddingVertical: 16,
    borderRadius: 12,
    marginTop: 10,
  },
  disabledButton: {
    backgroundColor: "#ccc",
  },
  continueText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
    textAlign: "center",
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  modalBox: {
    backgroundColor: "white",
    padding: 25,
    borderRadius: 16,
    width: "85%",
    alignItems: "center",
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 12,
    color: "#333",
  },
  modalMessage: {
    fontSize: 16,
    textAlign: "center",
    marginBottom: 20,
    color: "#666",
    lineHeight: 22,
  },
  okButton: {
    backgroundColor: "#007bff",
    paddingVertical: 12,
    paddingHorizontal: 35,
    borderRadius: 8,
  },
  okText: {
    color: "white",
    fontWeight: "bold",
    fontSize: 16,
  },
});

export default PaymentScreen;