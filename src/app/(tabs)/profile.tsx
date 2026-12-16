import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { colors, radius } from '../../config/theme';
import { GHANA_REGIONS } from '../../config/ghana';

export default function ProfileScreen() {
  const { user, signOut, firebaseReady } = useAuth();
  const router = useRouter();
  const [region, setRegion] = useState<string | null>(null);

  if (!user) {
    return (
      <View style={styles.container}>
        <View style={styles.card}>
          <Ionicons name="person-circle-outline" size={64} color={colors.primary} />
          <Text style={styles.title}>Your Compare Ghana Account</Text>
          <Text style={styles.subtitle}>
            Sign in to save favourites across devices, receive deal alerts and manage enquiries.
          </Text>
          <TouchableOpacity style={styles.primaryBtn} onPress={() => router.push('/auth/login')}>
            <Text style={styles.primaryBtnText}>Sign In</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryBtn} onPress={() => router.push('/auth/register')}>
            <Text style={styles.secondaryBtnText}>Create Account</Text>
          </TouchableOpacity>
          {!firebaseReady && (
            <Text style={styles.demoNote}>
              Demo mode: Firebase is not configured yet, so accounts are unavailable. You can still browse
              and compare prices.
            </Text>
          )}
        </View>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scroll}>
      <View style={styles.card}>
        <Ionicons name="person-circle" size={64} color={colors.primary} />
        <Text style={styles.title}>{user.displayName ?? 'Ghana Shopper'}</Text>
        <Text style={styles.subtitle}>{user.email}</Text>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{user.role.toUpperCase()}</Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Preferences</Text>
        <Text style={styles.label}>Your region</Text>
        <View style={styles.regionWrap}>
          {GHANA_REGIONS.slice(0, 8).map((r) => (
            <TouchableOpacity
              key={r}
              style={[styles.regionChip, region === r && styles.regionChipActive]}
              onPress={() => setRegion(region === r ? null : r)}
            >
              <Text style={[styles.regionText, region === r && styles.regionTextActive]}>{r}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={styles.hint}>
          Region preferences are used to surface nearby shops and regional offers. (Saved locally for now.)
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Marketplace</Text>
        <MenuRow icon="shield-checkmark-outline" label="Compare Insurance" route="/insurance" />
        <MenuRow icon="storefront-outline" label="Seller Centre" route="/seller" />
        {user.role === 'admin' && (
          <MenuRow icon="settings-outline" label="Admin Dashboard" route="/admin" />
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Account</Text>
        <MenuRow icon="shield-checkmark-outline" label="Privacy & data" />
        <MenuRow icon="card-outline" label="Payment methods" />
        <MenuRow icon="notifications-outline" label="Notification settings" />
      </View>

      <TouchableOpacity
        style={styles.signOut}
        onPress={() =>
          Alert.alert('Sign out', 'Are you sure you want to sign out?', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Sign out', style: 'destructive', onPress: () => signOut() },
          ])
        }
      >
        <Ionicons name="log-out-outline" size={18} color={colors.danger} />
        <Text style={styles.signOutText}>Sign Out</Text>
      </TouchableOpacity>

      <Text style={styles.footer}>
        Compare Ghana — developed by MindsEYE Cr8tive Ltd.
      </Text>
    </ScrollView>
  );
}

function MenuRow({
  icon,
  label,
  route,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  route?: string;
}) {
  const router = useRouter();
  const content = (
    <>
      <Ionicons name={icon} size={20} color={colors.textMuted} />
      <Text style={styles.menuLabel}>{label}</Text>
      <Ionicons name="chevron-forward" size={16} color={colors.border} />
    </>
  );
  if (route) {
    return (
      <TouchableOpacity style={styles.menuRow} onPress={() => router.push(route as never)}>
        {content}
      </TouchableOpacity>
    );
  }
  return <View style={styles.menuRow}>{content}</View>;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: 12, gap: 12, paddingBottom: 40 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    alignItems: 'center',
    gap: 8,
  },
  title: { fontSize: 18, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: 13, color: colors.textMuted },
  badge: {
    backgroundColor: '#EAF4EF',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 4,
  },
  badgeText: { fontSize: 11, fontWeight: '700', color: colors.primary, letterSpacing: 0.5 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: colors.text, alignSelf: 'flex-start', marginBottom: 4 },
  label: { fontSize: 13, color: colors.textMuted, alignSelf: 'flex-start' },
  regionWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignSelf: 'stretch', marginTop: 8 },
  regionChip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: colors.background,
  },
  regionChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  regionText: { fontSize: 12, color: colors.text },
  regionTextActive: { color: '#fff' },
  hint: { fontSize: 11, color: colors.textMuted, marginTop: 10, alignSelf: 'flex-start' },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  menuLabel: { flex: 1, fontSize: 14, color: colors.text },
  signOut: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: radius.md,
    padding: 14,
  },
  signOutText: { color: colors.danger, fontWeight: '700', fontSize: 15 },
  footer: { textAlign: 'center', fontSize: 11, color: colors.textMuted, marginTop: 8 },
  primaryBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: 12,
    paddingHorizontal: 32,
    width: '100%',
    alignItems: 'center',
    marginTop: 8,
  },
  primaryBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: 12,
    paddingHorizontal: 32,
    width: '100%',
    alignItems: 'center',
  },
  secondaryBtnText: { color: colors.primary, fontWeight: '700', fontSize: 15 },
  demoNote: { fontSize: 11, color: colors.textMuted, textAlign: 'center', marginTop: 12 },
});
