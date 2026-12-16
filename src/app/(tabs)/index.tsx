import React, { useMemo, useState } from 'react';
import { ScrollView, View, Text, StyleSheet, TouchableOpacity, FlatList } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useCatalogue } from '../../hooks/useCatalogue';
import { useFavourites, useCompareList } from '../../hooks/useFavourites';
import { colors, radius } from '../../config/theme';
import { CATEGORIES, BRANDS } from '../../config/ghana';
import { lowestPrice } from '../../services/products';
import ProductCard from '../../components/ProductCard';
import SearchBar from '../../components/SearchBar';
import PriceTag from '../../components/PriceTag';
import EmptyState from '../../components/EmptyState';

export default function HomeScreen() {
  const router = useRouter();
  const { products, promotions, loading, search } = useCatalogue();
  const { favouriteIds, isFavourite, toggle } = useFavourites();
  const { compareIds, inCompare, toggle: toggleCompare } = useCompareList();
  const [query, setQuery] = useState('');

  const featured = useMemo(() => {
    return [...products]
      .sort((a, b) => lowestPrice(a) - lowestPrice(b))
      .slice(0, 6);
  }, [products]);

  const results = useMemo(() => search(query), [search, query]);

  const categoryChips = ['All', ...CATEGORIES];

  return (
    <View style={styles.container}>
      <View style={styles.searchWrap}>
        <SearchBar
          value={query}
          onChange={setQuery}
          onSubmit={() => router.push({ pathname: '/(tabs)/browse', params: { q: query } })}
        />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {query.length > 0 ? (
          <View>
            <Text style={styles.sectionTitle}>
              {results.length} result{results.length === 1 ? '' : 's'} for “{query}”
            </Text>
            <View style={styles.grid}>
              {results.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  isFavourite={isFavourite(p.id)}
                  onToggleFavourite={() => toggle(p.id)}
                  inCompare={inCompare(p.id)}
                  onToggleCompare={() => toggleCompare(p.id)}
                />
              ))}
            </View>
            {results.length === 0 && (
              <EmptyState title="No products found" subtitle="Try a different search or category." />
            )}
          </View>
        ) : (
          <>
            {/* Promotions */}
            {promotions.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Offers & Promotions</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {promotions.map((promo) => (
                    <View key={promo.id} style={styles.promoCard}>
                      <Ionicons name="pricetag" size={22} color={colors.accent} />
                      <Text style={styles.promoTitle}>{promo.title}</Text>
                      {promo.description && (
                        <Text style={styles.promoDesc}>{promo.description}</Text>
                      )}
                      {promo.code && (
                        <Text style={styles.promoCode}>Code: {promo.code}</Text>
                      )}
                      {promo.shopName && (
                        <Text style={styles.promoShop}>{promo.shopName}</Text>
                      )}
                    </View>
                  ))}
                </ScrollView>
              </View>
            )}

            {/* Insurance banner */}
            <View style={styles.section}>
              <TouchableOpacity style={styles.insuranceBanner} onPress={() => router.push('/insurance')}>
                <Ionicons name="shield-checkmark" size={26} color={colors.primary} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.insuranceTitle}>Compare Insurance</Text>
                  <Text style={styles.insuranceDesc}>Motor, health, home & business plans across Ghana</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            {/* Categories */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Categories</Text>
              <View style={styles.chipWrap}>
                {categoryChips.map((c) => (
                  <TouchableOpacity
                    key={c}
                    style={styles.chip}
                    onPress={() =>
                      router.push({ pathname: '/(tabs)/browse', params: { category: c } })
                    }
                  >
                    <Text style={styles.chipText}>{c}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Best prices */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Best Prices Right Now</Text>
                <TouchableOpacity onPress={() => router.push('/(tabs)/browse')}>
                  <Text style={styles.seeAll}>See all</Text>
                </TouchableOpacity>
              </View>
              {loading ? (
                <Text style={styles.loading}>Loading…</Text>
              ) : (
                <View style={styles.grid}>
                  {featured.map((p) => (
                    <ProductCard
                      key={p.id}
                      product={p}
                      isFavourite={isFavourite(p.id)}
                      onToggleFavourite={() => toggle(p.id)}
                      inCompare={inCompare(p.id)}
                      onToggleCompare={() => toggleCompare(p.id)}
                    />
                  ))}
                </View>
              )}
            </View>

            {/* How it works */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>How Compare Ghana Works</Text>
              <View style={styles.stepRow}>
                {[
                  { icon: 'search' as const, text: 'Search any product' },
                  { icon: 'git-compare' as const, text: 'Compare prices & specs' },
                  { icon: 'chatbubble-ellipses' as const, text: 'Contact the shop that suits you' },
                ].map((s, i) => (
                  <View key={i} style={styles.step}>
                    <View style={styles.stepIcon}>
                      <Ionicons name={s.icon} size={20} color={colors.primary} />
                    </View>
                    <Text style={styles.stepText}>{s.text}</Text>
                  </View>
                ))}
              </View>
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  searchWrap: { padding: 12, paddingBottom: 4 },
  scroll: { padding: 12, paddingBottom: 32 },
  section: { marginBottom: 20 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: colors.text, marginBottom: 10 },
  seeAll: { color: colors.primary, fontWeight: '600', fontSize: 13 },
  loading: { color: colors.textMuted, paddingVertical: 20, textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  insuranceBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  insuranceTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  insuranceDesc: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  chipText: { fontSize: 13, color: colors.text, fontWeight: '500' },
  promoCard: {
    backgroundColor: '#FFF8E7',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.accent,
    padding: 14,
    width: 220,
    marginRight: 10,
    gap: 4,
  },
  promoTitle: { fontWeight: '700', color: colors.text, fontSize: 14 },
  promoDesc: { fontSize: 12, color: colors.textMuted },
  promoCode: { fontSize: 12, fontWeight: '700', color: colors.primary },
  promoShop: { fontSize: 11, color: colors.textMuted },
  stepRow: { flexDirection: 'row', gap: 10 },
  step: { flex: 1, alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 12, gap: 8 },
  stepIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#EAF4EF', alignItems: 'center', justifyContent: 'center' },
  stepText: { fontSize: 12, color: colors.text, textAlign: 'center', fontWeight: '500' },
});
