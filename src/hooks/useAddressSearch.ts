import { useEffect, useRef, useState } from 'react';

import { findAddresses } from '../services/geocoding';
import type { Destination } from '../types/route';

type SearchState =
  | { status: 'idle' | 'loading' }
  | { status: 'results'; results: Destination[] }
  | { status: 'error'; message: string };

export function useAddressSearch(active: boolean) {
  const [query, setQuery] = useState('');
  const [state, setState] = useState<SearchState>({ status: 'idle' });
  const request = useRef<AbortController | null>(null);

  useEffect(() => {
    if (active) return () => request.current?.abort();
  }, [active]);

  function dismiss() {
    request.current?.abort();
    request.current = null;
    setState({ status: 'idle' });
  }

  function edit(value: string) {
    dismiss();
    setQuery(value);
  }

  async function search() {
    const address = query.trim();
    if (!active || request.current) return;
    if (!address) {
      setState({ status: 'error', message: 'Nhập địa chỉ hoặc nhấn giữ trên bản đồ.' });
      return;
    }

    const operation = new AbortController();
    request.current = operation;
    setState({ status: 'loading' });

    try {
      const coordinates = await findAddresses(address, operation.signal);
      if (operation.signal.aborted) return;
      if (coordinates.length) {
        setState({ status: 'results', results: coordinates.map((coordinate) => ({ coordinate, label: address })) });
      } else {
        setState({ status: 'error', message: 'Không tìm thấy địa chỉ. Hãy thêm quận hoặc thành phố.' });
      }
    } catch (error) {
      if (!operation.signal.aborted) {
        setState({ status: 'error', message: error instanceof Error ? error.message : 'Không tìm thấy địa chỉ.' });
      }
    } finally {
      if (request.current === operation) {
        request.current = null;
        if (operation.signal.aborted) setState({ status: 'idle' });
      }
    }
  }

  return { query, state, edit, search, dismiss };
}
