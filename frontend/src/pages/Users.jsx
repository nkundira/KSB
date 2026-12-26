import { useCallback, useEffect, useState } from 'react';
import { Plus, ShieldCheck, UserPlus } from 'lucide-react';
import api from '../api';
import { Alert, Avatar, Card, EmptyState, Field, PageHeader, StatusBadge, TableShell } from '../components/ui';
import { useNotice } from '../lib/helpers';
import { translateValue, useI18n } from '../i18n';

const emptyForm = { full_name: '', email: '', phone: '', role_id: '', experience: '', password: '', confirm_password: '' };

export default function Users() {
  const [rows, setRows] = useState([]);
  const [roles, setRoles] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [notice, notify] = useNotice();
  const [saving, setSaving] = useState(false);
  const { t, translateApiMessage } = useI18n();
  const currentUser = JSON.parse(localStorage.getItem('ksb_user') || '{}');

  const load = useCallback(async () => {
    try {
      const [usersRes, rolesRes] = await Promise.all([api.get('/users'), api.get('/users/roles')]);
      setRows(usersRes.data);
      setRoles(rolesRes.data);
      setForm((prev) => ({ ...prev, role_id: prev.role_id || String(rolesRes.data.find((r) => r.name === 'administrator')?.id || rolesRes.data[0]?.id || '') }));
    } catch (err) {
      notify(translateApiMessage(err?.response?.data?.message) || t('users.loadFailed'), 'error');
    }
  }, [notify, t, translateApiMessage]);

  useEffect(() => { load(); }, [load]);

  const update = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const create = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm_password) {
      notify(t('users.passwordMismatch'), 'error');
      return;
    }
    setSaving(true);
    try {
      await api.post('/users', {
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || null,
        role_id: Number(form.role_id),
        experience: form.experience.trim() || null,
        password: form.password,
      });
      setForm((prev) => ({ ...emptyForm, role_id: prev.role_id }));
      await load();
      notify(t('users.accountCreated'));
    } catch (err) {
      notify(translateApiMessage(err?.response?.data?.message) || t('users.createFailed'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const visibleRoles = currentUser.role === 'director'
    ? roles
    : roles.filter((r) => r.name !== 'director');

  return (
    <>
      <PageHeader
        eyebrow={t('common.management')}
        title={t('users.title')}
        subtitle={t('users.subtitle')}
        count={rows.length}
        icon={UserPlus}
      />

      <Alert notice={notice} onClose={() => notify(null)} />

      <Card title={t('users.createTitle')} subtitle={t('common.requiredHint')} className="mb-5">
        <form onSubmit={create}>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <Field label={t('common.fullName')} required>
              <input className="ksb-input" placeholder={t('users.fullNamePlaceholder')} value={form.full_name} onChange={update('full_name')} required />
            </Field>
            <Field label={t('common.emailAddress')} required>
              <input className="ksb-input" type="email" placeholder={t('users.emailPlaceholder')} value={form.email} onChange={update('email')} required />
            </Field>
            <Field label={t('common.phoneNumber')}>
              <input className="ksb-input" type="tel" placeholder="e.g. 078 000 0000" value={form.phone} onChange={update('phone')} />
            </Field>
            <Field label={t('users.role')} required>
              <select className="ksb-input" value={form.role_id} onChange={update('role_id')} required>
                {visibleRoles.map((r) => (
                  <option key={r.id} value={r.id}>{translateValue(t, 'role', r.name, r.name)}</option>
                ))}
              </select>
            </Field>
            <Field label={t('common.experience')}>
              <input className="ksb-input" placeholder={t('staff.experiencePlaceholder')} value={form.experience} onChange={update('experience')} />
            </Field>
            <Field label={t('common.password')} hint={t('users.passwordHint')} required>
              <input className="ksb-input" type="password" autoComplete="new-password" minLength={8} value={form.password} onChange={update('password')} required />
            </Field>
            <Field label={t('users.confirmPassword')} required>
              <input className="ksb-input" type="password" autoComplete="new-password" minLength={8} value={form.confirm_password} onChange={update('confirm_password')} required />
            </Field>
          </div>
          <div className="mt-5 flex justify-end border-t border-ksb-line pt-4">
            <button type="submit" disabled={saving} className="ksb-btn-primary">
              <Plus size={16} /> {saving ? t('common.saving') : t('users.createButton')}
            </button>
          </div>
        </form>
      </Card>

      <TableShell>
        <thead>
          <tr>
            <th colSpan={6} className="px-5 py-4">
              <div>
                <h2 className="text-[15px] font-semibold">{t('users.directory')}</h2>
                <p className="mt-0.5 text-xs text-ksb-muted">{t('users.directoryHint')}</p>
              </div>
            </th>
          </tr>
          <tr>
            <th>{t('common.name')}</th><th>{t('common.emailAddress')}</th><th>{t('users.role')}</th><th>{t('common.experience')}</th><th>{t('common.phone')}</th><th>{t('common.status')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td>
                <div className="flex items-center gap-2.5">
                  <Avatar name={r.full_name} src={r.photo_path} size={34} />
                  <span className="font-medium text-ksb-ink">{r.full_name}</span>
                </div>
              </td>
              <td className="ksb-money">{r.email}</td>
              <td>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck size={14} className="text-ksb-accent" />
                  {translateValue(t, 'role', r.role_name, r.role_name)}
                </span>
              </td>
              <td>{r.experience || <span className="text-ksb-subtle">—</span>}</td>
              <td className="ksb-money">{r.phone || <span className="text-ksb-subtle">—</span>}</td>
              <td><StatusBadge status={r.is_active ? 'active' : 'inactive'} /></td>
            </tr>
          ))}
          {!rows.length && (
            <tr>
              <td colSpan={6} className="p-0">
                <EmptyState icon={UserPlus} title={t('users.empty')} description={t('users.emptyDesc')} />
              </td>
            </tr>
          )}
        </tbody>
      </TableShell>
    </>
  );
}
