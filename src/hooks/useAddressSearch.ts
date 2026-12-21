import { useEffect, useMemo, useState } from 'react';

import { createAutocomplete, type SearchState } from '../services/autocomplete';
import { findAddresses } from '../services/geocoding';
import { geoapifyAutocomplete, geoapifyKey } from '../services/placeSearch';
import type { Coordinate } from '../types/route';

export function useAddressSearch(active: boolean, bias?: Coordinate, key = geoapifyKey) {
  const [query, setQuery] = useState('');
  const [state, setState] = useState<SearchState>({ status: 'idle' });
  const controller = useMemo(() => createAutocomplete(
    key ? (query, signal, bias) => geoapifyAutocomplete(query, signal, bias, key) : findAddresses, setState,
  ), [key]);

  useEffect(() => {
    if (active) return controller.cancel;
  }, [active, controller]);

  function edit(value: string) {
    setQuery(value);
    if (active && key) controller.search(value, false, bias);
    else controller.cancel();
  }

  function dismiss() {
    controller.cancel();
  }

  function search() {
    if (active) controller.search(query, true, bias);
  }

  function searchFor(value: string) {
    setQuery(value);
    if (active) controller.search(value, true, bias);
  }

  return { query, state, edit, search, searchFor, dismiss, autocomplete: Boolean(key) };
}
