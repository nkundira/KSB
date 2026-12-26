import { useCallback, useEffect, useState } from 'react';
import { getApiBaseUrl } from '../api';

export function photoUrl(path) {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  const root = getApiBaseUrl().replace(/\/api\/?$/, '');
  return `${root}${path.startsWith('/') ? '' : '/'}${path}`;
}

export function initials(name = '') {
  return String(name).split(' ').filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('') || 'KS';
}

export function formatMoney(value) {
  const number = Number(value || 0);
  return Number.isFinite(number) ? number.toLocaleString('en-RW') : '0';
}

export function statusTone(status = '') {
  const value = String(status).toLowerCase();
  if (['active', 'paid', 'fully_paid', 'published', 'completed', 'cleared'].includes(value)) return 'green';
  if (['pending', 'partial', 'partially_paid', 'draft', 'outstanding', 'processing'].includes(value)) return 'amber';
  if (['inactive', 'archived', 'disabled', 'cancelled', 'reversed'].includes(value)) return 'slate';
  if (['overdue', 'unpaid', 'failed', 'rejected', 'suspended'].includes(value)) return 'rose';
  return 'blue';
}

export function useNotice(duration = 4500) {
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(null), duration);
    return () => clearTimeout(timer);
  }, [notice, duration]);

  const notify = useCallback((message, type = 'success') => setNotice(message ? { message, type } : null), []);
  return [notice, notify];
}
