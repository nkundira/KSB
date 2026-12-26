import { useCallback, useEffect, useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import api from './api';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Students from './pages/Students';
import Sponsors from './pages/Sponsors';
import Fees from './pages/Fees';
import Payments from './pages/Payments';
import Expenses from './pages/Expenses';
import Lessons from './pages/Lessons';
import LessonForm from './pages/LessonForm';
import Users from './pages/Users';
import StaffRoom from './pages/StaffRoom';

export default function App() {
  const [ready, setReady] = useState(Boolean(localStorage.getItem('ksb_token')));
  const [error, setError] = useState(null);

  const ensureSession = useCallback(async () => {
    try {
      const { data } = await api.post('/auth/auto-login');
      localStorage.setItem('ksb_token', data.token);
      localStorage.setItem('ksb_user', JSON.stringify(data.user));
      setError(null);
      setReady(true);
    } catch {
      setError('Something went wrong. Please try again.');
      setReady(false);
    }
  }, []);

  useEffect(() => {
    if (!ready) ensureSession();
    const onUnauthorized = () => { setReady(false); ensureSession(); };
    window.addEventListener('ksb:unauthorized', onUnauthorized);
    return () => window.removeEventListener('ksb:unauthorized', onUnauthorized);
  }, [ready, ensureSession]);

  if (!ready) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-ksb-surface px-6 text-center">
        <img src="/bar%20logo.jpg" alt="KSB" className="mb-4 h-14 w-14 rounded-2xl object-contain" />
        {error ? (
          <div className="ksb-card w-full max-w-sm p-6">
            <p className="text-sm font-medium text-ksb-ink">{error}</p>
            <button type="button" onClick={ensureSession} className="ksb-btn-primary mt-4 w-full">Try again</button>
          </div>
        ) : (
          <p className="text-sm text-ksb-muted">Loading…</p>
        )}
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="students" element={<Students />} />
        <Route path="staff" element={<StaffRoom />} />
        <Route path="sponsors" element={<Sponsors />} />
        <Route path="fees" element={<Fees />} />
        <Route path="payments" element={<Payments />} />
        <Route path="expenses" element={<Expenses />} />
        <Route path="lessons" element={<Lessons />} />
        <Route path="lessons/new" element={<LessonForm />} />
        <Route path="lessons/:id/edit" element={<LessonForm />} />
        <Route path="users" element={<Users />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
