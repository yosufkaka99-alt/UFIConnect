import { createContext, useContext, lazy, Suspense, useState, useEffect, useRef } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { HOME_VIEW_MODES, resolveHomeFeedMode } from '../../../shared/home-feed-settings.mjs';
import { useToast } from '../contexts/ToastContext';
import { useInstallPrompt } from '../hooks/useInstallPrompt';
import client from '../api/client';
import HomeFeedTools from './HomeFeedTools';
import BusinessLayout from './BusinessLayout';
import { isBusinessAccount } from '../businessAccount.mjs';
import JobsSidebarControls from './JobsSidebarControls';
import NotificationInbox from './NotificationInbox';
import './social-surfaces.css';
import './navigation.css';
import { HOME_FEED_SOURCE_IDS, FOLLOWING_FEED_SOURCE_IDS } from './sourceMeta';
import { SquarePen, UsersRound, ShoppingBag, Music, ShieldCheck, ChevronDown, Map as MapIcon } from 'lucide-react';

const SearchPopupContent = lazy(() => import('../pages/SearchExperience'));

function ShellIcon({ name, size = 20 }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' };
  const paths = {
    home: <><path d="M3 11.5 12 4l9 7.5" /><path d="M5 10.5V20h14v-9.5" /><path d="M9 20v-6h6v6" /></>,
    videos: <><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="m10 9 5 3-5 3V9Z" /></>,
    posts: <><path d="M12 5v14" /><path d="M5 12h14" /><rect x="4" y="4" width="16" height="16" rx="3" /></>,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>,
    notifications: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 8-3 8h18s-3-1-3-8" /><path d="M10 20a2 2 0 0 0 4 0" /></>,
    groups: <><path d="M16 21v-2a4 4 0 0 0-8 0v2" /><circle cx="12" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M2 21v-2a4 4 0 0 1 3-3.87" /></>,
    messages: <path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v8Z" />,
    opportunities: <><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /><path d="M3 13h18" /></>,
    profile: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.03.03a2 2 0 1 1-2.83 2.83l-.03-.03A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 .6 1.7 1.7 0 0 0-.4 1.08V21a2 2 0 1 1-4 0v-.06A1.7 1.7 0 0 0 9 19.4a1.7 1.7 0 0 0-1.88.34l-.03.03a2 2 0 1 1-2.83-2.83l.03-.03A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-.6-1 1.7 1.7 0 0 0-1.08-.4H3a2 2 0 1 1 0-4h.06A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.34-1.88l-.03-.03a2 2 0 1 1 2.83-2.83l.03.03A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-.6 1.7 1.7 0 0 0 .4-1.08V3a2 2 0 1 1 4 0v.06A1.7 1.7 0 0 0 15 4.6a1.7 1.7 0 0 0 1.88-.34l.03-.03a2 2 0 1 1 2.83 2.83l-.03.03A1.7 1.7 0 0 0 19.4 9c.23.36.6.6 1 .6h.6a2 2 0 1 1 0 4h-.06A1.7 1.7 0 0 0 19.4 15Z" /></>,
    logout: <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="M16 17l5-5-5-5" /><path d="M21 12H9" /></>,
    install: <><path d="M12 3v12" /><path d="m7 10 5 5 5-5" /><path d="M5 21h14" /></>,
    command: <><rect x="4" y="4" width="6" height="6" rx="1" /><rect x="14" y="4" width="6" height="6" rx="1" /><rect x="4" y="14" width="6" height="6" rx="1" /><path d="M14 17h6" /><path d="M17 14v6" /></>,
    crosspost: <><path d="M12 20V9" /><path d="m8 13 4-4 4 4" /><path d="M8 5H4v5" /><path d="m4 5 4 4" /><path d="M16 5h4v5" /><path d="m20 5-4 4" /></>,
    following: <><circle cx="9" cy="8" r="3" /><path d="M3.5 20a5.5 5.5 0 0 1 11 0" /><path d="m17 10 2 2 3-3" /></>,
    countries: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18" /><path d="M12 3a14 14 0 0 1 0 18" /><path d="M12 3a14 14 0 0 0 0 18" /></>,
    restaurants: <><path d="M7 3v8" /><path d="M4 3v5a3 3 0 0 0 6 0V3" /><path d="M7 11v10" /><path d="M17 3v18" /><path d="M17 3c3 1.5 3 7.5 0 9" /></>,
    bars: <><path d="M5 3h14l-2 7a5.2 5.2 0 0 1-10 0L5 3Z" /><path d="M12 15v6" /><path d="M8 21h8" /><path d="M8 7h8" /></>,
    sources: <><path d="M12 3 3 7.5 12 12l9-4.5L12 3Z" /><path d="m3 12 9 4.5 9-4.5" /><path d="m3 16.5 9 4.5 9-4.5" /></>,
    menu: <><path d="M4 6h16" /><path d="M4 12h16" /><path d="M4 18h16" /></>,
    skills: <><path d="M12 3 14.5 8l5.5.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9L9.5 8 12 3Z" /></>,
    files: <><path d="M6 3h8l4 4v14H6V3Z" /><path d="M14 3v5h5" /><path d="M9 13h6" /><path d="M9 17h6" /></>,
    saved: <path d="M6 4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18l-6-4-6 4V4Z" />,
    close: <><path d="m6 6 12 12" /><path d="M18 6 6 18" /></>,
    refresh: <><path d="M20 6v5h-5" /><path d="M4 18v-5h5" /><path d="M6.1 9a7 7 0 0 1 11.4-2.5L20 9" /><path d="m4 15 2.5 2.5A7 7 0 0 0 17.9 15" /></>,
  };
  return <svg {...common}>{paths[name] || paths.home}</svg>;
}

// The primary destinations sit beside desktop search and in the mobile tab bar.
const HOME_FEED_PATH = '/?feed=ufi';
const ALL_FEED_PATH = '/?feed=feed&all=1';

const NAV = [
  { to: HOME_FEED_PATH,  icon: 'home',           label: 'Home'         },
  { to: '/videos',        icon: 'videos',        label: 'Videos'       },
  { to: '/opportunities', icon: 'opportunities', label: 'Jobs'          },
  { to: '/profile',       icon: 'profile',       label: 'Profile'      },
];
const MOBILE_BOTTOM_NAV = [
  ...NAV.slice(0, 2),
  { to: '/?feed=groups', feed: 'groups', icon: 'groups', label: 'Groups' },
  ...NAV.slice(2),
];

function initials(name = '') {
  return name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
}

// The bell counts unseen updates. Requests remain actionable after being seen.
function NavBadge({ count, kind = 'notifications' }) {
  if (!count) return null;
  return (
    <span className="notification-nav-badge" aria-label={`${count} unread ${kind}`} style={{
      position: 'absolute', top: -2, right: -6,
      minWidth: 16, height: 16, padding: '0 4px', borderRadius: 8,
      background: '#EF4444', color: '#fff', fontSize: '.62rem', fontWeight: 700,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      lineHeight: 1, boxShadow: '0 0 0 2px var(--card, #fff)',
    }}>
      {count > 9 ? '9+' : count}
    </span>
  );
}

const MessagesNavigationContext = createContext(null);

// The feed rail and mobile drawer share the shell's unread count.
export function MessagesNavigation({ className = 'mobile-command-menu-item' }) {
  const messages = useContext(MessagesNavigationContext);
  const content = <>
    <span className="nav-icon" style={{ position: 'relative', display: 'inline-flex' }}>
      <ShellIcon name="messages" size={18} />
      <NavBadge count={messages?.count} kind="messages" />
    </span>
    <span className="messages-navigation-label">Messages</span>
  </>;
  return <NavLink to="/messages" className={`${className} messages-navigation`} aria-label="Messages" title="Messages" onClick={messages?.onNavigate}>
    {content}
  </NavLink>;
}

function MobileMemberShortcuts({ onNavigate }) {
  return <div className="mobile-member-shortcuts">
    <MessagesNavigation />
    <NavLink to="/groups" className="mobile-command-menu-item" onClick={onNavigate}>
      <ShellIcon name="groups" size={18} />
      Discover groups
    </NavLink>
  </div>;
}

function SavedNavigation({ mobile = false, expanded, onToggle, onNavigate }) {
  const childrenId = mobile ? 'mobile-saved-links' : 'sidebar-saved-links';
  const itemClass = mobile ? 'mobile-command-menu-item' : 'nav-link';
  return <div className={`saved-navigation${mobile ? ' saved-navigation--mobile' : ''}`}>
    <button type="button" className={`${itemClass} saved-navigation-toggle`} aria-label="Saved" aria-expanded={expanded} aria-controls={childrenId} onClick={onToggle} title={expanded ? 'Hide saved pages' : 'Show saved pages'}>
      <span className="nav-icon"><ShellIcon name="saved" size={17} /></span>
      <span className={mobile ? undefined : 'nav-label'}>Saved</span>
      <ChevronDown size={14} aria-hidden="true" className="saved-navigation-chevron" />
    </button>
    <div id={childrenId} className="saved-navigation-links" hidden={!expanded}>
      {[
        { to: '/saved/posts', icon: 'posts', label: 'Posts' },
        { to: '/saved/jobs', icon: 'opportunities', label: 'Jobs' },
      ].map(({ to, icon, label }) => <NavLink key={to} to={to} className={({ isActive }) => `${itemClass}${isActive ? ' active' : ''}`} aria-label={`Saved ${label.toLowerCase()}`} title={`Saved ${label.toLowerCase()}`} onClick={onNavigate}>
        <span className="nav-icon"><ShellIcon name={icon} size={16} /></span>
        <span className={mobile ? undefined : 'nav-label'}>{label}</span>
      </NavLink>)}
    </div>
  </div>;
}

export default function Layout(props) {
  const { profile } = useAuth();
  return isBusinessAccount(profile) ? <BusinessLayout>{props.children}</BusinessLayout> : <PersonalLayout {...props} />;
}

function PersonalLayout({ children, wide = false, feedSearch, hideSearch = false, discoveryPost, mobileRightMenu, mediaPage = false }) {
  const { profile, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const overlayRouteRef = useRef(location);
  const { canInstall, installed, triggerInstall } = useInstallPrompt();
  // A pending request is not an unread update once the member has viewed it.
  const [notifBadge, setNotifBadge] = useState(0);
  const [messageBadge, setMessageBadge] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileAccountOpen, setMobileAccountOpen] = useState(false);
  const [failedAvatarUrl, setFailedAvatarUrl] = useState(null);
  const [mobileHeaderPopup, setMobileHeaderPopup] = useState(null);
  const [mobileSearchQuery, setMobileSearchQuery] = useState('');
  const [mobileSearchTarget, setMobileSearchTarget] = useState('posts');
  const [searchPopupOpen, setSearchPopupOpen] = useState(false);
  useEffect(() => { if (hideSearch) setSearchPopupOpen(false); }, [hideSearch]);
  const [searchPopupSeed, setSearchPopupSeed] = useState('');
  const [searchPopupQuery, setSearchPopupQuery] = useState('');
  const searchPopupRef = useRef(null);
  const searchPopupOpenerRef = useRef(null);
  const [savedExpanded, setSavedExpanded] = useState(() => {
    try {
      const stored = window.localStorage.getItem('ufi:saved-navigation-expanded');
      return stored === null ? location.pathname.startsWith('/saved/') : stored === '1';
    } catch { return location.pathname.startsWith('/saved/'); }
  });
  const menuSwipeStartRef = useRef(null);

  function toggleSavedNavigation() {
    const expanded = !savedExpanded;
    setSavedExpanded(expanded);
    try { window.localStorage.setItem('ufi:saved-navigation-expanded', expanded ? '1' : '0'); } catch { /* Storage may be unavailable. */ }
  }

  // Polled from the shell itself, not the Notifications page — the whole
  // point of a nav badge is being visible from anywhere else in the app,
  // not just after already navigating to the page it's supposed to hint at.
  useEffect(() => {
    setNotifBadge(0); setMessageBadge(0);
    if (!profile?.id) return;
    let cancelled = false;
    let sequence = 0;
    let inFlight = false;
    let queued = false;
    function load(event) {
      if (cancelled || document.hidden) return;
      if (inFlight) {
        queued = true;
        if (['ufi-notifications-updated', 'ufi-connections-changed'].includes(event?.type)) sequence += 1;
        return;
      }
      inFlight = true;
      const current = ++sequence;
      client.get('/notifications/badge-counts')
        .then(({ data }) => {
          if (cancelled || current !== sequence) return;
          const count = Number(data.notificationCount ?? data.unreadNotifications ?? 0);
          setNotifBadge(Number.isFinite(count) ? Math.max(0, count) : 0);
          const messages = Number(data.unreadMessages ?? 0);
          setMessageBadge(Number.isFinite(messages) ? Math.max(0, messages) : 0);
        })
        .catch(() => {})
        .finally(() => { inFlight = false; if (queued && !cancelled) { queued = false; load(); } });
    }
    load();
    const id = setInterval(load, 10000);
    window.addEventListener('ufi-notifications-updated', load);
    window.addEventListener('ufi-connections-changed', load);
    window.addEventListener('focus', load);
    document.addEventListener('visibilitychange', load);
    return () => {
      cancelled = true; clearInterval(id);
      window.removeEventListener('ufi-notifications-updated', load);
      window.removeEventListener('ufi-connections-changed', load);
      window.removeEventListener('focus', load);
      document.removeEventListener('visibilitychange', load);
    };
  }, [profile?.id]);

  useEffect(() => {
    const previous = overlayRouteRef.current;
    overlayRouteRef.current = location;
    if (previous.pathname === location.pathname) {
      const before = new URLSearchParams(previous.search);
      const after = new URLSearchParams(location.search);
      // Consuming the linked composer command is internal URL cleanup, not a new
      // navigation. It may commit after the member has reopened an account menu.
      if (before.get('compose') === '1' && !after.has('compose')) {
        before.delete('compose');
        if (before.toString() === after.toString()) return;
      }
    }
    setMobileMenuOpen(false);
    setMobileAccountOpen(false);
    setMobileHeaderPopup(null);
    setSearchPopupOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!mobileRightMenu?.open) return;
    setMobileMenuOpen(false);
    setMobileAccountOpen(false);
    setMobileHeaderPopup(null);
  }, [mobileRightMenu?.open]);

  useEffect(() => {
    if (feedSearch) setMobileSearchQuery(feedSearch.query || '');
  }, [feedSearch?.query, feedSearch?.label]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!searchPopupOpen) return undefined;
    const previousFocus = searchPopupOpenerRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    searchPopupRef.current?.querySelector('button')?.focus({ preventScroll: true });
    function handleSearchKeys(event) {
      if (event.key === 'Escape') { event.preventDefault(); setSearchPopupOpen(false); return; }
      if (event.key !== 'Tab') return;
      const dialog = searchPopupRef.current;
      const items = [...(dialog?.querySelectorAll('a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]') || [])]
        .filter(element => element.getClientRects().length && !element.closest('[hidden]'));
      if (!items.length) { event.preventDefault(); return; }
      const first = items[0], last = items[items.length - 1];
      if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) { event.preventDefault(); first.focus(); }
    }
    document.addEventListener('keydown', handleSearchKeys);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleSearchKeys);
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, [searchPopupOpen]);

  useEffect(() => {
    if (location.pathname !== '/search') return;
    const params = new URLSearchParams(location.search);
    setMobileSearchQuery(params.get('q') || '');
    const target = params.get('tab');
    if (['posts', 'people', 'groups', 'jobs'].includes(target)) setMobileSearchTarget(target);
  }, [location.pathname, location.search]);

  useEffect(() => {
    function closeOnEscape(event) {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      setMobileMenuOpen(false);
      setMobileAccountOpen(false);
      setMobileHeaderPopup(null);
    }
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, []);

  useEffect(() => {
    if (!mobileAccountOpen && !mobileMenuOpen) return undefined;
    const mobile = window.matchMedia('(max-width: 768px)');
    if (!mobile.matches) { setMobileAccountOpen(false); setMobileMenuOpen(false); return undefined; }
    const drawer = document.getElementById(mobileAccountOpen ? 'mobile-account-drawer' : 'mobile-feed-drawer');
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const frame = window.requestAnimationFrame(() => drawer?.querySelector('button')?.focus({ preventScroll: true }));
    function trapFocus(event) {
      if (event.key !== 'Tab' || !drawer) return;
      const items = [...drawer.querySelectorAll('a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]')]
        .filter(element => element.getClientRects().length && !element.closest('[hidden]'));
      if (!items.length) { event.preventDefault(); return; }
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && (document.activeElement === first || !drawer.contains(document.activeElement))) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !drawer.contains(document.activeElement))) {
        event.preventDefault();
        first?.focus();
      }
    }
    const closeOnDesktop = event => { if (!event.matches) { setMobileAccountOpen(false); setMobileMenuOpen(false); } };
    document.addEventListener('keydown', trapFocus);
    mobile.addEventListener('change', closeOnDesktop);
    return () => {
      window.cancelAnimationFrame(frame);
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', trapFocus);
      mobile.removeEventListener('change', closeOnDesktop);
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, [mobileAccountOpen, mobileMenuOpen]);

  // Edge-only swipes keep source rails and media gestures separate from drawers.
  useEffect(() => {
    function handleTouchStart(event) {
      menuSwipeStartRef.current = null;
      if (!profile || mobileHeaderPopup || window.innerWidth > 768 || event.touches.length !== 1) return;
      const touch = event.touches[0];
      const target = event.target;
      if (mobileAccountOpen) {
        if (!(target instanceof Element) || !target.closest('#mobile-account-drawer')) return;
        menuSwipeStartRef.current = { x: touch.clientX, y: touch.clientY, at: Date.now(), action: 'close-account' };
        return;
      }
      if (mobileMenuOpen) {
        if (!(target instanceof Element) || !target.closest('#mobile-feed-drawer')) return;
        menuSwipeStartRef.current = { x: touch.clientX, y: touch.clientY, at: Date.now(), action: 'close' };
        return;
      }
      const action = touch.clientX <= 72 ? 'open-account' : touch.clientX >= window.innerWidth - 72 ? 'open' : null;
      if (!action) return;
      if (target instanceof Element && target.closest('input, textarea, select, button, a, iframe, video, [role="dialog"]')) return;
      menuSwipeStartRef.current = { x: touch.clientX, y: touch.clientY, at: Date.now(), action };
    }

    function handleTouchEnd(event) {
      const start = menuSwipeStartRef.current;
      menuSwipeStartRef.current = null;
      if (!start || event.changedTouches.length !== 1) return;
      const touch = event.changedTouches[0];
      const verticalDistance = Math.abs(start.y - touch.clientY);
      if (verticalDistance > 60 || Date.now() - start.at > 700) return;
      if (start.action === 'open' && start.x - touch.clientX >= 56) {
        setMobileHeaderPopup(null);
        setMobileAccountOpen(false);
        if (mobileRightMenu) mobileRightMenu.onOpenChange(true);
        else setMobileMenuOpen(true);
      } else if (start.action === 'close' && touch.clientX - start.x >= 56) {
        setMobileMenuOpen(false);
      } else if (start.action === 'open-account' && touch.clientX - start.x >= 56) {
        setMobileMenuOpen(false);
        setMobileAccountOpen(true);
      } else if (start.action === 'close-account' && start.x - touch.clientX >= 56) {
        setMobileAccountOpen(false);
      }
    }

    function cancelSwipe() {
      menuSwipeStartRef.current = null;
    }

    document.addEventListener('touchstart', handleTouchStart, { passive: true });
    document.addEventListener('touchend', handleTouchEnd, { passive: true });
    document.addEventListener('touchcancel', cancelSwipe, { passive: true });
    return () => {
      document.removeEventListener('touchstart', handleTouchStart);
      document.removeEventListener('touchend', handleTouchEnd);
      document.removeEventListener('touchcancel', cancelSwipe);
    };
  }, [mobileHeaderPopup, mobileMenuOpen, mobileAccountOpen, profile, mobileRightMenu]);

  function closeMobileOverlays() {
    mobileRightMenu?.onOpenChange(false);
    setMobileMenuOpen(false);
    setMobileAccountOpen(false);
    setMobileHeaderPopup(null);
  }

  function toggleMobileHeaderPopup(name) {
    mobileRightMenu?.onOpenChange(false);
    const opening = mobileHeaderPopup !== name;
    setMobileMenuOpen(false);
    setMobileAccountOpen(false);
    setSearchPopupOpen(false);
    setMobileHeaderPopup(opening ? name : null);
  }

  function submitMobileSearch(event) {
    event.preventDefault();
    const query = mobileSearchQuery.trim();
    closeMobileOverlays();
    if (feedSearch?.onSubmit) feedSearch.onSubmit(query);
    else openSearchPopup();
  }

  function openSearchPopup() {
    searchPopupOpenerRef.current = document.activeElement;
    closeMobileOverlays();
    if (isJobsRoute || feedSearch?.target === 'jobs') setMobileSearchTarget('jobs');
    setSearchPopupSeed(mobileSearchQuery.trim());
    setSearchPopupQuery(mobileSearchQuery.trim());
    setSearchPopupOpen(true);
  }

  function applyPopupSearch() {
    const query = searchPopupQuery.trim();
    setMobileSearchQuery(query);
    feedSearch?.onSubmit(query);
    setSearchPopupOpen(false);
  }

  function handleLogout() {
    logout().then(({ revoked }) => {
      if (!revoked) showToast('Signed out on this page. The server could not confirm session revocation; reconnect and use Sign out all sessions.', 'warning', 10000);
    });
    navigate('/login');
  }

  function handleAllFeedHomeClick(event) {
    event.preventDefault();
    closeMobileOverlays();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    navigate(HOME_FEED_PATH, {
      replace: location.pathname === '/',
      state: { refreshHomeAt: Date.now() },
    });
  }

  function navigateToMobileFeed(feed) {
    const next = HOME_VIEW_MODES.has(feed) ? feed : 'feed';
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    navigate(next === 'feed' ? ALL_FEED_PATH : `/?feed=${encodeURIComponent(next)}`, {
      state: { refreshHomeAt: Date.now(), rememberHomeFeed: true },
    });
  }

  function selectMobileFeed(feed) {
    const next = HOME_VIEW_MODES.has(feed) ? feed : 'feed';
    if (isHomeFeedRoute && mobileFeedMode === next && (next !== 'groups' || mobileGroupScope === 'joined')) {
      setMobileMenuOpen(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      navigate({ pathname: '/', search: location.search || `?feed=${next}` }, { replace: true, state: { rememberHomeFeed: true } });
      window.dispatchEvent(new Event('ufi:refresh-selected-feed'));
      return;
    }
    navigateToMobileFeed(feed);
  }

  const mobileFeedParams = new URLSearchParams(location.search);
  const isCreateGroupRoute = location.pathname === '/search' && mobileFeedParams.get('tab') === 'groups' && mobileFeedParams.get('create') === '1';
  const isSearchRoute = location.pathname === '/search' && !isCreateGroupRoute;
  const isCrossPostRoute = location.pathname === '/command-center' && mobileFeedParams.get('tab') === 'crosspost';
  const mobileGroupScope = mobileFeedParams.get('groupScope') === 'public' ? 'public' : 'joined';
  const mobileFeedMode = resolveHomeFeedMode(mobileFeedParams.get('feed'), profile?.roleSettings);
  const isHomeFeedRoute = location.pathname === '/';
  const isJobsRoute = location.pathname === '/opportunities' || location.pathname.startsWith('/opportunities/');
  const mobileSourceIds = mobileFeedMode === 'following'
    ? FOLLOWING_FEED_SOURCE_IDS
    : HOME_FEED_SOURCE_IDS;

  return (
    <MessagesNavigationContext.Provider value={profile ? { count: messageBadge, onNavigate: closeMobileOverlays } : null}>
    <div className={`shell${wide ? ' shell-wide' : ''}${mediaPage ? ' shell-media-page' : ''}`}>
      {/* ── Desktop sidebar ── */}
      <aside className="sidebar">
        <Link to={HOME_FEED_PATH} className="sidebar-logo" onClick={handleAllFeedHomeClick} style={{ textDecoration: 'none', color: 'inherit' }}>
          <img className="sidebar-logo-icon" src="/uficonnect-google-verification-icon.svg" alt="" />
          <span className="sidebar-logo-text">UFIconnect</span>
        </Link>

        <nav className="sidebar-nav">
          <Link to="/search" className={`nav-link${isSearchRoute ? ' active' : ''}`} aria-current={isSearchRoute ? 'page' : undefined} aria-label="Search" title="Search" onClick={closeMobileOverlays}>
            <span className="nav-icon"><ShellIcon name="search" size={20} /></span>
            <span className="nav-label">Search</span>
          </Link>
          <Link to="/people" className={"nav-link" + (location.pathname === "/people" ? " active" : "")} aria-current={location.pathname === "/people" ? "page" : undefined} aria-label="People" title="People">
            <span className="nav-icon"><UsersRound size={20} aria-hidden="true" /></span>
            <span className="nav-label">People</span>
          </Link>
          <Link to="/?feed=ufi&compose=1" className="nav-link" aria-label="Post" title="Post">
            <span className="nav-icon"><SquarePen size={17} aria-hidden="true" /></span>
            <span className="nav-label">Post</span>
          </Link>
          <Link to="/jobs/new" className={`nav-link${location.pathname === '/jobs/new' ? ' active' : ''}`} aria-current={location.pathname === '/jobs/new' ? 'page' : undefined} aria-label="Post a job" title="Post a job">
            <span className="nav-icon"><ShellIcon name="opportunities" size={17} /></span>
            <span className="nav-label">Post a job</span>
          </Link>
          {[
            { category: 'countries', icon: 'countries', label: 'Travel' },
            { category: 'restaurants', icon: 'restaurants', label: 'Restaurants' },
            { category: 'bars', icon: 'bars', label: 'Bars and clubs' },
          ].map(({ category, icon, label }) => <Link key={category}
            to={"/?feed=" + category + "&compose=1"}
            className="nav-link" aria-label={`Post to ${label}`} title={`Post to ${label}`}>
            <span className="nav-icon"><ShellIcon name={icon} size={17} /></span>
            <span className="nav-label">Post to {label}</span>
          </Link>)}
          {[
            { to: '/groups/post', icon: 'groups', label: 'Post to a group', active: location.pathname === '/groups/post' },
            { to: '/search?tab=groups&create=1', icon: 'groups', label: 'Create a group', active: isCreateGroupRoute },
            { to: '/command-center?tab=crosspost', icon: 'crosspost', label: 'Cross post', active: isCrossPostRoute },
          ].map(({ to, icon, label, active }) => (
            <Link
              key={to}
              to={to}
              aria-current={active ? 'page' : undefined}
              aria-label={label}
              title={label}
              className={`nav-link${active ? ' active' : ''}`}
            >
              <span className="nav-icon" style={{ position: 'relative' }}>
                <ShellIcon name={icon} size={17} />
                {to === '/notifications' && <NavBadge count={notifBadge} />}
              </span>
              <span className="nav-label">{label}</span>
            </Link>
          ))}
          <SavedNavigation expanded={savedExpanded} onToggle={toggleSavedNavigation} />
        </nav>

        {canInstall && (
          <button
            onClick={triggerInstall}
            className="sidebar-install"
            aria-label="Get app"
            title="Get app"
            style={{
              margin: '0 12px 12px',
              padding: '10px 16px',
              borderRadius: 12,
              border: '1.5px solid #6366F1',
              background: 'linear-gradient(135deg,#6366F1,#818CF8)',
              color: '#fff',
              fontWeight: 700,
              fontSize: '.82rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 7,
              boxShadow: '0 2px 8px rgba(99,102,241,.25)',
              transition: 'transform .1s,box-shadow .1s',
            }}
            onMouseOver={e => e.currentTarget.style.transform = 'translateY(-1px)'}
            onMouseOut={e => e.currentTarget.style.transform = ''}
          >
            <ShellIcon name="install" size={16} />
            <span className="sidebar-install-label">Get App</span>
          </button>
        )}

        <NavLink to="/maps" className="nav-link sidebar-maps-link" title="Map" aria-label="Map"><span className="nav-icon"><MapIcon size={17} aria-hidden="true" /></span><span className="nav-label">Map</span></NavLink>
        {profile && (
          <div className="sidebar-user">
            <div className="avatar avatar-sm">{initials(profile.name)}</div>
            <div className="sidebar-user-info">
              <div className="sidebar-user-name">{profile.name}</div>
              <div className="sidebar-user-title">
                {profile.preferences?.role || profile.title || 'Member'}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 4 }}>
              <NavLink to="/settings" title="Settings">
                <button className="sidebar-logout" title="Settings" aria-label="Settings"><ShellIcon name="settings" size={16} /></button>
              </NavLink>
              <button className="sidebar-logout sidebar-logout--danger" onClick={handleLogout} aria-label="Log out" title="Log out"><ShellIcon name="logout" size={16} /></button>
            </div>
          </div>
        )}
      </aside>

      <div className="shell-content">
      {profile && !mediaPage && (
        <header className="mobile-app-header global-app-header">
          <div className="mobile-app-header-start">
            <button
              type="button"
              className={`mobile-app-header-action mobile-app-header-ufi${mobileAccountOpen ? ' active' : ''}`}
              aria-label="Open account menu"
              aria-expanded={mobileAccountOpen}
              aria-controls="mobile-account-drawer"
              title="Account menu"
              onClick={() => {
                mobileRightMenu?.onOpenChange(false);
                setMobileMenuOpen(false);
                setMobileHeaderPopup(null);
                setMobileAccountOpen(open => !open);
              }}
            >
              <img src="/uficonnect-google-verification-icon.svg" alt="" width="30" height="30" />
            </button>
          </div>

          <div className="global-search-center">
            <nav className="global-primary-nav" aria-label="Main navigation">
              {NAV.map(({ to, icon, label }) => <NavLink key={to} to={to} end={icon === 'home'}
                aria-label={label} title={label} onClick={icon === 'home' ? handleAllFeedHomeClick : closeMobileOverlays}
                className={({ isActive }) => `global-primary-link${(icon === 'home' ? isHomeFeedRoute && mobileFeedMode === 'ufi' : isActive) ? ' active' : ''}`}>
                <ShellIcon name={icon} size={18} />
              </NavLink>)}
            </nav>
            {!hideSearch && <form className="global-search-bar" role="search" aria-label="Search UFIconnect" onSubmit={submitMobileSearch}>
              <button type="submit" className="global-search-submit" disabled={feedSearch?.disabled} aria-label={isJobsRoute ? 'Search jobs' : feedSearch ? 'Search current feed' : 'Search'} title={isJobsRoute ? 'Search jobs' : 'Search'}><ShellIcon name="search" size={17} /></button>
              <input type="search" value={mobileSearchQuery} aria-label="Search UFIconnect" placeholder={feedSearch?.label || 'Search'} title={feedSearch?.label || 'Search UFIconnect'} enterKeyHint="search"
                aria-describedby={feedSearch?.describedBy} disabled={feedSearch?.disabled}
                onFocus={closeMobileOverlays} onChange={event => setMobileSearchQuery(event.target.value)} />
              {mobileSearchQuery && <button type="button" className="global-search-clear" disabled={feedSearch?.disabled} aria-label="Clear feed search" title="Clear search" onClick={() => { setMobileSearchQuery(''); feedSearch?.onSubmit(''); }}><ShellIcon name="close" size={14} /></button>}
            </form>}
          <NavLink to="/notifications" className="global-desktop-alerts" aria-label="Alerts" title="Alerts">
            <ShellIcon name="notifications" size={19} /><NavBadge count={notifBadge} />
          </NavLink>
          </div>
          <div className="mobile-command-menu">
            <button
              type="button"
              className={`mobile-app-header-action${mobileHeaderPopup === 'notifications' ? ' active' : ''}`}
              aria-label="Alerts"
              aria-expanded={mobileHeaderPopup === 'notifications'}
              aria-controls="mobile-alerts-popup"
              title="Alerts"
              onClick={() => toggleMobileHeaderPopup('notifications')}
            >
              <span style={{ position: 'relative', display: 'inline-flex' }}>
                <ShellIcon name="notifications" size={19} />
                <NavBadge count={notifBadge} />
              </span>
            </button>
            <button
              type="button"
              ref={mobileRightMenu?.triggerRef}
              className={`mobile-app-header-action${(mobileRightMenu ? mobileRightMenu.open : mobileMenuOpen) ? ' active' : ''}`}
              aria-label={mobileRightMenu ? 'Open ' + mobileRightMenu.label : 'Open menu'}
              aria-expanded={mobileRightMenu ? mobileRightMenu.open : mobileMenuOpen}
              aria-controls={mobileRightMenu?.controls || 'mobile-feed-drawer'}
              aria-haspopup="dialog"
              title={mobileRightMenu?.label || 'Menu'}
              onClick={() => {
                setMobileHeaderPopup(null);
                setMobileAccountOpen(false);
                if (mobileRightMenu) mobileRightMenu.onOpenChange(!mobileRightMenu.open);
                else setMobileMenuOpen(open => !open);
              }}
            >
              <ShellIcon name="menu" size={21} />
            </button>
          </div>
        </header>
      )}

      {profile && searchPopupOpen && <div className="global-search-backdrop" onClick={event => { if (event.target === event.currentTarget) setSearchPopupOpen(false); }}>
        <section className="global-search-dialog" ref={searchPopupRef} role="dialog" aria-modal="true" aria-labelledby="global-search-title">
          <div className="global-search-dialog-header">
            <h2 id="global-search-title">Search UFIconnect</h2>
            {feedSearch?.onSubmit && <button type="button" className="btn btn-primary btn-sm" onClick={applyPopupSearch}>{feedSearch.actionLabel || 'Update feed'}</button>}
            <button type="button" className="global-search-dialog-close" aria-label="Close search" onClick={() => setSearchPopupOpen(false)}><ShellIcon name="close" size={19} /></button>
          </div>
          <div className="global-search-dialog-body">
            <Suspense fallback={<div className="global-search-loading" role="status">Loading search…</div>}>
              <SearchPopupContent embedded initialTab={mobileSearchTarget} initialQuery={searchPopupSeed} onQueryChange={setSearchPopupQuery} />
            </Suspense>
          </div>
        </section>
      </div>}

      {profile && mobileHeaderPopup === 'notifications' && (
        <section id="mobile-alerts-popup" className="mobile-header-popup mobile-alerts-popup" role="dialog" aria-label="Alerts">
          <div className="mobile-header-popup-heading">
            <strong>Notifications</strong>
            <button type="button" className="mobile-header-popup-close" aria-label="Close alerts" onClick={() => setMobileHeaderPopup(null)}><ShellIcon name="close" size={18} /></button>
          </div>
          <NotificationInbox compact onNavigate={closeMobileOverlays} />
          <div className="mobile-header-popup-footer">
            <Link to="/notifications" className="btn btn-primary btn-sm" onClick={closeMobileOverlays}>View all</Link>
          </div>
        </section>
      )}

      {/* Keep the drawer outside the backdrop-filtered header so mobile browsers
          position it against the viewport rather than the sticky header. */}
      {profile && (
        <aside
          id="mobile-account-drawer"
          className={`mobile-feed-drawer mobile-account-drawer${mobileAccountOpen ? ' open' : ''}`}
          role="dialog"
          aria-modal="true"
          aria-label="Account and shop"
          aria-hidden={!mobileAccountOpen}
        >
          <div className="mobile-feed-drawer-header">
            <button type="button" className="mobile-feed-drawer-close" aria-label="Close account sidebar" onClick={() => setMobileAccountOpen(false)}>
              <ShellIcon name="close" size={19} />
            </button>
          </div>
          <div className="mobile-feed-drawer-content">
            <div className="mobile-account-drawer-links">
            <Link to="/search" className={`mobile-command-menu-item${isSearchRoute ? ' active' : ''}`} aria-current={isSearchRoute ? 'page' : undefined} aria-label="Search" title="Search" onClick={closeMobileOverlays}>
              <ShellIcon name="search" size={20} />Search
            </Link>
            <Link to="/people" className={"mobile-command-menu-item" + (location.pathname === "/people" ? " active" : "")} aria-current={location.pathname === '/people' ? 'page' : undefined} onClick={closeMobileOverlays}>
              <UsersRound size={20} aria-hidden="true" />People
            </Link>
            <Link to="/?feed=ufi&compose=1" className="mobile-command-menu-item" onClick={closeMobileOverlays}>
              <SquarePen size={20} aria-hidden="true" />
              Post
            </Link>
            <Link to="/jobs/new" className={`mobile-command-menu-item${location.pathname === '/jobs/new' ? ' active' : ''}`} aria-current={location.pathname === '/jobs/new' ? 'page' : undefined} onClick={closeMobileOverlays}>
              <ShellIcon name="opportunities" size={18} />
              Post a job
            </Link>
            {[
              { category: 'countries', icon: 'countries', label: 'Travel' },
              { category: 'restaurants', icon: 'restaurants', label: 'Restaurants' },
              { category: 'bars', icon: 'bars', label: 'Bars and clubs' },
            ].map(({ category, icon, label }) => <Link key={category}
              to={"/?feed=" + category + "&compose=1"}
              className="mobile-command-menu-item" onClick={closeMobileOverlays}>
              <ShellIcon name={icon} size={18} />Post to {label}
            </Link>)}
            <Link to="/groups/post" className={`mobile-command-menu-item${location.pathname === '/groups/post' ? ' active' : ''}`} aria-current={location.pathname === '/groups/post' ? 'page' : undefined} onClick={closeMobileOverlays}>
              <SquarePen size={20} aria-hidden="true" />
              Post to a group
            </Link>
            <Link to="/search?tab=groups&create=1" className={`mobile-command-menu-item${isCreateGroupRoute ? ' active' : ''}`} aria-current={isCreateGroupRoute ? 'page' : undefined} onClick={closeMobileOverlays}>
              <UsersRound size={20} aria-hidden="true" />
              Create a group
            </Link>
            <Link to="/command-center?tab=crosspost" className={`mobile-command-menu-item${isCrossPostRoute ? ' active' : ''}`} aria-current={isCrossPostRoute ? 'page' : undefined} onClick={closeMobileOverlays}>
              <ShellIcon name="crosspost" size={18} />
              Cross post
            </Link>
            <Link
              to="/?feed=ufi&channel=shop"
              className={`mobile-command-menu-item${isHomeFeedRoute && mobileFeedMode === 'ufi' && mobileFeedParams.get('channel') === 'shop' ? ' active' : ''}`}
              onClick={closeMobileOverlays}
            >
              <ShoppingBag size={20} aria-hidden="true" />
              Shop
            </Link>
            <SavedNavigation mobile expanded={savedExpanded} onToggle={toggleSavedNavigation} onNavigate={closeMobileOverlays} />
            </div>
            <div className="mobile-feed-drawer-bottom mobile-account-drawer-bottom">
              <NavLink to="/maps" className="mobile-command-menu-item mobile-maps-link" onClick={closeMobileOverlays}><MapIcon size={18} aria-hidden="true" />Map</NavLink>
              <NavLink to="/profile" className="mobile-command-menu-item mobile-account-profile" aria-label="Profile" onClick={closeMobileOverlays}>
                <span className="mobile-account-avatar" aria-hidden="true">
                  {profile.avatarUrl && failedAvatarUrl !== profile.avatarUrl
                    ? <img src={profile.avatarUrl} alt="" onError={() => setFailedAvatarUrl(profile.avatarUrl)} />
                    : initials(profile.name)}
                </span>
                <span className="mobile-account-profile-copy">
                  <strong>{profile.name}</strong>
                  <span>Profile</span>
                </span>
              </NavLink>
              <div className="mobile-account-actions">
                <NavLink to="/settings" className="mobile-command-menu-item" onClick={closeMobileOverlays}>
                  <ShellIcon name="settings" size={18} />
                  Settings
                </NavLink>
                <button type="button" className="mobile-command-menu-item mobile-command-menu-item--logout" onClick={handleLogout}>
                  <ShellIcon name="logout" size={18} />
                  Log out
                </button>
              </div>
            </div>
          </div>
        </aside>
      )}
      {profile && !mobileRightMenu && (
        <aside
          id="mobile-feed-drawer"
          className={`mobile-feed-drawer${mobileMenuOpen ? ' open' : ''}`}
          role="dialog"
          aria-modal="true"
          aria-label={isJobsRoute ? 'Jobs tools' : 'Feeds and account tools'}
          aria-hidden={!mobileMenuOpen}
        >
          <div className="mobile-feed-drawer-header">
            <button type="button" className="mobile-feed-drawer-close" aria-label="Close feed sidebar" onClick={() => setMobileMenuOpen(false)}>
              <ShellIcon name="close" size={19} />
            </button>
          </div>
          <div className={`mobile-feed-drawer-content${isJobsRoute ? ' mobile-feed-drawer-content--jobs' : ''}`}>
            {isJobsRoute ? (
              <>
                <div className="mobile-feed-drawer-options">
                <JobsSidebarControls onNavigate={() => setMobileMenuOpen(false)} />
                <div className="mobile-jobs-role-links">
                  <NavLink to="/settings?tab=preferences" className="mobile-command-menu-item" onClick={() => setMobileMenuOpen(false)}>
                    <ShellIcon name="profile" size={18} />
                    Roles
                  </NavLink>
                </div>
                </div>
                <div className="mobile-feed-drawer-bottom mobile-jobs-drawer-bottom">
                  <MobileMemberShortcuts onNavigate={closeMobileOverlays} />
                  <HomeFeedTools showSources={false} />
                  <NavLink to="/resume-builder" className="mobile-command-menu-item mobile-command-menu-item--command" onClick={() => setMobileMenuOpen(false)}>
                    <ShellIcon name="files" size={18} />
                    Resume Builder
                  </NavLink>
                </div>
              </>
            ) : (
              <>
                <nav key={String(mobileMenuOpen)} className="mobile-feed-drawer-feeds" aria-label="Feeds">
              <button type="button" className={`mobile-command-menu-item${isHomeFeedRoute && mobileFeedMode === 'feed' ? ' active' : ''}`} aria-pressed={isHomeFeedRoute && mobileFeedMode === 'feed'} onClick={() => selectMobileFeed('feed')}>
                <ShellIcon name="posts" size={18} />
                UFI
              </button>
              <button type="button" className={`mobile-command-menu-item${isHomeFeedRoute && mobileFeedMode === 'following' ? ' active' : ''}`} aria-pressed={isHomeFeedRoute && mobileFeedMode === 'following'} onClick={() => selectMobileFeed('following')}>
                <ShellIcon name="following" size={18} />
                Following
              </button>
              <button type="button" className={`mobile-command-menu-item${isHomeFeedRoute && mobileFeedMode === 'groups' && mobileGroupScope === 'joined' ? ' active' : ''}`} aria-pressed={isHomeFeedRoute && mobileFeedMode === 'groups' && mobileGroupScope === 'joined'} onClick={() => selectMobileFeed('groups')}>
                <ShellIcon name="groups" size={18} />
                Your groups
              </button>
              <button type="button" className={`mobile-command-menu-item${isHomeFeedRoute && mobileFeedMode === 'countries' ? ' active' : ''}`} aria-pressed={isHomeFeedRoute && mobileFeedMode === 'countries'} onClick={() => selectMobileFeed('countries')}>
                <ShellIcon name="countries" size={18} />
                Travel
              </button>
              <button type="button" className={`mobile-command-menu-item${isHomeFeedRoute && mobileFeedMode === 'restaurants' ? ' active' : ''}`} aria-pressed={isHomeFeedRoute && mobileFeedMode === 'restaurants'} onClick={() => selectMobileFeed('restaurants')}>
                <ShellIcon name="restaurants" size={18} />
                Restaurants
              </button>
              <button type="button" className={`mobile-command-menu-item${isHomeFeedRoute && mobileFeedMode === 'bars' ? ' active' : ''}`} aria-pressed={isHomeFeedRoute && mobileFeedMode === 'bars'} onClick={() => selectMobileFeed('bars')}>
                <ShellIcon name="bars" size={18} />
                Bars and clubs
              </button>
              <NavLink to="/music" className="mobile-command-menu-item" onClick={() => setMobileMenuOpen(false)}>
                <Music size={18} aria-hidden="true" />Music
              </NavLink>
              <NavLink to="/vault" className="mobile-command-menu-item" onClick={() => setMobileMenuOpen(false)}>
                <ShieldCheck size={18} aria-hidden="true" />Your Vault
              </NavLink>
                </nav>
                <div className="mobile-feed-drawer-bottom">
              <MobileMemberShortcuts onNavigate={closeMobileOverlays} />
              <HomeFeedTools
                showSources
                sourceIds={mobileSourceIds}
                favoriteMode={mobileFeedMode === 'following' ? 'following' : 'feed'}
              />
              <NavLink to="/command-center" className="mobile-command-menu-item mobile-command-menu-item--command" onClick={() => setMobileMenuOpen(false)}>
                <ShellIcon name="command" size={18} />
                Command Center
              </NavLink>
                </div>
              </>
            )}
          </div>
        </aside>
      )}

      {/* ── Main content ── */}
      <main className={`main${wide ? ' main-wide' : ''}`}>
        {children}
      </main>

      {profile && (mobileMenuOpen || mobileAccountOpen || mobileHeaderPopup) && (
        <button
          type="button"
          className="mobile-command-menu-scrim"
          aria-label="Close open menu"
          onClick={closeMobileOverlays}
        />
      )}
      {/* ── Mobile bottom tab bar ── */}
      {!mediaPage && <nav className="bottom-nav">
        {MOBILE_BOTTOM_NAV.map(({ to, feed, icon, label, shortLabel }) => (
          <NavLink
            key={to}
            to={to}
            end={icon === 'home'}
            onClick={icon === 'home'
              ? handleAllFeedHomeClick
              : feed
                ? (event) => { event.preventDefault(); selectMobileFeed(feed); }
                : undefined}
            className={({ isActive }) => {
              const active = icon === 'home'
                ? isHomeFeedRoute && mobileFeedMode === 'ufi'
                : feed
                  ? isHomeFeedRoute && mobileFeedMode === feed
                  : isActive;
              return `bottom-nav-item${active ? ' active' : ''}`;
            }}
          >
            <span className="nav-icon" style={{ position: 'relative' }}>
              <ShellIcon name={icon} size={19} />
              {to === '/notifications' && <NavBadge count={notifBadge} />}
            </span>
            {shortLabel || label}
          </NavLink>
        ))}
      </nav>}
      </div>
    </div>
    </MessagesNavigationContext.Provider>
  );
}
