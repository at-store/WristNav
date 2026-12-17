export type SheetSnap = 0 | 1 | 2;
export const sheetLabels = ['Thu gọn', 'Trung bình', 'Mở rộng'] as const;
export const compactHandleHeight = 32;

export function liveSheetHeights(height: number, fixed: number, details: number, topOverlay: number): [number, number, number] {
  const collapsed = fixed + compactHandleHeight + 2;
  const room = Math.max(0, Math.floor(height - topOverlay - 82 - collapsed));
  const extra = Math.min(room, details);
  return [collapsed, collapsed + Math.ceil(extra / 2), collapsed + extra];
}

export function sheetHeights(height: number, footer: number, topOverlay: number): [number, number, number] {
  const floor = Math.min(height * 0.66, footer + 72);
  const available = Math.max(floor, height - Math.max(104, topOverlay + 82));
  const limit = Math.floor(Math.min(height * 0.72, available));
  const collapsed = Math.min(limit, footer + 72);
  const medium = Math.min(limit, Math.max(collapsed, footer + 132, height * 0.38));
  return [collapsed, Math.floor(medium), limit];
}

export function nextSheetSnap(index: SheetSnap, deltaY: number, velocityY = 0): SheetSnap {
  if (deltaY < -26 || velocityY < -0.4) return index === 0 ? 1 : 2;
  if (deltaY > 26 || velocityY > 0.4) return index === 2 ? 1 : 0;
  return index;
}
