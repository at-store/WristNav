import { geocodeAsync, reverseGeocodeAsync } from 'expo-location';

import { isCoordinate, type Destination } from '../types/route';
import { vietnamCode } from './placeSearch';

let nativeRequestPending = false;

export async function findAddresses(address: string, signal: AbortSignal): Promise<Destination[]> {
  if (signal.aborted) return [];
  if (nativeRequestPending) throw new Error('iOS đang xử lý tìm kiếm trước. Hãy thử lại sau.');
  nativeRequestPending = true;
  let timedOut = false;

  // Expo's native geocoder cannot be aborted. Keep it serialized and stop
  // before the next reverse lookup if the user cancels.
  async function lookup() {
    const places: Destination[] = [];
    const query = /(?:việt nam|viet nam|vietnam)\s*$/iu.test(address) ? address : `${address}, Việt Nam`;
    const locations = await geocodeAsync(query);
    for (const { latitude, longitude } of locations.filter(isCoordinate).slice(0, 6)) {
      if (signal.aborted || timedOut) break;
      const coordinate = { latitude, longitude };
      const results = await reverseGeocodeAsync(coordinate);
      const place = results.find((result) => vietnamCode(result.isoCountryCode));
      if (!place) continue;
      const street = [place.streetNumber, place.street].filter(Boolean).join(' ');
      const fullAddress = place.formattedAddress?.trim() ||
        [...new Set([street, place.district, place.city, place.region, place.country ?? 'Việt Nam'].filter(Boolean))].join(', ');
      const label = place.name?.trim() || street || fullAddress;
      if (label && fullAddress && !places.some((item) => item.address === fullAddress && item.label === label)) {
        places.push({
          id: `apple:${latitude},${longitude}`, coordinate, label, address: fullAddress, countryCode: 'vn', source: 'apple',
        });
      }
    }
    return places;
  }

  let timeout: ReturnType<typeof setTimeout> | undefined;
  let cancel: (() => void) | undefined;
  const stop = new Promise<Destination[]>((resolve, reject) => {
    cancel = () => resolve([]);
    signal.addEventListener('abort', cancel);
    timeout = setTimeout(() => {
      timedOut = true;
      reject(new Error('iOS phản hồi quá chậm. Hãy thử lại hoặc ghim điểm trên bản đồ.'));
    }, 10_000);
  });
  try {
    return await Promise.race([
      lookup().catch(() => {
        throw new Error('iOS không thể tìm và xác minh địa chỉ. Hãy kiểm tra mạng hoặc thử lại.');
      }).finally(() => { nativeRequestPending = false; }),
      stop,
    ]);
  } finally {
    clearTimeout(timeout);
    if (cancel) signal.removeEventListener('abort', cancel);
  }
}
