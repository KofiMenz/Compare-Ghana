import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Linking, Alert } from 'react-native';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { useCatalogue } from '../../hooks/useCatalogue';
import { colors, radius } from '../../config/theme';
import { Shop } from '../../types';
import { formatDistanceKm, haversineKm } from '../../utils/format';
import EmptyState from '../../components/EmptyState';

interface ShopWithDistance extends Shop {
  distanceKm?: number;
}

export default function ShopsScreen() {
  const { shops } = useCatalogue();
  const [location, setLocation] = useState<Location.LocationObjectCoords | null>(null);
  const [permissionDenied, setPermissionDenied] = useState(false);

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setPermissionDenied(true);
        return;
      }
      try {
        const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        setLocation(pos.coords);
      } catch {
        setPermissionDenied(true);
      }
    })();
  }, []);

  const sorted = useMemo<ShopWithDistance[]>(() => {
    const list: ShopWithDistance[] = shops.map((s): ShopWithDistance => {
      if (location && s.location) {
        return {
          ...s,
          distanceKm: haversineKm(location.latitude, location.longitude, s.location.latitude, s.location.longitude),
        };
      }
      return { ...s };
    });
    if (location) {
      list.sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity));
    }
    return list;
  }, [shops, location]);

  return (
    <View style={styles.container}>
      {permissionDenied && (
        <View style={styles.notice}>
          <Ionicons name="location-outline" size={18} color={colors.accent} />
          <Text style={styles.noticeText}>
            Location permission is off — shops are listed by region. Enable GPS to find shops near you.
          </Text>
        </View>
      )}
      <FlatList
        data={sorted}
        keyExtractor={(s) => s.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<EmptyState icon="storefront-outline" title="No shops found" />}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.iconWrap}>
              <Ionicons name="storefront" size={24} color={colors.primary} />
            </View>
            <View style={styles.info}>
              <View style={styles.nameRow}>
                <Text style={styles.name}>{item.name}</Text>
                {item.verified && <Ionicons name="checkmark-circle" size={16} color={colors.success} />}
              </View>
              <Text style={styles.region}>{item.region}</Text>
              {item.distanceKm !== undefined && (
                <Text style={styles.distance}>{formatDistanceKm(item.distanceKm)}</Text>
              )}
            </View>
            {item.phone && (
              <TouchableOpacity
                style={styles.callBtn}
                onPress={() => Linking.openURL(`tel:${item.phone}`)}
              >
                <Ionicons name="call" size={18} color="#fff" />
              </TouchableOpacity>
            )}
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFF8E7',
    margin: 12,
    marginBottom: 0,
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.accent,
  },
  noticeText: { flex: 1, fontSize: 12, color: colors.text },
  list: { padding: 12, gap: 10 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    gap: 12,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#EAF4EF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: { flex: 1, gap: 2 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  name: { fontSize: 15, fontWeight: '700', color: colors.text, flexShrink: 1 },
  region: { fontSize: 12, color: colors.textMuted },
  distance: { fontSize: 12, color: colors.primary, fontWeight: '600' },
  callBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
