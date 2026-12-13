import { useCallback, useSyncExternalStore } from 'react';
import {
  resolveTheme, subscribeTheme, toggleTheme as toggleStoredTheme,
} from '../lib/theme';

/**
 * useTheme — يقرأ السمة المشتركة من lib/theme بدل state محلي لكل زر،
 * فيبقى كل من يعرض الزر متطابقاً مع الآخر.
 */
export function useTheme() {
  const theme = useSyncExternalStore(subscribeTheme, resolveTheme, () => 'light');
  const toggleTheme = useCallback(() => toggleStoredTheme(), []);

  return { theme, toggleTheme, isDark: theme === 'dark' };
}
