import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getInsurancePlans } from '../services/insurance';
import { InsurancePlan } from '../types';
import { colors, radius } from '../config/theme';
import { formatGhs } from '../utils/format';
import EmptyState from '../components/EmptyState';

const COVER_TYPES = ['All', 'Motor', 'Health', 'Home', 'Life', 'Business'] as const;

export default function InsuranceScreen() {
  const [plans, setPlans] = useState<InsurancePlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [coverType, setCoverType] = useState<string>('All');

  useEffect(() => {
    getInsurancePlans(coverType === 'All' ? undefined : coverType).then((p) => {
      setPlans(p);
      setLoading(false);
    });
  }, [coverType]);

  const sorted = useMemo(
    () => [...plans].sort((a, b) => a.premium - b.premium),
    [plans],
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Ionicons name="shield-checkmark" size={28} color={colors.primary} />
        <Text style={styles.title}>Insurance Comparison</Text>
        <Text style={styles.subtitle}>Compare premiums and benefits across Ghanaian insurers.</Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
        {COVER_TYPES.map((c) => (
          <TouchableOpacity
            key={c}
            style={[styles.chip, coverType === c && styles.chipActive]}
            onPress={() => setCoverType(c)}
          >
            <Text style={[styles.chipText, coverType === c && styles.chipTextActive]}>{c}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView contentContainerStyle={styles.list}>
        {loading ? (
          <Text style={styles.loading}>Loading plans…</Text>
        ) : sorted.length === 0 ? (
          <EmptyState icon="shield-outline" title="No plans" subtitle="No insurance plans in this category yet." />
        ) : (
          sorted.map((plan, idx) => (
            <View key={plan.id} style={[styles.card, idx === 0 && styles.cheapest]}>
              {idx === 0 && (
                <View style={styles.bestTag}>
                  <Text style={styles.bestTagText}>LOWEST PREMIUM</Text>
                </View>
              )}
              <View style={styles.cardTop}>
                <View style={styles.cardInfo}>
                  <Text style={styles.provider}>{plan.provider}</Text>
                  <Text style={styles.planName}>{plan.planName}</Text>
                  <Text style={styles.coverType}>{plan.coverType}</Text>
                </View>
                <View style={styles.priceBox}>
                  <Text style={styles.premiumLabel}>Premium/yr</Text>
                  <Text style={styles.premium}>{formatGhs(plan.premium)}</Text>
                  {plan.sumAssured && (
                    <Text style={styles.sumAssured}>Cover up to {formatGhs(plan.sumAssured)}</Text>
                  )}
                </View>
              </View>
              <View style={styles.benefits}>
                {plan.benefits.map((b) => (
                  <View key={b} style={styles.benefitRow}>
                    <Ionicons name="checkmark-circle" size={15} color={colors.success} />
                    <Text style={styles.benefitText}>{b}</Text>
                  </View>
                ))}
              </View>
              <TouchableOpacity style={styles.enquireBtn}>
                <Text style={styles.enquireBtnText}>Get Quote</Text>
              </TouchableOpacity>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { padding: 16, paddingBottom: 8, gap: 4 },
  title: { fontSize: 22, fontWeight: '800', color: colors.text },
  subtitle: { fontSize: 13, color: colors.textMuted },
  chipRow: { gap: 8, paddingHorizontal: 16, paddingVertical: 10 },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 7,
    backgroundColor: colors.surface,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 13, color: colors.text, fontWeight: '500' },
  chipTextActive: { color: '#fff' },
  list: { padding: 16, paddingTop: 4, gap: 12, paddingBottom: 40 },
  loading: { textAlign: 'center', color: colors.textMuted, marginTop: 40 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 10,
  },
  cheapest: { borderColor: colors.success, borderWidth: 1.5 },
  bestTag: {
    position: 'absolute',
    top: -1,
    right: 16,
    backgroundColor: colors.success,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  bestTagText: { fontSize: 10, fontWeight: '800', color: '#fff', letterSpacing: 0.5 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  cardInfo: { flex: 1, gap: 2 },
  provider: { fontSize: 12, fontWeight: '700', color: colors.primary, textTransform: 'uppercase' },
  planName: { fontSize: 16, fontWeight: '700', color: colors.text },
  coverType: { fontSize: 12, color: colors.textMuted },
  priceBox: { alignItems: 'flex-end' },
  premiumLabel: { fontSize: 10, color: colors.textMuted, textTransform: 'uppercase' },
  premium: { fontSize: 20, fontWeight: '800', color: colors.primary },
  sumAssured: { fontSize: 11, color: colors.textMuted },
  benefits: { gap: 6 },
  benefitRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  benefitText: { fontSize: 13, color: colors.text },
  enquireBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.sm,
    paddingVertical: 11,
    alignItems: 'center',
  },
  enquireBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
});
