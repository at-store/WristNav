import type { NotificationScenario } from '../types/notifications';

export const directionScenarios = [
  {
    id: 'left',
    icon: '↰',
    title: 'Rẽ trái',
    detail: 'Sau 100 m',
    body: 'Rẽ trái sau 100 m.',
  },
  {
    id: 'right',
    icon: '↱',
    title: 'Rẽ phải',
    detail: 'Sau 200 m',
    body: 'Rẽ phải sau 200 m.',
  },
  {
    id: 'straight',
    icon: '↑',
    title: 'Đi thẳng',
    detail: '500 m',
    body: 'Đi thẳng 500 m.',
  },
  {
    id: 'u-turn',
    icon: '↶',
    title: 'Quay đầu',
    detail: 'Khi có thể',
    body: 'Quay đầu khi có thể.',
  },
  {
    id: 'arrival',
    icon: '⚑',
    title: 'Đã đến điểm đến',
    detail: 'Kết thúc hành trình',
    body: 'Bạn đã đến điểm đến.',
  },
] satisfies NotificationScenario[];

export const lockScreenScenario = {
  id: 'lock-screen',
  icon: '◷',
  title: 'Gửi sau 10 giây',
  detail: 'Bấm rồi khóa màn hình iPhone.',
  body: 'Rẽ trái sau 100 m · Thử màn hình khóa',
  delaySeconds: 10,
} satisfies NotificationScenario;
