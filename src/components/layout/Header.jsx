import { useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import { LogOut, ChevronDown, User, Settings } from 'lucide-react';
import { useAuth } from '../../context/useAuth';

const SUBTITLES = {
  '/dashboard': 'Your financial overview',
  '/budgets': 'Track your spending limits',
  '/goals': 'Track your savings targets',
  '/transaction': 'All your transactions',
  '/insights': 'Spending analytics',
  '/settings': 'Configure your preferences',
  '/profile': 'View and manage your profile',
  '/preferences': 'Customize your experience',
  '/help': 'Guides and support',
};

const TITLES = { '/': 'Dashboard', '/dashboard': 'Dashboard', '/transaction': 'Transactions' };

export default function Header() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();

  const [profileOpen, setProfileOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSignOut = async () => {
    setProfileOpen(false);
    const signedOut = await signOut();
    if (signedOut) navigate('/signin');
  };

  const getPageTitle = () => {
    const path = location.pathname;
    if (TITLES[path]) return TITLES[path];
    const title = path.replace('/', '');
    return title.charAt(0).toUpperCase() + title.slice(1);
  };

  const getPageSubtitle = () => SUBTITLES[location.pathname] || '';

  const displayName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'User';
  const displayEmail = user?.email || '';
  const initials = (displayName.split(' ').filter(Boolean).map((n) => n[0]).join('').toUpperCase().slice(0, 2)) || 'U';

  return (
    <header className="theme-header h-16 flex items-center px-4 md:px-8 shrink-0 gap-4 w-full z-40" style={{ backdropFilter: 'blur(12px)' }}>
      <label htmlFor="mobile-drawer" className="theme-icon-button p-2 cursor-pointer rounded-lg transition-colors lg:hidden" aria-label="Open sidebar">
        <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <line x1="3" y1="12" x2="21" y2="12"></line>
          <line x1="3" y1="6" x2="21" y2="6"></line>
          <line x1="3" y1="18" x2="21" y2="18"></line>
        </svg>
      </label>

      <div className="flex flex-col">
        <h1 className="text-base font-bold text-[var(--color-fin-text)] tracking-wide leading-tight">{getPageTitle()}</h1>
        <p className="text-xs text-[var(--color-fin-muted)] leading-tight">{getPageSubtitle()}</p>
      </div>

      <div className="flex items-center gap-3 relative ml-auto" ref={dropdownRef}>
        <button onClick={() => setProfileOpen(!profileOpen)} className="profile-trigger" id="profile-menu-btn" aria-haspopup="menu" aria-expanded={profileOpen}>
          <div className="profile-avatar">{initials}</div>
          <span className="profile-name hidden md:block">{displayName}</span>
          <ChevronDown size={14} className="profile-chevron hidden md:block" style={{ transform: profileOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s ease', color: 'var(--color-fin-muted)' }} />
        </button>

        {profileOpen && (
          <div className="profile-dropdown animate-in" role="menu">
            <div className="h-1 w-full rounded-t-xl mb-3" style={{ background: 'linear-gradient(90deg, var(--color-fin-accent), #D946EF)' }} />

            <div className="profile-dropdown-header">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold text-white shrink-0" style={{ background: 'linear-gradient(135deg, var(--color-fin-accent), #D946EF)' }}>
                {initials}
              </div>
              <div className="profile-dropdown-info">
                <span className="profile-dropdown-name">{displayName}</span>
                <span className="profile-dropdown-email">{displayEmail}</span>
              </div>
            </div>

            <div className="profile-dropdown-divider" />

            <button onClick={() => { setProfileOpen(false); navigate('/profile'); }} className="profile-dropdown-item flex items-center gap-3 group" role="menuitem">
              <div className="p-1.5 rounded-lg bg-[var(--color-fin-accent)]/10 group-hover:bg-[var(--color-fin-accent)]/20 transition-colors">
                <User size={14} className="text-[var(--color-fin-accent)]" />
              </div>
              View Profile
            </button>

            <button onClick={() => { setProfileOpen(false); navigate('/preferences'); }} className="profile-dropdown-item flex items-center gap-3 group" role="menuitem">
              <div className="p-1.5 rounded-lg bg-blue-400/10 group-hover:bg-blue-400/20 transition-colors">
                <Settings size={14} className="text-blue-400" />
              </div>
              Preferences
            </button>

            <div className="profile-dropdown-divider" />

            <button onClick={handleSignOut} className="profile-dropdown-item profile-dropdown-item--danger flex items-center gap-3 group" id="signout-btn" role="menuitem">
              <div className="p-1.5 rounded-lg bg-red-400/10 group-hover:bg-red-400/20 transition-colors">
                <LogOut size={14} className="text-red-400" />
              </div>
              Sign out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}