import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Ionicons } from '@expo/vector-icons';
import { PAYMENT_PROVIDERS, getPaymentProvider, PaymentProviderName } from '../services/payments';
import { useAuth } from '../context/AuthContext';
import { colors, radius } from '../config/theme';
import { formatGhs } from '../utils/format';

export default function CheckoutScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const params = useLocalSearchParams<{
    productId: string;
    productName: string;
    shopId: string;
    shopName: string;
    price: string;
  }>();

  const price = parseFloat(params.price ?? '0');
  const [provider, setProvider] = useState<PaymentProviderName>('paystack');
  const [step, setStep] = useState<'review' | 'processing' | 'done'>('review');
  const [reference, setReference] = useState<string | null>(null);

  const pay = async () => {
    if (!user?.email) {
      Alert.alert('Sign in required', 'Please sign in to complete a purchase.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign in', onPress: () => router.push('/auth/login') },
      ]);
      return;
    }
    setStep('processing');
    try {
      const p = getPaymentProvider(provider);
      const init = await p.initialize(price, user.email, {
        productId: params.productId,
        shopId: params.shopId,
        productName: params.productName,
        shopName: params.shopName,
        userId: user.uid,
        userName: user.displayName ?? '',
      });
      setReference(init.reference);

      if (init.checkoutUrl) {
        await WebBrowser.openBrowserAsync(init.checkoutUrl);
      }

      // After the browser closes, verify with the backend. On success the
      // Cloud Function records the payment AND creates the order — the
      // client never writes orders directly.
      const result = await p.verify(init.reference);
      if (result.status === 'success') {
        setStep('done');
      } else {
        Alert.alert(
          'Payment ' + result.status,
          'If you completed payment, it may take a moment to reflect. Reference: ' + init.reference,
        );
        setStep('review');
      }
    } catch (e) {
      setStep('review');
      Alert.alert(
        'Payment unavailable',
        e instanceof Error ? e.message : 'The payment backend is not configured yet.',
      );
    }
  };

  if (step === 'done') {
    return (
      <View style={styles.container}>
        <View style={styles.successCard}>
          <Ionicons name="checkmark-circle" size={72} color={colors.success} />
          <Text style={styles.successTitle}>Payment successful</Text>
          <Text style={styles.successText}>
            Your payment of {formatGhs(price)} to {params.shopName} was confirmed.
            {'\n'}Reference: {reference}
          </Text>
          <Text style={styles.note}>
            The shop will contact you to arrange pickup or delivery.
          </Text>
          <TouchableOpacity style={styles.btn} onPress={() => router.back()}>
            <Text style={styles.btnText}>Done</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scroll}>
      <View style={styles.card}>
        <Text style={styles.section}>Order summary</Text>
        <Text style={styles.product}>{params.productName}</Text>
        <Text style={styles.shop}>Sold by {params.shopName}</Text>
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.total}>{formatGhs(price)}</Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.section}>Pay with</Text>
        {PAYMENT_PROVIDERS.map((p) => (
          <TouchableOpacity
            key={p.name}
            style={[styles.providerRow, provider === p.name && styles.providerActive]}
            onPress={() => setProvider(p.name)}
          >
            <Ionicons
              name={provider === p.name ? 'radio-button-on' : 'radio-button-off'}
              size={20}
              color={provider === p.name ? colors.primary : colors.border}
            />
            <Text style={styles.providerText}>{p.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.secure}>
        Payments are processed securely. Card and mobile money details are handled by the provider —
        Compare Ghana never sees them. Transactions are verified on our server.
      </Text>

      <TouchableOpacity style={[styles.btn, step === 'processing' && { opacity: 0.6 }]} disabled={step === 'processing'} onPress={pay}>
        {step === 'processing' ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.btnText}>Pay {formatGhs(price)}</Text>
        )}
      </TouchableOpacity>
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
    gap: 8,
  },
  section: { fontSize: 13, fontWeight: '700', color: colors.textMuted, textTransform: 'uppercase' },
  product: { fontSize: 16, fontWeight: '700', color: colors.text },
  shop: { fontSize: 13, color: colors.textMuted },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10 },
  totalLabel: { fontSize: 14, fontWeight: '600', color: colors.text },
  total: { fontSize: 18, fontWeight: '800', color: colors.primary },
  providerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  providerActive: {},
  providerText: { fontSize: 14, color: colors.text, fontWeight: '500' },
  secure: { fontSize: 12, color: colors.textMuted, textAlign: 'center', lineHeight: 18 },
  btn: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 15, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  successCard: { alignItems: 'center', padding: 32, gap: 12 },
  successTitle: { fontSize: 22, fontWeight: '800', color: colors.success },
  successText: { fontSize: 14, color: colors.text, textAlign: 'center', lineHeight: 20 },
  note: { fontSize: 12, color: colors.textMuted, textAlign: 'center' },
});
