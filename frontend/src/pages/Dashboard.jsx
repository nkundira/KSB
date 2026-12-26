import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import {
  ArrowUpRight, BookOpen, ChevronRight, CircleDollarSign, Clock3, HandCoins,
  Plus, Receipt, RefreshCw, TrendingUp, UserCheck, Users, Wallet,
} from 'lucide-react';
import api from '../api';
import { Alert, Card, EmptyState, PageHeader, Spinner, StatCard } from '../components/ui';
import { formatMoney } from '../lib/helpers';
import { useTheme } from '../lib/theme';
import { useI18n } from '../i18n';

const quickActions = [
  { to: '/students', labelKey: 'dashboard.qaAddStudent', hintKey: 'dashboard.qaAddStudentHint', icon: Users },
  { to: '/payments', labelKey: 'dashboard.qaRecordPayment', hintKey: 'dashboard.qaRecordPaymentHint', icon: CircleDollarSign },
  { to: '/expenses', labelKey: 'dashboard.qaAddExpense', hintKey: 'dashboard.qaAddExpenseHint', icon: Receipt },
  { to: '/lessons/new', labelKey: 'dashboard.qaCreateLesson', hintKey: 'dashboard.qaCreateLessonHint', icon: BookOpen },
];

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [notice, setNotice] = useState(null);
  const [loading, setLoading] = useState(true);
  const user = JSON.parse(localStorage.getItem('ksb_user') || '{}');
  const { t } = useI18n();
  const { isDark } = useTheme();

  const load = useCallback(() => {
    setLoading(true);
    api.get('/dashboard/overview')
      .then((r) => { setData(r.data); setNotice(null); })
      .catch(() => setNotice({ type: 'error', message: t('dashboard.loadError') }))
      .finally(() => setLoading(false));
  }, [t]);

  useEffect(() => { load(); }, [load]);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? t('dashboard.greetingMorning') : hour < 18 ? t('dashboard.greetingAfternoon') : t('dashboard.greetingEvening');
  const firstName = (user.full_name || t('dashboard.there')).split(' ')[0];

  const chartData = data ? [
    { name: t('dashboard.chartExpected'), amount: Number(data.expectedFees) },
    { name: t('dashboard.chartCollected'), amount: Number(data.collectedPayments) },
    { name: t('dashboard.chartOutstanding'), amount: Number(data.outstandingBalances) },
  ] : [];

  return (
    <>
      <PageHeader
        eyebrow={t('common.overview')}
        title={`${greeting}, ${firstName}`}
        subtitle={t('dashboard.snapshot')}
        actions={
          <button onClick={load} disabled={loading} className="ksb-btn-outline ksb-btn-sm">
            {loading ? <Spinner size={14} /> : <RefreshCw size={14} />} {t('common.refresh')}
          </button>
        }
      />

      <Alert notice={notice} />

      {loading && !data ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="ksb-card h-[132px] animate-pulse bg-ksb-card p-5">
              <div className="h-3 w-24 rounded bg-ksb-soft" />
              <div className="mt-4 h-7 w-32 rounded bg-ksb-soft" />
            </div>
          ))}
        </div>
      ) : data && (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label={t('dashboard.totalStudents')} value={formatMoney(data.totalStudents)} icon={Users} caption={t('dashboard.registeredInSystem')} tone="navy" />
            <StatCard label={t('dashboard.activeStudents')} value={formatMoney(data.activeStudents)} icon={UserCheck} caption={t('dashboard.currentlyEnrolled')} tone="teal" />
            <StatCard label={t('dashboard.activeSponsors')} value={formatMoney(data.totalSponsors)} icon={HandCoins} caption={t('dashboard.supportingLearners')} tone="gold" />
            <StatCard label={t('dashboard.collected')} value={formatMoney(data.collectedPayments)} icon={CircleDollarSign} caption={t('dashboard.allPayments')} tone="emerald" />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label={t('dashboard.expectedFees')} value={formatMoney(data.expectedFees)} icon={Wallet} caption={t('dashboard.totalBilled')} tone="navy" />
            <StatCard label={t('dashboard.outstanding')} value={formatMoney(data.outstandingBalances)} icon={Clock3} caption={t('dashboard.remainingBalance')} tone="rose" />
            <StatCard label={t('dashboard.totalExpenses')} value={formatMoney(data.totalExpenses)} icon={Receipt} caption={t('dashboard.operatingCosts')} tone="gold" />
            <StatCard label={t('dashboard.netSurplus')} value={formatMoney(data.netOperatingSurplus)} icon={TrendingUp} caption={t('dashboard.incomeLessExpenses')} tone="teal" />
          </div>

          <div className="grid gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(280px,1fr)]">
            <Card
              title={t('dashboard.feesOverview')}
              subtitle={t('dashboard.feesOverviewSubtitle')}
              actions={<span className="ksb-badge-blue">{t('common.allTime')}</span>}
              bodyClassName="px-3 pb-4 pt-2 sm:px-5"
            >
              <div className="h-[280px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 12, right: 8, left: 8, bottom: 0 }}>
                    <defs>
                      <linearGradient id="feeBar" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#c48a55" />
                        <stop offset="100%" stopColor="#8b5a2b" />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="4 4" vertical={false} stroke={isDark ? '#3a2a20' : '#e8ded3'} />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: isDark ? '#ad9886' : '#7a6454', fontSize: 12 }} dy={10} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: isDark ? '#8f7a69' : '#a08c7c', fontSize: 11 }} tickFormatter={(v) => v >= 1000 ? `${Math.round(v / 1000)}k` : v} width={48} />
                    <Tooltip
                      cursor={{ fill: 'rgba(139,90,43,0.07)' }}
                      contentStyle={{
                        borderRadius: 12,
                        border: `1px solid ${isDark ? '#3a2a20' : '#e8ded3'}`,
                        background: isDark ? '#20160f' : '#fffcf8',
                        color: isDark ? '#f4ece2' : '#241810',
                        boxShadow: '0 12px 32px rgba(43,26,18,0.14)',
                        fontSize: 12,
                      }}
                      formatter={(value) => [`${formatMoney(value)} RWF`, t('dashboard.amount')]}
                    />
                    <Bar dataKey="amount" fill="url(#feeBar)" radius={[8, 8, 0, 0]} maxBarSize={72} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card title={t('dashboard.quickActions')} subtitle={t('dashboard.quickActionsSubtitle')} bodyClassName="p-3">
              <div className="space-y-1">
                {quickActions.map(({ to, labelKey, hintKey, icon: Icon }) => (
                  <Link key={to} to={to} className="group flex items-center gap-3 rounded-xl p-3 transition hover:bg-ksb-soft">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-ksb-accent/10 text-ksb-accent">
                      <Icon size={17} strokeWidth={1.9} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-semibold text-ksb-ink">{t(labelKey)}</p>
                      <p className="truncate text-[11px] text-ksb-faint">{t(hintKey)}</p>
                    </div>
                    <ChevronRight size={16} className="text-ksb-subtle transition group-hover:translate-x-0.5 group-hover:text-ksb-accent" />
                  </Link>
                ))}
              </div>
            </Card>
          </div>

          {data.totalStudents === 0 && (
            <Card bodyClassName="p-0">
              <EmptyState
                icon={Users}
                  title={t('dashboard.noStudents')}
                  description={t('dashboard.noStudentsDesc')}
                  action={<Link to="/students" className="ksb-btn-primary"><Plus size={16} /> {t('dashboard.addFirstStudent')}</Link>}
              />
            </Card>
          )}

          <p className="flex items-center justify-center gap-1.5 pb-2 text-[11px] text-ksb-faint">
            {t('dashboard.figuresNote')} <ArrowUpRight size={12} />
          </p>
        </div>
      )}
    </>
  );
}
