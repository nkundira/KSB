import { useCallback, useEffect, useState } from 'react';
import { CircleDollarSign, Plus, Receipt } from 'lucide-react';
import api from '../api';
import { Alert, Card, EmptyState, Field, PageHeader, StatCard, TableShell } from '../components/ui';
import { formatMoney, useNotice } from '../lib/helpers';
import { translateValue, useI18n } from '../i18n';

const today = new Date().toISOString().slice(0, 10);
const emptyForm = { student_id: '', amount: '', payment_date: today, method: 'Cash', reference_no: '' };

export default function Payments() {
  const [rows, setRows] = useState([]);
  const [students, setStudents] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [notice, notify] = useNotice();
  const { t, translateApiMessage } = useI18n();

  const load = useCallback(async () => {
    try {
      const [p, s] = await Promise.all([api.get('/payments'), api.get('/students')]);
      setRows(p.data);
      setStudents(s.data);
    } catch {
      notify(t('msg.loadPayments'), 'error');
    }
  }, [notify, t]);

  useEffect(() => { load(); }, [load]);

  const create = async (e) => {
    e.preventDefault();
    try {
      await api.post('/payments', { ...form, amount: Number(form.amount) });
      setForm(emptyForm);
      await load();
      notify(t('msg.paymentRecorded'));
    } catch (err) {
      notify(translateApiMessage(err?.response?.data?.message) || t('msg.recordPayment'), 'error');
    }
  };

  const collected = rows.reduce((sum, r) => sum + Number(r.amount || 0), 0);
  const update = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  return (
    <>
      <PageHeader
        eyebrow={t('common.management')}
        title={t('payments.title')}
        subtitle={t('payments.subtitle')}
        count={rows.length}
        icon={CircleDollarSign}
      />

      <Alert notice={notice} onClose={() => notify(null)} />

      <div className="mb-5 grid gap-4 sm:grid-cols-2">
        <StatCard label={t('payments.transactions')} value={formatMoney(rows.length)} icon={Receipt} caption={t('common.allTime')} tone="navy" />
        <StatCard label={t('payments.totalCollected')} value={formatMoney(collected)} icon={CircleDollarSign} caption={t('payments.totalCollectedCaption')} tone="emerald" />
      </div>

      <Card title={t('payments.record')} subtitle={t('common.requiredHint')} className="mb-5">
        <form onSubmit={create}>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
            <Field label={t('common.student')} required>
              <select className="ksb-select" value={form.student_id} onChange={update('student_id')} required>
                <option value="">{t('common.selectStudent')}</option>
                {students.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
              </select>
            </Field>
            <Field label={t('common.amountRwf')} required>
              <input className="ksb-input ksb-money" type="number" min="0" placeholder="0" value={form.amount} onChange={update('amount')} required />
            </Field>
            <Field label={t('payments.paymentDate')} required>
              <input className="ksb-input" type="date" value={form.payment_date} onChange={update('payment_date')} required />
            </Field>
            <Field label={t('common.method')}>
              <select className="ksb-select" value={form.method} onChange={update('method')}>
                <option value="Cash">{t('method.cash')}</option>
                <option value="Bank Transfer">{t('method.bank_transfer')}</option>
                <option value="Mobile Money">{t('method.mobile_money')}</option>
                <option value="Other">{t('method.other')}</option>
              </select>
            </Field>
            <Field label={t('common.referenceNo')} hint={t('common.optional')}>
              <input className="ksb-input" placeholder={t('payments.referencePlaceholder')} value={form.reference_no} onChange={update('reference_no')} />
            </Field>
          </div>
          <div className="mt-5 flex justify-end border-t border-ksb-line pt-4">
            <button type="submit" className="ksb-btn-primary"><Plus size={16} /> {t('payments.recordButton')}</button>
          </div>
        </form>
      </Card>

      <TableShell>
        <thead>
          <tr>
            <th colSpan={6} className="px-5 py-4">
              <h2 className="text-[15px] font-semibold">{t('payments.history')}</h2>
              <p className="mt-0.5 text-xs text-ksb-muted">{t('payments.historyHint')}</p>
            </th>
          </tr>
          <tr><th>{t('common.transaction')}</th><th>{t('common.student')}</th><th>{t('common.amount')}</th><th>{t('common.date')}</th><th>{t('common.method')}</th><th>{t('common.reference')}</th></tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td className="ksb-money font-medium text-ksb-accent">{r.transaction_no}</td>
              <td className="font-medium text-ksb-ink">{r.student_name}</td>
              <td className="ksb-money font-semibold text-emerald-700">{formatMoney(r.amount)}</td>
              <td className="ksb-money text-ksb-muted">{r.payment_date?.slice?.(0, 10) || r.payment_date}</td>
               <td>{translateValue(t, 'method', r.method, r.method)}</td>
              <td className="ksb-money text-ksb-muted">{r.reference_no || <span className="text-ksb-subtle">—</span>}</td>
            </tr>
          ))}
          {!rows.length && (
            <tr><td colSpan={6} className="p-0">
              <EmptyState icon={Receipt} title={t('payments.empty')} description={t('payments.emptyDesc')} />
            </td></tr>
          )}
        </tbody>
      </TableShell>
    </>
  );
}
