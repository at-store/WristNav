import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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
    async discoverGatt() { return { reason: 'unavailable', services: [] }; },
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
  assert.deepEqual(lookup.devices, [{ id: 'mock-system-1', name: 'Redmi Watch 5 Active · mô phỏng', canDiscover: true }]);
  assert.ok((await scan).devices.every(({ id }) => id !== lookup.devices[0].id));
  assert.deepEqual(await unavailableDiagnostic.retrieveConnected(), { state: 'unavailable', devices: [] });
});

test('GATT mock accepts only the latest lookup token and consumes it before returning metadata', async () => {
  const { diagnostic } = new MockWatchTransport();
  const first = (await diagnostic.retrieveConnected()).devices[0].id;
  const second = (await diagnostic.retrieveConnected()).devices[0].id;
  assert.equal((await diagnostic.discoverGatt(first)).reason, 'expired');
  assert.equal((await diagnostic.discoverGatt('mock-watch')).reason, 'expired');
  assert.deepEqual(await diagnostic.discoverGatt(second), {
    reason: 'completed', services: [{ uuid: '180F', characteristics: [{ uuid: '2A19', properties: ['Read', 'Notify'] }] }],
  });
  assert.equal((await diagnostic.discoverGatt(second)).reason, 'expired');
});

test('stopping GATT mock clears the in-flight request and invalidates its token', async () => {
  const { diagnostic } = new MockWatchTransport();
  const token = (await diagnostic.retrieveConnected()).devices[0].id;
  const pending = diagnostic.discoverGatt(token);
  const next = (await diagnostic.retrieveConnected()).devices[0].id;
  assert.equal((await diagnostic.discoverGatt(next)).reason, 'unavailable');
  await diagnostic.stop();
  assert.deepEqual(await pending, { reason: 'cancelled', services: [] });
  assert.equal((await diagnostic.discoverGatt(token)).reason, 'expired');
  assert.equal((await diagnostic.discoverGatt(next)).reason, 'expired');
  assert.equal((await unavailableDiagnostic.discoverGatt(token)).reason, 'unavailable');
});

test('iOS discovery stays inside the metadata-only CoreBluetooth API boundary', () => {
  const swift = readFileSync(new URL('../modules/wristnav-bluetooth/ios/WristNavBluetoothModule.swift', import.meta.url), 'utf8');
  assert.match(swift, /discoverServices\(nil\)/);
  assert.match(swift, /discoverCharacteristics\(nil, for: service\)/);
  assert.match(swift, /cancelPeripheralConnection\(/);
  assert.doesNotMatch(swift, /\.(readValue|writeValue|setNotifyValue|discoverDescriptors|openL2CAPChannel)\s*\(/);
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
