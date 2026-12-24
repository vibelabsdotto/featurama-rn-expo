/* eslint-disable @typescript-eslint/no-require-imports */
const USER_TOKEN_KEY = 'featurama_user_token';
const TOKEN_BYTES = 32;
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;
const BASE64URL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
let initialization: Promise<string> | null = null;

function hexToBytes(hex: string): number[] {
  return (hex.match(/../g) ?? []).map((pair) => parseInt(pair, 16));
}

/**
 * The token is the only key to a support conversation, so Math.random is not an option.
 * React Native has no built-in secure random source: use a crypto global when there is one,
 * the Expo runtime (also in Expo Go), or this package's native module.
 */
function secureRandomBytes(): number[] {
  const { crypto, expo } = globalThis as {
    crypto?: { getRandomValues?: (array: Uint8Array) => Uint8Array };
    expo?: { uuidv4?: () => string };
  };
  if (crypto?.getRandomValues) return Array.from(crypto.getRandomValues(new Uint8Array(TOKEN_BYTES)));

  if (expo?.uuidv4) {
    // Positions 12 and 16 of a v4 UUID hold the version and variant, the rest is random.
    const uuidv4 = expo.uuidv4;
    const hex = [uuidv4(), uuidv4(), uuidv4()]
      .map((uuid) => uuid.replace(/-/g, ''))
      .map((uuid) => uuid.slice(0, 12) + uuid.slice(13, 16) + uuid.slice(17))
      .join('');
    return hexToBytes(hex).slice(0, TOKEN_BYTES);
  }

  // Missing in binaries built with an SDK version before 0.2.0.
  const hex: unknown = require('./NativeFeaturamaInsets').default?.getRandomHex?.();
  if (typeof hex === 'string' && hex.length === TOKEN_BYTES * 2) return hexToBytes(hex);
  throw new Error('Featurama: no secure random source. Rebuild the app so the native module is included.');
}

function toBase64Url(bytes: number[]): string {
  let result = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const chunk = (bytes[i] << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
    const chars = Math.min(4, bytes.length - i + 1);
    for (let c = 0; c < chars; c++) result += BASE64URL[(chunk >> (18 - 6 * c)) & 63];
  }
  return result;
}

async function readOrCreateUserToken(): Promise<string> {
  const AsyncStorage = require('@react-native-async-storage/async-storage').default as
    import('@react-native-async-storage/async-storage').AsyncStorageStatic;
  const stored = await AsyncStorage.getItem(USER_TOKEN_KEY);
  if (stored && TOKEN_PATTERN.test(stored)) return stored;
  const token = toBase64Url(secureRandomBytes());
  await AsyncStorage.setItem(USER_TOKEN_KEY, token);
  return token;
}

/** Secret that identifies this installation. Created on first use and kept on the device. */
export function getOrCreateUserToken(): Promise<string> {
  // Concurrent first calls must not create two tokens. Later calls reuse the value.
  if (!initialization) {
    initialization = readOrCreateUserToken().catch((error: unknown) => {
      initialization = null;
      if (__DEV__) console.warn(error);
      throw error;
    });
  }
  return initialization;
}
