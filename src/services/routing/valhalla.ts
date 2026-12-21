import { isCoordinate, type Coordinate, type RoutingProvider } from '../../types/route';
import { asRecord, parseValhallaRoutes } from './valhallaParser';

const demoEndpoint = 'https://valhalla1.openstreetmap.de/route';
export const routingEndpoint = process.env.EXPO_PUBLIC_VALHALLA_ROUTE_URL?.trim() || demoEndpoint;
const timeoutMs = 12_000;
const minIntervalMs = 2_000;
let nextRequestAt = 0;
export type VehicleCosting = 'motorcycle' | 'auto';
let currentCosting: VehicleCosting = 'motorcycle';
export function setRoutingVehicle(mode: VehicleCosting) { currentCosting = mode; }
export function getRoutingVehicle(): VehicleCosting { return currentCosting; }
class RoutingError extends Error {
  constructor(message: string, readonly retryAt?: number) {
    super(message);
  }
}

function validateEndpoint() {
  try {
    const endpoint = new URL(routingEndpoint);
    if (endpoint.protocol === 'https:' && !endpoint.username && !endpoint.password &&
        !endpoint.search && !endpoint.hash) return endpoint.toString();
  } catch {
    // Surface the configuration error with the same guidance as an invalid scheme.
  }
  throw new RoutingError('Endpoint Valhalla không hợp lệ. Hãy cấu hình URL HTTPS đầy đủ tới /route.');
}

function asLocation(coordinate: Coordinate) {
  return {
    lat: coordinate.latitude,
    lon: coordinate.longitude,
    search_filter: { max_road_class: 'trunk' },
  };
}

function delayAfterRateLimit(value: string | null) {
  if (!value) return 30_000;
  const seconds = Number(value);
  const wait = Number.isFinite(seconds) ? seconds * 1000 : Date.parse(value) - Date.now();
  return Number.isFinite(wait) ? Math.max(minIntervalMs, wait) : 30_000;
}

function providerError(status: number, payload: unknown): RoutingError {
  const code = payload && typeof payload === 'object' && !Array.isArray(payload)
    ? asRecord(payload).error_code
    : undefined;
  switch (code) {
    case 170:
    case 171:
    case 441:
    case 442:
      return new RoutingError('Không tìm thấy tuyến xe máy. Hãy chọn điểm đến khác gần đường có thể đi.');
    case 124:
    case 125:
    case 412:
      return new RoutingError('Máy chủ Valhalla không hỗ trợ profile xe máy.');
    case 154:
      return new RoutingError('Lộ trình vượt giới hạn khoảng cách của máy chủ.');
    default:
      return new RoutingError(`Valhalla không tính được lộ trình (HTTP ${status}). Hãy thử lại sau.`);
  }
}

async function requestRoutes(origin: Coordinate, destination: Coordinate, signal: AbortSignal, via: Coordinate | undefined, count: number) {
    if (signal.aborted) throw new RoutingError('Đã hủy yêu cầu lộ trình.');
    const locations = via ? [origin, via, destination] : [origin, destination];
    if (!locations.every(isCoordinate)) {
      throw new RoutingError('Tọa độ lộ trình không hợp lệ.');
    }

    const endpoint = validateEndpoint();
    const now = Date.now();
    if (now < nextRequestAt) {
      const seconds = Math.ceil((nextRequestAt - now) / 1000);
      throw new RoutingError(`Hãy đợi ${seconds} giây rồi tính lại tuyến.`, nextRequestAt);
    }
    nextRequestAt = now + minIntervalMs;

    const request = new AbortController();
    const abort = () => request.abort();
    signal.addEventListener('abort', abort);
    let timedOut = false;
    const timeout = setTimeout(() => {
      timedOut = true;
      abort();
    }, timeoutMs);

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        signal: request.signal,
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          'X-Client-Id': 'github.com/hoangpixel/WristNav',
        },
        body: JSON.stringify({
          locations: locations.map((coordinate) => ({ ...asLocation(coordinate), type: 'break' })),
          ...(count > 0 && !via ? { alternates: count } : {}),
           costing: currentCosting,
          ...(currentCosting === 'motorcycle'
            ? { costing_options: { motorcycle: { use_highways: 0, exclude_highways: true, use_trails: 0 } } }
            : {}),
          format: 'json',
          directions_type: 'instructions',
          units: 'kilometers',
        }),
      });

      if (response.status === 429 || (response.status === 503 && response.headers.get('Retry-After'))) {
        nextRequestAt = Date.now() + delayAfterRateLimit(response.headers.get('Retry-After'));
        throw new RoutingError('Valhalla đang giới hạn yêu cầu. Hãy đợi rồi thử lại.', nextRequestAt);
      }

      const body = await response.text();
      let payload: unknown;
      try {
        payload = JSON.parse(body);
      } catch {
        if (response.ok) throw new RoutingError('Valhalla trả về nội dung không phải JSON.');
      }
      if (!response.ok) throw providerError(response.status, payload);

      try {
        return parseValhallaRoutes(payload, via ? 0 : count);
      } catch (error) {
        throw new RoutingError(error instanceof Error ? error.message : 'Lộ trình trả về không hợp lệ.');
      }
    } catch (error) {
      if (signal.aborted) throw new RoutingError('Đã hủy yêu cầu lộ trình.');
      if (timedOut) throw new RoutingError('Valhalla phản hồi quá chậm. Hãy thử lại.');
      if (error instanceof RoutingError) throw error;
      throw new RoutingError('Không kết nối được Valhalla. Hãy kiểm tra kết nối mạng rồi thử lại.');
    } finally {
      clearTimeout(timeout);
      signal.removeEventListener('abort', abort);
    }
}

export const valhalla = {
  async getRoute(origin: Coordinate, destination: Coordinate, signal: AbortSignal, via?: Coordinate) {
    const [route] = await requestRoutes(origin, destination, signal, via, 0);
    return route;
  },
  getRoutes(origin: Coordinate, destination: Coordinate, signal: AbortSignal, via?: Coordinate) {
    return requestRoutes(origin, destination, signal, via, 2);
  },
} satisfies RoutingProvider;
