import assert from 'node:assert/strict';
import test from 'node:test';

import { createAutocomplete, type SearchState } from '../src/services/autocomplete';
import { autocompleteURL, parseGeoapifyResults } from '../src/services/placeSearch';

test('Vietnam filtering, coordinate validation and actual address metadata', () => {
  const valid = { name: 'Trường thử nghiệm', formatted: '273 Đường thử, Việt Nam', country_code: 'vn', lat: 10.76, lon: 106.68 };
  const results = parseGeoapifyResults({ results: [
    { ...valid, country_code: 'kh' }, { ...valid, lat: NaN }, { ...valid, lat: 106.68, lon: 10.76 },
    { ...valid, lon: '106' }, valid,
  ] });
  assert.equal(results.length, 1);
  assert.equal(results[0].label, valid.name);
  assert.equal(results[0].address, valid.formatted);
  const url = new URL(autocompleteURL('fixture-key', 'đại học sài gòn', { latitude: 10, longitude: 106 }));
  assert.equal(url.searchParams.get('filter'), 'countrycode:vn');
  assert.equal(url.searchParams.get('bias'), 'proximity:106,10');
  assert.equal(url.searchParams.get('text'), 'đại học sài gòn');
  assert.equal(new URL(autocompleteURL('fixture-key', 'dai hoc sai gon')).searchParams.has('bias'), false);
});

test('autocomplete waits 400ms, cancels stale requests and ignores late responses', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const states: SearchState[] = [];
  const pending: { signal: AbortSignal; resolve: (places: []) => void }[] = [];
  const search = createAutocomplete((_query, signal) => new Promise((resolve) => {
    pending.push({ signal, resolve });
  }), (state) => states.push(state));
  search.search('ab', false);
  context.mock.timers.tick(500);
  assert.equal(pending.length, 0);
  search.search('dai', false);
  context.mock.timers.tick(399);
  assert.equal(pending.length, 0);
  context.mock.timers.tick(1);
  assert.equal(pending.length, 1);
  search.search('dai hoc', true);
  assert.equal(pending[0].signal.aborted, true);
  pending[0].resolve([]);
  await Promise.resolve();
  assert.equal(states.at(-1)?.status, 'loading');
  pending[1].resolve([]);
  await Promise.resolve();
  assert.equal(states.at(-1)?.status, 'empty');
  search.cancel();
  assert.equal(states.at(-1)?.status, 'idle');
});
