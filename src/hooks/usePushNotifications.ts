import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { doc, updateDoc } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../config/firebase';
import { auth } from '../config/firebase';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

/**
 * Requests notification permission and stores the Expo push token on the
 * user's Firestore document. No-op on simulators or when Firebase is absent.
 */
export async function registerPushToken(): Promise<string | null> {
  if (!isFirebaseConfigured || !Device.isDevice) return null;
  try {
    const { status: existing } = await Notifications.getPermissionsAsync();
    let status = existing;
    if (existing !== 'granted') {
      const req = await Notifications.requestPermissionsAsync();
      status = req.status;
    }
    if (status !== 'granted') return null;

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Default',
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }

    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ??
      Constants.easConfig?.projectId;
    const token = await Notifications.getExpoPushTokenAsync(
      projectId ? { projectId } : undefined,
    );

    const uid = auth?.currentUser?.uid;
    if (uid && db) {
      await updateDoc(doc(db, 'users', uid), { pushToken: token.data });
    }
    return token.data;
  } catch {
    return null;
  }
}

/** Hook: registers the push token once the user is signed in. */
export function usePushNotifications(userId: string | null | undefined) {
  const [token, setToken] = useState<string | null>(null);
  useEffect(() => {
    if (!userId) return;
    registerPushToken().then(setToken);
  }, [userId]);
  return token;
}
