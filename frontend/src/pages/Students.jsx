import { useCallback, useEffect, useState } from 'react';
import { Camera, Plus, Search, Trash2, Users } from 'lucide-react';
import api from '../api';
import {
  Alert, Avatar, Card, ConfirmDialog, EmptyState, Field, PageHeader,
  PhotoPicker, SearchInput, StatusBadge, TableShell,
} from '../components/ui';
import { useNotice } from '../lib/helpers';
import { useI18n } from '../i18n';

const emptyForm = { registration_number: '', full_name: '', phone: '', guardian_name: '' };

export default function Students() {
  const [rows, setRows] = useState([]);
  const [q, setQ] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [photoFile, setPhotoFile] = useState(null);
  const [notice, notify] = useNotice();
  const [confirmRow, setConfirmRow] = useState(null);
  const [photoRow, setPhotoRow] = useState(null);
  const [photoRowFile, setPhotoRowFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const { t, translateApiMessage } = useI18n();
  const canManage = ['director', 'administrator'].includes(JSON.parse(localStorage.getItem('ksb_user') || '{}').role);

  const load = useCallback(async (term) => {
    try {
      const { data } = await api.get('/students', { params: term ? { q: term } : {} });
      setRows(data);
    } catch {
      notify(t('msg.loadStudents'), 'error');
    }
  }, [notify, t]);

  useEffect(() => { load(''); }, [load]);

  const create = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post('/students', form);
      if (photoFile) {
        const body = new FormData();
        body.append('photo', photoFile);
        await api.post(`/students/${data.id}/photo`, body);
      }
      setForm(emptyForm);
      setPhotoFile(null);
      await load(q);
      notify(t('msg.studentRegistered'));
    } catch (err) {
      notify(translateApiMessage(err?.response?.data?.message) || t('msg.registerStudent'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!confirmRow) return;
    setBusy(true);
    try {
      await api.delete(`/students/${confirmRow.id}`);
      setConfirmRow(null);
      await load(q);
      notify(t('students.deleted'));
    } catch (err) {
      notify(translateApiMessage(err?.response?.data?.message) || t('students.deleteFailed'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const saveRowPhoto = async () => {
    if (!photoRow || !photoRowFile) return;
    setBusy(true);
    try {
      const body = new FormData();
      body.append('photo', photoRowFile);
      await api.post(`/students/${photoRow.id}/photo`, body);
      setPhotoRow(null);
      setPhotoRowFile(null);
      await load(q);
      notify(t('students.photoSaved'));
    } catch (err) {
      notify(translateApiMessage(err?.response?.data?.message) || t('students.photoFailed'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const update = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));
  const cols = canManage ? 6 : 5;

  return (
    <>
      <PageHeader
        eyebrow={t('common.management')}
        title={t('students.title')}
        subtitle={t('students.subtitle')}
        count={rows.length}
        icon={Users}
      />

      <Alert notice={notice} onClose={() => notify(null)} />

      {canManage && (
        <Card title={t('students.register')} subtitle={t('common.requiredHint')} className="mb-5">
          <form onSubmit={create}>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <Field label={t('students.regNumber')} required>
                <input className="ksb-input" placeholder="e.g. KSB-2026-001" value={form.registration_number} onChange={update('registration_number')} required />
              </Field>
              <Field label={t('common.fullName')} required>
                <input className="ksb-input" placeholder={t('students.fullNamePlaceholder')} value={form.full_name} onChange={update('full_name')} required />
              </Field>
              <Field label={t('common.phoneNumber')}>
                <input className="ksb-input" type="tel" placeholder="e.g. 078 000 0000" value={form.phone} onChange={update('phone')} />
              </Field>
              <Field label={t('students.guardianName')}>
                <input className="ksb-input" placeholder={t('students.guardianPlaceholder')} value={form.guardian_name} onChange={update('guardian_name')} />
              </Field>
              <Field label={t('students.photo')} hint={t('students.photoHint')} className="md:col-span-2">
                <PhotoPicker label={form.full_name} value={null} file={photoFile} onFileChange={setPhotoFile} onRemove={() => setPhotoFile(null)} />
              </Field>
            </div>
            <div className="mt-5 flex justify-end border-t border-ksb-line pt-4">
              <button type="submit" disabled={busy} className="ksb-btn-primary"><Plus size={16} /> {t('students.add')}</button>
            </div>
          </form>
        </Card>
      )}

      <TableShell>
        <thead>
          <tr>
            <th colSpan={cols} className="px-5 py-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-[15px] font-semibold">{t('students.directory')}</h2>
                  <p className="mt-0.5 text-xs text-ksb-muted">{t('students.directoryHint')}</p>
                </div>
                <SearchInput value={q} onChange={setQ} onSubmit={() => load(q)} placeholder={t('students.search')} />
              </div>
            </th>
          </tr>
          <tr>
            <th>{t('common.regNo')}</th>
            <th>{t('common.name')}</th>
            <th>{t('common.guardian')}</th>
            <th>{t('common.phone')}</th>
            <th>{t('common.status')}</th>
            {canManage && <th>{t('common.actions')}</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td className="ksb-money font-medium text-ksb-ink">{r.registration_number}</td>
              <td>
                <div className="flex items-center gap-2.5">
                  <Avatar name={r.full_name} src={r.photo_path} size={34} />
                  <span className="font-medium text-ksb-ink">{r.full_name}</span>
                </div>
              </td>
              <td>{r.guardian_name || <span className="text-ksb-subtle">—</span>}</td>
              <td className="ksb-money">{r.phone || <span className="text-ksb-subtle">—</span>}</td>
              <td><StatusBadge status={r.status} /></td>
              {canManage && (
                <td>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => { setPhotoRow(r); setPhotoRowFile(null); }}
                      title={t('students.changePhoto')}
                      aria-label={t('students.changePhoto')}
                      className="rounded-lg p-2 text-ksb-muted hover:bg-ksb-soft hover:text-ksb-accent"
                    >
                      <Camera size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmRow(r)}
                      title={t('students.delete')}
                      aria-label={t('students.delete')}
                      className="rounded-lg p-2 text-ksb-muted hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              )}
            </tr>
          ))}
          {!rows.length && (
            <tr>
              <td colSpan={cols} className="p-0">
                <EmptyState
                  icon={Search}
                  title={q ? t('students.emptyMatch') : t('students.empty')}
                  description={q ? t('students.emptyMatchDesc') : t('students.emptyDesc')}
                />
              </td>
            </tr>
          )}
        </tbody>
      </TableShell>

      <ConfirmDialog
        open={Boolean(confirmRow)}
        title={t('students.deleteTitle')}
        description={t('students.deleteDesc', { name: confirmRow?.full_name || '' })}
        confirmLabel={t('students.delete')}
        onCancel={() => setConfirmRow(null)}
        onConfirm={remove}
        busy={busy}
      />

      {photoRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ksb-navy/60 p-4 backdrop-blur-sm" onClick={() => setPhotoRow(null)}>
          <div className="ksb-card w-full max-w-sm p-6 animate-fade-up" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-base font-semibold text-ksb-ink">{t('students.changePhoto')}</h3>
            <p className="mt-1 text-sm text-ksb-muted">{photoRow.full_name}</p>
            <div className="mt-5">
              <PhotoPicker
                label={photoRow.full_name}
                value={photoRow.photo_path}
                file={photoRowFile}
                onFileChange={setPhotoRowFile}
                onRemove={() => setPhotoRowFile(null)}
              />
              <p className="mt-2 text-xs text-ksb-faint">{t('students.photoHint')}</p>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setPhotoRow(null)} className="ksb-btn-outline">{t('common.cancel')}</button>
              <button type="button" onClick={saveRowPhoto} disabled={!photoRowFile || busy} className="ksb-btn-primary">
                {busy ? t('common.saving') : t('common.save')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
