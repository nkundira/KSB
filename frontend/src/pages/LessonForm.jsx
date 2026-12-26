import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, Info, Save, ShieldCheck } from 'lucide-react';
import api from '../api';
import { Alert, Card, Field, PageHeader } from '../components/ui';
import { useI18n } from '../i18n';

const emptyForm = { title: '', description: '', content_html: '', status: 'draft' };

export default function LessonForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);
  const [form, setForm] = useState(emptyForm);
  const [notice, setNotice] = useState(null);
  const [saving, setSaving] = useState(false);
  const { t, translateApiMessage } = useI18n();

  useEffect(() => {
    if (!isEdit) return;
    api.get(`/lessons/${id}`)
      .then((r) => setForm({
        title: r.data.title || '',
        description: r.data.description || '',
        content_html: r.data.content_html || '',
        status: r.data.status || 'draft',
      }))
      .catch(() => setNotice({ type: 'error', message: t('msg.loadLesson') }));
  }, [id, isEdit, t]);

  const submit = async (e) => {
    e.preventDefault();
    setNotice(null);
    setSaving(true);
    try {
      if (isEdit) await api.put(`/lessons/${id}`, form);
      else await api.post('/lessons', form);
      navigate('/lessons');
    } catch (err) {
      setNotice({ type: 'error', message: translateApiMessage(err?.response?.data?.message) || t('msg.saveLesson') });
      setSaving(false);
    }
  };

  const update = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  return (
    <>
      <button onClick={() => navigate('/lessons')} className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-ksb-muted transition hover:text-ksb-accent">
        <ArrowLeft size={16} /> {t('lessonForm.back')}
      </button>

      <PageHeader
        eyebrow={t('common.learning')}
        title={isEdit ? t('lessonForm.edit') : t('lessonForm.new')}
        subtitle={t('lessonForm.subtitle')}
        icon={BookOpen}
      />

      <Alert notice={notice} onClose={() => setNotice(null)} />

      <form onSubmit={submit} className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_280px]">
        <Card title={t('lessonForm.contentTitle')} subtitle={t('common.requiredHint')} bodyClassName="space-y-5 p-5">
          <Field label={t('lessonForm.title')} required>
            <input className="ksb-input" placeholder={t('lessonForm.titlePlaceholder')} value={form.title} onChange={update('title')} required />
          </Field>
          <Field label={t('lessonForm.shortDescription')} hint={t('lessonForm.shortDescriptionHint')}>
            <input className="ksb-input" placeholder={t('lessonForm.descriptionPlaceholder')} value={form.description} onChange={update('description')} />
          </Field>
          <Field label={t('lessonForm.content')} required hint={t('lessonForm.contentHint')}>
            <textarea
              className="ksb-textarea"
              value={form.content_html}
              onChange={update('content_html')}
              placeholder={t('lessonForm.contentPlaceholder')}
              required
            />
          </Field>
        </Card>

        <div className="space-y-5">
          <Card title={t('lessonForm.publishing')} subtitle={t('lessonForm.publishingHint')} bodyClassName="space-y-4 p-5">
            <Field label={t('common.status')}>
              <select className="ksb-select" value={form.status} onChange={update('status')}>
                <option value="draft">{t('status.draft')}</option>
                <option value="published">{t('status.published')}</option>
                <option value="archived">{t('status.archived')}</option>
              </select>
            </Field>
            <div className="flex items-start gap-2 rounded-lg bg-ksb-accent/[0.06] p-3 text-xs leading-relaxed text-ksb-muted">
              <Info size={15} className="mt-0.5 shrink-0 text-ksb-accent" />
              {t('lessonForm.draftInfo')}
            </div>
            <button type="submit" disabled={saving} className="ksb-btn-primary w-full">
              <Save size={16} /> {saving ? t('common.saving') : isEdit ? t('lessonForm.saveChanges') : t('lessonForm.create')}
            </button>
          </Card>

          <div className="ksb-card p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-ksb-ink">
              <ShieldCheck size={17} className="text-ksb-accent" /> {t('lessonForm.trainerAuthored')}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-ksb-muted">
              {t('lessonForm.trainerAuthoredText')}
            </p>
          </div>
        </div>
      </form>
    </>
  );
}
