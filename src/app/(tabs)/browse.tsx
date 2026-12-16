import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, FlatList, TouchableOpacity } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useCatalogue } from '../../hooks/useCatalogue';
import { useFavourites, useCompareList } from '../../hooks/useFavourites';
import { colors, radius } from '../../config/theme';
import { CATEGORIES, BRANDS } from '../../config/ghana';
import { lowestPrice } from '../../services/products';
import ProductCard from '../../components/ProductCard';
import SearchBar from '../../components/SearchBar';
import EmptyState from '../../components/EmptyState';

const PRICE_PRESETS = [
  { label: 'Any price', value: undefined },
  { label: 'Under GH₵1,000', value: 1000 },
  { label: 'GH₵1,000–3,000', value: 3000 },
  { label: 'GH₵3,000–6,000', value: 6000 },
  { label: 'Over GH₵6,000', value: 999999 },
];

export default function BrowseScreen() {
  const params = useLocalSearchParams<{ q?: string; category?: string }>();
  const { products, loading, search } = useCatalogue();
  const { favouriteIds, isFavourite, toggle } = useFavourites();
  const { compareIds, inCompare, toggle: toggleCompare } = useCompareList();

  const [query, setQuery] = useState(params.q ?? '');
  const [category, setCategory] = useState<string>(params.category ?? 'All');
  const [brand, setBrand] = useState<string>('All');
  const [priceIdx, setPriceIdx] = useState(0);

  const results = useMemo(() => {
    const max = PRICE_PRESETS[priceIdx].value;
    return search(
      query,
      category === 'All' ? undefined : category,
      brand === 'All' ? undefined : brand,
      max,
    );
  }, [search, query, category, brand, priceIdx]);

  const brandList = useMemo(() => {
    const set = new Set(products.map((p) => p.brand));
    return ['All', ...Array.from(set).sort()];
  }, [products]);

  return (
    <View style={styles.container}>
      <View style={styles.searchWrap}>
        <SearchBar value={query} onChange={setQuery} />
      </View>

      <View style={styles.filters}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {['All', ...CATEGORIES].map((c) => (
            <TouchableOpacity
              key={c}
              style={[styles.chip, category === c && styles.chipActive]}
              onPress={() => setCategory(c)}
            >
              <Text style={[styles.chipText, category === c && styles.chipTextActive]}>{c}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {brandList.map((b) => (
            <TouchableOpacity
              key={b}
              style={[styles.chip, brand === b && styles.chipActive]}
              onPress={() => setBrand(b)}
            >
              <Text style={[styles.chipText, brand === b && styles.chipTextActive]}>{b}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {PRICE_PRESETS.map((p, i) => (
            <TouchableOpacity
              key={p.label}
              style={[styles.chip, priceIdx === i && styles.chipActive]}
              onPress={() => setPriceIdx(i)}
            >
              <Text style={[styles.chipText, priceIdx === i && styles.chipTextActive]}>{p.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <FlatList
        data={results}
        keyExtractor={(p) => p.id}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          loading ? (
            <Text style={styles.loading}>Loading products…</Text>
          ) : (
            <EmptyState title="No products match" subtitle="Adjust your filters or search." />
          )
        }
        renderItem={({ item }) => (
          <ProductCard
            product={item}
            isFavourite={isFavourite(item.id)}
            onToggleFavourite={() => toggle(item.id)}
            inCompare={inCompare(item.id)}
            onToggleCompare={() => toggleCompare(item.id)}
          />
        )}
      />
      <Text style={styles.count}>{results.length} products</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  searchWrap: { padding: 12, paddingBottom: 4 },
  filters: { paddingHorizontal: 12, gap: 8, paddingBottom: 8 },
  chipRow: { gap: 8, paddingRight: 12 },
  chip: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 13, color: colors.text, fontWeight: '500' },
  chipTextActive: { color: '#fff' },
  list: { padding: 12, paddingTop: 4, paddingBottom: 24 },
  row: { gap: 10, marginBottom: 10 },
  loading: { textAlign: 'center', color: colors.textMuted, marginTop: 40 },
  count: { textAlign: 'center', color: colors.textMuted, fontSize: 12, paddingBottom: 8 },
});
