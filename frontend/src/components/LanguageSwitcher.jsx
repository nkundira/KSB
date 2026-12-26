import { LANGUAGES, useI18n } from '../i18n';

export default function LanguageSwitcher({ dark = false, compact = false }) {
  const { language, setLanguage, t } = useI18n();

  return (
    <div
      role="group"
      aria-label={t('language.switch')}
      className={`inline-flex items-center rounded-lg border p-0.5 ${dark ? 'border-white/15 bg-white/5' : 'border-ksb-line bg-ksb-soft'}`}
    >
      {LANGUAGES.map((item) => {
        const active = language === item.code;
        return (
          <button
            key={item.code}
            type="button"
            onClick={() => setLanguage(item.code)}
            aria-pressed={active}
            title={t(`language.${item.code === 'rw' ? 'kinyarwanda' : 'english'}`)}
            className={`rounded-md px-2 py-1 text-[10px] font-semibold tracking-wide transition ${
              active
                ? 'bg-ksb-card text-ksb-ink shadow-sm'
                : dark
                  ? 'text-white/60 hover:text-white'
                  : 'text-ksb-muted hover:text-ksb-ink'
            }`}
          >
            {compact ? item.short : item.label}
          </button>
        );
      })}
    </div>
  );
}
