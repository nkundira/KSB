import { useCallback, useEffect, useState } from 'react';
import { Plus, Receipt, ShoppingBag } from 'lucide-react';
import api from '../api';
import { Alert, Card, EmptyState, Field, PageHeader, StatCard, TableShell } from '../components/ui';
import { formatMoney, useNotice } from '../lib/helpers';
import { translateValue, useI18n } from '../i18n';

const today = new Date().toISOString().slice(0, 10);
const emptyForm = { description: '', amount: '', expense_date: today, payment_method: 'Cash', category_id: '' };

export default function Expenses() {
  const [rows, setRows] = useState([]);
  const [cats, setCats] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [notice, notify] = useNotice();
  const { t, translateApiMessage } = useI18n();

  const load = useCallback(async () => {
    try {
      const [e, c] = await Promise.all([api.get('/expenses'), api.get('/expenses/categories')]);
      setRows(e.data);
      setCats(c.data);
    } catch {
      notify(t('msg.loadExpenses'), 'error');
    }
  }, [notify, t]);

  useEffect(() => { load(); }, [load]);

  const create = async (e) => {
    e.preventDefault();
    try {
      await api.post('/expenses', { ...form, amount: Number(form.amount), category_id: form.category_id || null });
      setForm(emptyForm);
      await load();
      notify(t('msg.expenseRecorded'));
    } catch (err) {
      notify(translateApiMessage(err?.response?.data?.message) || t('msg.recordExpense'), 'error');
    }
  };

  const total = rows.reduce((sum, r) => sum + Number(r.amount || 0), 0);
  const update = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  return (
    <>
      <PageHeader
        eyebrow={t('common.management')}
        title={t('expenses.title')}
        subtitle={t('expenses.subtitle')}
        count={rows.length}
        icon={ShoppingBag}
      />

      <Alert notice={notice} onClose={() => notify(null)} />

      <div className="mb-5 grid gap-4 sm:grid-cols-2">
        <StatCard label={t('expenses.recorded')} value={formatMoney(rows.length)} icon={Receipt} caption={t('common.allTime')} tone="navy" />
        <StatCard label={t('expenses.totalSpent')} value={formatMoney(total)} icon={ShoppingBag} caption={t('expenses.totalSpentCaption')} tone="rose" />
      </div>

      <Card title={t('expenses.add')} subtitle={t('common.requiredHint')} className="mb-5">
        <form onSubmit={create}>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
            <Field label={t('common.description')} required>
              <input className="ksb-input" placeholder={t('expenses.descriptionPlaceholder')} value={form.description} onChange={update('description')} required />
            </Field>
            <Field label={t('common.amountRwf')} required>
              <input className="ksb-input ksb-money" type="number" min="0" placeholder="0" value={form.amount} onChange={update('amount')} required />
            </Field>
            <Field label={t('expenses.expenseDate')} required>
              <input className="ksb-input" type="date" value={form.expense_date} onChange={update('expense_date')} required />
            </Field>
            <Field label={t('common.paymentMethod')}>
              <select className="ksb-select" value={form.payment_method} onChange={update('payment_method')}>
                <option value="Cash">{t('method.cash')}</option>
                <option value="Bank Transfer">{t('method.bank_transfer')}</option>
                <option value="Mobile Money">{t('method.mobile_money')}</option>
                <option value="Other">{t('method.other')}</option>
              </select>
            </Field>
            <Field label={t('common.category')} hint={t('common.optional')}>
              <select className="ksb-select" value={form.category_id} onChange={update('category_id')}>
                <option value="">{t('common.noCategory')}</option>
                {cats.map((c) => <option key={c.id} value={c.id}>{translateValue(t, 'category', c.name, c.name)}</option>)}
              </select>
            </Field>
          </div>
          <div className="mt-5 flex justify-end border-t border-ksb-line pt-4">
            <button type="submit" className="ksb-btn-primary"><Plus size={16} /> {t('expenses.add')}</button>
          </div>
        </form>
      </Card>

      <TableShell>
        <thead>
          <tr>
            <th colSpan={6} className="px-5 py-4">
              <h2 className="text-[15px] font-semibold">{t('expenses.history')}</h2>
              <p className="mt-0.5 text-xs text-ksb-muted">{t('expenses.historyHint')}</p>
            </th>
          </tr>
          <tr><th>{t('common.reference')}</th><th>{t('common.description')}</th><th>{t('common.category')}</th><th>{t('common.amount')}</th><th>{t('common.date')}</th><th>{t('common.method')}</th></tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td className="ksb-money font-medium text-ksb-accent">{r.expense_ref}</td>
              <td className="font-medium text-ksb-ink">{r.description}</td>
              <td>{r.category_name ? <span className="ksb-badge-slate">{translateValue(t, 'category', r.category_name, r.category_name)}</span> : <span className="text-ksb-subtle">—</span>}</td>
              <td className="ksb-money font-semibold text-rose-700">{formatMoney(r.amount)}</td>
              <td className="ksb-money text-ksb-muted">{r.expense_date?.slice?.(0, 10) || r.expense_date}</td>
              <td>{translateValue(t, 'method', r.payment_method, r.payment_method)}</td>
            </tr>
          ))}
          {!rows.length && (
            <tr><td colSpan={6} className="p-0">
              <EmptyState icon={ShoppingBag} title={t('expenses.empty')} description={t('expenses.emptyDesc')} />
            </td></tr>
          )}
        </tbody>
      </TableShell>
    </>
  );
}
