function everySecond(tick: () => void) {
  const timer = setInterval(tick, 1000);
  return () => clearInterval(timer);
}

export function createSimulationLifecycle({
  pause, resume, schedule = everySecond,
}: {
  pause: () => void;
  resume: () => void;
  schedule?: (tick: () => void) => () => void;
}) {
  let foreground = false;
  let running = false;
  let systemPaused = false;
  let stopTimer: (() => void) | undefined;
  let timerGeneration = 0;
  let nextTick: (() => void) | undefined;

  function sync() {
    if (foreground && running && nextTick && !systemPaused) {
      if (!stopTimer) {
        const generation = ++timerGeneration;
        stopTimer = schedule(() => {
          if (generation === timerGeneration && foreground && running && !systemPaused) nextTick?.();
        });
      }
      return;
    }
    if (stopTimer) {
      timerGeneration++;
      stopTimer();
      stopTimer = undefined;
    }
    if (!foreground && running && !systemPaused) {
      systemPaused = true;
      pause();
    }
  }

  return {
    update(active: boolean, tick?: () => void) {
      running = active;
      nextTick = tick;
      sync();
    },
    setForeground(available: boolean) {
      if (foreground === available) return;
      foreground = available;
      if (available && systemPaused) {
        systemPaused = false;
        resume();
      }
      sync();
    },
    clearSession() {
      // Manual pause/end always wins over the intent to resume after suspension.
      systemPaused = false;
      running = false;
      nextTick = undefined;
      sync();
    },
  };
}
