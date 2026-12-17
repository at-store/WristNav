export function navigationActivity({
  appState, mapVisible, foregroundSession, simulated, backgroundReady, backgroundOwnsLocation, startingBackground,
}: {
  appState: string | null;
  mapVisible: boolean;
  foregroundSession: boolean;
  simulated: boolean;
  backgroundReady: boolean;
  backgroundOwnsLocation: boolean;
  startingBackground: boolean;
}) {
  const mapActive = appState === 'active' && mapVisible;
  // iOS can be briefly inactive while presenting a system overlay without entering the background.
  const foregroundAvailable = (appState === 'active' || appState === 'inactive') && !backgroundOwnsLocation;
  const watchForeground = foregroundAvailable && (mapActive || foregroundSession) &&
    backgroundReady && !startingBackground && !(foregroundSession && simulated);
  return { mapActive, foregroundAvailable, watchForeground };
}
