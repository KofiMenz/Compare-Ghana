import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { collection, addDoc, getDocs, serverTimestamp } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../config/firebase';
import { useAuth } from '../context/AuthContext';
import { isAdmin } from '../services/seller';
import { colors, radius } from '../config/theme';
import { CATEGORIES, BRANDS, GHANA_REGIONS } from '../config/ghana';
import { getProducts, getShops, getPromotions } from '../services/products';

export default function AdminScreen() {
  const { user } = useAuth();
  const [counts, setCounts] = useState({ products: 0, shops: 0, promotions: 0 });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  // Quick-add forms
  const [prodName, setProdName] = useState('');
  const [prodBrand, setProdBrand] = useState('');
  const [prodCategory, setProdCategory] = useState<string>(CATEGORIES[0]);
  const [prodPrice, setProdPrice] = useState('');
  const [promoTitle, setPromoTitle] = useState('');
  const [promoCode, setPromoCode] = useState('');
  const [promoDesc, setPromoDesc] = useState('');

  const refresh = useCallback(async () => {
    const [p, s, pr] = await Promise.all([getProducts(), getShops(), getPromotions()]);
    setCounts({ products: p.length, shops: s.length, promotions: pr.length });
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  if (!user) {
    return (
      <View style={styles.container}>
        <Text style={styles.denied}>Sign in to access the admin panel.</Text>
      </View>
    );
  }
  if (!isAdmin(user)) {
    return (
      <View style={styles.container}>
        <Ionicons name="lock-closed" size={48} color={colors.border} />
        <Text style={styles.denied}>Admins only. Your role: {user.role}</Text>
      </View>
    );
  }
  if (!isFirebaseConfigured) {
    return (
      <View style={styles.container}>
        <Text style={styles.denied}>Firebase is not configured. Admin functions need a live backend.</Text>
      </View>
    );
  }

  const addProduct = async () => {
    const price = parseFloat(prodPrice);
    if (!prodName.trim() || !prodBrand.trim() || isNaN(price) || price <= 0) {
      Alert.alert('Check details', 'Name, brand and valid price are required.');
      return;
    }
    setBusy(true);
    try {
      await addDoc(collection(db!, 'products'), {
        name: prodName.trim(),
        brand: prodBrand.trim(),
        category: prodCategory,
        specs: [],
        offers: [{ shopName: 'Compare Ghana Deals', price, currency: 'GHS', available: true, shopId: 'admin' }],
        createdAt: serverTimestamp(),
      });
      setProdName(''); setProdBrand(''); setProdPrice('');
      await refresh();
      Alert.alert('Product added');
    } catch (e) {
      Alert.alert('Failed', e instanceof Error ? e.message : 'Try again.');
    } finally {
      setBusy(false);
    }
  };

  const addPromotion = async () => {
    if (!promoTitle.trim()) {
      Alert.alert('Title required');
      return;
    }
    setBusy(true);
    try {
      await addDoc(collection(db!, 'promotions'), {
        title: promoTitle.trim(),
        code: promoCode.trim() || undefined,
        description: promoDesc.trim() || undefined,
        createdAt: serverTimestamp(),
      });
      setPromoTitle(''); setPromoCode(''); setPromoDesc('');
      await refresh();
      Alert.alert('Promotion added');
    } catch (e) {
      Alert.alert('Failed', e instanceof Error ? e.message : 'Try again.');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 60 }} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scroll}>
      <Text style={styles.pageTitle}>Admin Dashboard</Text>

      <View style={styles.statsRow}>
        {[
          { label: 'Products', value: counts.products },
          { label: 'Shops', value: counts.shops },
          { label: 'Promotions', value: counts.promotions },
        ].map((s) => (
          <View key={s.label} style={styles.statCard}>
            <Text style={styles.statValue}>{s.value}</Text>
            <Text style={styles.statLabel}>{s.label}</Text>
          </View>
        ))}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Add Product</Text>
        <TextInput style={styles.input} placeholder="Product name" value={prodName} onChangeText={setProdName} />
        <TextInput style={styles.input} placeholder="Brand" value={prodBrand} onChangeText={setProdBrand} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {CATEGORIES.map((c) => (
            <TouchableOpacity key={c} style={[styles.chip, prodCategory === c && styles.chipActive]} onPress={() => setProdCategory(c)}>
              <Text style={[styles.chipText, prodCategory === c && styles.chipTextActive]}>{c}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        <TextInput style={styles.input} placeholder="Price (GH₵)" value={prodPrice} onChangeText={setProdPrice} keyboardType="decimal-pad" />
        <TouchableOpacity style={styles.btn} disabled={busy} onPress={addProduct}>
          <Text style={styles.btnText}>Add Product</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Add Promotion</Text>
        <TextInput style={styles.input} placeholder="Title" value={promoTitle} onChangeText={setPromoTitle} />
        <TextInput style={styles.input} placeholder="Promo code (optional)" value={promoCode} onChangeText={setPromoCode} />
        <TextInput style={[styles.input, styles.textArea]} placeholder="Description" value={promoDesc} onChangeText={setPromoDesc} multiline />
        <TouchableOpacity style={styles.btn} disabled={busy} onPress={addPromotion}>
          <Text style={styles.btnText}>Add Promotion</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Quick actions</Text>
        <Text style={styles.note}>
          Full product/seller/order management and analytics are on the Phase 2 roadmap. Manage data directly in
          the Firebase console for now, or request the admin web dashboard.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: 16, gap: 14, paddingBottom: 40 },
  pageTitle: { fontSize: 22, fontWeight: '800', color: colors.text },
  denied: { textAlign: 'center', color: colors.textMuted, marginTop: 80, fontSize: 15 },
  statsRow: { flexDirection: 'row', gap: 10 },
  statCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    alignItems: 'center',
    gap: 4,
  },
  statValue: { fontSize: 24, fontWeight: '800', color: colors.primary },
  statLabel: { fontSize: 12, color: colors.textMuted },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 10,
  },
  cardTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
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
  textArea: { minHeight: 60, textAlignVertical: 'top' },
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
  btn: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 13, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  note: { fontSize: 13, color: colors.textMuted, lineHeight: 19 },
});
