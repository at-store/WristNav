import { useEffect, useMemo, useState } from 'react';

import { createAutocomplete, type SearchState } from '../services/autocomplete';
import { findAddresses } from '../services/geocoding';
import { geoapifyAutocomplete, geoapifyKey } from '../services/placeSearch';
import type { Coordinate } from '../types/route';

export function useAddressSearch(active: boolean, bias?: Coordinate) {
  const [query, setQuery] = useState('');
  const [state, setState] = useState<SearchState>({ status: 'idle' });
  const controller = useMemo(() => createAutocomplete(
    geoapifyKey ? geoapifyAutocomplete : findAddresses, setState,
  ), []);

  useEffect(() => {
    if (active) return controller.cancel;
  }, [active, controller]);

  function edit(value: string) {
    setQuery(value);
    if (active && geoapifyKey) controller.search(value, false, bias);
    else controller.cancel();
  }

  function dismiss() {
    controller.cancel();
  }

  function search() {
    if (active) controller.search(query, true, bias);
  }

  return { query, state, edit, search, dismiss, autocomplete: Boolean(geoapifyKey) };
}
