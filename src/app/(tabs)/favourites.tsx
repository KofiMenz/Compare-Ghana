import React, { useMemo } from 'react';
import { View, StyleSheet, FlatList, Text } from 'react-native';
import { useCatalogue } from '../../hooks/useCatalogue';
import { useFavourites, useCompareList } from '../../hooks/useFavourites';
import { colors } from '../../config/theme';
import ProductCard from '../../components/ProductCard';
import EmptyState from '../../components/EmptyState';

export default function FavouritesScreen() {
  const { products, loading } = useCatalogue();
  const { favouriteIds, isFavourite, toggle } = useFavourites();
  const { compareIds, inCompare, toggle: toggleCompare } = useCompareList();

  const saved = useMemo(
    () => products.filter((p) => favouriteIds.includes(p.id)),
    [products, favouriteIds],
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={saved}
        keyExtractor={(p) => p.id}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          loading ? (
            <Text style={styles.loading}>Loading…</Text>
          ) : (
            <EmptyState
              icon="heart-outline"
              title="No saved products"
              subtitle="Tap the heart icon on any product to save it here."
            />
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  list: { padding: 12, paddingBottom: 24 },
  row: { gap: 10, marginBottom: 10 },
  loading: { textAlign: 'center', color: colors.textMuted, marginTop: 40 },
});
