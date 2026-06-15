import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { selectCategories, setCategories } from '../redux/slices/postSlice';
import { selectCurrentUser } from '../redux/slices/authSlice';
import api from '../services/api';
import { 
  ShieldAlert, Layers, AlertTriangle, ShieldCheck, 
  Trash2, PlusCircle, Check, X, Shield, FileText, Info, Users,
  User, Bookmark, Heart, Activity, Clock
} from 'lucide-react';

export const AdminDashboard = () => {
  const dispatch = useDispatch();
  const categories = useSelector(selectCategories);
  const currentUser = useSelector(selectCurrentUser);

  const isAdmin = currentUser?.roles?.includes('ROLE_ADMIN');
  const isModerator = currentUser?.roles?.some(r => ['ROLE_ADMIN', 'ROLE_CREATOR', 'ROLE_MODERATOR'].includes(r));
  const isUser = !isAdmin && !isModerator;

  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');

  const [activeTab, setActiveTab] = useState(
    tabParam && ['hub', 'categories', 'reports', 'audit', 'users', 'moderators', 'matrix'].includes(tabParam) 
      ? tabParam 
      : 'hub'
  );

  useEffect(() => {
    if (tabParam && ['hub', 'categories', 'reports', 'audit', 'users', 'moderators', 'matrix'].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [tabParam]);

  // Workspace Hub stats
  const [hubStats, setHubStats] = useState({ discussions: 0, liked: 0, saved: 0 });
  const [hubRecentPosts, setHubRecentPosts] = useState([]);
  const [hubLoading, setHubLoading] = useState(false);

  // Category creation fields
  const [newCatName, setNewCatName] = useState('');
  const [newCatSlug, setNewCatSlug] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [catError, setCatError] = useState('');
  const [catSuccess, setCatSuccess] = useState('');

  // Reported items fields
  const [reports, setReports] = useState([]);
  const [reportsLoading, setReportsLoading] = useState(false);

  // Audit trail logs fields
  const [auditLogs, setAuditLogs] = useState([]);
  const [auditLoading, setAuditLoading] = useState(false);

  // Members Registry fields
  const [registryUsers, setRegistryUsers] = useState([]);
  const [registryCreators, setRegistryCreators] = useState([]);
  const [registryLoading, setRegistryLoading] = useState(false);

  useEffect(() => {
    if (activeTab === 'reports') {
      loadPendingReports();
    } else if (activeTab === 'audit') {
      loadAuditLogs();
    } else if (activeTab === 'users' || activeTab === 'moderators') {
      loadMembersRegistry();
    } else if (activeTab === 'hub') {
      loadHubData();
    }
  }, [activeTab]);

  const loadHubData = async () => {
    if (!currentUser?.id) return;
    setHubLoading(true);
    try {
      const postsRes = await api.get(`/discussions/user/${currentUser.id}`, { params: { page: 0, size: 3 } });
      const likedRes = await api.get(`/discussions/user/${currentUser.id}/liked`, { params: { page: 0, size: 1 } });
      const savedRes = await api.get(`/discussions/user/${currentUser.id}/saved`, { params: { page: 0, size: 1 } });

      setHubStats({
        discussions: postsRes.data.totalElements || 0,
        liked: likedRes.data.totalElements || 0,
        saved: savedRes.data.totalElements || 0
      });
      setHubRecentPosts(postsRes.data.content || []);
    } catch (err) {
      console.error('Failed to load user workspace statistics:', err);
    } finally {
      setHubLoading(false);
    }
  };

  // ==========================================
  // CATEGORIES CRUDS
  // ==========================================

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    setCatError('');
    setCatSuccess('');

    if (!newCatName.trim() || !newCatSlug.trim() || !newCatDesc.trim()) {
      setCatError('Please fill out all fields.');
      return;
    }

    try {
      const res = await api.post('/categories', {
        name: newCatName,
        slug: newCatSlug,
        description: newCatDesc
      });
      
      // Update global category array in Redux store
      dispatch(setCategories([...categories, res.data]));
      
      // Clear fields
      setNewCatName('');
      setNewCatSlug('');
      setNewCatDesc('');
      setCatSuccess('Category created successfully!');
    } catch (err) {
      console.error(err);
      setCatError(err.response?.data?.message || 'Failed to create category.');
    }
  };

  const handleDeleteCategory = async (catId) => {
    if (window.confirm('Are you sure you want to delete this category? All posts inside it may become detached or unreachable.')) {
      try {
        await api.delete(`/categories/${catId}`);
        const filtered = categories.filter(c => c.id !== catId);
        dispatch(setCategories(filtered));
      } catch (err) {
        console.error(err);
        alert(err.response?.data?.message || 'Failed to delete category.');
      }
    }
  };

  // ==========================================
  // REPORTS MODERATION
  // ==========================================

  const loadPendingReports = async () => {
    setReportsLoading(true);
    try {
      const res = await api.get('/moderation/reports', {
        params: { page: 0, size: 50 }
      });
      setReports(res.data.content);
    } catch (err) {
      console.error('Failed to load pending flags:', err);
    } finally {
      setReportsLoading(false);
    }
  };

  const handleResolveReport = async (reportId, status, postId = null) => {
    try {
      // 1. Resolve flag
      await api.put(`/moderation/reports/${reportId}`, null, {
        params: { status }
      });
      
      // 2. If action is RESOLVED (Approve violation) and we have a postId, delete post directly
      if (status === 'RESOLVED' && postId) {
        await api.delete(`/discussions/${postId}`);
      }

      // Remove from visual list
      setReports(reports.filter(r => r.id !== reportId));
    } catch (err) {
      console.error('Failed to moderate reported content:', err);
      alert('Failed to resolve flag.');
    }
  };

  // ==========================================
  // AUDIT LOGS
  // ==========================================

  const loadAuditLogs = async () => {
    setAuditLoading(true);
    try {
      const res = await api.get('/moderation/logs', {
        params: { page: 0, size: 50 }
      });
      setAuditLogs(res.data.content);
    } catch (err) {
      console.error('Failed to load audit logs:', err);
    } finally {
      setAuditLoading(false);
    }
  };

  const loadMembersRegistry = async () => {
    setRegistryLoading(true);
    try {
      const usersRes = await api.get('/moderation/users');
      setRegistryUsers(usersRes.data);
      const creatorsRes = await api.get('/moderation/creators');
      setRegistryCreators(creatorsRes.data);
    } catch (err) {
      console.error('Failed to load members registry:', err);
    } finally {
      setRegistryLoading(false);
    }
  };



  return (
    <div className="space-y-8 select-text">
      
      {/* Introduction Header */}
      <div>
        <h1 className="text-2xl md:text-3xl font-extrabold text-foreground tracking-tight flex items-center space-x-2 Outfit">
          <Shield className="text-amber-500" size={24} />
          <span>Workspace Dashboard</span>
        </h1>
        <p className="text-xs md:text-sm text-neutral-400 mt-2">
          Personal developer dashboard and administrative controls for thread taxonomy, content flags, and registry actions.
        </p>
      </div>

      {/* Control Tabs bar */}
      <div className="flex border-b border-border space-x-4 overflow-x-auto scrollbar-none pb-1">
        <button
          onClick={() => setActiveTab('hub')}
          className={`pb-3 text-xs font-bold uppercase tracking-wider transition-all flex items-center space-x-1.5 border-b-2 whitespace-nowrap ${
            activeTab === 'hub'
              ? 'border-primary text-primary'
              : 'border-transparent text-neutral-400 hover:text-foreground'
          }`}
        >
          <Activity size={14} />
          <span>Workspace Hub</span>
        </button>

        {isModerator && (
          <button
            onClick={() => setActiveTab('categories')}
            className={`pb-3 text-xs font-bold uppercase tracking-wider transition-all flex items-center space-x-1.5 border-b-2 whitespace-nowrap ${
              activeTab === 'categories'
                ? 'border-primary text-primary'
                : 'border-transparent text-neutral-400 hover:text-foreground'
            }`}
          >
            <Layers size={14} />
            <span>Taxonomy CRUD</span>
          </button>
        )}
        
        {isModerator && (
          <button
            onClick={() => setActiveTab('reports')}
            className={`pb-3 text-xs font-bold uppercase tracking-wider transition-all flex items-center space-x-1.5 border-b-2 whitespace-nowrap ${
              activeTab === 'reports'
                ? 'border-primary text-primary'
                : 'border-transparent text-neutral-400 hover:text-foreground'
            }`}
          >
            <AlertTriangle size={14} />
            <span>Pending Flags ({reports.length})</span>
          </button>
        )}

        {isAdmin && (
          <button
            onClick={() => setActiveTab('audit')}
            className={`pb-3 text-xs font-bold uppercase tracking-wider transition-all flex items-center space-x-1.5 border-b-2 whitespace-nowrap ${
              activeTab === 'audit'
                ? 'border-primary text-primary'
                : 'border-transparent text-neutral-400 hover:text-foreground'
            }`}
          >
            <FileText size={14} />
            <span>Audit Trails</span>
          </button>
        )}

        {isAdmin && (
          <button
            onClick={() => setActiveTab('users')}
            className={`pb-3 text-xs font-bold uppercase tracking-wider transition-all flex items-center space-x-1.5 border-b-2 whitespace-nowrap ${
              activeTab === 'users'
                ? 'border-primary text-primary'
                : 'border-transparent text-neutral-400 hover:text-foreground'
            }`}
          >
            <Users size={14} />
            <span>All Users</span>
          </button>
        )}

        {isAdmin && (
          <button
            onClick={() => setActiveTab('moderators')}
            className={`pb-3 text-xs font-bold uppercase tracking-wider transition-all flex items-center space-x-1.5 border-b-2 whitespace-nowrap ${
              activeTab === 'moderators'
                ? 'border-primary text-primary'
                : 'border-transparent text-neutral-400 hover:text-foreground'
            }`}
          >
            <ShieldCheck size={14} />
            <span>All Moderators</span>
          </button>
        )}

        <button
          onClick={() => setActiveTab('matrix')}
          className={`pb-3 text-xs font-bold uppercase tracking-wider transition-all flex items-center space-x-1.5 border-b-2 whitespace-nowrap ${
            activeTab === 'matrix'
              ? 'border-primary text-primary'
              : 'border-transparent text-neutral-400 hover:text-foreground'
          }`}
        >
          <ShieldCheck size={14} />
          <span>Role Privileges Matrix</span>
        </button>
      </div>

      {/* ==========================================
          0. MY WORKSPACE HUB PANEL
          ========================================== */}
      {activeTab === 'hub' && (
        <div className="space-y-8 animate-slide-up">
          
          {/* Welcome Banner Card */}
          <div className="p-6 md:p-8 rounded-3xl bg-gradient-to-tr from-primary/10 via-cyan-600/5 to-transparent border border-primary/20 dark:border-primary/10 shadow-sm relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 blur-3xl pointer-events-none rounded-full" />
            <div className="flex items-center space-x-2 text-primary mb-2">
              <Activity size={16} />
              <span className="text-[10px] font-bold uppercase tracking-wider">Workspace Hub</span>
            </div>
            <h2 className="text-xl md:text-2xl font-extrabold Outfit tracking-tight mb-2">
              Welcome to Your Dashboard, @{currentUser?.username || 'Collaborator'}
            </h2>
            <p className="text-xs md:text-sm text-neutral-500 dark:text-neutral-400 max-w-xl leading-relaxed">
              {isAdmin 
                ? 'Root Administrative Console. Monitor system taxonomy logs, manage user registration nodes, and review database content flags.'
                : isModerator 
                  ? 'Moderator Work Desk. Organize discussions categories, inspect user-flagged solutions, and pin critical insights.'
                  : 'Developer Workspace Hub. Track your campus contributions, draft new discussion topics, and access your saved bookmarks.'}
            </p>
          </div>

          {/* Quick Metrics Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            
            {/* Metric 1: My Discussions */}
            <div className="p-5 rounded-2xl border border-border bg-white dark:bg-card/25 shadow-sm flex items-center space-x-4">
              <div className="p-3.5 rounded-xl bg-primary/5 text-primary">
                <FileText size={20} />
              </div>
              <div>
                <h3 className="text-xs text-neutral-400 font-semibold uppercase tracking-wider">My Discussions</h3>
                <p className="text-2xl font-extrabold text-foreground mt-0.5">
                  {hubLoading ? '...' : hubStats.discussions}
                </p>
              </div>
            </div>

            {/* Metric 2: Liked Discussions */}
            <div className="p-5 rounded-2xl border border-border bg-white dark:bg-card/25 shadow-sm flex items-center space-x-4">
              <div className="p-3.5 rounded-xl bg-red-500/5 text-red-500">
                <Heart size={20} />
              </div>
              <div>
                <h3 className="text-xs text-neutral-400 font-semibold uppercase tracking-wider">Appreciations</h3>
                <p className="text-2xl font-extrabold text-foreground mt-0.5">
                  {hubLoading ? '...' : hubStats.liked} Likes
                </p>
              </div>
            </div>

            {/* Metric 3: Bookmarks */}
            <div className="p-5 rounded-2xl border border-border bg-white dark:bg-card/25 shadow-sm flex items-center space-x-4">
              <div className="p-3.5 rounded-xl bg-blue-500/5 text-blue-500">
                <Bookmark size={20} />
              </div>
              <div>
                <h3 className="text-xs text-neutral-400 font-semibold uppercase tracking-wider">Bookmarks</h3>
                <p className="text-2xl font-extrabold text-foreground mt-0.5">
                  {hubLoading ? '...' : hubStats.saved} Saved
                </p>
              </div>
            </div>

          </div>

          {/* Recent Contributions & Action Shortcuts */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-slide-up">
            
            {/* Left: Recent Posts */}
            <div className="lg:col-span-8 space-y-4">
              <h3 className="text-sm font-bold text-foreground pl-1 flex items-center space-x-1.5">
                <Clock size={16} className="text-neutral-400" />
                <span>Your Recent Contributions</span>
              </h3>

              {hubLoading ? (
                <div className="p-8 text-center text-xs text-neutral-400">Loading your latest discussions...</div>
              ) : hubRecentPosts.length === 0 ? (
                <div className="p-8 text-center rounded-2xl bg-neutral-50/50 dark:bg-card/10 border border-dashed border-border text-xs text-neutral-400">
                  You haven't posted any discussion threads yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {hubRecentPosts.map((post) => (
                    <Link
                      key={post.id}
                      to={`/discussions/${post.id}`}
                      className="block p-4 rounded-xl border border-border/80 bg-white/50 dark:bg-card/10 hover:bg-neutral-50 dark:hover:bg-neutral-900/40 hover:border-primary/20 transition-all shadow-sm"
                    >
                      <div className="flex items-center justify-between text-[10px] text-neutral-400 mb-1.5">
                        <span>{new Date(post.createdAt).toLocaleDateString()}</span>
                        <span className="px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-900 font-bold uppercase">{post.categoryName}</span>
                      </div>
                      <h4 className="text-xs md:text-sm font-bold text-foreground hover:text-primary transition-colors truncate">
                        {post.title}
                      </h4>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Right: Quick Shortcuts */}
            <div className="lg:col-span-4 space-y-4">
              <h3 className="text-sm font-bold text-foreground pl-1 flex items-center space-x-1.5">
                <PlusCircle size={16} className="text-neutral-400" />
                <span>Quick Shortcuts</span>
              </h3>

              <div className="p-5 rounded-2xl border border-border bg-white dark:bg-card/25 shadow-sm space-y-3">
                <Link
                  to="/discussions/create"
                  className="w-full py-2 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl shadow-sm transition-all text-center block"
                >
                  Create Discussion
                </Link>

                <Link
                  to={`/profile/${currentUser?.id}`}
                  className="w-full py-2 bg-neutral-100 dark:bg-neutral-900 hover:bg-neutral-200 dark:hover:bg-neutral-800 text-foreground text-xs font-bold rounded-xl transition-all text-center block border border-border"
                >
                  View My Public Profile
                </Link>

                {isAdmin && (
                  <>
                    <button
                      onClick={() => setActiveTab('users')}
                      className="w-full py-2 bg-amber-500/10 text-amber-600 hover:bg-amber-500/20 dark:text-amber-400 dark:hover:bg-amber-500/25 text-xs font-bold rounded-xl transition-all block text-center"
                    >
                      View All Users
                    </button>
                    <button
                      onClick={() => setActiveTab('moderators')}
                      className="w-full py-2 bg-neutral-100 dark:bg-neutral-900 hover:bg-neutral-200 dark:hover:bg-neutral-800 text-foreground text-xs font-bold rounded-xl transition-all block text-center border border-border"
                    >
                      View All Moderators
                    </button>
                  </>
                )}

                {isModerator && (
                  <button
                    onClick={() => setActiveTab('reports')}
                    className="w-full py-2 bg-red-500/10 text-red-500 hover:bg-red-500/20 text-xs font-bold rounded-xl transition-all block text-center"
                  >
                    Moderate Flagged Queue
                  </button>
                )}
              </div>
            </div>

          </div>

        </div>
      )}

      {/* ==========================================
          1. TAXONOMY / CATEGORIES PANEL
          ========================================== */}
      {activeTab === 'categories' && isModerator && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Create Category Form */}
          <div className="lg:col-span-5 glass p-6 rounded-3xl border border-border shadow-sm space-y-4 h-fit">
            <h3 className="text-sm font-bold text-foreground flex items-center space-x-1.5">
              <PlusCircle size={16} className="text-primary" />
              <span>Launch Category Node</span>
            </h3>
            
            {catError && <div className="text-xs text-red-500 bg-red-500/10 border border-red-500/20 p-2.5 rounded-xl">{catError}</div>}
            {catSuccess && <div className="text-xs text-green-500 bg-green-500/10 border border-green-500/20 p-2.5 rounded-xl">{catSuccess}</div>}

            <form onSubmit={handleCreateCategory} className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-neutral-500 uppercase tracking-wider">Display Name</label>
                <input
                  type="text"
                  placeholder="e.g. Cloud Architectures"
                  value={newCatName}
                  onChange={(e) => {
                    setNewCatName(e.target.value);
                    // Autofill slug
                    setNewCatSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''));
                  }}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-white dark:bg-card/25 text-foreground outline-none focus:border-primary placeholder-neutral-400"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-neutral-500 uppercase tracking-wider">URL Slug (URL Route)</label>
                <input
                  type="text"
                  placeholder="cloud-architectures"
                  value={newCatSlug}
                  onChange={(e) => setNewCatSlug(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-white dark:bg-card/25 text-foreground outline-none focus:border-primary placeholder-neutral-400 font-mono"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-neutral-500 uppercase tracking-wider">Taxonomy Description</label>
                <textarea
                  rows="3"
                  placeholder="Blueprints regarding AWS, Kubernetes, VPC setups and container orchestrators..."
                  value={newCatDesc}
                  onChange={(e) => setNewCatDesc(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-white dark:bg-card/25 text-foreground outline-none focus:border-primary placeholder-neutral-400 resize-none"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-primary text-white text-xs font-bold rounded-xl hover:bg-primary-hover shadow-sm transition-all"
              >
                Publish Category
              </button>
            </form>
          </div>

          {/* Current Category Table */}
          <div className="lg:col-span-7 space-y-4">
            <h3 className="text-sm font-bold text-foreground flex items-center space-x-1.5 pl-1">
              <Layers size={16} className="text-neutral-400" />
              <span>Current Taxonomy Registry</span>
            </h3>

            <div className="border border-border rounded-2xl overflow-hidden shadow-sm">
              <table className="w-full text-left border-collapse text-xs bg-white dark:bg-card/10">
                <thead>
                  <tr className="bg-neutral-50 dark:bg-neutral-900/60 border-b border-border font-bold text-neutral-500 text-[10px] uppercase">
                    <th className="p-3.5 pl-4">Name</th>
                    <th className="p-3.5">Slug</th>
                    <th className="p-3.5 pr-4 text-right">Delete</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {categories.map((cat) => (
                    <tr key={cat.id} className="hover:bg-neutral-50/50 dark:hover:bg-neutral-900/20 transition-all text-neutral-700 dark:text-neutral-300">
                      <td className="p-3.5 pl-4">
                        <div className="font-bold">{cat.name}</div>
                        <div className="text-[10px] text-neutral-400 mt-0.5 line-clamp-1">{cat.description}</div>
                      </td>
                      <td className="p-3.5 font-mono text-[10px] text-neutral-400">{cat.slug}</td>
                      <td className="p-3.5 pr-4 text-right">
                        {isAdmin ? (
                          <button
                            onClick={() => handleDeleteCategory(cat.id)}
                            className="p-1.5 hover:bg-red-500/10 hover:text-red-500 rounded-lg text-neutral-400 transition-colors"
                            title="Delete category taxonomy"
                          >
                            <Trash2 size={13} />
                          </button>
                        ) : (
                          <span className="text-[10px] text-neutral-400 pl-1 font-semibold italic">Admin Only</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* ==========================================
          2. PENDING REPORTS FLAGS PANEL
          ========================================== */}
      {activeTab === 'reports' && isModerator && (
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-foreground flex items-center space-x-1.5 pl-1">
            <AlertTriangle size={16} className="text-red-500" />
            <span>Active Moderation Queue</span>
          </h3>

          {reportsLoading ? (
            <div className="p-12 text-center text-xs text-neutral-400">Inspecting database queue...</div>
          ) : reports.length === 0 ? (
            <div className="p-12 text-center rounded-3xl bg-neutral-50/50 dark:bg-card/25 border border-dashed border-border flex flex-col items-center justify-center space-y-3">
              <ShieldCheck size={36} className="text-emerald-500" />
              <div>
                <h4 className="text-sm font-bold text-foreground">Content is secure</h4>
                <p className="text-xs text-neutral-400 mt-0.5">No reported flags are currently awaiting moderator action.</p>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {reports.map((rep) => (
                <div 
                  key={rep.id} 
                  className="p-5 rounded-2xl border border-red-500/20 bg-red-500/[0.01] flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-2 min-w-0">
                    <div className="flex items-center space-x-2 text-[10px] text-neutral-400 font-bold uppercase pl-0.5">
                      <span>Flagged by @{rep.reporter?.username || 'user'}</span>
                      <span>•</span>
                      <span>{new Date(rep.createdAt).toLocaleDateString()}</span>
                    </div>

                    <div className="space-y-1">
                      <h4 className="text-xs text-neutral-400 font-semibold pl-0.5">Reported Design Title:</h4>
                      <Link 
                        to={`/discussions/${rep.post?.id}`} 
                        className="text-sm font-bold text-foreground hover:text-primary transition-colors hover:underline block truncate"
                      >
                        {rep.post?.title || 'Detached Post (Deleted)'}
                      </Link>
                    </div>

                    <div className="p-3 rounded-xl bg-red-500/[0.03] border border-red-500/10 text-xs text-red-500/90 font-light leading-relaxed">
                      <strong>Flag reason:</strong> {rep.reason}
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 self-end md:self-center flex-shrink-0">
                    {/* Approve / Resolve (Deletes Post) */}
                    <button
                      onClick={() => handleResolveReport(rep.id, 'RESOLVED', rep.post?.id)}
                      className="flex items-center space-x-1 px-3 py-1.5 bg-red-500 hover:bg-red-600 text-white text-xs font-bold rounded-lg shadow-sm shadow-red-500/10 transition-all"
                      title="Approve Flag: Post is deleted and report is cleared."
                    >
                      <Check size={13} />
                      <span>Approve violation</span>
                    </button>

                    {/* Dismiss (Keeps Post) */}
                    <button
                      onClick={() => handleResolveReport(rep.id, 'DISMISSED')}
                      className="flex items-center space-x-1 px-3 py-1.5 bg-neutral-200 hover:bg-neutral-300 dark:bg-neutral-850 dark:hover:bg-neutral-800 text-foreground text-xs font-bold rounded-lg transition-all"
                      title="Dismiss Flag: Keeps the post online."
                    >
                      <X size={13} />
                      <span>Dismiss flag</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ==========================================
          3. AUDIT TRAILS LOGGER PANEL
          ========================================== */}
      {activeTab === 'audit' && isAdmin && (
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-foreground flex items-center space-x-1.5 pl-1">
            <FileText size={16} className="text-neutral-400" />
            <span>Global Moderation Activity Ledger</span>
          </h3>

          {auditLoading ? (
            <div className="p-12 text-center text-xs text-neutral-400 font-semibold">Consulting ledger node...</div>
          ) : auditLogs.length === 0 ? (
            <div className="p-12 text-center rounded-3xl bg-neutral-50/50 dark:bg-card/25 border border-dashed border-border text-xs text-neutral-400">
              <Info size={28} className="mx-auto text-neutral-300 mb-2" />
              <span>No administrative ledger actions have been recorded yet.</span>
            </div>
          ) : (
            <div className="border border-border rounded-2xl overflow-hidden shadow-sm">
              <table className="w-full text-left border-collapse text-xs bg-white dark:bg-card/10">
                <thead>
                  <tr className="bg-neutral-50 dark:bg-neutral-900/60 border-b border-border font-bold text-neutral-500 text-[10px] uppercase">
                    <th className="p-3 pl-4">Moderator</th>
                    <th className="p-3">Action Type</th>
                    <th className="p-3">Target ID</th>
                    <th className="p-3">Ledger Details</th>
                    <th className="p-3 pr-4 text-right">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-neutral-50/50 dark:hover:bg-neutral-900/20 transition-all text-neutral-700 dark:text-neutral-300">
                      <td className="p-3 pl-4 font-bold">@{log.moderator?.username || 'system'}</td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 font-bold text-[9px] uppercase">
                          {log.action}
                        </span>
                      </td>
                      <td className="p-3 font-mono text-[10px] text-neutral-400">{log.targetId?.substring(0, 18) || 'N/A'}...</td>
                      <td className="p-3 text-neutral-500 max-w-xs truncate" title={log.details}>{log.details}</td>
                      <td className="p-3 pr-4 text-right text-[10px] text-neutral-400">
                        {new Date(log.createdAt).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ==========================================
          4. ROLE PRIVILEGES ACCESS MATRIX
          ========================================== */}
      {activeTab === 'matrix' && (
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-foreground flex items-center space-x-1.5 pl-1">
            <ShieldCheck size={16} className="text-primary" />
            <span>Role-Based Access Control (RBAC) Matrix</span>
          </h3>
          <p className="text-xs text-neutral-400 max-w-2xl leading-relaxed pl-1">
            CampusConnect operates on a strict three-tier role access model. The table below represents the permission layout configured on both API Gateway and Spring Boot microservice security layers.
          </p>

          <div className="border border-border rounded-2xl overflow-hidden shadow-sm">
            <table className="w-full text-left border-collapse text-xs bg-white dark:bg-card/10">
              <thead>
                <tr className="bg-neutral-50 dark:bg-neutral-900/60 border-b border-border font-bold text-neutral-500 text-[10px] uppercase">
                  <th className="p-4 pl-5">Capability / Permission Action</th>
                  <th className="p-4 text-center">Root Admin</th>
                  <th className="p-4 text-center">Moderator / Creator</th>
                  <th className="p-4 text-center">Collaborator User</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                <tr className="hover:bg-neutral-50/50 dark:hover:bg-neutral-900/20 transition-all text-neutral-700 dark:text-neutral-300">
                  <td className="p-4 pl-5 font-semibold">Publish new discussion threads & replies</td>
                  <td className="p-4 text-center text-green-500 font-bold">✓ Yes</td>
                  <td className="p-4 text-center text-green-500 font-bold">✓ Yes</td>
                  <td className="p-4 text-center text-green-500 font-bold">✓ Yes</td>
                </tr>
                <tr className="hover:bg-neutral-50/50 dark:hover:bg-neutral-900/20 transition-all text-neutral-700 dark:text-neutral-300">
                  <td className="p-4 pl-5 font-semibold">Edit & delete own posts or comments</td>
                  <td className="p-4 text-center text-green-500 font-bold">✓ Yes</td>
                  <td className="p-4 text-center text-green-500 font-bold">✓ Yes</td>
                  <td className="p-4 text-center text-green-500 font-bold">✓ Yes</td>
                </tr>
                <tr className="hover:bg-neutral-50/50 dark:hover:bg-neutral-900/20 transition-all text-neutral-700 dark:text-neutral-300">
                  <td className="p-4 pl-5 font-semibold">Bookmark & like other creators' content</td>
                  <td className="p-4 text-center text-green-500 font-bold">✓ Yes</td>
                  <td className="p-4 text-center text-green-500 font-bold">✓ Yes</td>
                  <td className="p-4 text-center text-green-500 font-bold">✓ Yes</td>
                </tr>
                <tr className="hover:bg-neutral-50/50 dark:hover:bg-neutral-900/20 transition-all text-neutral-700 dark:text-neutral-300">
                  <td className="p-4 pl-5 font-semibold">Pin/Feature discussions on top of homepage feed</td>
                  <td className="p-4 text-center text-green-500 font-bold">✓ Yes</td>
                  <td className="p-4 text-center text-green-500 font-bold">✓ Yes</td>
                  <td className="p-4 text-center text-red-500 font-bold">✗ No</td>
                </tr>
                <tr className="hover:bg-neutral-50/50 dark:hover:bg-neutral-900/20 transition-all text-neutral-700 dark:text-neutral-300">
                  <td className="p-4 pl-5 font-semibold">Inspect moderation queue & resolve user content flags</td>
                  <td className="p-4 text-center text-green-500 font-bold">✓ Yes</td>
                  <td className="p-4 text-center text-green-500 font-bold">✓ Yes</td>
                  <td className="p-4 text-center text-red-500 font-bold">✗ No</td>
                </tr>
                <tr className="hover:bg-neutral-50/50 dark:hover:bg-neutral-900/20 transition-all text-neutral-700 dark:text-neutral-300">
                  <td className="p-4 pl-5 font-semibold">Delete flagged comments and posts of other users</td>
                  <td className="p-4 text-center text-green-500 font-bold">✓ Yes</td>
                  <td className="p-4 text-center text-green-500 font-bold">✓ Yes</td>
                  <td className="p-4 text-center text-red-500 font-bold">✗ No</td>
                </tr>
                <tr className="hover:bg-neutral-50/50 dark:hover:bg-neutral-900/20 transition-all text-neutral-700 dark:text-neutral-300">
                  <td className="p-4 pl-5 font-semibold">Create new taxonomy discussion categories</td>
                  <td className="p-4 text-center text-green-500 font-bold">✓ Yes</td>
                  <td className="p-4 text-center text-green-500 font-bold">✓ Yes</td>
                  <td className="p-4 text-center text-red-500 font-bold">✗ No</td>
                </tr>
                <tr className="hover:bg-neutral-50/50 dark:hover:bg-neutral-900/20 transition-all text-neutral-700 dark:text-neutral-300">
                  <td className="p-4 pl-5 font-semibold">Delete taxonomy discussion categories</td>
                  <td className="p-4 text-center text-green-500 font-bold">✓ Yes</td>
                  <td className="p-4 text-center text-red-500 font-bold">✗ No (Admin only)</td>
                  <td className="p-4 text-center text-red-500 font-bold">✗ No</td>
                </tr>
                <tr className="hover:bg-neutral-50/50 dark:hover:bg-neutral-900/20 transition-all text-neutral-700 dark:text-neutral-300">
                  <td className="p-4 pl-5 font-semibold">View system audit trails / administrative actions log</td>
                  <td className="p-4 text-center text-green-500 font-bold">✓ Yes</td>
                  <td className="p-4 text-center text-red-500 font-bold">✗ No (Admin only)</td>
                  <td className="p-4 text-center text-red-500 font-bold">✗ No</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==========================================
          5. VIEW ALL USERS PANEL
          ========================================== */}
      {activeTab === 'users' && isAdmin && (
        <div className="space-y-4 animate-slide-up">
          <div className="flex items-center justify-between pl-1">
            <h3 className="text-sm font-bold text-foreground flex items-center space-x-1.5">
              <Users size={16} className="text-primary" />
              <span>Standard Users Registry</span>
            </h3>
          </div>

          <p className="text-xs text-neutral-400 leading-relaxed pl-1 max-w-2xl">
            List of all registered standard users (`ROLE_USER`) in the CampusConnect system. Password hashes are excluded for security.
          </p>

          {registryLoading ? (
            <div className="p-12 text-center text-xs text-neutral-400 font-semibold">Retrieving workspace registry accounts...</div>
          ) : registryUsers.length === 0 ? (
            <div className="p-12 text-center rounded-3xl bg-neutral-50/50 dark:bg-card/25 border border-dashed border-border text-xs text-neutral-400">
              <Info size={28} className="mx-auto text-neutral-300 mb-2" />
              <span>No standard user accounts recorded in this segment.</span>
            </div>
          ) : (
            <div className="border border-border rounded-2xl overflow-hidden shadow-sm">
              <table className="w-full text-left border-collapse text-xs bg-white dark:bg-card/10">
                <thead>
                  <tr className="bg-neutral-50 dark:bg-neutral-900/60 border-b border-border font-bold text-neutral-500 text-[10px] uppercase">
                    <th className="p-4 pl-5">Username</th>
                    <th className="p-4">Email Workspace</th>
                    <th className="p-4">Assigned Roles</th>
                    <th className="p-4 pr-5 text-right">Joined Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {registryUsers.map((acc) => (
                    <tr key={acc.id} className="hover:bg-neutral-50/50 dark:hover:bg-neutral-900/20 transition-all text-neutral-700 dark:text-neutral-300">
                      <td className="p-4 pl-5 font-bold">@{acc.username}</td>
                      <td className="p-4 font-mono text-[11px] text-neutral-400">{acc.email}</td>
                      <td className="p-4">
                        <div className="flex flex-wrap gap-1">
                          {acc.roles?.map((role) => (
                            <span 
                              key={role} 
                              className="px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase border bg-neutral-500/10 text-neutral-500 border-neutral-500/15"
                            >
                              {role.replace('ROLE_', '')}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="p-4 pr-5 text-right text-[11px] text-neutral-400">
                        {acc.createdAt ? new Date(acc.createdAt).toLocaleDateString(undefined, { dateStyle: 'medium' }) : 'N/A'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ==========================================
          6. VIEW ALL MODERATORS PANEL
          ========================================== */}
      {activeTab === 'moderators' && isAdmin && (
        <div className="space-y-4 animate-slide-up">
          <div className="flex items-center justify-between pl-1">
            <h3 className="text-sm font-bold text-foreground flex items-center space-x-1.5">
              <ShieldCheck size={16} className="text-primary" />
              <span>Moderators & Creators Registry</span>
            </h3>
          </div>

          <p className="text-xs text-neutral-400 leading-relaxed pl-1 max-w-2xl">
            List of all authorized moderators and content creators (`ROLE_CREATOR`, `ROLE_MODERATOR`) in the CampusConnect system.
          </p>

          {registryLoading ? (
            <div className="p-12 text-center text-xs text-neutral-400 font-semibold">Retrieving workspace registry accounts...</div>
          ) : registryCreators.length === 0 ? (
            <div className="p-12 text-center rounded-3xl bg-neutral-50/50 dark:bg-card/25 border border-dashed border-border text-xs text-neutral-400">
              <Info size={28} className="mx-auto text-neutral-300 mb-2" />
              <span>No moderator or creator accounts recorded.</span>
            </div>
          ) : (
            <div className="border border-border rounded-2xl overflow-hidden shadow-sm">
              <table className="w-full text-left border-collapse text-xs bg-white dark:bg-card/10">
                <thead>
                  <tr className="bg-neutral-50 dark:bg-neutral-900/60 border-b border-border font-bold text-neutral-500 text-[10px] uppercase">
                    <th className="p-4 pl-5">Username</th>
                    <th className="p-4">Email Workspace</th>
                    <th className="p-4">Assigned Roles</th>
                    <th className="p-4 pr-5 text-right">Joined Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {registryCreators.map((acc) => (
                    <tr key={acc.id} className="hover:bg-neutral-50/50 dark:hover:bg-neutral-900/20 transition-all text-neutral-700 dark:text-neutral-300">
                      <td className="p-4 pl-5 font-bold">@{acc.username}</td>
                      <td className="p-4 font-mono text-[11px] text-neutral-400">{acc.email}</td>
                      <td className="p-4">
                        <div className="flex flex-wrap gap-1">
                          {acc.roles?.map((role) => (
                            <span 
                              key={role} 
                              className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase border ${
                                role === 'ROLE_ADMIN' 
                                  ? 'bg-amber-500/10 text-amber-600 border-amber-500/25' 
                                  : 'bg-blue-500/10 text-blue-600 border-blue-500/25'
                              }`}
                            >
                              {role.replace('ROLE_', '')}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="p-4 pr-5 text-right text-[11px] text-neutral-400">
                        {acc.createdAt ? new Date(acc.createdAt).toLocaleDateString(undefined, { dateStyle: 'medium' }) : 'N/A'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

    </div>
  );
};

export default AdminDashboard;
