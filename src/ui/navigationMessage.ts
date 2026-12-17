import type { Delivery } from '../services/navigationNotifications';
import { formatDistance, stepAction, stepNotification } from './routeInstructions';

const messages = {
  start: 'Bắt đầu dẫn đường', reroute: 'Đã tính lại tuyến đường', arrival: 'Đã đến điểm đích', turn: 'Sắp tới ngã rẽ',
};

export function navigationMessage({ event, turn }: Delivery, simulated = false) {
  const guidance = turn?.guidance;
  const step = guidance && stepNotification({ ...guidance.step, distanceBeforeMeters: guidance.meters }, 0);
  const following = turn?.following;
  const body = following && step
    ? `${step.body.split('\n')[0]}\nSau đó ${formatDistance(following.meters)} ${stepAction(following.step).toLocaleLowerCase('vi-VN')}`
    : step?.body ?? messages[event.reason];
  const reason = guidance ? `${messages.turn} - ngưỡng ${formatDistance(event.threshold ?? guidance.meters)}` : messages[event.reason];
  const prefix = simulated ? 'MÔ PHỎNG - ' : '';
  return { id: event.id, title: prefix + reason, body: prefix + body, detail: '', icon: '' };
}
