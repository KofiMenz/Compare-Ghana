import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../config/theme';

export default function PriceTag({
  price,
  size = 'md',
  color = colors.primary,
}: {
  price: number;
  size?: 'sm' | 'md' | 'lg';
  color?: string;
}) {
  const sizeStyle =
    size === 'lg' ? styles.lg : size === 'sm' ? styles.sm : styles.md;
  return (
    <Text style={[styles.text, sizeStyle, { color }]}>
      GH₵{price.toLocaleString('en-GH')}
    </Text>
  );
}

const styles = StyleSheet.create({
  text: { fontWeight: '700' },
  sm: { fontSize: 13 },
  md: { fontSize: 16 },
  lg: { fontSize: 22 },
});
