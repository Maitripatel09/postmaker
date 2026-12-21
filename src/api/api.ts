import axios, { InternalAxiosRequestConfig } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeModules, Platform } from 'react-native';

// ============================================================
// BASE URL CONFIGURATION
// Automatically detects Metro host (Emulator, USB adb reverse, or Wi-Fi LAN)
// and falls back across reachable local dev URLs on network errors.
// ============================================================
const DEFAULT_DEV_PORT = 5000;
const DEFAULT_DEV_URL =
  Platform.OS === 'android'
    ? `http://10.0.2.2:${DEFAULT_DEV_PORT}`
    : `http://localhost:${DEFAULT_DEV_PORT}`;
const DEFAULT_PROD_URL = 'https://digitalcontent-api.onrender.com';

const BASE_URL_STORAGE_KEY = '@digitalpost_api_base_url';

function detectMetroHostUrl(): string | null {
  try {
    const sourceCode = NativeModules?.SourceCode;
    const scriptURL: string | undefined =
      sourceCode?.getConstants?.()?.scriptURL ?? sourceCode?.scriptURL;
    if (!scriptURL || !/^https?:\/\//i.test(scriptURL)) {
      return null;
    }
    const match = scriptURL.match(/^https?:\/\/([^/:]+)(?::\d+)?/i);
    const host = match?.[1];
    if (!host) {
      return null;
    }
    return `http://${host}:${DEFAULT_DEV_PORT}`;
  } catch {
    return null;
  }
}

const METRO_HOST_URL = __DEV__ ? detectMetroHostUrl() : null;

export const API_BASE_URL = __DEV__
  ? METRO_HOST_URL || DEFAULT_DEV_URL
  : DEFAULT_PROD_URL;

const DEV_CANDIDATE_URLS: string[] = Array.from(
  new Set(
    [
      METRO_HOST_URL,
      DEFAULT_DEV_URL,
      `http://127.0.0.1:${DEFAULT_DEV_PORT}`,
      DEFAULT_PROD_URL,
    ].filter((u): u is string => Boolean(u)),
  ),
);

let resolvedDevUrl: string | null = null;
let resolvingPromise: Promise<string | null> | null = null;

async function probeUrl(baseUrl: string, timeoutMs?: number): Promise<boolean> {
  const effectiveTimeout =
    timeoutMs ?? (baseUrl.startsWith('https://') ? 15000 : 2500);
  const controller =
    typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller
    ? setTimeout(() => controller.abort(), effectiveTimeout)
    : null;

  try {
    const res = await fetch(`${baseUrl.replace(/\/+$/, '')}/api/health`, {
      method: 'GET',
      signal: controller?.signal,
    });
    return res.ok;
  } catch {
    return false;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function resolveWorkingApiUrl(): Promise<string | null> {
  if (!__DEV__) return DEFAULT_PROD_URL;
  if (resolvedDevUrl) return resolvedDevUrl;
  if (resolvingPromise) return resolvingPromise;

  resolvingPromise = (async () => {
    try {
      const saved = await AsyncStorage.getItem(BASE_URL_STORAGE_KEY);
      const candidates = saved
        ? [saved, ...DEV_CANDIDATE_URLS.filter(u => u !== saved)]
        : DEV_CANDIDATE_URLS;

      for (const candidate of candidates) {
        const ok = await probeUrl(candidate);
        if (ok) {
          resolvedDevUrl = candidate;
          API.defaults.baseURL = candidate;
          console.log('[API] Using reachable development backend:', candidate);
          return candidate;
        }
      }
      console.warn('[API] No reachable development backend found.');
      return null;
    } catch (error) {
      console.warn('[API] Failed to resolve development backend:', error);
      return null;
    } finally {
      resolvingPromise = null;
    }
  })();

  return resolvingPromise;
}

export const setCustomApiUrl = async (url: string) => {
  if (url) {
    const trimmed = url.replace(/\/+$/, '');
    await AsyncStorage.setItem(BASE_URL_STORAGE_KEY, trimmed);
    resolvedDevUrl = trimmed;
    API.defaults.baseURL = trimmed;
  } else {
    await AsyncStorage.removeItem(BASE_URL_STORAGE_KEY);
    resolvedDevUrl = null;
    API.defaults.baseURL = API_BASE_URL;
  }
};

export const getEffectiveApiUrl = async (): Promise<string> => {
  if (!__DEV__) {
    return DEFAULT_PROD_URL;
  }
  try {
    if (resolvedDevUrl) return resolvedDevUrl;
    const saved = await AsyncStorage.getItem(BASE_URL_STORAGE_KEY);
    return saved || API_BASE_URL;
  } catch {
    return resolvedDevUrl || API_BASE_URL;
  }
};

// ============================================================
// TOKEN STORAGE
// ============================================================
const TOKEN_KEY = 'auth_token';

export const tokenStorage = {
  get: async (): Promise<string | null> => {
    return AsyncStorage.getItem(TOKEN_KEY);
  },

  set: async (token: string): Promise<void> => {
    await AsyncStorage.setItem(TOKEN_KEY, token);
  },

  clear: async (): Promise<void> => {
    await AsyncStorage.removeItem(TOKEN_KEY);
  },
};

// ============================================================
// AXIOS INSTANCE
// ============================================================
const API = axios.create({
  baseURL: API_BASE_URL,
  timeout: 45000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

if (__DEV__) {
  resolveWorkingApiUrl();
} else {
  getEffectiveApiUrl().then(url => {
    if (url) {
      API.defaults.baseURL = url;
    }
  });
}

// ============================================================
// REQUEST INTERCEPTOR: attach the saved JWT and active baseURL
// ============================================================
API.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  const [token, effectiveUrl] = await Promise.all([
    tokenStorage.get(),
    __DEV__ ? resolveWorkingApiUrl() : getEffectiveApiUrl(),
  ]);

  if (effectiveUrl) {
    config.baseURL = effectiveUrl;
  }

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// ============================================================
// RESPONSE INTERCEPTOR: auto-discover dev URL on Network Error, clear token on 401
// ============================================================
API.interceptors.response.use(
  response => response,
  async error => {
    const config = error?.config as
      | (InternalAxiosRequestConfig & { _retriedWithFallback?: boolean })
      | undefined;

    // If the request failed with no HTTP response (Network Error / connection refused),
    // automatically probe reachable dev backend URLs and retry once.
    if (__DEV__ && !error?.response && config && !config._retriedWithFallback) {
      config._retriedWithFallback = true;
      const workingUrl = await resolveWorkingApiUrl();
      if (workingUrl && workingUrl !== config.baseURL) {
        console.log('[API] Switching to reachable backend URL:', workingUrl);
        config.baseURL = workingUrl;
        return API.request(config);
      }
    }

    const fullUrl = `${config?.baseURL ?? ''}${config?.url ?? ''}`;
    console.log('[API ERROR] URL:', fullUrl);
    console.log('[API ERROR] STATUS:', error.response?.status ?? 'No response');
    console.log('[API ERROR] DATA:', error.response?.data ?? 'No response data');
    console.log('[API ERROR] MESSAGE:', error.message);

    if (!error.response && error.message === 'Network Error') {
      const targetUrl = config?.baseURL || API_BASE_URL;
      error.message = __DEV__
        ? `Cannot reach server at ${targetUrl}. Please ensure backend server is running on port ${DEFAULT_DEV_PORT}.`
        : `Cannot reach server at ${targetUrl}. Please check your internet connection and try again.`;
    }

    if (error.response?.status === 401) {
      await tokenStorage.clear();
    }

    return Promise.reject(error);
  },
);

// ============================================================
// ERROR MESSAGE HELPER
// ============================================================
export const getErrorMessage = (error: any): string =>
  error?.response?.data?.message ||
  error?.response?.data?.error ||
  error?.message ||
  'Something went wrong. Please try again.';

export default API;
