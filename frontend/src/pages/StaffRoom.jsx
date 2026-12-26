import { useCallback, useEffect, useState } from 'react';
import { IdCard, Pencil, Plus, Trash2 } from 'lucide-react';
import api from '../api';
import {
  Alert, Avatar, Card, ConfirmDialog, EmptyState, Field, PageHeader,
  PhotoPicker, SearchInput, StatusBadge,
} from '../components/ui';
import { useNotice } from '../lib/helpers';
import { translateValue, useI18n } from '../i18n';

const emptyForm = {
  full_name: '', email: '', phone: '', role_id: '', experience: '',
  password: '', confirm_password: '',
};

export default function StaffRoom() {
  const [rows, setRows] = useState([]);
  const [roles, setRoles] = useState([]);
  const [q, setQ] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [photoFile, setPhotoFile] = useState(null);
  const [removedPhoto, setRemovedPhoto] = useState(false);
  const [editing, setEditing] = useState(null);
  const [confirmRow, setConfirmRow] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, notify] = useNotice();
  const { t, translateApiMessage } = useI18n();
  const currentUser = JSON.parse(localStorage.getItem('ksb_user') || '{}');
  const canManage = ['director', 'administrator'].includes(currentUser.role);

  const load = useCallback(async () => {
    try {
      const [usersRes, rolesRes] = await Promise.all([api.get('/users'), api.get('/users/roles')]);
      setRows(usersRes.data);
      setRoles(rolesRes.data);
      setForm((prev) => ({
        ...prev,
        role_id: prev.role_id || String(rolesRes.data.find((r) => r.name === 'administrator')?.id || rolesRes.data[0]?.id || ''),
      }));
    } catch (err) {
      notify(translateApiMessage(err?.response?.data?.message) || t('staff.loadFailed'), 'error');
    }
  }, [notify, t, translateApiMessage]);

  useEffect(() => { load(); }, [load]);

  const update = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const resetForm = () => {
    setForm({ ...emptyForm, role_id: String(roles.find((r) => r.name === 'administrator')?.id || roles[0]?.id || '') });
    setPhotoFile(null);
    setRemovedPhoto(false);
    setEditing(null);
  };

  const startEdit = (r) => {
    setEditing(r.id);
    setForm({
      full_name: r.full_name || '', email: r.email || '', phone: r.phone || '',
      role_id: String(r.role_id || ''), experience: r.experience || '',
      password: '', confirm_password: '',
    });
    setPhotoFile(null);
    setRemovedPhoto(false);
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (editing) {
        await api.put(`/users/${editing}`, {
          full_name: form.full_name.trim(),
          phone: form.phone.trim() || null,
          role_id: Number(form.role_id),
          experience: form.experience.trim() || null,
        });
        if (removedPhoto) await api.delete(`/users/${editing}/photo`);
        if (photoFile) {
          const body = new FormData();
          body.append('photo', photoFile);
          await api.post(`/users/${editing}/photo`, body);
        }
        notify(t('staff.updated'));
      } else {
        if (form.password !== form.confirm_password) {
          notify(t('users.passwordMismatch'), 'error');
          return;
        }
        const { data } = await api.post('/users', {
          full_name: form.full_name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim() || null,
          role_id: Number(form.role_id),
          password: form.password,
          experience: form.experience.trim() || null,
        });
        if (photoFile) {
          const body = new FormData();
          body.append('photo', photoFile);
          await api.post(`/users/${data.id}/photo`, body);
        }
        notify(t('staff.created'));
      }
      resetForm();
      await load();
    } catch (err) {
      notify(translateApiMessage(err?.response?.data?.message) || (editing ? t('staff.updateFailed') : t('staff.createFailed')), 'error');
    } finally {
      setBusy(false);
    }
  };

  const deactivate = async () => {
    if (!confirmRow) return;
    setBusy(true);
    try {
      await api.put(`/users/${confirmRow.id}`, { is_active: false });
      setConfirmRow(null);
      await load();
      notify(t('staff.removed'));
    } catch (err) {
      notify(translateApiMessage(err?.response?.data?.message) || t('staff.removeFailed'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const visibleRoles = currentUser.role === 'director'
    ? roles
    : roles.filter((r) => r.name !== 'director');
  const term = q.trim().toLowerCase();
  const visible = term
    ? rows.filter((r) => [r.full_name, r.role_name, r.experience, r.email].some((v) => String(v || '').toLowerCase().includes(term)))
    : rows;

  return (
    <>
      <PageHeader
        eyebrow={t('common.management')}
        title={t('staff.title')}
        subtitle={t('staff.subtitle')}
        count={visible.length}
        icon={IdCard}
      />

      <Alert notice={notice} onClose={() => notify(null)} />

      {canManage && (
        <Card
          title={editing ? t('staff.editTitle') : t('staff.createTitle')}
          subtitle={t('common.requiredHint')}
          className="mb-5"
        >
          <form onSubmit={submit}>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              <Field label={t('common.fullName')} required>
                <input className="ksb-input" placeholder={t('users.fullNamePlaceholder')} value={form.full_name} onChange={update('full_name')} required />
              </Field>
              {!editing && (
                <Field label={t('common.emailAddress')} required>
                  <input className="ksb-input" type="email" placeholder={t('users.emailPlaceholder')} value={form.email} onChange={update('email')} required />
                </Field>
              )}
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
              {!editing && (
                <>
                  <Field label={t('common.password')} hint={t('staff.passwordHint')} required>
                    <input className="ksb-input" type="password" autoComplete="new-password" minLength={8} value={form.password} onChange={update('password')} required />
                  </Field>
                  <Field label={t('users.confirmPassword')} required>
                    <input className="ksb-input" type="password" autoComplete="new-password" minLength={8} value={form.confirm_password} onChange={update('confirm_password')} required />
                  </Field>
                </>
              )}
              <Field label={t('staff.photo')} hint={t('staff.photoHint')}>
                <PhotoPicker
                  label={form.full_name}
                  value={removedPhoto ? null : (rows.find((r) => r.id === editing)?.photo_path || null)}
                  file={photoFile}
                  onFileChange={(file) => { setPhotoFile(file); setRemovedPhoto(false); }}
                  onRemove={() => { setPhotoFile(null); setRemovedPhoto(Boolean(editing)); }}
                />
              </Field>
            </div>
            <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-ksb-line pt-4">
              {editing && (
                <button type="button" onClick={resetForm} className="ksb-btn-outline">{t('common.cancel')}</button>
              )}
              <button type="submit" disabled={busy} className="ksb-btn-primary">
                {editing ? <Pencil size={15} /> : <Plus size={16} />}
                {busy ? t('common.saving') : editing ? t('staff.saveChanges') : t('staff.add')}
              </button>
            </div>
          </form>
        </Card>
      )}

      <div className="ksb-card mb-5 flex flex-wrap items-center justify-between gap-3 px-5 py-4 animate-fade-up">
        <div>
          <h2 className="text-[15px] font-semibold">{t('staff.directory')}</h2>
          <p className="mt-0.5 text-xs text-ksb-muted">{t('staff.subtitle')}</p>
        </div>
        <SearchInput value={q} onChange={setQ} onSubmit={() => {}} placeholder={t('staff.search')} />
      </div>

      {visible.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((r) => (
            <article key={r.id} className="ksb-card flex flex-col p-5 animate-fade-up">
              <div className="flex items-start gap-3.5">
                <Avatar name={r.full_name} src={r.photo_path} size={68} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="truncate text-[15px] font-semibold text-ksb-ink">{r.full_name}</h3>
                    <StatusBadge status={r.is_active ? 'active' : 'inactive'} />
                  </div>
                  <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-ksb-accent">
                    {translateValue(t, 'role', r.role_name, r.role_name)}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-ksb-muted">
                    {r.experience || <span className="text-ksb-faint">{t('staff.noExperience')}</span>}
                  </p>
                </div>
              </div>
              <div className="mt-4 space-y-1 border-t border-ksb-line pt-3 text-xs text-ksb-faint">
                {r.phone && <p className="ksb-money">{r.phone}</p>}
                <p className="truncate">{r.email}</p>
              </div>
              {canManage && Number(r.id) !== Number(currentUser.id) && r.is_active && (
                <div className="mt-4 flex items-center gap-2 border-t border-ksb-line pt-3">
                  <button type="button" onClick={() => startEdit(r)} className="ksb-btn-outline ksb-btn-sm">
                    <Pencil size={13} /> {t('common.edit')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmRow(r)}
                    className="ksb-btn-outline ksb-btn-sm hover:border-rose-300 hover:text-rose-600"
                  >
                    <Trash2 size={13} /> {t('common.remove')}
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      ) : (
        <div className="ksb-card animate-fade-up">
          <EmptyState
            icon={IdCard}
            title={q ? t('staff.emptyMatch') : t('staff.empty')}
            description={q ? t('staff.emptyMatchDesc') : t('staff.emptyDesc')}
          />
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmRow)}
        title={t('staff.removeTitle')}
        description={t('staff.removeDesc', { name: confirmRow?.full_name || '' })}
        confirmLabel={t('common.remove')}
        onCancel={() => setConfirmRow(null)}
        onConfirm={deactivate}
        busy={busy}
      />
    </>
  );
}
