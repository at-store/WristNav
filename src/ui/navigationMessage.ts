import type { Delivery } from '../services/navigationNotifications';
import { formatDistance, stepAction, stepNotification } from './routeInstructions';

const messages = {
  start: 'Bắt đầu dẫn đường', reroute: 'Đã tính lại tuyến đường', arrival: 'Đã đến điểm đích', turn: 'Sắp tới ngã rẽ',
};

const arrows: Partial<Record<number, string>> = {
  1: '↑', 2: '→', 3: '←',
  7: '↑', 8: '↑',
  9: '→', 10: '→', 11: '→',
  12: '↺', 13: '↺',
  14: '←', 15: '←', 16: '←',
  17: '↑', 18: '→', 19: '←',
  20: '→', 21: '←',
  22: '↑', 23: '→', 24: '←',
  26: '↺', 27: '↺',
  37: '→', 38: '←',
};

function withArrow(type: number | undefined, text: string) {
  const arrow = type !== undefined ? arrows[type] : undefined;
  return arrow ? `${arrow} ${text}` : text;
}

export function navigationMessage({ event, turn }: Delivery, simulated = false) {
  const guidance = turn?.guidance;
  const step = guidance && stepNotification({ ...guidance.step, distanceBeforeMeters: guidance.meters }, 0);
  const following = turn?.following;
  const nextArrow = following && arrows[following.step.type] ? `${arrows[following.step.type]} ` : '';
  const bodyText = following && step
    ? `${step.body.split('\n')[0]}\nSau đó ${formatDistance(following.meters)} ${nextArrow}${stepAction(following.step).toLocaleLowerCase('vi-VN')}`
    : step?.body ?? messages[event.reason];
  const body = guidance ? withArrow(guidance.step.type, bodyText) : bodyText;
  const reasonText = guidance ? `${messages.turn} - ngưỡng ${formatDistance(event.threshold ?? guidance.meters)}` : messages[event.reason];
  const reason = guidance ? withArrow(guidance.step.type, reasonText) : reasonText;
  const prefix = simulated ? 'MÔ PHỎNG - ' : '';
  return { id: event.id, title: prefix + reason, body: prefix + body, detail: '', icon: '' };
}
