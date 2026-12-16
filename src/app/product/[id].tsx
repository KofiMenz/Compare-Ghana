import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useCatalogue } from '../../hooks/useCatalogue';
import { useFavourites, useCompareList } from '../../hooks/useFavourites';
import { useAuth } from '../../context/AuthContext';
import { colors, radius } from '../../config/theme';
import { lowestPrice, submitEnquiry } from '../../services/products';
import PriceTag from '../../components/PriceTag';
import Stars from '../../components/Stars';
import EmptyState from '../../components/EmptyState';

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { products, loading } = useCatalogue();
  const { isFavourite, toggle } = useFavourites();
  const { inCompare, toggle: toggleCompare } = useCompareList();
  const { user } = useAuth();

  const product = products.find((p) => p.id === id);
  const [enquiryShop, setEnquiryShop] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [phone, setPhone] = useState('');
  const [sending, setSending] = useState(false);

  const offers = useMemo(
    () => (product ? [...product.offers].sort((a, b) => a.price - b.price) : []),
    [product],
  );
  const bestPrice = product ? lowestPrice(product) : 0;

  if (!loading && !product) {
    return (
      <View style={styles.container}>
        <EmptyState icon="cube-outline" title="Product not found" />
      </View>
    );
  }

  const sendEnquiry = async (shopId: string, shopName: string) => {
    if (!message.trim()) {
      Alert.alert('Message required', 'Please write a message for the shop.');
      return;
    }
    setSending(true);
    try {
      await submitEnquiry({
        productId: product!.id,
        productName: product!.name,
        shopId,
        shopName,
        userId: user?.uid,
        userName: user?.displayName ?? undefined,
        userPhone: phone.trim() || user?.phone || undefined,
        message: message.trim(),
      });
      setEnquiryShop(null);
      setMessage('');
      Alert.alert('Enquiry sent', `Your enquiry to ${shopName} has been sent. They will contact you shortly.`);
    } catch (e) {
      Alert.alert('Could not send', e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setSending(false);
    }
  };

  if (!product) return null;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.imageBox}>
        <Ionicons name="hardware-chip-outline" size={72} color={colors.primary} />
        <View style={styles.actionRow}>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => toggle(product.id)}
          >
            <Ionicons
              name={isFavourite(product.id) ? 'heart' : 'heart-outline'}
              size={20}
              color={isFavourite(product.id) ? colors.danger : colors.text}
            />
            <Text style={styles.actionText}>Save</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionBtn} onPress={() => toggleCompare(product.id)}>
            <Ionicons
              name={inCompare(product.id) ? 'git-compare' : 'git-compare-outline'}
              size={20}
              color={inCompare(product.id) ? colors.primary : colors.text}
            />
            <Text style={styles.actionText}>Compare</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.brand}>{product.brand}</Text>
        <Text style={styles.name}>{product.name}</Text>
        {product.rating !== undefined && <Stars rating={product.rating} count={product.reviewCount} />}
        {product.description && <Text style={styles.desc}>{product.description}</Text>}
        <View style={styles.priceLine}>
          <Text style={styles.priceLabel}>From</Text>
          <PriceTag price={bestPrice} size="lg" />
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Specifications</Text>
        {product.specs.map((s) => (
          <View key={s.label} style={styles.specRow}>
            <Text style={styles.specLabel}>{s.label}</Text>
            <Text style={styles.specValue}>{s.value}</Text>
          </View>
        ))}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>
          Prices from {offers.filter((o) => o.available).length} shops
        </Text>
        {offers.map((o, i) => (
          <View key={`${o.shopId}-${i}`} style={[styles.offerRow, i === 0 && styles.bestOffer]}>
            <View style={styles.offerInfo}>
              <View style={styles.shopNameRow}>
                <Text style={styles.shopName}>{o.shopName}</Text>
                {i === 0 && o.available && (
                  <View style={styles.bestBadge}>
                    <Text style={styles.bestBadgeText}>BEST PRICE</Text>
                  </View>
                )}
              </View>
              <Text style={styles.shopRegion}>{o.shopRegion ?? ''}</Text>
              {o.promoCode && (
                <Text style={styles.promo}>
                  {o.promoCode}
                  {o.promoNote ? ` — ${o.promoNote}` : ''}
                </Text>
              )}
            </View>
            <View style={styles.offerRight}>
              <PriceTag price={o.price} color={i === 0 ? colors.success : colors.text} />
              <View style={styles.offerActions}>
                {o.available && (
                  <TouchableOpacity
                    style={styles.buyBtn}
                    onPress={() =>
                      router.push({
                        pathname: '/checkout',
                        params: {
                          productId: product.id,
                          productName: product.name,
                          shopId: o.shopId,
                          shopName: o.shopName,
                          price: String(o.price),
                        },
                      })
                    }
                  >
                    <Text style={styles.buyBtnText}>Buy</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  style={styles.enquireBtn}
                  onPress={() => {
                    setEnquiryShop(o.shopId);
                    setMessage(`Hi, I'm interested in the ${product.name}. Is it still available?`);
                  }}
                >
                  <Text style={styles.enquireBtnText}>Enquire</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        ))}
        {!offers.some((o) => o.available) && (
          <Text style={styles.outOfStock}>Currently out of stock everywhere.</Text>
        )}
      </View>

      {/* Enquiry form */}
      {enquiryShop && (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Send Enquiry</Text>
          <TextInput
            style={styles.input}
            placeholder="Your name"
            value={user?.displayName ?? ''}
            editable={false}
          />
          <TextInput
            style={styles.input}
            placeholder="Your phone (e.g. +233 24 000 0000)"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />
          <TextInput
            style={[styles.input, styles.messageInput]}
            placeholder="Your message"
            value={message}
            onChangeText={setMessage}
            multiline
          />
          <View style={styles.enquiryActions}>
            <TouchableOpacity style={styles.cancelBtn} onPress={() => setEnquiryShop(null)}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.sendBtn, sending && { opacity: 0.6 }]}
              disabled={sending}
              onPress={() => {
                const shop = offers.find((o) => o.shopId === enquiryShop);
                if (shop) sendEnquiry(shop.shopId, shop.shopName);
              }}
            >
              <Text style={styles.sendBtnText}>{sending ? 'Sending…' : 'Send'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 12, paddingBottom: 40 },
  imageBox: {
    backgroundColor: '#EAF4EF',
    borderRadius: radius.lg,
    height: 200,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  actionRow: { position: 'absolute', top: 12, right: 12, flexDirection: 'row', gap: 8 },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surface,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: colors.border,
  },
  actionText: { fontSize: 13, fontWeight: '600', color: colors.text },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 12,
    gap: 8,
  },
  brand: { fontSize: 12, fontWeight: '700', color: colors.primary, textTransform: 'uppercase' },
  name: { fontSize: 20, fontWeight: '700', color: colors.text },
  desc: { fontSize: 14, color: colors.textMuted, lineHeight: 20 },
  priceLine: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 4 },
  priceLabel: { fontSize: 13, color: colors.textMuted },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  specRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 12,
  },
  specLabel: { fontSize: 13, color: colors.textMuted, flex: 1 },
  specValue: { fontSize: 13, color: colors.text, fontWeight: '600', flex: 1.4, textAlign: 'right' },
  offerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 12,
  },
  bestOffer: { backgroundColor: '#F0FAF5', marginHorizontal: -16, paddingHorizontal: 16 },
  offerInfo: { flex: 1, gap: 2 },
  shopNameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  shopName: { fontSize: 14, fontWeight: '700', color: colors.text },
  bestBadge: { backgroundColor: colors.success, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  bestBadgeText: { fontSize: 9, fontWeight: '800', color: '#fff', letterSpacing: 0.5 },
  shopRegion: { fontSize: 12, color: colors.textMuted },
  promo: { fontSize: 12, color: colors.accent, fontWeight: '600' },
  offerRight: { alignItems: 'flex-end', gap: 6 },
  offerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  buyBtn: {
    backgroundColor: colors.accent,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  buyBtnText: { color: '#fff', fontSize: 12, fontWeight: '800' },
  enquireBtn: {
    backgroundColor: colors.primary,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  enquireBtnText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  outOfStock: { fontSize: 13, color: colors.textMuted, fontStyle: 'italic' },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.text,
    backgroundColor: colors.background,
  },
  messageInput: { minHeight: 80, textAlignVertical: 'top' },
  enquiryActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 4 },
  cancelBtn: { paddingHorizontal: 16, paddingVertical: 10 },
  cancelText: { color: colors.textMuted, fontWeight: '600' },
  sendBtn: { backgroundColor: colors.primary, borderRadius: radius.sm, paddingHorizontal: 20, paddingVertical: 10 },
  sendBtnText: { color: '#fff', fontWeight: '700' },
});
