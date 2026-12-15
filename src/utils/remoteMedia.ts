import { NativeModules, Platform } from 'react-native';

type DigitalMediaNative = {
  downloadToCache?: (remoteUrl: string, fileName: string) => Promise<string>;
};

export async function downloadRemoteMediaToCache(
  remoteUrl: string,
  fileName: string,
): Promise<string> {
  if (!remoteUrl || remoteUrl.startsWith('file://')) {
    return remoteUrl;
  }

  const native = (NativeModules as { DigitalMedia?: DigitalMediaNative }).DigitalMedia;
  if (Platform.OS === 'android' && typeof native?.downloadToCache === 'function') {
    return native.downloadToCache(remoteUrl, fileName);
  }

  return remoteUrl;
}
