import { Platform } from 'react-native';
import type { FeaturamaClient } from './client';
import { loadApplication } from './expoApplication';
import { loadNotifications } from './expoNotifications';
import type { FeaturamaNotification, PushMode, RegisterPushTokenInput } from './types';

const DEFAULT_IMPORTANCE = 3;
const IOS_PROVISIONAL = 3;
const IOS_EPHEMERAL = 4;
/** Clients whose token was sent in this session. */
const registered = new WeakSet<FeaturamaClient>();

async function apnsEnvironment(): Promise<'production' | 'sandbox'> {
  const environment = await loadApplication()?.getIosPushNotificationServiceEnvironmentAsync().catch(() => null);
  if (environment) return environment === 'development' ? 'sandbox' : 'production';
  return __DEV__ ? 'sandbox' : 'production';
}

/**
 * Runs right after a support message or request was sent: asks for the OS permission when it
 * is undecided and registers the token. Does nothing without expo-notifications.
 */
export async function enablePush(client: FeaturamaClient, mode: PushMode, locale: string): Promise<void> {
  if (!mode || registered.has(client)) return;
  const notifications = loadNotifications();
  if (!notifications) return;
  registered.add(client);

  try {
    let permission = await notifications.getPermissionsAsync();
    const isAllowed = () => permission.granted
      || [IOS_PROVISIONAL, IOS_EPHEMERAL].includes(permission.ios?.status ?? 0);
    // Android 13 reports "denied" before the first question, iOS after it.
    const canAsk = Platform.OS === 'android' ? permission.canAskAgain : permission.status === 'undetermined';
    if (!isAllowed() && canAsk) {
      if (Platform.OS === 'android' && (await notifications.getNotificationChannelsAsync()).length === 0) {
        // Android 13 shows no prompt before the app has a channel.
        await notifications.setNotificationChannelAsync('default', { name: 'Default', importance: DEFAULT_IMPORTANCE });
      }
      permission = await notifications.requestPermissionsAsync();
    }
    if (!isAllowed()) return;

    let input: RegisterPushTokenInput;
    if (mode === 'expo') {
      input = { provider: 'expo', token: (await notifications.getExpoPushTokenAsync()).data };
    } else {
      const { data } = await notifications.getDevicePushTokenAsync();
      input = Platform.OS === 'ios'
        ? { provider: 'apns', token: String(data), environment: await apnsEnvironment() }
        : { provider: 'fcm', token: String(data) };
    }
    await client.registerPushToken({ ...input, locale });
  } catch (error) {
    registered.delete(client);
    if (__DEV__) console.warn('Featurama: push token was not registered.', error);
  }
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null ? value as Record<string, unknown> : null;
}

function get(value: unknown, ...path: string[]): unknown {
  return path.reduce<unknown>((current, key) => asRecord(current)?.[key], value);
}

/**
 * Reads the Featurama part of a push notification. Accepts the notification's data object
 * (APNs, FCM, Expo) or a notification response from expo-notifications.
 * Returns null for every notification that was not sent by Featurama.
 */
export function parseFeaturamaNotification(source: unknown): FeaturamaNotification | null {
  const request = get(source, 'notification', 'request');
  // Expo keeps the data of pushes sent directly over APNs or FCM only on the trigger.
  let payload = [
    get(source, 'featurama'),
    get(source, 'data', 'featurama'),
    get(request, 'content', 'data', 'featurama'),
    get(request, 'trigger', 'payload', 'featurama'),
    get(request, 'trigger', 'remoteMessage', 'data', 'featurama'),
  ].find((value) => value != null);

  if (typeof payload === 'string') {
    try {
      payload = JSON.parse(payload);
    } catch {
      return null;
    }
  }
  const { type, conversationId, requestId, status } = asRecord(payload) ?? {};
  if (type === 'support_reply' && typeof conversationId === 'string') return { type, conversationId };
  if ((type === 'request_status' || type === 'request_comment') && typeof requestId === 'string') {
    return { type, requestId, ...(typeof status === 'string' ? { status } : {}) };
  }
  return null;
}
