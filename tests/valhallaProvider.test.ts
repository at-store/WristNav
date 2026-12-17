import assert from 'node:assert/strict';
import test from 'node:test';

import { valhalla } from '../src/services/routing/valhalla';

const origin = { latitude: 21, longitude: 105 };
const destination = { latitude: 22, longitude: 106 };
type FetchInput = Parameters<typeof fetch>[0];

test('Valhalla requests motorcycle only, handles unavailable roads, rate limits, cancellation and timeouts', async (context) => {
  context.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1_000 });
  let response: Response | undefined = new Response('{"error_code":442}', { status: 400 });
  const fetchMock = context.mock.method(globalThis, 'fetch', async (_url: FetchInput, _options?: RequestInit) => {
    if (response) return response;
    throw new TypeError('Network request failed');
  });

  const route = () => valhalla.getRoute(origin, destination, new AbortController().signal);
  await assert.rejects(route(), /Không tìm thấy tuyến xe máy/);
  const options = fetchMock.mock.calls[0].arguments[1];
  assert.ok(options);
  const body = JSON.parse(String(options.body));
  assert.equal(options.method, 'POST');
  assert.equal(body.costing, 'motorcycle');
  assert.deepEqual(body.costing_options, { motorcycle: { use_highways: 0, exclude_highways: true, use_trails: 0 } });
  assert.deepEqual(body.locations[0].search_filter, { max_road_class: 'trunk' });

  await assert.rejects(route(), /đợi 2 giây/);
  assert.equal(fetchMock.mock.callCount(), 1);
  context.mock.timers.tick(2_000);

  const locations = [origin, { latitude: 21.5, longitude: 105.5 }, destination];
  const payload = { trip: { status: 0, units: 'kilometers', summary: { length: 1, time: 20 }, legs: [{
    shape: 'ACDE', maneuvers: [{ type: 1, instruction: 'Start', length: 1, begin_shape_index: 0, end_shape_index: 1 }],
  }] } };
  response = Response.json({ ...payload, alternates: [payload, payload] });
  assert.equal((await valhalla.getRoutes(origin, destination, new AbortController().signal)).length, 3);
  const alternateRequest = JSON.parse(String(fetchMock.mock.calls.at(-1)?.arguments[1]?.body));
  assert.equal(alternateRequest.alternates, 2);
  assert.equal(alternateRequest.locations.length, 2);
  context.mock.timers.tick(2_000);

  response = Response.json({ ...payload, alternates: [payload] });
  assert.equal((await valhalla.getRoutes(origin, destination, new AbortController().signal, locations[1])).length, 1);
  const viaRequest = JSON.parse(String(fetchMock.mock.calls.at(-1)?.arguments[1]?.body));
  assert.equal(viaRequest.alternates, undefined);
  assert.deepEqual(viaRequest.locations.map(({ lat, lon, type }: { lat: number; lon: number; type: string }) =>
    [lat, lon, type]), locations.map(({ latitude, longitude }) => [latitude, longitude, 'break']));
  context.mock.timers.tick(2_000);

  response = new Response('', { status: 429, headers: { 'Retry-After': '7' } });
  await assert.rejects(route(), /giới hạn/);
  await assert.rejects(route(), /đợi 7 giây/);
  context.mock.timers.tick(7_000);

  response = new Response('<html>', { status: 200 });
  await assert.rejects(route(), /không phải JSON/);
  context.mock.timers.tick(2_000);

  response = undefined;
  await assert.rejects(route(), /Không kết nối/);
  context.mock.timers.tick(2_000);

  fetchMock.mock.mockImplementation(async (_url: FetchInput, options?: RequestInit) => new Promise<Response>((_, reject) => {
    options?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
  }));
  const controller = new AbortController();
  const pending = valhalla.getRoute(origin, destination, controller.signal);
  const cancelled = assert.rejects(pending, /Đã hủy/);
  controller.abort();
  await cancelled;
  context.mock.timers.tick(2_000);

  const timedOut = assert.rejects(route(), /quá chậm/);
  context.mock.timers.tick(12_000);
  await timedOut;
});
