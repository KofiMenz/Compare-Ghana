import React from 'react';
import { Stack } from 'expo-router';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { StatusBar } from 'expo-status-bar';
import { colors } from '../config/theme';
import { usePushNotifications } from '../hooks/usePushNotifications';

function PushRegistrar() {
  const { user } = useAuth();
  usePushNotifications(user?.uid);
  return null;
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <PushRegistrar />
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.surface },
          headerTintColor: colors.text,
          headerTitleStyle: { fontWeight: '700' },
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="product/[id]" options={{ title: 'Product' }} />
        <Stack.Screen name="insurance" options={{ title: 'Insurance' }} />
        <Stack.Screen name="seller" options={{ title: 'Seller Centre' }} />
        <Stack.Screen name="admin" options={{ title: 'Admin' }} />
        <Stack.Screen name="checkout" options={{ title: 'Checkout', presentation: 'modal' }} />
        <Stack.Screen name="auth/login" options={{ title: 'Sign In', presentation: 'modal' }} />
        <Stack.Screen name="auth/register" options={{ title: 'Create Account', presentation: 'modal' }} />
      </Stack>
    </AuthProvider>
  );
}
