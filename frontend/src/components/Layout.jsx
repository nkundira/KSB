import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  BookOpen, ChevronRight, HandCoins, IdCard, LayoutDashboard, Menu, Receipt,
  ShoppingBag, UserPlus, Users, Wallet, X,
} from 'lucide-react';
import LanguageSwitcher from './LanguageSwitcher';
import ThemeToggle from './ThemeToggle';
import { Avatar } from './ui';
import { translateValue, useI18n } from '../i18n';

const navGroups = [
  { labelKey: 'common.overview', items: [{ to: '/', labelKey: 'nav.dashboard', icon: LayoutDashboard, end: true }] },
  {
    labelKey: 'common.management',
    items: [
      { to: '/students', labelKey: 'nav.students', icon: Users },
      { to: '/staff', labelKey: 'nav.staffRoom', icon: IdCard },
      { to: '/sponsors', labelKey: 'nav.sponsors', icon: HandCoins },
      { to: '/fees', labelKey: 'nav.fees', icon: Wallet },
      { to: '/payments', labelKey: 'nav.payments', icon: Receipt },
      { to: '/expenses', labelKey: 'nav.expenses', icon: ShoppingBag },
    ],
  },
  { labelKey: 'common.learning', items: [{ to: '/lessons', labelKey: 'nav.lessons', icon: BookOpen }] },
  { labelKey: 'common.access', adminOnly: true, items: [{ to: '/users', labelKey: 'nav.users', icon: UserPlus }] },
];

export default function Layout() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const user = JSON.parse(localStorage.getItem('ksb_user') || '{}');
  const canManageUsers = ['director', 'administrator'].includes(user.role);
  const { t, language } = useI18n();
  const today = new Intl.DateTimeFormat(language === 'rw' ? 'rw-RW' : 'en-GB', {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
  }).format(new Date());

  const current = navGroups.flatMap((g) => g.items).find((item) => (
    item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)
  ));

  useEffect(() => { setOpen(false); }, [location.pathname]);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const sidebar = (
    <div className="flex h-full flex-col bg-ksb-navy text-white">
      <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
        <img src="/bar%20logo.jpg" alt={t('app.logoAlt')} className="h-10 w-10 shrink-0 rounded-xl border border-white/20 bg-white/10 object-contain" />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{t('app.name')}</p>
          <p className="truncate text-[10px] uppercase tracking-[0.16em] text-white/45">{t('common.managementSystem')}</p>
        </div>
      </div>

      <nav className="ksb-scroll flex-1 space-y-6 overflow-y-auto px-3 py-5">
        {navGroups.filter((group) => !group.adminOnly || canManageUsers).map((group) => (
          <div key={group.labelKey}>
            <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/35">{t(group.labelKey)}</p>
            <div className="space-y-1">
              {group.items.map(({ to, labelKey, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) => `group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium transition-all duration-150 ${
                    isActive ? 'bg-white/[0.12] text-white shadow-sm' : 'text-white/60 hover:bg-white/[0.08] hover:text-white'
                  }`}
                >
                  {({ isActive }) => (
                    <>
                      {isActive && <span className="absolute inset-y-2 left-0 w-[3px] rounded-full bg-ksb-gold" />}
                      <Icon size={18} strokeWidth={1.9} className={isActive ? 'text-ksb-gold' : ''} />
                      <span>{t(labelKey)}</span>
                      {isActive && <ChevronRight size={14} className="ml-auto text-white/40" />}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 p-3">
        <div className="mb-2 flex items-center gap-3 rounded-xl bg-white/5 px-3 py-2.5">
          <Avatar name={user.full_name} src={user.photo_path} size={36} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium">{user.full_name || 'User'}</p>
            <p className="truncate text-[11px] capitalize text-white/45">{user.role ? translateValue(t, 'role', user.role, user.role) : t('common.staff')}</p>
          </div>
        </div>
        <p className="px-3 pb-1 text-center text-[10px] text-white/35">{t('app.developer')}</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-ksb-surface">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[264px] lg:block">{sidebar}</aside>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-ksb-navy/50 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-[280px] shadow-lift animate-slide-in">
            <button onClick={() => setOpen(false)} aria-label={t('common.closeMenu')} className="absolute right-3 top-4 z-10 rounded-lg p-2 text-white/70 hover:bg-white/10 hover:text-white">
              <X size={18} />
            </button>
            {sidebar}
          </aside>
        </div>
      )}

      <div className="lg:pl-[264px]">
        <header className="sticky top-0 z-20 flex min-h-[68px] items-center justify-between gap-4 border-b border-ksb-line bg-ksb-card/90 px-4 pt-[env(safe-area-inset-top)] backdrop-blur-md sm:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <button onClick={() => setOpen(true)} aria-label={t('common.openMenu')} className="rounded-lg p-2 text-ksb-muted hover:bg-ksb-soft lg:hidden">
              <Menu size={21} />
            </button>
            <div className="hidden items-center gap-2 text-xs text-ksb-faint sm:flex">
              <span>{t('common.workspace')}</span><ChevronRight size={13} />
              <span className="font-medium text-ksb-ink">{current ? t(current.labelKey) : t('nav.dashboard')}</span>
            </div>
            <p className="text-sm font-semibold text-ksb-ink sm:hidden">{current ? t(current.labelKey) : t('nav.dashboard')}</p>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <LanguageSwitcher compact />
            <span className="hidden text-xs text-ksb-muted lg:inline">{today}</span>
            <div className="hidden h-6 w-px bg-ksb-line lg:block" />
            <div className="flex items-center gap-2.5">
              <Avatar name={user.full_name} src={user.photo_path} size={32} />
              <div className="hidden leading-tight sm:block">
                <p className="text-xs font-semibold text-ksb-ink">{user.full_name || t('common.staff')}</p>
                <p className="text-[10px] capitalize text-ksb-faint">{user.role ? translateValue(t, 'role', user.role, user.role) : t('common.staff')}</p>
              </div>
            </div>
          </div>
        </header>

        <main className="ksb-scroll mx-auto w-full max-w-[1500px] p-4 pb-8 sm:p-6 lg:p-8 safe-bottom">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
