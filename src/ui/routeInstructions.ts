import type { RouteStep } from '../types/route';
import type { NotificationScenario } from '../types/notifications';

// Maneuver type IDs are defined in Valhalla's directions.proto.
const actions: Partial<Record<number, string>> = {
  1: 'Khởi hành',
  2: 'Khởi hành bên phải',
  3: 'Khởi hành bên trái',
  4: 'Đến điểm đến',
  5: 'Đến điểm đến bên phải',
  6: 'Đến điểm đến bên trái',
  7: 'Sang đường tiếp theo',
  8: 'Đi thẳng',
  9: 'Chếch phải',
  10: 'Rẽ phải',
  11: 'Rẽ gấp phải',
  12: 'Quay đầu bên phải',
  13: 'Quay đầu bên trái',
  14: 'Rẽ gấp trái',
  15: 'Rẽ trái',
  16: 'Chếch trái',
  17: 'Đi thẳng vào đường nhánh',
  18: 'Vào đường nhánh bên phải',
  19: 'Vào đường nhánh bên trái',
  20: 'Ra theo lối bên phải',
  21: 'Ra theo lối bên trái',
  22: 'Giữ hướng thẳng',
  23: 'Giữ bên phải',
  24: 'Giữ bên trái',
  25: 'Nhập làn',
  26: 'Vào vòng xuyến',
  27: 'Ra khỏi vòng xuyến',
  28: 'Lên phà',
  29: 'Rời phà',
  37: 'Nhập làn bên phải',
  38: 'Nhập làn bên trái',
};

const kilometers = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 });

export function formatDistance(meters: number) {
  return meters < 1000 ? `${Math.round(meters)} m` : `${kilometers.format(meters / 1000)} km`;
}

export function formatDuration(seconds: number) {
  const minutes = Math.max(1, Math.ceil(seconds / 60));
  if (minutes < 60) return `${minutes} phút`;
  const hours = Math.floor(minutes / 60);
  return minutes % 60 ? `${hours} giờ ${minutes % 60} phút` : `${hours} giờ`;
}

export function stepAction(step: RouteStep) {
  if (step.type === 26 && step.exitNumber) return `Vào vòng xuyến, lối ra số ${step.exitNumber}`;
  return actions[step.type] ?? 'Xem chỉ dẫn lộ trình';
}

export function stepDetail(step: RouteStep) {
  return actions[step.type] ? step.street : step.instruction;
}

export function stepNotification(step: RouteStep, index: number): NotificationScenario {
  const action = stepAction(step).toLocaleUpperCase('vi-VN');
  const street = step.street?.normalize('NFC')
    .replace(/[^\p{L}\p{M}\p{N} .,-]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const heading = step.distanceBeforeMeters > 0
    ? `${action} - ${formatDistance(step.distanceBeforeMeters)}`
    : action;
  return {
    id: `route-${step.id}`,
    icon: '',
    title: `Bước ${index + 1} - ${stepAction(step)}`,
    detail: street ?? '',
    body: street ? `${heading}\n${Array.from(street).slice(0, 60).join('').trimEnd()}` : heading,
  };
}
