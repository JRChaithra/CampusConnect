import React, { useEffect, useState } from 'react';
import { Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { selectCurrentUser, selectIsAuthenticated, logout } from '../redux/slices/authSlice';
import { selectUnreadCount, setUnreadCount } from '../redux/slices/notificationSlice';
import { selectCategories, setCategories, setActiveCategory } from '../redux/slices/postSlice';
import wsService from '../services/websocket';
import api from '../services/api';
import { renderRoleBadge } from '../components/CommentTree';
import { 
  Compass, Search, Bell, Moon, Sun, LogOut, LogIn, UserPlus, 
  Menu, X, BookOpen, Layers, PlusSquare, Bookmark, ShieldAlert, Laptop,
  Binary, GitFork, Cloud, Database, Cpu, Globe, Smartphone, Shield,
  Brain, Network, Share2, Code2, BarChart3, Gamepad2, HardDrive,
  CheckSquare, Coins, Palette, MessageCircle, AlertCircle, Users
} from 'lucide-react';

const CATEGORY_ICONS = {
  'algorithms-ds': Binary,
  'system-design': GitFork,
  'software-architecture': Layers,
  'cloud-computing': Cloud,
  'database-design': Database,
  'devops': Cpu,
  'web-development': Globe,
  'mobile-dev': Smartphone,
  'cybersecurity': Shield,
  'ai-ml': Brain,
  'operating-systems': Laptop,
  'computer-networks': Network,
  'distributed-systems': Share2,
  'programming-languages': Code2,
  'data-science': BarChart3,
  'game-dev': Gamepad2,
  'embedded-iot': HardDrive,
  'software-testing': CheckSquare,
  'blockchain-web3': Coins,
  'ui-ux': Palette,
  'general': MessageCircle
};

export const MainLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'dark');
  const [searchQuery, setSearchQuery] = useState('');

  const user = useSelector(selectCurrentUser);
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const unreadCount = useSelector(selectUnreadCount);
  const categories = useSelector(selectCategories);

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  // 1. Theme Configuration
  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  // 2. Load Categories globally on layout mount
  useEffect(() => {
    const loadCategories = async () => {
      try {
        const res = await api.get('/categories');
        dispatch(setCategories(res.data));
      } catch (e) {
        console.error('Error fetching categories:', e);
      }
    };
    loadCategories();
  }, [dispatch]);

  // 3. WebSocket Connection binding based on user authorization lifecycle
  useEffect(() => {
    if (isAuthenticated && user?.id) {
      // Connect client to gateway WS Broker using user UUID
      wsService.connect(user.id);
      
      // Fetch initial unread count
      const fetchUnreadCount = async () => {
        try {
          const res = await api.get('/notifications/unread-count');
          dispatch(setUnreadCount(res.data.unreadCount));
        } catch (e) {
          console.error('Failed to load notifications unread count:', e);
        }
      };
      fetchUnreadCount();
    } else {
      wsService.disconnect();
    }

    return () => {
      wsService.disconnect();
    };
  }, [isAuthenticated, user, dispatch]);

  const handleLogout = () => {
    dispatch(logout());
    navigate('/');
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    navigate(`/search?q=${encodeURIComponent(searchQuery)}`);
  };

  const handleCategorySelect = (categorySlug) => {
    dispatch(setActiveCategory(categorySlug));
    setSidebarOpen(false);
    navigate(categorySlug ? `/?category=${categorySlug}` : '/');
  };

  return (
    <div className="min-h-screen flex bg-background text-foreground transition-colors duration-300">
      
      {/* ==================================================== */}
      {/* 1. SIDEBAR (RESPONSIVE GLASS PANEL)                  */}
      {/* ==================================================== */}
      <aside className={`fixed top-4 left-4 bottom-4 z-50 w-64 glass rounded-3xl border border-border/60 transform lg:translate-x-0 transition-transform duration-300 ease-out flex flex-col justify-between shadow-xl shadow-primary/[0.02] ${
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      }`}>
        <div className="flex flex-col flex-1 overflow-y-auto px-4 py-6">
          
          {/* Logo Section */}
          <div className="flex items-center justify-between mb-8 pl-2">
            <Link to="/" className="flex items-center space-x-2.5" onClick={() => handleCategorySelect(null)}>
              <div className="w-9 h-9 rounded-xl bg-primary text-white flex items-center justify-center font-bold text-lg shadow-lg shadow-primary/20">
                CC
              </div>
              <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-primary to-cyan-400 bg-clip-text text-transparent">
                CampusConnect
              </span>
            </Link>
            <button className="lg:hidden text-foreground p-1" onClick={() => setSidebarOpen(false)}>
              <X size={20} />
            </button>
          </div>

          {/* Navigation Links */}
          <div className="space-y-1.5 mb-8">
            <div className="text-[10px] uppercase font-bold tracking-wider text-neutral-400 mb-2 pl-2">
              Feed Options
            </div>
            <button 
              onClick={() => handleCategorySelect(null)}
              className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all border border-transparent ${
                location.pathname === '/' && !location.search
                  ? 'bg-primary/10 border-l-4 border-primary text-primary font-bold shadow-sm shadow-primary/5 dark:shadow-primary/15'
                  : 'text-neutral-600 hover:text-neutral-900 hover:bg-white/40 dark:text-neutral-400 dark:hover:text-neutral-100 dark:hover:bg-neutral-900/40'
              }`}
            >
              <Compass size={18} />
              <span>All Discussions</span>
            </button>
            <button 
              onClick={() => navigate('/search')}
              className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all border border-transparent ${
                location.pathname === '/search'
                  ? 'bg-primary/10 border-l-4 border-primary text-primary font-bold shadow-sm shadow-primary/5 dark:shadow-primary/15'
                  : 'text-neutral-600 hover:text-neutral-900 hover:bg-white/40 dark:text-neutral-400 dark:hover:text-neutral-100 dark:hover:bg-neutral-900/40'
              }`}
            >
              <Search size={18} />
              <span>Semantic Search</span>
            </button>
            <button 
              onClick={() => navigate('/users')}
              className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all border border-transparent ${
                location.pathname === '/users'
                  ? 'bg-primary/10 border-l-4 border-primary text-primary font-bold shadow-sm shadow-primary/5 dark:shadow-primary/15'
                  : 'text-neutral-600 hover:text-neutral-900 hover:bg-white/40 dark:text-neutral-400 dark:hover:text-neutral-100 dark:hover:bg-neutral-900/40'
              }`}
            >
              <Users size={18} />
              <span>Campus Directory</span>
            </button>
            {isAuthenticated && (
              <>
                <button 
                  onClick={() => navigate('/discussions/create')}
                  className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all border border-transparent ${
                    location.pathname === '/discussions/create'
                      ? 'bg-primary/10 border-l-4 border-primary text-primary font-bold shadow-sm shadow-primary/5 dark:shadow-primary/15'
                      : 'text-neutral-600 hover:text-neutral-900 hover:bg-white/40 dark:text-neutral-400 dark:hover:text-neutral-100 dark:hover:bg-neutral-900/40'
                  }`}
                >
                  <PlusSquare size={18} />
                  <span>Create Discussion</span>
                </button>
                <button 
                  onClick={() => navigate('/saved')}
                  className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all border border-transparent ${
                    location.pathname === '/saved'
                      ? 'bg-primary/10 border-l-4 border-primary text-primary font-bold shadow-sm shadow-primary/5 dark:shadow-primary/15'
                      : 'text-neutral-600 hover:text-neutral-900 hover:bg-white/40 dark:text-neutral-400 dark:hover:text-neutral-100 dark:hover:bg-neutral-900/40'
                  }`}
                >
                  <Bookmark size={18} />
                  <span>Bookmarked Posts</span>
                </button>
              </>
            )}
          </div>

          {/* Categories Sections */}
          <div className="flex flex-col flex-1 min-h-0 mt-6">
            <div className="text-[10px] uppercase font-bold tracking-wider text-neutral-400 mb-2.5 pl-2 flex items-center justify-between">
              <span>Categories</span>
              <Layers size={11} className="text-neutral-400" />
            </div>
            <div className="space-y-1 overflow-y-auto pr-1 flex-1 scrollbar-thin max-h-[300px] lg:max-h-none">
              {categories.map((cat) => {
                const isActive = new URLSearchParams(location.search).get('category') === cat.slug;
                const IconComponent = CATEGORY_ICONS[cat.slug] || MessageCircle;
                return (
                  <button
                    key={cat.id}
                    onClick={() => handleCategorySelect(cat.slug)}
                    className={`w-full flex items-center space-x-2.5 px-3 py-2 rounded-xl text-left transition-all border border-transparent group ${
                      isActive
                        ? 'bg-primary/10 border-l-4 border-primary text-primary font-bold shadow-sm shadow-primary/5'
                        : 'text-neutral-600 hover:text-neutral-950 dark:text-neutral-400 dark:hover:text-neutral-100 hover:bg-neutral-100/50 dark:hover:bg-neutral-900/50 hover:border-border/30'
                    }`}
                  >
                    <div className={`p-1.5 rounded-lg transition-colors ${
                      isActive 
                        ? 'bg-primary text-white shadow-sm' 
                        : 'bg-neutral-100 dark:bg-neutral-900 text-neutral-400 group-hover:text-primary group-hover:bg-white dark:group-hover:bg-neutral-800'
                    }`}>
                      <IconComponent size={13} />
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="text-xs font-semibold truncate leading-tight">{cat.name}</span>
                      <span className="text-[9px] text-neutral-400 dark:text-neutral-500 font-normal line-clamp-1 mt-0.5 leading-none">{cat.description}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* User Card Area at Bottom of Sidebar */}
        <div className="p-4 border-t border-border/60 bg-neutral-50/40 dark:bg-neutral-900/10 rounded-b-3xl">
          {isAuthenticated && user ? (
            <div className="flex flex-col space-y-3">
              <div className="flex items-center space-x-3 pl-1">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-primary to-cyan-500 text-white flex items-center justify-center font-bold text-sm shadow-md shadow-primary/25 uppercase">
                  {(user.username || user.email || '?')[0].toUpperCase()}
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-sm font-bold text-foreground truncate">{user.username || user.email || 'User'}</span>
                  <div className="mt-0.5">
                    {renderRoleBadge(user.roles)}
                  </div>
                </div>
              </div>
              
              {/* Workspace Dashboard Access */}
              <button
                onClick={() => navigate('/admin')}
                className="w-full flex items-center justify-center space-x-1.5 px-3 py-2 bg-primary/10 text-primary hover:bg-primary/20 dark:text-primary dark:hover:bg-primary/25 text-xs font-bold rounded-xl transition-all"
              >
                <ShieldAlert size={14} />
                <span>Workspace Dashboard</span>
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <button 
                onClick={() => navigate('/login')}
                className="w-full flex items-center justify-center space-x-2 px-4 py-2.5 bg-primary text-white text-xs font-semibold rounded-xl hover:bg-primary-hover shadow-sm transition-all"
              >
                <LogIn size={14} />
                <span>Log In</span>
              </button>
              <button 
                onClick={() => navigate('/login?mode=register')}
                className="w-full flex items-center justify-center space-x-2 px-4 py-2.5 bg-neutral-200 dark:bg-neutral-800 text-foreground text-xs font-semibold rounded-xl hover:bg-neutral-300 dark:hover:bg-neutral-750 transition-all"
              >
                <UserPlus size={14} />
                <span>Create Account</span>
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* ==================================================== */}
      {/* 2. MAIN HEADER & APPS CONTAINER                      */}
      {/* ==================================================== */}
      <div className="flex-1 lg:pl-72 flex flex-col min-h-screen">
        
        {/* Header (Top Glass Nav) */}
        <header className="sticky top-4 z-40 h-16 glass border border-border/60 mx-4 mt-4 rounded-2xl px-6 flex items-center justify-between shadow-sm">
          
          <div className="flex items-center space-x-4">
            <button className="lg:hidden text-foreground p-1" onClick={() => setSidebarOpen(true)}>
              <Menu size={20} />
            </button>
            
            {/* Header Search Field */}
            <form onSubmit={handleSearchSubmit} className="hidden sm:flex items-center space-x-2 bg-neutral-100 dark:bg-neutral-900 border border-border px-3 py-1.5 rounded-xl w-64 md:w-80 transition-all focus-within:ring-2 focus-within:ring-primary/20">
              <Search size={16} className="text-neutral-400" />
              <input
                type="text"
                placeholder="Search discussions: e.g., database indexing..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-transparent border-0 text-sm outline-none w-full text-foreground placeholder-neutral-400"
              />
            </form>
          </div>

          {/* Action Row */}
          <div className="flex items-center space-x-4">
            
            {/* Global Theme Toggle */}
            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="p-2 rounded-xl border border-border bg-white dark:bg-card hover:bg-neutral-50 dark:hover:bg-neutral-900 text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-100 transition-colors shadow-sm"
              title={theme === 'dark' ? 'Toggle light mode' : 'Toggle dark mode'}
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            {/* Notification Bell Badge */}
            {isAuthenticated && (
              <Link
                to="/notifications"
                className="p-2 rounded-xl border border-border bg-white dark:bg-card hover:bg-neutral-50 dark:hover:bg-neutral-900 text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-100 transition-colors shadow-sm relative"
                title="Notifications"
              >
                <Bell size={16} />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 bg-red-500 text-white rounded-full flex items-center justify-center font-bold text-[9px] shadow-sm shadow-red-500/20 animate-bounce">
                    {unreadCount}
                  </span>
                )}
              </Link>
            )}

            {/* User Profile Button */}
            {isAuthenticated && user && (
              <div className="flex items-center space-x-2">
                <Link to={`/profile/${user.id}`} className="hidden md:block text-xs font-bold text-neutral-700 dark:text-neutral-300 hover:text-primary transition-colors">
                  {user.username}
                </Link>
                <button
                  onClick={handleLogout}
                  className="p-2 rounded-xl border border-border bg-white dark:bg-card text-neutral-500 hover:text-red-500 dark:hover:bg-neutral-900 transition-colors shadow-sm"
                  title="Sign Out"
                >
                  <LogOut size={16} />
                </button>
              </div>
            )}
          </div>
        </header>

        {/* ==================================================== */}
        {/* 3. MAIN WORKSPACE CONTENT ROUTER                   */}
        {/* ==================================================== */}
        <main className="flex-1 px-4 py-6 max-w-7xl w-full animate-slide-up">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default MainLayout;
