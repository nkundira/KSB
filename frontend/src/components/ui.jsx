import { useEffect, useState } from 'react';
import { AlertCircle, Camera, CheckCircle2, Info, Loader2, Trash2, X } from 'lucide-react';
import { initials, photoUrl, statusTone } from '../lib/helpers';
import { translateValue, useI18n } from '../i18n';

export function Badge({ tone = 'slate', children }) {
  return <span className={`ksb-badge-${tone}`}>{children}</span>;
}

export function StatusBadge({ status }) {
  const { t } = useI18n();
  const label = status ? translateValue(t, 'status', status, String(status).replace(/_/g, ' ')) : '—';
  return <Badge tone={statusTone(status)}>{label}</Badge>;
}

export function Alert({ notice, onClose }) {
  const { t } = useI18n();
  if (!notice) return null;
  const variants = {
    success: { icon: CheckCircle2, className: 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300' },
    error: { icon: AlertCircle, className: 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300' },
    info: { icon: Info, className: 'border-[#e2d0bc] bg-[#f8f0e6] text-[#6b4423] dark:border-[#c48a55]/30 dark:bg-[#c48a55]/10 dark:text-[#e6bd93]' },
  };
  const { icon: Icon, className } = variants[notice.type] || variants.info;

  return (
    <div role="status" className={`mb-5 flex items-start gap-3 rounded-xl border px-4 py-3 text-sm animate-fade-up ${className}`}>
      <Icon size={18} className="mt-0.5 shrink-0" />
      <span className="flex-1 leading-relaxed">{notice.message}</span>
      {onClose && (
        <button type="button" onClick={onClose} aria-label={t('common.dismiss')} className="rounded p-0.5 opacity-60 hover:opacity-100">
          <X size={16} />
        </button>
      )}
    </div>
  );
}

export function PageHeader({ eyebrow, title, subtitle, count, actions, icon: Icon }) {
  const { t } = useI18n();
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between animate-fade-up">
      <div className="flex items-start gap-3.5">
        {Icon && (
          <div className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-ksb-accent/10 text-ksb-accent sm:flex">
            <Icon size={21} strokeWidth={1.9} />
          </div>
        )}
        <div>
          {eyebrow && <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-ksb-accent">{eyebrow}</p>}
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold sm:text-[27px]">{title}</h1>
            {typeof count === 'number' && <Badge tone="blue">{t('common.total', { count })}</Badge>}
          </div>
          {subtitle && <p className="mt-1 text-sm text-ksb-muted">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ title, subtitle, actions, children, className = '', bodyClassName = 'p-5' }) {
  return (
    <section className={`ksb-card animate-fade-up ${className}`}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ksb-line px-5 py-4">
          <div>
            {title && <h2 className="text-[15px] font-semibold">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-xs text-ksb-muted">{subtitle}</p>}
          </div>
          {actions}
        </div>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

export function Field({ label, hint, required, children, className = '' }) {
  return (
    <div className={className}>
      {label && (
        <label className="ksb-label">
          {label}{required && <span className="ml-0.5 text-ksb-accent">*</span>}
        </label>
      )}
      {children}
      {hint && <p className="mt-1.5 text-xs text-ksb-faint">{hint}</p>}
    </div>
  );
}

export function StatCard({ label, value, icon: Icon, caption, tone = 'teal' }) {
  const tones = {
    teal: 'bg-ksb-accent/10 text-ksb-accent',
    navy: 'bg-ksb-navy/10 text-ksb-navy dark:bg-[#c48a55]/15 dark:text-[#e6bd93]',
    gold: 'bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300',
    rose: 'bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300',
    emerald: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300',
  };
  return (
    <div className="ksb-card p-5 transition duration-200 hover:-translate-y-0.5 hover:shadow-lift animate-fade-up">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[13px] font-medium text-ksb-muted">{label}</p>
          <p className="ksb-money mt-2 truncate text-2xl font-semibold text-ksb-ink">{value ?? '0'}</p>
        </div>
        {Icon && <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tones[tone] || tones.teal}`}><Icon size={19} strokeWidth={1.9} /></div>}
      </div>
      {caption && <p className="mt-3 border-t border-ksb-line pt-3 text-xs text-ksb-faint">{caption}</p>}
    </div>
  );
}

export function EmptyState({ icon: Icon = Info, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-ksb-soft text-ksb-faint">
        <Icon size={22} strokeWidth={1.8} />
      </div>
      <p className="text-sm font-semibold text-ksb-ink">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-ksb-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Spinner({ size = 16, className = '' }) {
  return <Loader2 size={size} className={`animate-spin ${className}`} />;
}

export function TableShell({ children, className = '' }) {
  return (
    <div className={`ksb-card overflow-hidden animate-fade-up ${className}`}>
      <div className="ksb-scroll overflow-x-auto">
        <table className="ksb-table">{children}</table>
      </div>
    </div>
  );
}

export function SearchInput({ value, onChange, onSubmit, placeholder }) {
  const { t } = useI18n();
  const label = placeholder || t('common.search');
  return (
    <form
      onSubmit={(e) => { e.preventDefault(); onSubmit?.(); }}
      className="relative w-full sm:max-w-xs"
    >
      <SearchIcon />
      <input
        className="ksb-input pl-9"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={label}
        aria-label={label}
      />
    </form>
  );
}

export function Avatar({ name, src, size = 40, className = '' }) {
  const [failed, setFailed] = useState(false);
  const url = photoUrl(src);
  useEffect(() => { setFailed(false); }, [url]);
  const style = { width: size, height: size, fontSize: Math.max(10, Math.round(size * 0.32)) };
  return url && !failed ? (
    <img
      src={url}
      alt={name || ''}
      onError={() => setFailed(true)}
      style={style}
      className={`shrink-0 rounded-full border border-ksb-line object-cover ${className}`}
    />
  ) : (
    <div style={style} className={`flex shrink-0 items-center justify-center rounded-full bg-ksb-accent/15 font-semibold text-ksb-accent ${className}`}>
      {initials(name)}
    </div>
  );
}

export function PhotoPicker({ value, file, onFileChange, onRemove, label }) {
  const { t } = useI18n();
  const [preview, setPreview] = useState(null);
  useEffect(() => {
    if (!file) { setPreview(null); return undefined; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  const src = preview || photoUrl(value);

  return (
    <div className="flex items-center gap-3">
      <Avatar name={label || 'KS'} src={src} size={54} />
      <div className="min-w-0 flex-1 space-y-1.5">
        <label className="ksb-btn-outline inline-flex cursor-pointer items-center gap-1.5">
          <Camera size={15} />
          {t('common.choosePhoto')}
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => onFileChange(e.target.files?.[0] || null)}
          />
        </label>
        {(file || value) && onRemove && (
          <button type="button" onClick={onRemove} className="ml-2 inline-flex items-center gap-1 text-xs text-ksb-muted hover:text-rose-600">
            <Trash2 size={13} /> {t('common.remove')}
          </button>
        )}
      </div>
    </div>
  );
}

export function ConfirmDialog({ open, title, description, confirmLabel, onConfirm, onCancel, busy }) {
  const { t } = useI18n();
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ksb-navy/60 p-4 backdrop-blur-sm" onClick={onCancel}>
      <div role="dialog" aria-modal="true" className="ksb-card w-full max-w-sm p-6 animate-fade-up" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-base font-semibold text-ksb-ink">{title}</h3>
        {description && <p className="mt-2 text-sm leading-relaxed text-ksb-muted">{description}</p>}
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="ksb-btn-outline">{t('common.cancel')}</button>
          <button type="button" onClick={onConfirm} disabled={busy} className="ksb-btn-primary bg-rose-600 hover:bg-rose-700">
            {busy ? t('common.saving') : confirmLabel || t('common.confirm')}
          </button>
        </div>
      </div>
    </div>
  );
}

function SearchIcon() {
  return (
    <svg className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ksb-faint" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" />
    </svg>
  );
}
