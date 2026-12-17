import * as SecureStore from 'expo-secure-store';

const storageKey = 'wristnav.geoapify.key';
const options = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

export function readGeoapifyKey() {
  return SecureStore.getItemAsync(storageKey, options);
}

export function saveGeoapifyKey(value: string) {
  return value ? SecureStore.setItemAsync(storageKey, value, options) : SecureStore.deleteItemAsync(storageKey, options);
}
