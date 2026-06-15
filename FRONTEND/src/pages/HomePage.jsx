import React, { useEffect, useState } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { 
  selectAllDiscussions, setDiscussions, setPostsLoading, 
  toggleLikePostInStore, toggleSavePostInStore 
} from '../redux/slices/postSlice';
import { selectCurrentUser, selectIsAuthenticated } from '../redux/slices/authSlice';
import api from '../services/api';
import SkeletonLoader from '../components/SkeletonLoader';
import { renderRoleBadge } from '../components/CommentTree';
import { 
  Heart, MessageSquare, Eye, Pin, Bookmark, Share2, 
  TrendingUp, Clock, PlusCircle, AlertCircle, ShieldAlert, Trash2
} from 'lucide-react';

const CATEGORY_COLORS = {
  'algorithms-ds': 'bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400 border-emerald-500/20',
  'system-design': 'bg-cyan-500/10 text-cyan-600 dark:bg-cyan-500/20 dark:text-cyan-400 border-cyan-500/20',
  'software-architecture': 'bg-blue-500/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400 border-blue-500/20',
  'cloud-computing': 'bg-sky-500/10 text-sky-600 dark:bg-sky-500/20 dark:text-sky-400 border-sky-500/20',
  'database-design': 'bg-indigo-500/10 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400 border-indigo-500/20',
  'devops': 'bg-violet-500/10 text-violet-600 dark:bg-violet-500/20 dark:text-violet-400 border-violet-500/20',
  'web-development': 'bg-purple-500/10 text-purple-600 dark:bg-purple-500/20 dark:text-purple-400 border-purple-500/20',
  'mobile-dev': 'bg-pink-500/10 text-pink-600 dark:bg-pink-500/20 dark:text-pink-400 border-pink-500/20',
  'cybersecurity': 'bg-red-500/10 text-red-600 dark:bg-red-500/20 dark:text-red-400 border-red-500/20',
  'ai-ml': 'bg-fuchsia-500/10 text-fuchsia-600 dark:bg-fuchsia-500/20 dark:text-fuchsia-400 border-fuchsia-500/20',
  'operating-systems': 'bg-amber-500/10 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400 border-amber-500/20',
  'computer-networks': 'bg-orange-500/10 text-orange-600 dark:bg-orange-500/20 dark:text-orange-400 border-orange-500/20',
  'distributed-systems': 'bg-teal-500/10 text-teal-600 dark:bg-teal-500/20 dark:text-teal-400 border-teal-500/20',
  'programming-languages': 'bg-yellow-500/10 text-yellow-600 dark:bg-yellow-500/20 dark:text-yellow-400 border-yellow-500/20',
  'data-science': 'bg-lime-500/10 text-lime-600 dark:bg-lime-500/20 dark:text-lime-400 border-lime-500/20',
  'game-dev': 'bg-rose-500/10 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400 border-rose-500/20',
  'embedded-iot': 'bg-slate-500/10 text-slate-600 dark:bg-slate-500/20 dark:text-slate-400 border-slate-500/20',
  'software-testing': 'bg-stone-500/10 text-stone-600 dark:bg-stone-500/20 dark:text-stone-400 border-stone-500/20',
  'blockchain-web3': 'bg-yellow-600/10 text-yellow-700 dark:bg-yellow-600/20 dark:text-yellow-500 border-yellow-600/20',
  'ui-ux': 'bg-violet-600/10 text-violet-700 dark:bg-violet-600/20 dark:text-violet-500 border-violet-600/20',
  'general': 'bg-neutral-500/10 text-neutral-600 dark:bg-neutral-500/20 dark:text-neutral-400 border-neutral-500/20'
};

export const HomePage = () => {
  const [searchParams] = useSearchParams();
  const categorySlug = searchParams.get('category');
  
  const [sortBy, setSortBy] = useState('latest'); // 'latest', 'trending'
  const [page, setPage] = useState(0);
  const [shareSuccessId, setShareSuccessId] = useState(null);

  const dispatch = useDispatch();
  const navigate = useNavigate();

  const discussions = useSelector(selectAllDiscussions);
  const loading = useSelector((state) => state.posts.loading);
  const hasMore = useSelector((state) => state.posts.hasMore);
  const currentUser = useSelector(selectCurrentUser);
  const isAuthenticated = useSelector(selectIsAuthenticated);

  // Reset feed when categorySlug or sortBy changes
  useEffect(() => {
    setPage(0);
    loadFeed(0, true);
  }, [categorySlug, sortBy]);

  const loadFeed = async (pageNum, isReset = false) => {
    dispatch(setPostsLoading(pageNum === 0));
    try {
      const categoryParam = categorySlug ? categorySlug : '';
      const res = await api.get(`/discussions`, {
        params: {
          category: categoryParam,
          sortBy: sortBy,
          page: pageNum,
          size: 10
        }
      });
      
      dispatch(setDiscussions({
        content: res.data.content,
        number: res.data.number,
        first: pageNum === 0 || isReset,
        last: res.data.last
      }));
    } catch (e) {
      console.error('Failed to load feed:', e);
    } finally {
      dispatch(setPostsLoading(false));
    }
  };

  const handleLoadMore = () => {
    if (!loading && hasMore) {
      const nextPage = page + 1;
      setPage(nextPage);
      loadFeed(nextPage, false);
    }
  };

  const handleLike = async (postId, e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    
    // Optimistically update
    const currentPost = discussions.find(p => p.id === postId);
    if (!currentPost) return;
    const nextLiked = !currentPost.isLikedByMe;
    dispatch(toggleLikePostInStore({ postId, liked: nextLiked }));
    
    try {
      await api.post(`/discussions/${postId}/like`);
    } catch (err) {
      console.error('Failed to toggle like:', err);
      // Revert state
      dispatch(toggleLikePostInStore({ postId, liked: !nextLiked }));
    }
  };

  const handleBookmark = async (postId, e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    // Optimistically update
    const currentPost = discussions.find(p => p.id === postId);
    if (!currentPost) return;
    const nextSaved = !currentPost.isSavedByMe;
    dispatch(toggleSavePostInStore({ postId, saved: nextSaved }));

    try {
      await api.post(`/discussions/${postId}/save`);
    } catch (err) {
      console.error('Failed to toggle bookmark:', err);
      // Revert state
      dispatch(toggleSavePostInStore({ postId, saved: !nextSaved }));
    }
  };

  const handlePin = async (postId, currentPinState, e) => {
    e.preventDefault();
    e.stopPropagation();
    
    const nextPin = !currentPinState;
    try {
      await api.put(`/discussions/${postId}/pin`, null, {
        params: { pin: nextPin }
      });
      // Simple reload of the current page for consistency
      loadFeed(0, true);
    } catch (err) {
      console.error('Failed to toggle pin state:', err);
    }
  };

  const handleShare = (postId, e) => {
    e.preventDefault();
    e.stopPropagation();
    const url = `${window.location.origin}/discussions/${postId}`;
    navigator.clipboard.writeText(url)
      .then(() => {
        setShareSuccessId(postId);
        setTimeout(() => setShareSuccessId(null), 2000);
      })
      .catch(err => console.error('Could not copy link:', err));
  };

  const formatDistanceToNow = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now - date) / 1000);
    
    if (diffInSeconds < 60) return 'just now';
    const diffInMinutes = Math.floor(diffInSeconds / 60);
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours}h ago`;
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays === 1) return 'yesterday';
    return `${diffInDays} days ago`;
  };

  const handleDeletePost = async (postId, e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!window.confirm("Are you sure you want to delete this discussion thread?")) {
      return;
    }
    try {
      await api.delete(`/discussions/${postId}`);
      const updated = discussions.filter(p => p.id !== postId);
      dispatch(setDiscussions({
        content: updated,
        number: page,
        first: page === 0,
        last: updated.length < 10
      }));
    } catch (err) {
      console.error('Failed to delete post:', err);
      alert(err.response?.data?.message || 'Failed to delete post.');
    }
  };

  const isAdmin = currentUser?.roles?.includes('ROLE_ADMIN');
  const isModerator = currentUser?.roles?.some(r => ['ROLE_ADMIN', 'ROLE_CREATOR', 'ROLE_MODERATOR'].includes(r));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      
      {/* 1. DISCUSSIONS MAIN AREA */}
      <div className="lg:col-span-8 flex flex-col space-y-6">
        
        {/* Banner Card */}
        <div className="p-6 md:p-8 rounded-3xl bg-gradient-to-tr from-primary/20 via-cyan-600/10 to-blue-500/5 dark:from-primary/20 dark:via-cyan-600/5 dark:to-transparent border border-primary/20 dark:border-primary/15 shadow-md relative overflow-hidden">
          <div className="absolute top-[-20%] right-[-10%] w-56 h-56 rounded-full bg-primary/20 dark:bg-primary/10 blur-3xl pointer-events-none animate-pulse-slow" />
          <div className="absolute bottom-[-10%] left-[30%] w-40 h-40 rounded-full bg-blue-500/10 dark:bg-cyan-900/10 blur-3xl pointer-events-none" />
          <div className="text-[10px] text-primary dark:text-violet-400 font-bold uppercase tracking-wider mb-2 pl-0.5">Discussion Dashboard</div>
          <h2 className="text-xl md:text-2xl font-extrabold Outfit tracking-tight mb-2">
            {categorySlug ? `Category: ${categorySlug.replace('-', ' ')}` : 'Campus Discussion Network'}
          </h2>
          <p className="text-xs md:text-sm text-neutral-500 dark:text-neutral-400 max-w-lg leading-relaxed mb-5">
            Connect with peers, discuss software architecture, share academic insights, and search topics semantically.
          </p>
          <div className="flex items-center space-x-3">
            <Link
              to="/discussions/create"
              className="flex items-center space-x-1.5 px-4 py-2.5 bg-primary hover:bg-primary-hover text-white text-xs font-semibold rounded-xl shadow-md shadow-primary/10 hover:shadow-primary/20 transition-all hover:-translate-y-0.5"
            >
              <PlusCircle size={14} />
              <span>Launch Discussion</span>
            </Link>
          </div>
        </div>

        {/* Tab Filters */}
        <div className="flex items-center justify-between border-b border-border pb-4">
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setSortBy('latest')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                sortBy === 'latest'
                  ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 shadow-sm'
                  : 'text-neutral-500 hover:text-foreground'
              }`}
            >
              <Clock size={14} />
              <span>Latest</span>
            </button>
            <button
              onClick={() => setSortBy('trending')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                sortBy === 'trending'
                  ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 shadow-sm'
                  : 'text-neutral-500 hover:text-foreground'
              }`}
            >
              <TrendingUp size={14} />
              <span>Trending</span>
            </button>
          </div>
          
          <div className="text-xs text-neutral-400 font-semibold">
            {discussions.length} Discussions Listed
          </div>
        </div>

        {/* Main Feed Loading States */}
        {loading && page === 0 ? (
          <div className="space-y-4">
            <SkeletonLoader type="feed" count={3} />
          </div>
        ) : discussions.length === 0 ? (
          <div className="p-12 text-center rounded-3xl glass border border-dashed border-border/80 flex flex-col items-center justify-center space-y-4">
            <AlertCircle size={36} className="text-neutral-400" />
            <div className="max-w-xs space-y-1">
              <h3 className="text-sm font-bold text-foreground">No discussions active</h3>
              <p className="text-xs text-neutral-400">Be the first to create a topic and spark a new conversation!</p>
            </div>
            <Link
              to="/discussions/create"
              className="px-4 py-2 bg-primary text-white text-xs font-semibold rounded-xl hover:bg-primary-hover shadow-sm transition-all"
            >
              Start a Discussion
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {discussions.map((post) => {
              const categorySlugKey = post.categorySlug || post.categoryName?.toLowerCase()?.replace(/\s+/g, '-')?.replace('&', 'and');
              const dynamicTagColor = CATEGORY_COLORS[categorySlugKey] || CATEGORY_COLORS['general'];
              
              return (
                <article 
                  key={post.id}
                  onClick={() => navigate(`/discussions/${post.id}`)}
                  className={`p-5 md:p-6 rounded-2xl border cursor-pointer group flex flex-col justify-between glass glass-hover ${
                    post.isPinned 
                      ? 'bg-amber-500/[0.03] hover:bg-amber-500/[0.06] border-amber-500/30 dark:border-amber-500/25'
                      : 'border-border/60 hover:border-primary/20 dark:hover:border-primary/30'
                  }`}
                >
                  <div>
                    {/* Top line metadata */}
                    <div className="flex items-center justify-between mb-3 text-[11px] text-neutral-500">
                      <div className="flex items-center space-x-2.5">
                        <div className="flex items-center space-x-1.5">
                          <span className="font-bold text-neutral-700 dark:text-neutral-300">@{post.authorName}</span>
                          {renderRoleBadge(post.authorRoles)}
                        </div>
                        <span>•</span>
                        <span>{formatDistanceToNow(post.createdAt)}</span>
                        {post.isPinned && (
                          <div className="flex items-center space-x-1 px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 font-bold text-[9px]">
                            <Pin size={8} className="fill-current" />
                            <span>Pinned Insight</span>
                          </div>
                        )}
                      </div>
                      
                      {/* Category Label */}
                      <span className={`px-2.5 py-0.5 rounded-full font-bold tracking-tight border ${dynamicTagColor}`}>
                        {post.categoryName}
                      </span>
                    </div>

                    {/* Title & summary */}
                    <h3 className="text-base md:text-lg font-bold text-foreground mb-2 group-hover:text-primary transition-colors tracking-tight line-clamp-2">
                      {post.title}
                    </h3>
                    <p className="text-xs md:text-sm text-neutral-500 dark:text-neutral-400 font-light mb-4 line-clamp-2 leading-relaxed">
                      {post.summary}
                    </p>
                  </div>

                  {/* Footer Interactions */}
                  <div className="flex items-center justify-between pt-4 border-t border-neutral-100 dark:border-neutral-900/60">
                    <div className="flex items-center space-x-4">
                      {/* Like button */}
                      <button
                        onClick={(e) => handleLike(post.id, e)}
                        className={`flex items-center space-x-1.5 group/btn text-xs font-semibold transition-colors ${
                          post.isLikedByMe 
                            ? 'text-red-500' 
                            : 'text-neutral-400 hover:text-red-500'
                        }`}
                      >
                        <Heart 
                          size={15} 
                          className={`transition-transform duration-200 group-hover/btn:scale-110 ${
                            post.isLikedByMe ? 'fill-red-500 text-red-500' : ''
                          }`}
                        />
                        <span>{post.likeCount}</span>
                      </button>

                      {/* Comments Count */}
                      <div className="flex items-center space-x-1.5 text-neutral-400 hover:text-blue-500 text-xs font-semibold transition-colors">
                        <MessageSquare size={15} />
                        <span>{post.commentCount}</span>
                      </div>

                      {/* Views Count */}
                      <div className="flex items-center space-x-1.5 text-neutral-400 hover:text-primary text-xs font-semibold transition-colors">
                        <Eye size={15} />
                        <span>{post.viewCount}</span>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2">
                      {/* Share action */}
                      <button
                        onClick={(e) => handleShare(post.id, e)}
                        className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-400 hover:text-foreground transition-colors relative"
                        title="Copy discussion link"
                      >
                        <Share2 size={15} />
                        {shareSuccessId === post.id && (
                          <span className="absolute bottom-full mb-1 right-0 px-2 py-0.5 bg-neutral-900 text-white rounded text-[9px] font-bold shadow-md whitespace-nowrap animate-slide-up">
                            Copied link!
                          </span>
                        )}
                      </button>

                      {/* Bookmark Action */}
                      <button
                        onClick={(e) => handleBookmark(post.id, e)}
                        className={`p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors ${
                          post.isSavedByMe 
                            ? 'text-primary' 
                            : 'text-neutral-400 hover:text-primary'
                        }`}
                        title={post.isSavedByMe ? 'Remove bookmark' : 'Bookmark discussion'}
                      >
                        <Bookmark size={15} className={post.isSavedByMe ? 'fill-current' : ''} />
                      </button>

                      {/* Pin action for moderators */}
                      {isModerator && (
                        <button
                          onClick={(e) => handlePin(post.id, post.isPinned, e)}
                          className={`p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors ${
                            post.isPinned ? 'text-amber-500' : 'text-neutral-400 hover:text-amber-500'
                          }`}
                          title={post.isPinned ? 'Unpin Post' : 'Pin Post'}
                        >
                          <Pin size={15} className={post.isPinned ? 'fill-current' : ''} />
                        </button>
                      )}

                      {/* Delete action for admin only */}
                      {isAdmin && (
                        <button
                          onClick={(e) => handleDeletePost(post.id, e)}
                          className="p-1.5 rounded-lg hover:bg-red-500/10 text-neutral-400 hover:text-red-500 transition-colors"
                          title="Delete discussion thread"
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  </div>

                </article>
              );
            })}
          </div>
        )}

        {/* Infinite Scroll / Loading Trigger */}
        {hasMore && discussions.length > 0 && (
          <button
            onClick={handleLoadMore}
            disabled={loading}
            className="w-full py-3.5 border border-border border-dashed hover:border-solid hover:bg-neutral-50 dark:hover:bg-neutral-900/30 text-xs font-bold text-neutral-500 rounded-2xl transition-all shadow-sm"
          >
            {loading ? 'Consulting database node...' : 'View Older Discussions'}
          </button>
        )}
      </div>

      {/* 2. SIDEBAR METRICS WIDGETS */}
      <div className="lg:col-span-4 flex flex-col space-y-6">
        
        {/* Welcome Card */}
        <div className="p-6 rounded-3xl glass border border-border/80 shadow-md">
          {isAuthenticated && currentUser ? (
            <div className="space-y-4">
              <div className="flex items-center space-x-3">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-primary to-cyan-500 text-white flex items-center justify-center font-bold text-base uppercase shadow-md shadow-primary/20">
                  {(currentUser.username || currentUser.email || '?')[0].toUpperCase()}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-foreground">Welcome back,</h3>
                  <p className="text-xs text-neutral-400 font-semibold truncate max-w-[180px]">@{currentUser.username || currentUser.email?.split('@')[0]}</p>
                </div>
              </div>
              <div className="pt-3 border-t border-border flex items-center justify-between text-xs font-semibold text-neutral-400">
                <span>User Role</span>
                <span className="capitalize text-primary font-bold">{currentUser.roles?.[0]?.replace('ROLE_', '').toLowerCase() || 'user'}</span>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-foreground">Collaborator Network</h3>
              <p className="text-xs text-neutral-400 leading-relaxed">
                Log in to upload code snippets, leave commentary, bookmark configurations, and trigger semantic search overlays.
              </p>
              <button
                onClick={() => navigate('/login')}
                className="w-full py-2 bg-neutral-900 hover:bg-neutral-800 text-white dark:bg-white dark:hover:bg-neutral-100 dark:text-neutral-900 text-xs font-bold rounded-xl shadow-sm transition-all"
              >
                Authenticate Workspace
              </button>
            </div>
          )}
        </div>

        {/* Role-Specific Work Desk Console */}
        {isAuthenticated && currentUser && (
          <div className="p-6 rounded-3xl glass border border-border/80 shadow-md relative overflow-hidden mt-6 animate-slide-up">
            {isAdmin ? (
              <div className="space-y-4">
                <div className="flex items-center space-x-2 text-amber-500 mb-1">
                  <ShieldAlert size={16} />
                  <span className="text-[10px] font-bold uppercase tracking-wider">Root Admin Console</span>
                </div>
                <div className="space-y-2 text-xs font-light text-neutral-500 leading-relaxed text-left">
                  <div className="flex items-center justify-between">
                    <span>VPC Gateway Router</span>
                    <span className="text-[10px] font-bold text-emerald-500">Port 8000 (Live)</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Database Node</span>
                    <span className="text-[10px] font-bold text-emerald-500">PostgreSQL (Synced)</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Audit Trail Log</span>
                    <span className="text-[10px] font-bold text-emerald-500">Secure Logs Active</span>
                  </div>
                </div>
                <div className="pt-2 border-t border-border/60 space-y-2">
                  <button
                    onClick={() => navigate('/admin?tab=audit')}
                    className="w-full py-2 bg-amber-500/10 text-amber-600 hover:bg-amber-500/20 dark:text-amber-400 dark:hover:bg-amber-500/25 text-xs font-bold rounded-xl transition-all"
                  >
                    Open System Audit Logs
                  </button>
                  <button
                    onClick={() => navigate('/admin?tab=users')}
                    className="w-full py-2 bg-neutral-100 dark:bg-neutral-900 hover:bg-neutral-200 dark:hover:bg-neutral-800 text-foreground text-xs font-bold rounded-xl transition-all border border-border"
                  >
                    View All Users
                  </button>
                  <button
                    onClick={() => navigate('/admin?tab=moderators')}
                    className="w-full py-2 bg-neutral-100 dark:bg-neutral-900 hover:bg-neutral-200 dark:hover:bg-neutral-800 text-foreground text-xs font-bold rounded-xl transition-all border border-border"
                  >
                    View All Moderators
                  </button>
                </div>
              </div>
            ) : isModerator ? (
              <div className="space-y-4">
                <div className="flex items-center space-x-2 text-cyan-500 mb-1">
                  <ShieldAlert size={16} />
                  <span className="text-[10px] font-bold uppercase tracking-wider">Moderator Desk</span>
                </div>
                <div className="space-y-2 text-xs font-light text-neutral-500 leading-relaxed text-left">
                  <div className="flex items-center justify-between">
                    <span>Moderation Queue</span>
                    <span className="text-[10px] font-bold text-cyan-500">Connected</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Taxonomy CRUD</span>
                    <span className="text-[10px] font-bold text-cyan-500">Write Allowed</span>
                  </div>
                </div>
                <div className="pt-2 border-t border-border/60 space-y-2">
                  <button
                    onClick={() => navigate('/admin?tab=reports')}
                    className="w-full py-2 bg-cyan-500/10 text-cyan-600 hover:bg-cyan-500/20 dark:text-cyan-400 dark:hover:bg-cyan-500/25 text-xs font-bold rounded-xl transition-all"
                  >
                    Review Flagged Content
                  </button>
                  <button
                    onClick={() => navigate('/admin?tab=categories')}
                    className="w-full py-2 bg-neutral-100 dark:bg-neutral-900 hover:bg-neutral-200 dark:hover:bg-neutral-800 text-foreground text-xs font-bold rounded-xl transition-all border border-border"
                  >
                    Manage Categories
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center space-x-2 text-primary mb-1">
                  <ShieldAlert size={16} />
                  <span className="text-[10px] font-bold uppercase tracking-wider">Collaborator Hub</span>
                </div>
                <div className="space-y-2 text-xs text-neutral-500 leading-relaxed font-light text-left">
                  <p>• Use markdown blocks to format code in posts.</p>
                  <p>• Bookmark useful posts to save them to your profile.</p>
                </div>
                <div className="pt-2 border-t border-border/60 space-y-2">
                  <button
                    onClick={() => navigate('/discussions/create')}
                    className="w-full py-2 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl shadow-sm transition-all"
                  >
                    Draft Technical Post
                  </button>
                  <button
                    onClick={() => navigate('/saved')}
                    className="w-full py-2 bg-neutral-100 dark:bg-neutral-900 hover:bg-neutral-200 dark:hover:bg-neutral-800 text-foreground text-xs font-bold rounded-xl transition-all border border-border"
                  >
                    Browse Bookmarks
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* AI Vector Search Prompt Ad */}
        <div className="p-6 rounded-3xl glass border border-border/80 shadow-md relative overflow-hidden mt-6">
          <div className="absolute top-0 right-0 w-24 h-24 rounded-full bg-primary/10 blur-2xl pointer-events-none" />
          <div className="flex items-center space-x-2 text-primary mb-3">
            <ShieldAlert size={16} />
            <span className="text-[10px] font-bold uppercase tracking-wider">Concept Search Active</span>
          </div>
          <h4 className="text-sm font-bold Outfit mb-1.5 text-foreground">Semantic Concept Search</h4>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed font-light mb-4">
            Can't find what you need? Use our vector-powered semantic search page to query posts using natural language concepts.
          </p>
          <button
            onClick={() => navigate('/search')}
            className="px-3.5 py-1.5 bg-primary hover:bg-primary-hover text-white text-[10px] font-bold rounded-xl transition-all shadow-sm"
          >
            Launch Search Engine
          </button>
        </div>



      </div>

    </div>
  );
};

export default HomePage;
