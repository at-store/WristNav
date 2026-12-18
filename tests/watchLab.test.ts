import assert from 'node:assert/strict';
import test from 'node:test';

import { createBluetoothTransport, MockWatchTransport, scanSeconds, unavailableDiagnostic, watchPreview, type BluetoothDiagnosticBridge } from '../src/services/watchDiagnostic';
import { createNotificationTransport, redmiWatch5Active, simplifyWatchRoute } from '../src/services/watchTransport';

test('notification adapter preserves body and delay, passes through scheduling failure, and reports submission only', async () => {
  const scenario = { id: 'test', title: 'Chờ', detail: '', icon: '', body: 'Rẽ phải', delaySeconds: 10 };
  let submissions = 0;
  const transport = createNotificationTransport(async (value) => {
    submissions++;
    assert.equal(value, scenario);
    return 'ios-request';
  });
  assert.deepEqual(await transport.send({ kind: 'notification', scenario }), { status: 'submitted', requestId: 'ios-request' });
  assert.deepEqual(await transport.send({ kind: 'navigation', frame: watchPreview(0) }), { status: 'unsupported' });
  assert.equal(submissions, 1);
  const failing = createNotificationTransport(async () => { throw new Error('schedule error'); });
  await assert.rejects(failing.send({ kind: 'notification', scenario }), /schedule error/);
});

test('Bluetooth transport delegates only diagnostics and does not send a navigation frame', async () => {
  let scans = 0;
  let lookups = 0;
  const diagnostic: BluetoothDiagnosticBridge = {
    async status() { return 'unauthorized'; },
    async scan(seconds) {
      scans++;
      assert.equal(seconds, 8);
      return { state: 'unauthorized', reason: 'unavailable', devices: [] };
    },
    async stop() {},
    async retrieveConnected() {
      lookups++;
      return { state: 'poweredOn', devices: [] };
    },
  };
  const transport = createBluetoothTransport(diagnostic);
  assert.deepEqual(await transport.send({ kind: 'navigation', frame: watchPreview(0) }), { status: 'unsupported' });
  assert.equal(scans, 0);
  assert.equal(lookups, 0);
  assert.deepEqual(await transport.diagnostic.retrieveConnected(), { state: 'poweredOn', devices: [] });
  assert.equal(lookups, 1);
  assert.equal(scans, 0);
  assert.equal(await transport.diagnostic.status(), 'unauthorized');
  assert.equal((await transport.diagnostic.scan(scanSeconds)).reason, 'unavailable');
  assert.equal(scans, 1);
  assert.equal(redmiWatch5Active.pairedAdvertising, 'unverified');
  assert.equal(redmiWatch5Active.nativeApps, 'no-public-path');
});

test('connected lookup fixtures stay distinct from advertisements and unavailable native support', async () => {
  const mock = new MockWatchTransport();
  const scan = mock.diagnostic.scan(scanSeconds);
  const lookup = await mock.diagnostic.retrieveConnected();
  assert.deepEqual(lookup.devices, [{ id: 'mock-system-1', name: 'Thiết bị GATT mẫu' }]);
  assert.ok((await scan).devices.every(({ id }) => id !== lookup.devices[0].id));
  assert.deepEqual(await unavailableDiagnostic.retrieveConnected(), { state: 'unavailable', devices: [] });
});

test('mock supports scan cancellation, replacement and advertisements without a name, RSSI or UUID', async () => {
  const transport = new MockWatchTransport();
  const cancelled = transport.diagnostic.scan(scanSeconds);
  await transport.diagnostic.stop();
  assert.equal((await cancelled).reason, 'cancelled');
  const replaced = transport.diagnostic.scan(scanSeconds);
  const active = transport.diagnostic.scan(scanSeconds);
  assert.equal((await replaced).reason, 'cancelled');
  const report = await active;
  assert.equal(report.reason, 'completed');
  assert.deepEqual(report.devices.map(({ name, rssi, services }) => [name, rssi, services]), [
    ['Đồng hồ mẫu', -61, ['180F']], [undefined, undefined, []],
  ]);
  assert.deepEqual(await transport.send({ kind: 'navigation', frame: watchPreview(0) }), { status: 'preview' });
});

test('preview geometry caps display points, keeps separate legs and leaves navigation geometry untouched', () => {
  const source = Array.from({ length: 100 }, (_, longitude) => Object.freeze({ latitude: 0, longitude }));
  const next = [{ latitude: 0, longitude: 99 }, { latitude: 1, longitude: 99 }];
  const [first, second] = simplifyWatchRoute([source, next, [{ latitude: NaN, longitude: 0 }, next[0]]]);
  assert.equal(first.length, 48);
  assert.equal(first[0], source[0]);
  assert.equal(first.at(-1), source.at(-1));
  assert.deepEqual(second, next);
  assert.equal(source.length, 100);
});
