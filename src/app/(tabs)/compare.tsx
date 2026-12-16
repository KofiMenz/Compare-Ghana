import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useCatalogue } from '../../hooks/useCatalogue';
import { useCompareList } from '../../hooks/useFavourites';
import { colors, radius } from '../../config/theme';
import { lowestPrice } from '../../services/products';
import PriceTag from '../../components/PriceTag';
import EmptyState from '../../components/EmptyState';

export default function CompareScreen() {
  const router = useRouter();
  const { products } = useCatalogue();
  const { compareIds } = useCompareList();

  const selected = useMemo(
    () => compareIds.map((id) => products.find((p) => p.id === id)).filter(Boolean),
    [compareIds, products],
  );

  if (selected.length === 0) {
    return (
      <View style={styles.container}>
        <EmptyState
          icon="git-compare-outline"
          title="Nothing to compare yet"
          subtitle="Tap the compare icon on up to 3 products to see prices and specs side by side."
        />
      </View>
    );
  }

  // Union of all spec labels across selected products
  const specLabels = useMemo(() => {
    const labels = new Set<string>();
    selected.forEach((p) => p!.specs.forEach((s) => labels.add(s.label)));
    return Array.from(labels);
  }, [selected]);

  const bestPriceIdx = useMemo(() => {
    const prices = selected.map((p) => lowestPrice(p!));
    const min = Math.min(...prices);
    return prices.indexOf(min);
  }, [selected]);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.rowHeader}>
        {selected.map((p) => (
          <View key={p!.id} style={styles.col}>
            <Text style={styles.productName} numberOfLines={3}>
              {p!.name}
            </Text>
            <PriceTag
              price={lowestPrice(p!)}
              size="lg"
              color={selected.indexOf(p) === bestPriceIdx ? colors.success : colors.primary}
            />
            <TouchableOpacity onPress={() => router.push(`/product/${p!.id}`)}>
              <Text style={styles.viewLink}>View offers</Text>
            </TouchableOpacity>
          </View>
        ))}
      </View>

      <View style={styles.specSection}>
        {specLabels.map((label) => (
          <View key={label} style={styles.specRow}>
            <Text style={styles.specLabel}>{label}</Text>
            {selected.map((p) => {
              const spec = p!.specs.find((s) => s.label === label);
              return (
                <Text key={p!.id} style={styles.specValue} numberOfLines={2}>
                  {spec?.value ?? '—'}
                </Text>
              );
            })}
          </View>
        ))}
        <View style={styles.specRow}>
          <Text style={styles.specLabel}>Shops offering</Text>
          {selected.map((p) => (
            <Text key={p!.id} style={styles.specValue}>
              {p!.offers.filter((o) => o.available).length}
            </Text>
          ))}
        </View>
      </View>

      {bestPriceIdx >= 0 && (
        <View style={styles.bestBanner}>
          <Text style={styles.bestText}>
            Best price:{' '}
            <Text style={styles.bestPrice}>{selected[bestPriceIdx]!.name}</Text> at GH₵
            {lowestPrice(selected[bestPriceIdx]!).toLocaleString('en-GH')}
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 12, paddingBottom: 32 },
  rowHeader: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  col: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    alignItems: 'center',
    gap: 6,
  },
  productName: { fontSize: 13, fontWeight: '700', color: colors.text, textAlign: 'center' },
  viewLink: { color: colors.primary, fontSize: 12, fontWeight: '600' },
  specSection: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  specRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  specLabel: { flex: 1.2, fontSize: 13, fontWeight: '600', color: colors.text },
  specValue: { flex: 1, fontSize: 13, color: colors.textMuted },
  bestBanner: {
    marginTop: 16,
    backgroundColor: '#EAF4EF',
    borderRadius: radius.md,
    padding: 14,
  },
  bestText: { fontSize: 14, color: colors.text },
  bestPrice: { fontWeight: '700', color: colors.primary },
});
