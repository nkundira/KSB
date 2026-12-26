import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, CalendarDays, Pencil, Plus } from 'lucide-react';
import api from '../api';
import { Alert, EmptyState, PageHeader, StatusBadge } from '../components/ui';
import { useI18n } from '../i18n';

export default function Lessons() {
  const [rows, setRows] = useState([]);
  const [notice, setNotice] = useState(null);
  const { t } = useI18n();

  useEffect(() => {
    api.get('/lessons')
      .then((r) => setRows(r.data))
      .catch(() => setNotice({ type: 'error', message: t('msg.loadLessons') }));
  }, [t]);

  return (
    <>
      <PageHeader
        eyebrow={t('common.learning')}
        title={t('lessons.title')}
        subtitle={t('lessons.subtitle')}
        count={rows.length}
        icon={BookOpen}
        actions={
          <Link to="/lessons/new" className="ksb-btn-primary"><Plus size={16} /> {t('lessons.new')}</Link>
        }
      />

      <Alert notice={notice} onClose={() => setNotice(null)} />

      {rows.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((r) => (
            <article key={r.id} className="ksb-card flex flex-col p-5 transition duration-200 hover:-translate-y-0.5 hover:shadow-lift animate-fade-up">
              <div className="mb-4 flex items-start justify-between gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-ksb-accent/10 text-ksb-accent">
                  <BookOpen size={19} strokeWidth={1.9} />
                </div>
                <StatusBadge status={r.status} />
              </div>
              <h2 className="text-[15px] font-semibold leading-snug">{r.title}</h2>
              <p className="mt-1.5 line-clamp-2 flex-1 text-sm leading-relaxed text-ksb-muted">
                {r.description || t('lessons.noDescription')}
              </p>
              <div className="mt-5 flex items-center justify-between border-t border-ksb-line pt-4">
                <span className="flex items-center gap-1.5 text-xs text-ksb-faint">
                  <CalendarDays size={14} /> {r.updated_at?.slice?.(0, 10) || '—'}
                </span>
                <Link to={`/lessons/${r.id}/edit`} className="ksb-btn-outline ksb-btn-sm">
                  <Pencil size={13} /> {t('common.edit')}
                </Link>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="ksb-card animate-fade-up">
          <EmptyState
            icon={BookOpen}
            title={t('lessons.empty')}
            description={t('lessons.emptyDesc')}
            action={<Link to="/lessons/new" className="ksb-btn-primary"><Plus size={16} /> {t('lessons.create')}</Link>}
          />
        </div>
      )}
    </>
  );
}
