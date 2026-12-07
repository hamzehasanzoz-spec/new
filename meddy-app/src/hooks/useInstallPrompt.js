import { useSyncExternalStore } from 'react';
import {
  subscribeInstall, getInstallVersion, canInstall, isInstalled, promptInstall,
} from '../lib/installPrompt';

/**
 * useInstallPrompt — يقرأ حالة التثبيت من مخزن مفرد يُهيّأ في main.jsx.
 * @returns {{ canInstall: boolean, installed: boolean, promptInstall: function }}
 */
export default function useInstallPrompt() {
  useSyncExternalStore(subscribeInstall, getInstallVersion, () => 0);
  return {
    canInstall: canInstall(),
    installed: isInstalled(),
    promptInstall,
  };
}
