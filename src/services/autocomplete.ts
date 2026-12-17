import type { Coordinate, Destination } from '../types/route';
import { normalizeQuery } from './placeSearch';

export type SearchState =
  | { status: 'idle' | 'loading' | 'empty' }
  | { status: 'results'; results: Destination[] }
  | { status: 'error'; message: string };

export function createAutocomplete(
  lookup: (query: string, signal: AbortSignal, bias?: Coordinate) => Promise<Destination[]>,
  update: (state: SearchState) => void,
) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let current: { query: string; abort: AbortController } | undefined;

  function cancel() {
    clearTimeout(timer);
    current?.abort.abort();
    current = undefined;
    update({ status: 'idle' });
  }

  function search(input: string, immediate: boolean, bias?: Coordinate) {
    const query = normalizeQuery(input);
    if (immediate && current?.query === query) return;
    cancel();
    if (Array.from(query).length < 3) {
      if (immediate) update({ status: 'error', message: 'Nhập ít nhất 3 ký tự để tìm địa điểm.' });
      return;
    }
    async function start() {
      const operation = { query, abort: new AbortController() };
      current = operation;
      update({ status: 'loading' });
      try {
        const results = await lookup(query, operation.abort.signal, bias);
        if (current !== operation) return;
        update(results.length ? { status: 'results', results } : { status: 'empty' });
      } catch (error) {
        if (current !== operation) return;
        update({ status: 'error', message: error instanceof Error ? error.message : 'Không thể tìm địa điểm.' });
      } finally {
        if (current === operation) current = undefined;
      }
    }
    if (immediate) void start();
    else timer = setTimeout(() => void start(), 400);
  }

  return { search, cancel };
}
