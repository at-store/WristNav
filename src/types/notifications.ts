export type PermissionState =
  | 'undetermined'
  | 'denied'
  | 'limited'
  | 'temporary'
  | 'alertsDisabled'
  | 'authorized';

export type NotificationPermission = {
  state: PermissionState;
  canAskAgain: boolean;
  canSchedule: boolean;
  lockScreenEnabled: boolean | null;
};

export type NotificationScenario = {
  id: string;
  icon: string;
  title: string;
  detail: string;
  body: string;
  delaySeconds?: number;
};

type LogEvent = {
  id: number;
  time: Date;
  label: string;
};

export type NotificationLogEntry = LogEvent &
  (
    | { result: 'scheduled'; requestId: string; delaySeconds?: number }
    | { result: 'error'; message: string }
  );
