import React, { useEffect } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  PhoneCall,
  Search,
  Phone,
  Pill,
  HeartPulse,
  Info,
  Sun,
  Moon,
  LogOut,
  ShieldCheck,
  Sparkles,
  Home,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { HeartbeatLine } from './HeartbeatLine';

export function Layout({ children }: { children: React.ReactNode }) {
  const { theme, toggleTheme, reducedMotion, toggleReducedMotion } = useTheme();
  const { lang, toggleLang, t } = useLanguage();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const p = location.pathname;
    const prefix = 'Dispatcher Panel';
    let suffix =
      lang === 'hi'
        ? '112 भारत आपातकालीन मदद व प्रमाणित अस्पताल'
        : '112 India Emergency & Verified Hospitals';

    if (p.startsWith('/dispatcher')) {
      suffix = lang === 'hi' ? 'लाइव कंट्रोल रूम' : 'Live Emergency Control Room';
    } else if (p.startsWith('/provider')) {
      suffix = lang === 'hi' ? 'अस्पताल व एम्बुलेंस पोर्टल' : 'Hospital & Ambulance Provider Portal';
    } else if (p.startsWith('/search')) {
      suffix = lang === 'hi' ? 'अस्पताल व एम्बुलेंस खोजें' : 'Find Verified Hospitals & Map';
    } else if (p.startsWith('/hospitals/')) {
      suffix = lang === 'hi' ? 'अस्पताल विवरण' : 'Hospital Details & Verified Sources';
    } else if (p.startsWith('/ambulances/')) {
      suffix = lang === 'hi' ? 'एम्बुलेंस विवरण' : 'Ambulance Service Details';
    } else if (p.startsWith('/contacts')) {
      suffix = lang === 'hi' ? '112 व भारतीय आपातकालीन हेल्पलाइन' : '112 & India Emergency Helplines';
    } else if (p.startsWith('/first-aid')) {
      suffix = lang === 'hi' ? 'प्राथमिक उपचार गाइड' : 'Emergency First Aid Protocols';
    } else if (p.startsWith('/medicines')) {
      suffix = lang === 'hi' ? 'दवाइयां व आपातकालीन किट' : 'Emergency Medicines & Supplies';
    } else if (p.startsWith('/about')) {
      suffix = lang === 'hi' ? 'स्रोत, सत्यापन व गुड सेमेरिटन कानून' : 'Data Sources, Verification & About';
    } else if (p.startsWith('/request-help')) {
      suffix = lang === 'hi' ? 'डेमो सहायता अनुरोध' : 'Demo Emergency Request';
    } else if (p.startsWith('/track')) {
      suffix = lang === 'hi' ? 'सहायता स्थिति ट्रैक करें' : 'Track Emergency Request Status';
    }

    document.title = `${prefix} — ${suffix}`;
  }, [location.pathname, lang]);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `btn-touch inline-flex items-center gap-1.5 px-3 py-2 rounded-xl font-semibold text-sm transition-colors ${
      isActive ? 'bg-[#0F7C86] text-white' : 'text-slate-100 hover:bg-white/10'
    }`;

  const mobileLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex flex-col items-center justify-center min-h-[52px] px-2 py-1 text-xs font-semibold rounded-lg ${
      isActive ? 'text-[#0F7C86] dark:text-[#38BDF8]' : 'text-[var(--text-secondary)]'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-page)] text-[var(--text-primary)] pb-20 md:pb-0">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-3 focus:bg-[#13253F] focus:text-white focus:rounded-xl"
      >
        {t('Skip to main content', 'मुख्य सामग्री पर जाएं')}
      </a>

      <header className="bg-[#13253F]/95 backdrop-blur-md text-white shadow-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 flex items-center justify-between gap-2 flex-wrap">
          <Link to="/" className="flex items-center gap-3 min-w-0">
            <img
              src="/logo.jpg"
              alt="Dispatcher Panel Logo"
              className="w-11 h-11 rounded-xl object-cover bg-white p-0.5 shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-lg sm:text-xl leading-tight tracking-tight truncate bg-gradient-to-r from-white via-slate-100 to-teal-200 bg-clip-text text-transparent">
                  {t('Dispatcher Panel', 'डिस्पैचर पैनल')}
                </span>
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-teal-500/20 text-teal-200 border border-teal-400/30">
                  {t('India 112', 'भारत 112')}
                </span>
              </div>
              <div className="text-xs text-slate-300 truncate">
                {t('Verified Hospitals, Helplines & Emergency Response', 'प्रमाणित अस्पताल, हेल्पलाइन व आपातकालीन सहायता')}
              </div>
            </div>
          </Link>

          <nav aria-label="Primary Navigation" className="hidden lg:flex items-center gap-1">
            <NavLink to="/" end className={navLinkClass}>
              <Home className="w-4 h-4" aria-hidden="true" />
              <span>{t('Home', 'होम')}</span>
            </NavLink>
            <NavLink to="/search" className={navLinkClass}>
              <Search className="w-4 h-4" aria-hidden="true" />
              <span>{t('Search & Map', 'खोज व नक्शा')}</span>
            </NavLink>
            <NavLink to="/contacts" className={navLinkClass}>
              <Phone className="w-4 h-4" aria-hidden="true" />
              <span>{t('Contacts', 'संपर्क')}</span>
            </NavLink>
            <NavLink to="/first-aid" className={navLinkClass}>
              <HeartPulse className="w-4 h-4" aria-hidden="true" />
              <span>{t('First Aid', 'प्राथमिक उपचार')}</span>
            </NavLink>
            <NavLink to="/medicines" className={navLinkClass}>
              <Pill className="w-4 h-4" aria-hidden="true" />
              <span>{t('Medicines', 'दवाइयां')}</span>
            </NavLink>
            <NavLink to="/about" className={navLinkClass}>
              <Info className="w-4 h-4" aria-hidden="true" />
              <span>{t('About', 'जानकारी')}</span>
            </NavLink>
          </nav>

          <div className="flex items-center gap-2">
            <a
              href="tel:112"
              className="btn-touch inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#D93F45] hover:bg-[#be2e34] text-white font-extrabold shadow-sm"
              aria-label={t('Call 112 national emergency number', '112 राष्ट्रीय आपातकालीन नंबर पर कॉल करें')}
            >
              <PhoneCall className="w-5 h-5" aria-hidden="true" />
              <span>112</span>
            </a>

            <button
              type="button"
              onClick={toggleLang}
              className="btn-touch px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-sm font-bold cursor-pointer"
              aria-label={t('Switch language to Hindi', 'भाषा अंग्रेजी में बदलें')}
            >
              {lang === 'en' ? 'हिंदी' : 'EN'}
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="btn-touch p-2.5 rounded-xl bg-white/10 hover:bg-white/20 cursor-pointer"
              aria-label={t('Toggle dark mode', 'डार्क मोड बदलें')}
              title={t('Toggle dark mode', 'डार्क मोड बदलें')}
            >
              {theme === 'dark' ? (
                <Sun className="w-5 h-5 text-amber-300" aria-hidden="true" />
              ) : (
                <Moon className="w-5 h-5" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={toggleReducedMotion}
              className={`hidden sm:inline-flex btn-touch items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                reducedMotion ? 'bg-[#0F7C86] text-white' : 'bg-white/10 hover:bg-white/20'
              }`}
              aria-pressed={reducedMotion}
              title={t('Toggle reduced motion', 'कम गति मोड')}
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>{reducedMotion ? t('Calm UI', 'शांत मोड') : t('Motion', 'एनिमेशन')}</span>
            </button>

            {user && (
              <div className="flex items-center gap-2">
                <Link
                  to={user.role === 'DISPATCHER' || user.role === 'ADMIN' ? '/dispatcher' : '/provider'}
                  className="hidden xl:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-900/60 hover:bg-emerald-800/70 border border-emerald-400/40 text-xs font-semibold"
                >
                  <ShieldCheck className="w-4 h-4 text-emerald-300" aria-hidden="true" />
                  <span>
                    {user.name} ({user.role})
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="btn-touch inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-sm font-semibold cursor-pointer"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  <span className="hidden sm:inline">{t('Logout', 'लॉगआउट')}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <HeartbeatLine />

      <main
        id="main-content"
        className={`flex-1 w-full mx-auto px-3 sm:px-6 py-5 ${
          location.pathname.startsWith('/dispatcher') ? 'max-w-[1640px]' : 'max-w-7xl'
        }`}
      >
        {children}
      </main>

      <footer className="hidden md:block border-t border-[var(--border-subtle)] bg-[var(--bg-card)] py-5 mt-8">
        <div className="max-w-7xl mx-auto px-6 flex flex-wrap items-center justify-between gap-4 text-sm text-[var(--text-secondary)]">
          <div className="flex flex-wrap items-center gap-4">
            <span>
              <strong>Dispatcher Panel</strong> — Emergency Response Prototype (India / Raipur-Bhilai-Durg).
            </span>
            <Link to="/about" className="underline text-[#0F7C86] dark:text-[#38BDF8] font-semibold">
              About, Privacy &amp; Good Samaritan Info
            </Link>
            <Link to="/track" className="underline text-[#0F7C86] dark:text-[#38BDF8] font-semibold">
              Track Demo Request
            </Link>
            <Link to="/dispatcher" className="underline text-[#0F7C86] dark:text-[#38BDF8] font-semibold">
              Control Room
            </Link>
            <Link to="/provider" className="underline text-[#0F7C86] dark:text-[#38BDF8] font-semibold">
              Provider Portal
            </Link>
          </div>
          <div>Straight-line Haversine distance only — NOT road distance or arrival time.</div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation Bar: Call 112, Search, Contacts, First Aid */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[var(--bg-card)]/95 backdrop-blur-md border-t border-[var(--border-subtle)] shadow-lg grid grid-cols-4 gap-1 px-2 py-1.5"
      >
        <a
          href="tel:112"
          className="flex flex-col items-center justify-center min-h-[52px] px-2 py-1 text-xs font-extrabold rounded-xl bg-[#D93F45] text-white"
        >
          <PhoneCall className="w-5 h-5 mb-0.5" aria-hidden="true" />
          <span>{t('Call 112', '112 कॉल')}</span>
        </a>
        <NavLink to="/search" className={mobileLinkClass}>
          <Search className="w-5 h-5 mb-0.5" aria-hidden="true" />
          <span>{t('Search', 'खोजें')}</span>
        </NavLink>
        <NavLink to="/contacts" className={mobileLinkClass}>
          <Phone className="w-5 h-5 mb-0.5" aria-hidden="true" />
          <span>{t('Contacts', 'संपर्क')}</span>
        </NavLink>
        <NavLink to="/first-aid" className={mobileLinkClass}>
          <HeartPulse className="w-5 h-5 mb-0.5" aria-hidden="true" />
          <span>{t('First Aid', 'प्राथमिक')}</span>
        </NavLink>
      </nav>
    </div>
  );
}
