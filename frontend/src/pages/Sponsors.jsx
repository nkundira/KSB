import { useCallback, useEffect, useState } from 'react';
import { HandCoins, Plus, Search } from 'lucide-react';
import api from '../api';
import { Alert, Card, EmptyState, Field, PageHeader, SearchInput, StatusBadge, TableShell } from '../components/ui';
import { useNotice } from '../lib/helpers';
import { useI18n } from '../i18n';

const emptyForm = { name: '', phone: '', email: '' };

export default function Sponsors() {
  const [rows, setRows] = useState([]);
  const [q, setQ] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [notice, notify] = useNotice();
  const { t, translateApiMessage } = useI18n();

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/sponsors');
      setRows(data);
    } catch {
      notify(t('msg.loadSponsors'), 'error');
    }
  }, [notify, t]);

  useEffect(() => { load(); }, [load]);

  const create = async (e) => {
    e.preventDefault();
    try {
      await api.post('/sponsors', form);
      setForm(emptyForm);
      await load();
      notify(t('msg.sponsorAdded'));
    } catch (err) {
      notify(translateApiMessage(err?.response?.data?.message) || t('msg.addSponsor'), 'error');
    }
  };

  const filtered = rows.filter((r) => `${r.name} ${r.phone || ''} ${r.email || ''}`.toLowerCase().includes(q.toLowerCase()));
  const update = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  return (
    <>
      <PageHeader
        eyebrow={t('common.management')}
        title={t('sponsors.title')}
        subtitle={t('sponsors.subtitle')}
        count={rows.length}
        icon={HandCoins}
      />

      <Alert notice={notice} onClose={() => notify(null)} />

      <Card title={t('sponsors.add')} subtitle={t('common.requiredHint')} className="mb-5">
        <form onSubmit={create}>
          <div className="grid gap-4 md:grid-cols-3">
            <Field label={t('sponsors.name')} required>
              <input className="ksb-input" placeholder={t('sponsors.namePlaceholder')} value={form.name} onChange={update('name')} required />
            </Field>
            <Field label={t('common.phoneNumber')}>
              <input className="ksb-input" type="tel" placeholder="e.g. 078 000 0000" value={form.phone} onChange={update('phone')} />
            </Field>
            <Field label={t('common.emailAddress')}>
              <input className="ksb-input" type="email" placeholder="name@example.com" value={form.email} onChange={update('email')} />
            </Field>
          </div>
          <div className="mt-5 flex justify-end border-t border-ksb-line pt-4">
            <button type="submit" className="ksb-btn-primary"><Plus size={16} /> {t('sponsors.add')}</button>
          </div>
        </form>
      </Card>

      <TableShell>
        <thead>
          <tr>
            <th colSpan={4} className="px-5 py-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-[15px] font-semibold">{t('sponsors.directory')}</h2>
                  <p className="mt-0.5 text-xs text-ksb-muted">{t('sponsors.directoryHint')}</p>
                </div>
                <SearchInput value={q} onChange={setQ} placeholder={t('sponsors.search')} />
              </div>
            </th>
          </tr>
          <tr><th>{t('common.name')}</th><th>{t('common.phone')}</th><th>{t('common.email')}</th><th>{t('common.status')}</th></tr>
        </thead>
        <tbody>
          {filtered.map((r) => (
            <tr key={r.id}>
              <td className="font-medium text-ksb-ink">{r.name}</td>
              <td className="ksb-money">{r.phone || <span className="text-ksb-subtle">—</span>}</td>
              <td>{r.email || <span className="text-ksb-subtle">—</span>}</td>
              <td><StatusBadge status={r.status} /></td>
            </tr>
          ))}
          {!filtered.length && (
            <tr><td colSpan={4} className="p-0">
              <EmptyState icon={Search} title={q ? t('sponsors.emptyMatch') : t('sponsors.empty')} description={q ? t('sponsors.emptyMatchDesc') : t('sponsors.emptyDesc')} />
            </td></tr>
          )}
        </tbody>
      </TableShell>
    </>
  );
}
