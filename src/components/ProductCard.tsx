import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Product } from '../types';
import { colors, radius } from '../config/theme';
import { lowestPrice } from '../services/products';
import PriceTag from './PriceTag';
import Stars from './Stars';

export default function ProductCard({
  product,
  isFavourite,
  onToggleFavourite,
  inCompare,
  onToggleCompare,
}: {
  product: Product;
  isFavourite?: boolean;
  onToggleFavourite?: () => void;
  inCompare?: boolean;
  onToggleCompare?: () => void;
}) {
  const router = useRouter();
  const price = lowestPrice(product);
  const offerCount = product.offers.filter((o) => o.available).length;

  return (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.85}
      onPress={() => router.push(`/product/${product.id}`)}
    >
      <View style={styles.imagePlaceholder}>
        <Ionicons name="hardware-chip-outline" size={36} color={colors.primary} />
        <View style={styles.badges}>
          {onToggleFavourite && (
            <TouchableOpacity onPress={onToggleFavourite} hitSlop={8} style={styles.badge}>
              <Ionicons
                name={isFavourite ? 'heart' : 'heart-outline'}
                size={18}
                color={isFavourite ? colors.danger : colors.textMuted}
              />
            </TouchableOpacity>
          )}
          {onToggleCompare && (
            <TouchableOpacity onPress={onToggleCompare} hitSlop={8} style={styles.badge}>
              <Ionicons
                name={inCompare ? 'git-compare' : 'git-compare-outline'}
                size={18}
                color={inCompare ? colors.primary : colors.textMuted}
              />
            </TouchableOpacity>
          )}
        </View>
      </View>
      <View style={styles.body}>
        <Text style={styles.brand}>{product.brand}</Text>
        <Text style={styles.name} numberOfLines={2}>
          {product.name}
        </Text>
        {product.rating !== undefined && <Stars rating={product.rating} count={product.reviewCount} />}
        <View style={styles.priceRow}>
          <PriceTag price={price} />
          {offerCount > 1 && (
            <Text style={styles.offers}>{offerCount} shops</Text>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

export function ProductCardSkeleton() {
  return <View style={[styles.card, styles.skeleton]} />;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    flex: 1,
    minWidth: 160,
    maxWidth: '48%',
  },
  skeleton: { height: 220, backgroundColor: colors.border },
  imagePlaceholder: {
    height: 120,
    backgroundColor: '#EAF4EF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badges: {
    position: 'absolute',
    top: 8,
    right: 8,
    flexDirection: 'row',
    gap: 6,
  },
  badge: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  body: { padding: 10, gap: 4 },
  brand: { fontSize: 11, color: colors.primary, fontWeight: '700', textTransform: 'uppercase' },
  name: { fontSize: 14, fontWeight: '600', color: colors.text, minHeight: 36 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 2 },
  offers: { fontSize: 11, color: colors.textMuted },
});
