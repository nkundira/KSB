import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, Plus, Receipt, Wallet, X } from 'lucide-react';
import api from '../api';
import { Alert, Card, EmptyState, Field, PageHeader, StatusBadge, TableShell } from '../components/ui';
import { formatMoney, useNotice } from '../lib/helpers';
import { useI18n } from '../i18n';

const emptyForm = { student_id: '', academic_year_id: '', expected_amount: '' };
const emptyYear = { name: '', start_date: '', end_date: '' };

export default function Fees() {
  const [rows, setRows] = useState([]);
  const [students, setStudents] = useState([]);
  const [years, setYears] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [yearForm, setYearForm] = useState(emptyYear);
  const [showYearForm, setShowYearForm] = useState(false);
  const [notice, notify] = useNotice();
  const { t, translateApiMessage } = useI18n();

  const load = useCallback(async () => {
    try {
      const [f, s, y] = await Promise.all([api.get('/fees'), api.get('/students'), api.get('/academic-years')]);
      setRows(f.data);
      setStudents(s.data);
      setYears(y.data);
      setForm((prev) => (prev.academic_year_id || !y.data.length ? prev : { ...prev, academic_year_id: String(y.data[0].id) }));
    } catch {
      notify(t('msg.loadFees'), 'error');
    }
  }, [notify, t]);

  useEffect(() => { load(); }, [load]);

  const create = async (e) => {
    e.preventDefault();
    try {
      await api.post('/fees', { ...form, expected_amount: Number(form.expected_amount) });
      setForm(emptyForm);
      await load();
      notify(t('msg.feeCreated'));
    } catch (err) {
      notify(translateApiMessage(err?.response?.data?.message) || t('msg.createFee'), 'error');
    }
  };

  const createYear = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/academic-years', yearForm);
      setYearForm(emptyYear);
      setShowYearForm(false);
      await load();
      setForm((prev) => ({ ...prev, academic_year_id: String(data.id) }));
      notify(t('msg.academicYearAdded', { name: data.name }));
    } catch (err) {
      notify(translateApiMessage(err?.response?.data?.message) || t('msg.addAcademicYear'), 'error');
    }
  };

  const update = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));
  const updateYear = (key) => (e) => setYearForm((prev) => ({ ...prev, [key]: e.target.value }));
  const progress = (r) => Math.min(100, Math.round((Number(r.paid_amount || 0) / (Number(r.expected_amount) || 1)) * 100));

  return (
    <>
      <PageHeader
        eyebrow={t('common.management')}
        title={t('fees.title')}
        subtitle={t('fees.subtitle')}
        count={rows.length}
        icon={Wallet}
      />

      <Alert notice={notice} onClose={() => notify(null)} />

      <Card
        title={t('fees.create')}
        subtitle={t('common.requiredHint')}
        className="mb-5"
        actions={
          <button type="button" onClick={() => setShowYearForm((v) => !v)} className="ksb-btn-outline ksb-btn-sm">
            {showYearForm ? <X size={14} /> : <CalendarDays size={14} />}
            {showYearForm ? t('common.close') : t('fees.addYear')}
          </button>
        }
      >
        {showYearForm && (
          <form onSubmit={createYear} className="mb-5 rounded-xl border border-ksb-line bg-ksb-soft/70 p-4">
            <p className="mb-3 text-[13px] font-semibold text-ksb-ink">{t('fees.newYear')}</p>
            <div className="grid gap-3 md:grid-cols-[1fr_1fr_1fr_auto] md:items-end">
              <Field label={t('common.name')} required>
                <input className="ksb-input" placeholder="e.g. 2026-2027" value={yearForm.name} onChange={updateYear('name')} required />
              </Field>
              <Field label={t('fees.startDate')} required>
                <input className="ksb-input" type="date" value={yearForm.start_date} onChange={updateYear('start_date')} required />
              </Field>
              <Field label={t('fees.endDate')} required>
                <input className="ksb-input" type="date" value={yearForm.end_date} onChange={updateYear('end_date')} required />
              </Field>
              <button type="submit" className="ksb-btn-navy">{t('fees.addYearButton')}</button>
            </div>
          </form>
        )}

        <form onSubmit={create}>
          <div className="grid gap-4 md:grid-cols-3">
            <Field label={t('common.student')} required>
              <select className="ksb-select" value={form.student_id} onChange={update('student_id')} required>
                <option value="">{t('common.selectStudent')}</option>
                {students.map((s) => <option key={s.id} value={s.id}>{s.full_name} ({s.registration_number})</option>)}
              </select>
            </Field>
            <Field label={t('common.academicYear')} required hint={!years.length ? t('fees.addYearFirst') : undefined}>
              <select className="ksb-select" value={form.academic_year_id} onChange={update('academic_year_id')} required disabled={!years.length}>
                <option value="">{years.length ? t('fees.selectYear') : t('fees.noYears')}</option>
                {years.map((y) => <option key={y.id} value={y.id}>{y.name}{y.is_active ? '' : ` (${t('fees.inactive')})`}</option>)}
              </select>
            </Field>
            <Field label={t('fees.expectedAmount')} required>
              <input className="ksb-input ksb-money" type="number" min="0" placeholder="0" value={form.expected_amount} onChange={update('expected_amount')} required />
            </Field>
          </div>
          <div className="mt-5 flex justify-end border-t border-ksb-line pt-4">
            <button type="submit" className="ksb-btn-primary" disabled={!years.length || !students.length}><Plus size={16} /> {t('fees.createButton')}</button>
          </div>
        </form>
      </Card>

      <TableShell>
        <thead>
          <tr>
            <th colSpan={7} className="px-5 py-4">
              <h2 className="text-[15px] font-semibold">{t('fees.records')}</h2>
              <p className="mt-0.5 text-xs text-ksb-muted">{t('fees.recordsHint')}</p>
            </th>
          </tr>
          <tr>
            <th>{t('common.student')}</th><th>{t('common.year')}</th><th>{t('common.expected')}</th><th>{t('common.paid')}</th><th>{t('common.remaining')}</th><th>{t('common.progress')}</th><th>{t('common.status')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td className="font-medium text-ksb-ink">{r.full_name}</td>
              <td>{r.academic_year_name || r.academic_year_id}</td>
              <td className="ksb-money font-medium">{formatMoney(r.expected_amount)}</td>
              <td className="ksb-money">{formatMoney(r.paid_amount)}</td>
              <td className="ksb-money font-medium">{formatMoney(r.remaining_balance)}</td>
              <td>
                <div className="flex items-center gap-2">
                  <div className="h-1.5 w-16 overflow-hidden rounded-full bg-ksb-soft">
                    <div className={`h-full rounded-full ${progress(r) === 100 ? 'bg-emerald-500' : 'bg-ksb-accent'}`} style={{ width: `${progress(r)}%` }} />
                  </div>
                  <span className="ksb-money text-xs text-ksb-faint">{progress(r)}%</span>
                </div>
              </td>
              <td><StatusBadge status={r.payment_status} /></td>
            </tr>
          ))}
          {!rows.length && (
            <tr><td colSpan={7} className="p-0">
              <EmptyState icon={Receipt} title={t('fees.empty')} description={t('fees.emptyDesc')} />
            </td></tr>
          )}
        </tbody>
      </TableShell>
    </>
  );
}
