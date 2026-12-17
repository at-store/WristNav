const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  { ignores: ['.expo/**', 'dist/**', 'ios/**', 'android/**'] },
  expoConfig,
  {
    // Expo's barrel re-exports this runtime enum from a file named *.types.js.
    // eslint-plugin-import misses that export, but TypeScript and Metro resolve it.
    files: ['src/services/notifications.ts'],
    rules: { 'import/namespace': 'off' },
  },
]);
