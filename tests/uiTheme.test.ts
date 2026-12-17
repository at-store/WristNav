import assert from 'node:assert/strict';
import test from 'node:test';

import { mapInsets } from '../src/ui/map/camera';
import { nextSheetSnap, sheetHeights } from '../src/ui/map/sheetLayout';
import { isThemePreference, palettes, resolveTheme } from '../src/ui/theme';

function luminance(hex: string) {
  const channels = [1, 3, 5].map((index) => {
    const value = Number.parseInt(hex.slice(index, index + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

for (const [name, colors] of Object.entries(palettes)) {
  test(`${name} mode keeps route controls, errors and text legible`, () => {
    for (const [foreground, background] of [
      [colors.text, colors.background], [colors.text, colors.surface], [colors.muted, colors.surface],
      [colors.accent, colors.accentSoft], [colors.onPrimary, colors.primary], [colors.danger, colors.dangerSoft],
    ]) {
      const [dark, light] = [luminance(foreground), luminance(background)].sort((a, b) => a - b);
      assert.ok((light + 0.05) / (dark + 0.05) >= 4.5, `${foreground} on ${background}`);
    }
  });
  test(`${name} mode keeps the white GPS glyph distinct from its blue marker`, () => {
    assert.ok(1.05 / (luminance(colors.gps) + 0.05) >= 3);
  });
  test(`${name} mode keeps the selected route distinct from its outline`, () => {
    const [dark, light] = [luminance(colors.route), luminance(colors.routeOutline)].sort((a, b) => a - b);
    assert.ok((light + 0.05) / (dark + 0.05) >= 4.5);
  });
}

test('manual light and dark override the system and persisted system mode follows iOS', () => {
  assert.equal(resolveTheme('dark', 'light'), 'dark');
  assert.equal(resolveTheme('light', 'dark'), 'light');
  assert.equal(resolveTheme('system', 'light'), 'light');
  assert.equal(resolveTheme('system', 'dark'), 'dark');
  assert.equal(isThemePreference('automatic'), false);
  assert.equal(isThemePreference('system'), true);
});

test('sheet snaps in both directions and leaves map viewport on a small screen', () => {
  assert.equal(nextSheetSnap(0, -40), 1);
  assert.equal(nextSheetSnap(1, -40), 2);
  assert.equal(nextSheetSnap(2, 40), 1);
  assert.equal(nextSheetSnap(1, 5), 1);
  for (const [height, top, footer] of [[340, 105, 60], [580, 165, 78], [760, 86, 64]]) {
    const [small, medium, large] = sheetHeights(height, footer, top);
    assert.ok(small >= footer + 44);
    assert.ok(small <= medium && medium <= large);
    const inset = mapInsets(height, top, large);
    assert.ok(inset.bottom >= large);
    assert.ok(height - inset.top - inset.bottom >= 64);
  }
});
