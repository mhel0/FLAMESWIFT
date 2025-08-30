import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  SafeAreaView,
  StyleSheet,
  BackHandler,
  Alert,
  Image,
  ScrollView,
} from 'react-native';
import { useNavigation, DrawerActions } from '@react-navigation/native';
import { Appbar, Button, Card, FAB } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { useCart } from '../../src/components/CartContent';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '../../supabaseClient';

const HomeScreen = () => {
  const navigation = useNavigation();
  const router = useRouter();
  const { addToCart } = useCart();
  const insets = useSafeAreaInsets();

  const [quantity1, setQuantity1] = useState(0);
  const [quantity2, setQuantity2] = useState(0);
  const [quantity3, setQuantity3] = useState(0);
  const [option1, setOption1] = useState<'swap' | 'new'>('swap');
  const [option2, setOption2] = useState<'swap' | 'new'>('swap');
  const [option3, setOption3] = useState<'swap' | 'new'>('swap');

  useEffect(() => {
    const backAction = () => {
      Alert.alert('Hold on!', 'Are you sure you want to exit the app?', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'YES', onPress: () => BackHandler.exitApp() },
      ]);
      return true;
    };
    const backHandler = BackHandler.addEventListener('hardwareBackPress', backAction);
    return () => backHandler.remove();
  }, []);

  const handleAddToCart = async (item: any, qty: number, opt: 'swap' | 'new') => {
    if (qty <= 0) {
      Alert.alert('Quantity required', 'Please select at least 1 item.');
      return;
    }

    const adjustedPrice = Math.max(0, opt === 'swap' ? item.price - 100 : item.price);
    const totalPrice = adjustedPrice * qty;
    const weightValue = parseFloat(item.weight);

    const payload = {
      quantity: qty,
      totalprice: totalPrice,
      renewaltype: opt,
      kilograms: weightValue,
      productname: item.name,
    };

    try {
      const { data, error } = await supabase.from('addtocart').insert([payload]);

      if (error) {
        console.error('❌ Supabase insert error:', error.message);
        Alert.alert('Failed to save to database', error.message);
        return;
      }

      addToCart({ ...item, quantity: qty, option: opt, price: adjustedPrice });
      Alert.alert('✅ Success', `${qty}x ${item.name} (${opt}) added to cart`);
    } catch (err) {
      console.error('❌ Unexpected insert error:', err);
      Alert.alert('Error', 'An unexpected error occurred');
    }
  };

  const products = [
    {
      name: 'Solane',
      image: require('../../assets/images/icon.png'),
      weight: '11',
      price: 900,
      state: { qty: quantity1, setQty: setQuantity1, opt: option1, setOpt: setOption1 },
    },
    {
      name: 'Gasul',
      image: require('../../assets/images/icon.png'),
      weight: '11.5',
      price: 920,
      state: { qty: quantity2, setQty: setQuantity2, opt: option2, setOpt: setOption2 },
    },
    {
      name: 'Phoenix',
      image: require('../../assets/images/icon.png'),
      weight: '10.5',
      price: 880,
      state: { qty: quantity3, setQty: setQuantity3, opt: option3, setOpt: setOption3 },
    },
  ];

  return (
    <View style={styles.container}>
      <SafeAreaView style={{ flex: 1 }}>
        {/* Appbar */}
        <Appbar.Header style={{ backgroundColor: '#fff' }}>
          <Appbar.Action icon="menu" onPress={() => navigation.dispatch(DrawerActions.openDrawer())} />
          <Appbar.Content title="LPG Outlet" titleStyle={{ fontWeight: 'bold', color: '#333' }} />
          <Appbar.Action
            icon="cart"
            size={28}
            onPress={() => router.push('/user/ShoppingCart')}
            color="#007AFF"
          />
        </Appbar.Header>

        <ScrollView
          contentContainerStyle={{ paddingBottom: insets.bottom + 80 }}
          showsVerticalScrollIndicator={false}
        >
          {products.map((item, index) => (
            <Card key={index} style={styles.card}>
              <Card.Content style={styles.content}>
                {/* Product Image */}
                <Image source={item.image} style={styles.image} resizeMode="contain" />

                {/* Info Section Below */}
                <View style={styles.infoContainer}>
                  <View style={styles.textSection}>
                    <Text style={styles.title}>{item.name}</Text>
                    <Text style={styles.subTitle}>{item.weight} kg</Text>
                    <Text style={styles.price}>
                      ₱ {item.state.opt === 'swap' ? item.price - 100 : item.price}
                    </Text>
                  </View>

                  {/* Controls */}
                  <View style={styles.controlsSection}>
                    {/* Quantity Row */}
                    <View style={styles.optionRow}>
                      <TouchableOpacity
                        onPress={() => item.state.setQty(prev => Math.max(0, prev - 1))}
                        style={styles.qtyBtn}
                      >
                        <Text style={styles.qtyText}>-</Text>
                      </TouchableOpacity>
                      <Text style={styles.qtyNumber}>{item.state.qty}</Text>
                      <TouchableOpacity
                        onPress={() => item.state.setQty(prev => prev + 1)}
                        style={styles.qtyBtn}
                      >
                        <Text style={styles.qtyText}>+</Text>
                      </TouchableOpacity>
                    </View>

                    {/* Swap / New */}
                    <View style={styles.cartRow}>
                      <View style={styles.quantityControl}>
                        <TouchableOpacity
                          style={[styles.optionButton, item.state.opt === 'swap' && styles.optionButtonActive]}
                          onPress={() => item.state.setOpt('swap')}
                        >
                          <Text style={styles.optionText}>Swap</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.optionButton, item.state.opt === 'new' && styles.optionButtonActive]}
                          onPress={() => item.state.setOpt('new')}
                        >
                          <Text style={styles.optionText}>New</Text>
                        </TouchableOpacity>
                      </View>

                      <Button
                        mode="contained"
                        style={styles.addToCartBtn}
                        onPress={() => handleAddToCart(item, item.state.qty, item.state.opt)}
                      >
                        Add to Cart
                      </Button>
                    </View>
                  </View>
                </View>
              </Card.Content>
            </Card>
          ))}
        </ScrollView>

        {/* Floating Cart Button */}
        <FAB
          icon="cart"
          onPress={() => router.push('/user/ShoppingCart')}
          style={styles.fab}
          color="#fff"
        />
      </SafeAreaView>
    </View>
  );
};

export default HomeScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ffffff' },
  content: { alignItems: 'center', justifyContent: 'center' },
  card: {
    margin: 10,
    borderRadius: 12,
    borderColor: '#a2a3a4ff',
    borderWidth: 0.2,
    overflow: 'hidden',
    backgroundColor: '#e1e6ecff',
    width: '90%',
    alignSelf: 'center',
  },
  image: { width: 200, height: 250, marginBottom: 10 },
  infoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#BBCCDC',
    padding: 16,
    width: 354,
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
    height: 100,
  },
  textSection: { flex: 1, gap: 4, left: 10 },
  controlsSection: { flex: 1.5, alignItems: 'flex-end', gap: 10 },
  title: { fontSize: 18, fontWeight: 'bold', color: '#2a2a2a' },
  subTitle: { fontSize: 14, color: '#555' },
  price: { fontSize: 16, fontWeight: 'bold', marginTop: 4 },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
    borderRadius: 6,
    borderWidth: 1.7,
    borderColor: 'black',
  },
  optionButton: {
    flex: 1,
    paddingVertical: 2,
    paddingHorizontal: 9,
    borderRadius: 6,
    alignItems: 'center',
    backgroundColor: '#ecececff',
    borderColor: '#313030ff',
    borderWidth: 1.7,
  },
  optionButtonActive: { backgroundColor: '#599feaff' },
  optionText: { color: '#000000ff', fontWeight: '500' },
  cartRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  quantityControl: {
    flexDirection: 'column',
    justifyContent: 'center',
    gap: 4,
    height: 75,
    right: 12,
  },
  qtyBtn: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    backgroundColor: '#ddd',
    borderColor: 'black',
    borderRadius: 4,
  },
  qtyText: { fontSize: 16, fontWeight: 'bold' },
  qtyNumber: { width: 32, textAlign: 'center', fontSize: 16 },
  addToCartBtn: {
    backgroundColor: '#007aff',
    borderRadius: 10,
    height: 40,
    marginLeft: 8,
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
    backgroundColor: '#007AFF',
  },
});
