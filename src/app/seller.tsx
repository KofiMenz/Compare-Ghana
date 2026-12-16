import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { addProduct, getMyProducts, getMyShop, isSeller, registerShop } from '../services/seller';
import { getOrdersForShop, updateOrderStatus } from '../services/orders';
import { Order, Product, Shop } from '../types';
import { colors, radius } from '../config/theme';
import { CATEGORIES, BRANDS, GHANA_REGIONS, Region } from '../config/ghana';
import PriceTag from '../components/PriceTag';

export default function SellerScreen() {
  const { user, firebaseReady } = useAuth();
  const router = useRouter();
  const [shop, setShop] = useState<Shop | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  // Shop registration form
  const [shopName, setShopName] = useState('');
  const [shopRegion, setShopRegion] = useState<Region>('Greater Accra');
  const [shopPhone, setShopPhone] = useState('');
  const [shopAddress, setShopAddress] = useState('');
  const [registering, setRegistering] = useState(false);

  // Product form
  const [pName, setPName] = useState('');
  const [pBrand, setPBrand] = useState('');
  const [pCategory, setPCategory] = useState<string>(CATEGORIES[0]);
  const [pPrice, setPPrice] = useState('');
  const [pDesc, setPDesc] = useState('');
  const [adding, setAdding] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [s, prods] = await Promise.all([getMyShop(), getMyProducts()]);
      setShop(s);
      setProducts(prods);
      if (s) setOrders(await getOrdersForShop(s.id));
      else setOrders([]);
    } catch {
      // not signed in or firebase off
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) refresh();
    else setLoading(false);
  }, [user, refresh]);

  const submitShop = async () => {
    if (!shopName.trim()) {
      Alert.alert('Shop name required');
      return;
    }
    setRegistering(true);
    try {
      await registerShop({
        name: shopName,
        region: shopRegion,
        phone: shopPhone,
        address: shopAddress,
      });
      await refresh();
    } catch (e) {
      Alert.alert('Registration failed', e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setRegistering(false);
    }
  };

  const submitProduct = async () => {
    const price = parseFloat(pPrice);
    if (!pName.trim() || !pBrand.trim() || isNaN(price) || price <= 0) {
      Alert.alert('Check details', 'Name, brand and a valid price are required.');
      return;
    }
    setAdding(true);
    try {
      await addProduct({
        name: pName,
        brand: pBrand,
        category: pCategory,
        description: pDesc,
        price,
      });
      setPName(''); setPBrand(''); setPPrice(''); setPDesc('');
      await refresh();
      Alert.alert('Product listed', 'Your product is now live on Compare Ghana.');
    } catch (e) {
      Alert.alert('Could not add product', e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setAdding(false);
    }
  };

  if (!user) {
    return (
      <View style={styles.container}>
        <View style={styles.emptyCard}>
          <Ionicons name="storefront-outline" size={56} color={colors.primary} />
          <Text style={styles.emptyTitle}>Seller Centre</Text>
          <Text style={styles.emptyText}>Sign in to register your shop and start selling on Compare Ghana.</Text>
          <TouchableOpacity style={styles.primaryBtn} onPress={() => router.push('/auth/login')}>
            <Text style={styles.primaryBtnText}>Sign In</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (!firebaseReady) {
    return (
      <View style={styles.container}>
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>Seller Centre unavailable</Text>
          <Text style={styles.emptyText}>Firebase is not configured yet. Set EXPO_PUBLIC_FIREBASE_* in .env to enable selling.</Text>
        </View>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 60 }} />
      </View>
    );
  }

  // Not yet a seller → registration form
  if (!isSeller(user) || !shop) {
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.scroll}>
        <View style={styles.card}>
          <Ionicons name="storefront" size={40} color={colors.primary} />
          <Text style={styles.cardTitle}>Register your shop</Text>
          <Text style={styles.cardSub}>List products and reach customers across Ghana.</Text>

          <TextInput style={styles.input} placeholder="Shop name *" value={shopName} onChangeText={setShopName} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
            {GHANA_REGIONS.map((r) => (
              <TouchableOpacity
                key={r}
                style={[styles.chip, shopRegion === r && styles.chipActive]}
                onPress={() => setShopRegion(r)}
              >
                <Text style={[styles.chipText, shopRegion === r && styles.chipTextActive]}>{r}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <TextInput style={styles.input} placeholder="Phone (e.g. +233 24 000 0000)" value={shopPhone} onChangeText={setShopPhone} keyboardType="phone-pad" />
          <TextInput style={styles.input} placeholder="Address / area" value={shopAddress} onChangeText={setShopAddress} />

          <TouchableOpacity style={[styles.primaryBtn, registering && { opacity: 0.6 }]} disabled={registering} onPress={submitShop}>
            <Text style={styles.primaryBtnText}>{registering ? 'Registering…' : 'Register Shop'}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  // Seller dashboard
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scroll}>
      <View style={styles.card}>
        <View style={styles.shopRow}>
          <Ionicons name="checkmark-circle" size={22} color={colors.success} />
          <View style={{ flex: 1 }}>
            <Text style={styles.shopName}>{shop.name}</Text>
            <Text style={styles.shopMeta}>{shop.region}{shop.phone ? ` · ${shop.phone}` : ''}</Text>
          </View>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>My Products ({products.length})</Text>
        {products.length === 0 ? (
          <Text style={styles.emptyText}>No products yet — add your first below.</Text>
        ) : (
          products.map((p) => (
            <View key={p.id} style={styles.productRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.productName}>{p.name}</Text>
                <Text style={styles.productMeta}>{p.brand} · {p.category}</Text>
              </View>
              <PriceTag price={p.offers[0]?.price ?? 0} />
            </View>
          ))
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Orders ({orders.length})</Text>
        {orders.length === 0 ? (
          <Text style={styles.emptyText}>No orders yet. Orders appear here after customers pay.</Text>
        ) : (
          orders.map((o) => (
            <View key={o.id} style={styles.orderRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.productName}>{o.productName}</Text>
                <Text style={styles.productMeta}>
                  {o.userName ?? 'Customer'} · {o.paymentReference}
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 4 }}>
                <PriceTag price={o.amount} size="sm" />
                <View style={styles.statusRow}>
                  <Text style={[styles.statusText, o.status === 'paid' && { color: colors.primary }]}>
                    {o.status.toUpperCase()}
                  </Text>
                  {o.status === 'paid' && o.id && (
                    <TouchableOpacity
                      onPress={async () => {
                        await updateOrderStatus(o.id!, 'fulfilled');
                        await refresh();
                      }}
                    >
                      <Text style={styles.fulfilLink}>Mark fulfilled</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            </View>
          ))
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Add a Product</Text>
        <TextInput style={styles.input} placeholder="Product name *" value={pName} onChangeText={setPName} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {BRANDS.map((b) => (
            <TouchableOpacity key={b} style={[styles.chip, pBrand === b && styles.chipActive]} onPress={() => setPBrand(b)}>
              <Text style={[styles.chipText, pBrand === b && styles.chipTextActive]}>{b}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {CATEGORIES.map((c) => (
            <TouchableOpacity key={c} style={[styles.chip, pCategory === c && styles.chipActive]} onPress={() => setPCategory(c)}>
              <Text style={[styles.chipText, pCategory === c && styles.chipTextActive]}>{c}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        <TextInput style={styles.input} placeholder="Price in GH₵ *" value={pPrice} onChangeText={setPPrice} keyboardType="decimal-pad" />
        <TextInput style={[styles.input, styles.textArea]} placeholder="Description (optional)" value={pDesc} onChangeText={setPDesc} multiline />
        <TouchableOpacity style={[styles.primaryBtn, adding && { opacity: 0.6 }]} disabled={adding} onPress={submitProduct}>
          <Text style={styles.primaryBtnText}>{adding ? 'Listing…' : 'List Product'}</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: 16, gap: 14, paddingBottom: 40 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 10,
  },
  cardTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  cardSub: { fontSize: 13, color: colors.textMuted },
  emptyCard: { alignItems: 'center', padding: 32, gap: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: colors.text, textAlign: 'center' },
  emptyText: { fontSize: 13, color: colors.textMuted, textAlign: 'center' },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    color: colors.text,
    backgroundColor: colors.background,
  },
  textArea: { minHeight: 70, textAlignVertical: 'top' },
  chipRow: { gap: 8, paddingRight: 16 },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: colors.background,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 12, color: colors.text },
  chipTextActive: { color: '#fff' },
  primaryBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 6,
  },
  primaryBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  shopRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  shopName: { fontSize: 16, fontWeight: '700', color: colors.text },
  shopMeta: { fontSize: 12, color: colors.textMuted },
  productRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 10,
  },
  productName: { fontSize: 14, fontWeight: '600', color: colors.text },
  productMeta: { fontSize: 12, color: colors.textMuted },
  orderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 10,
  },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statusText: { fontSize: 10, fontWeight: '800', color: colors.textMuted, letterSpacing: 0.5 },
  fulfilLink: { fontSize: 11, color: colors.primary, fontWeight: '700' },
});
