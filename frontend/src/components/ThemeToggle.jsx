import { Moon, Sun } from 'lucide-react';
import { useI18n } from '../i18n';
import { useTheme } from '../lib/theme';

export default function ThemeToggle({ dark = false }) {
  const { isDark, toggleTheme } = useTheme();
  const { t } = useI18n();
  const label = isDark ? t('common.lightMode') : t('common.darkMode');

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      aria-pressed={isDark}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition ${
        dark
          ? 'border-white/15 bg-white/5 text-white/75 hover:bg-white/10 hover:text-white'
          : 'border-ksb-line bg-ksb-card text-ksb-muted hover:bg-ksb-soft hover:text-ksb-ink'
      }`}
    >
      {isDark ? <Sun size={16} /> : <Moon size={16} />}
    </button>
  );
}
