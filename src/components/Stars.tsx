import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../config/theme';

export default function Stars({ rating, count }: { rating: number; count?: number }) {
  const full = Math.round(rating);
  return (
    <View style={styles.row}>
      <Text style={styles.star}>
        {'★'.repeat(full)}
        <Text style={styles.empty}>{'★'.repeat(5 - full)}</Text>
      </Text>
      <Text style={styles.count}>{rating.toFixed(1)}</Text>
      {count !== undefined && <Text style={styles.count}>({count})</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  star: { color: colors.star, fontSize: 13 },
  empty: { color: colors.border },
  count: { color: colors.textMuted, fontSize: 12 },
});
