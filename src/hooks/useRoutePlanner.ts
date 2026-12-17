import { useEffect, useMemo, useState } from 'react';

import { createRoutePlanner, type PlanState } from '../services/routePlanning';
import { valhalla } from '../services/routing/valhalla';

export function useRoutePlanner(active: boolean) {
  const [state, setState] = useState<PlanState>({ status: 'idle' });
  const planner = useMemo(() => createRoutePlanner(valhalla, setState), []);

  useEffect(() => {
    if (active) return planner.cancel;
  }, [active, planner]);

  return { ...planner, state, destination: state.destination };
}
