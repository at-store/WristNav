import { geocodeAsync } from 'expo-location';

import { isCoordinate, type Coordinate } from '../types/route';

let nativeRequestPending = false;
let nextSearchAt = 0;

export async function findAddresses(address: string, signal: AbortSignal): Promise<Coordinate[]> {
  if (signal.aborted) return [];
  if (nativeRequestPending || Date.now() < nextSearchAt) {
    throw new Error('Tìm kiếm đang bận. Hãy đợi một lát rồi thử lại.');
  }

  nativeRequestPending = true;
  nextSearchAt = Date.now() + 2_000;

  // Expo's native geocoder cannot be aborted. Discard its late result and keep
  // requests serialized until the native call settles.
  const lookup = Promise.resolve()
    .then(() => geocodeAsync(address))
    .then((results) => results
      .map(({ latitude, longitude }) => ({ latitude, longitude }))
      .filter(isCoordinate)
      .slice(0, 5))
    .catch(() => {
      throw new Error('iOS không thể tìm địa chỉ. Hãy kiểm tra kết nối hoặc thử lại sau.');
    })
    .finally(() => { nativeRequestPending = false; });

  let timeout: ReturnType<typeof setTimeout> | undefined;
  let cancel: (() => void) | undefined;
  const stop = new Promise<Coordinate[]>((resolve, reject) => {
    cancel = () => resolve([]);
    signal.addEventListener('abort', cancel);
    timeout = setTimeout(() => reject(new Error('Tìm địa chỉ quá lâu. Hãy thử lại hoặc chọn trên bản đồ.')), 10_000);
  });
  try {
    return await Promise.race([lookup, stop]);
  } finally {
    clearTimeout(timeout);
    if (cancel) signal.removeEventListener('abort', cancel);
  }
}
