import { isCoordinate, type Coordinate, type Destination } from '../types/route';

const limit = 6;
const timeoutMs = 10_000;
export const geoapifyKey = process.env.EXPO_PUBLIC_GEOAPIFY_API_KEY?.trim() || '';

export function normalizeQuery(value: string) {
  return value.normalize('NFC').trim().replace(/\s+/g, ' ');
}

export function vietnamCode(value: unknown): 'vn' | undefined {
  return typeof value === 'string' && value.trim().toLowerCase() === 'vn' ? 'vn' : undefined;
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? value as Record<string, unknown> : {};
}

function text(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

export function parseGeoapifyResults(payload: unknown): Destination[] {
  const { results } = record(payload);
  if (!Array.isArray(results)) throw new Error('Geoapify trả về dữ liệu tìm kiếm không hợp lệ.');
  const places = new Map<string, Destination>();
  for (const item of results) {
    const result = record(item);
    const countryCode = vietnamCode(result.country_code);
    if (!countryCode || typeof result.lat !== 'number' || typeof result.lon !== 'number') continue;
    const coordinate = { latitude: result.lat, longitude: result.lon };
    if (!isCoordinate(coordinate)) continue;
    const address = text(result.formatted) ||
      [text(result.address_line1), text(result.address_line2)].filter(Boolean).join(', ');
    const label = text(result.name) || text(result.address_line1) || address;
    if (!label || !address) continue;
    const id = `geoapify:${text(result.place_id) || `${coordinate.latitude},${coordinate.longitude}:${label}`}`;
    places.set(id, { id, coordinate, label, address, countryCode, source: 'geoapify' });
    if (places.size === limit) break;
  }
  return [...places.values()];
}

export function autocompleteURL(key: string, query: string, bias?: Coordinate) {
  const parameters = new URLSearchParams({
    text: normalizeQuery(query), filter: 'countrycode:vn', lang: 'vi',
    limit: String(limit), format: 'json', apiKey: key,
  });
  if (bias && isCoordinate(bias)) parameters.set('bias', `proximity:${bias.longitude},${bias.latitude}`);
  return `https://api.geoapify.com/v1/geocode/autocomplete?${parameters.toString()}`;
}

export async function geoapifyAutocomplete(query: string, signal: AbortSignal, bias?: Coordinate, key = geoapifyKey) {
  if (signal.aborted) return [];
  const request = new AbortController();
  const abort = () => request.abort();
  signal.addEventListener('abort', abort);
  let timedOut = false;
  const timeout = setTimeout(() => { timedOut = true; abort(); }, timeoutMs);
  try {
    const response = await fetch(autocompleteURL(key, query, bias), { signal: request.signal });
    if (response.status === 429) throw new Error('Geoapify đã giới hạn yêu cầu. Hãy thử lại sau.');
    if (response.status === 401 || response.status === 403) throw new Error('Hãy kiểm tra API key Geoapify và giới hạn của key.');
    if (!response.ok) throw new Error(`Geoapify không thể tìm địa điểm (HTTP ${response.status}).`);
    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      throw new Error('Geoapify trả về dữ liệu tìm kiếm không hợp lệ.');
    }
    return signal.aborted ? [] : parseGeoapifyResults(payload);
  } catch (error) {
    if (signal.aborted) return [];
    if (timedOut) throw new Error('Tìm kiếm quá lâu. Hãy thử lại.');
    if (error instanceof TypeError) throw new Error('Không kết nối được Geoapify. Hãy kiểm tra mạng và thử lại.');
    throw error;
  } finally {
    clearTimeout(timeout);
    signal.removeEventListener('abort', abort);
  }
}
