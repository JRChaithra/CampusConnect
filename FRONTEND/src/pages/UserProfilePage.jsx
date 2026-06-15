import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { selectCurrentUser } from '../redux/slices/authSlice';
import api from '../services/api';
import SkeletonLoader from '../components/SkeletonLoader';
import { renderRoleBadge } from '../components/CommentTree';
import { 
  User, Activity, Award, MessageSquare, Heart, Eye, 
  Clock, PlusCircle, Calendar, ShieldCheck, Bookmark, Pin, FileText, Trash2
} from 'lucide-react';

export const UserProfilePage = () => {
  const { userId } = useParams();
  const navigate = useNavigate();
  
  const currentUser = useSelector(selectCurrentUser);

  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [totalPostsCount, setTotalPostsCount] = useState(0);
  const [totalLikes, setTotalLikes] = useState(0);
  const [totalComments, setTotalComments] = useState(0);
  const [username, setUsername] = useState('');
  const [roles, setRoles] = useState([]);

  // Tabbed profile fields
  const [activeProfileTab, setActiveProfileTab] = useState('posts'); // 'posts', 'bookmarks', 'pinned', 'liked'
  const [bookmarks, setBookmarks] = useState([]);
  const [pinnedPosts, setPinnedPosts] = useState([]);
  const [likedPosts, setLikedPosts] = useState([]);
  const [tabLoading, setTabLoading] = useState(false);

  useEffect(() => {
    loadUserProfile();
  }, [userId]);

  const loadUserProfile = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/discussions/user/${userId}`, {
        params: { page: 0, size: 100 } // load a large sample to calculate aggregate stats
      });
      
      const content = res.data.content;
      setPosts(content);
      setTotalPostsCount(res.data.totalElements);

      if (content.length > 0) {
        // Retrieve username from first post
        setUsername(content[0].authorName);
        setRoles(content[0].authorRoles || []);
        
        // Sum up likes and comments
        const likesSum = content.reduce((acc, curr) => acc + curr.likeCount, 0);
        const commentsSum = content.reduce((acc, curr) => acc + curr.commentCount, 0);
        
        setTotalLikes(likesSum);
        setTotalComments(commentsSum);
      } else {
        // Fallback name
        if (currentUser && currentUser.id === userId) {
          setUsername(currentUser.username);
          setRoles(currentUser.roles || []);
        } else {
          setUsername('System Collaborator');
          setRoles(['ROLE_USER']);
        }
      }
    } catch (e) {
      console.error('Failed to load user profile posts:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUserProfile();
    loadBookmarks();
    loadPinnedPosts();
    loadLikedPosts();
  }, [userId]);

  const loadBookmarks = async () => {
    if (currentUser?.id !== userId) return;
    try {
      const res = await api.get(`/discussions/user/${userId}/saved`);
      setBookmarks(res.data.content);
    } catch (e) {
      console.error('Failed to load bookmarked posts:', e);
    }
  };

  const loadPinnedPosts = async () => {
    try {
      const res = await api.get(`/discussions/user/${userId}/pinned`);
      setPinnedPosts(res.data.content);
    } catch (e) {
      console.error('Failed to load pinned posts:', e);
    }
  };

  const loadLikedPosts = async () => {
    try {
      const res = await api.get(`/discussions/user/${userId}/liked`);
      setLikedPosts(res.data.content);
    } catch (e) {
      console.error('Failed to load liked posts:', e);
    }
  };

  const isOwnProfile = currentUser?.id === userId;
  const isAdmin = currentUser?.roles?.includes('ROLE_ADMIN');

  const handleDeletePost = async (postId, e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!window.confirm("Are you sure you want to delete this discussion thread?")) {
      return;
    }
    try {
      await api.delete(`/discussions/${postId}`);
      setPosts(posts.filter(p => p.id !== postId));
      setBookmarks(bookmarks.filter(p => p.id !== postId));
      setLikedPosts(likedPosts.filter(p => p.id !== postId));
      setPinnedPosts(pinnedPosts.filter(p => p.id !== postId));
    } catch (err) {
      console.error('Failed to delete post:', err);
      alert(err.response?.data?.message || 'Failed to delete post.');
    }
  };

  return (
    <div className="space-y-8 select-text">
      
      {/* 1. Profile Header Card */}
      <div className="p-6 md:p-8 rounded-3xl glass border border-border/80 shadow-md relative overflow-hidden">
        <div className="absolute top-0 right-0 w-48 h-48 rounded-full bg-primary/5 blur-3xl pointer-events-none" />
        
        <div className="flex flex-col md:flex-row items-center md:items-start space-y-4 md:space-y-0 md:space-x-6">
          {/* Large user initial */}
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-primary to-cyan-500 text-white flex items-center justify-center font-bold text-2xl uppercase shadow-lg shadow-primary/10">
            {username ? username[0].toUpperCase() : 'U'}
          </div>

          <div className="flex-1 text-center md:text-left space-y-2">
            <div className="flex flex-col md:flex-row md:items-center space-y-1.5 md:space-y-0 md:space-x-3 justify-center md:justify-start">
              <h1 className="text-xl md:text-2xl font-extrabold text-foreground Outfit">@{username}</h1>
              {renderRoleBadge(roles)}
              {isOwnProfile && (
                <span className="inline-flex items-center space-x-1.5 px-3 py-1 bg-primary/10 text-primary border border-primary/15 font-bold text-[9px] rounded-full uppercase self-center shadow-sm">
                  <ShieldCheck size={10} />
                  <span>Your Space</span>
                </span>
              )}
            </div>
            
            <p className="text-xs text-neutral-400 font-semibold leading-relaxed max-w-md">
              Enterprise Developer & Architectural Contributor. Sharing insight across high-scale distributed networks.
            </p>
          </div>
          
          {isOwnProfile && (
            <Link
              to="/discussions/create"
              className="flex items-center space-x-1.5 px-4 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl shadow-md shadow-primary/10 transition-all"
            >
              <PlusCircle size={14} />
              <span>Submit Insight</span>
            </Link>
          )}
        </div>

      </div>

      {/* 2. Key Metrics dashboard */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        
        {/* Metric 1 */}
        <div className="p-5 rounded-2xl border border-border bg-white dark:bg-card/25 shadow-sm flex items-center space-x-4">
          <div className="p-3 rounded-xl bg-primary/5 text-primary">
            <Activity size={20} />
          </div>
          <div>
            <h3 className="text-xs text-neutral-400 font-semibold uppercase tracking-wider">Blueprints Written</h3>
            <p className="text-xl font-extrabold text-foreground mt-0.5">{totalPostsCount}</p>
          </div>
        </div>

        {/* Metric 2 */}
        <div className="p-5 rounded-2xl border border-border bg-white dark:bg-card/25 shadow-sm flex items-center space-x-4">
          <div className="p-3 rounded-xl bg-red-500/5 text-red-500">
            <Heart size={20} />
          </div>
          <div>
            <h3 className="text-xs text-neutral-400 font-semibold uppercase tracking-wider">Appreciation</h3>
            <p className="text-xl font-extrabold text-foreground mt-0.5">{totalLikes} Likes</p>
          </div>
        </div>

        {/* Metric 3 */}
        <div className="p-5 rounded-2xl border border-border bg-white dark:bg-card/25 shadow-sm flex items-center space-x-4">
          <div className="p-3 rounded-xl bg-blue-500/5 text-blue-500">
            <MessageSquare size={20} />
          </div>
          <div>
            <h3 className="text-xs text-neutral-400 font-semibold uppercase tracking-wider">Engagement</h3>
            <p className="text-xl font-extrabold text-foreground mt-0.5">{totalComments} Comments</p>
          </div>
        </div>

      </div>

      {/* 3. Profile Tabbed Lists */}
      <div className="space-y-6">
        
        {/* Tab Headers */}
        <div className="flex border-b border-border space-x-6 pl-1 overflow-x-auto scrollbar-none">
          <button
            onClick={() => setActiveProfileTab('posts')}
            className={`pb-3 text-sm font-bold transition-all flex items-center space-x-2 border-b-2 whitespace-nowrap ${
              activeProfileTab === 'posts'
                ? 'border-primary text-primary'
                : 'border-transparent text-neutral-400 hover:text-foreground'
            }`}
          >
            <FileText size={16} />
            <span>My Discussions ({totalPostsCount})</span>
          </button>

          {isOwnProfile && (
            <button
              onClick={() => setActiveProfileTab('bookmarks')}
              className={`pb-3 text-sm font-bold transition-all flex items-center space-x-2 border-b-2 whitespace-nowrap ${
                activeProfileTab === 'bookmarks'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-neutral-400 hover:text-foreground'
              }`}
            >
              <Bookmark size={16} />
              <span>Saved Directory ({bookmarks.length})</span>
            </button>
          )}

          <button
            onClick={() => setActiveProfileTab('liked')}
            className={`pb-3 text-sm font-bold transition-all flex items-center space-x-2 border-b-2 whitespace-nowrap ${
              activeProfileTab === 'liked'
                ? 'border-primary text-primary'
                : 'border-transparent text-neutral-400 hover:text-foreground'
            }`}
          >
            <Heart size={16} />
            <span>Appreciated Insights ({likedPosts.length})</span>
          </button>

          <button
            onClick={() => setActiveProfileTab('pinned')}
            className={`pb-3 text-sm font-bold transition-all flex items-center space-x-2 border-b-2 whitespace-nowrap ${
              activeProfileTab === 'pinned'
                ? 'border-primary text-primary'
                : 'border-transparent text-neutral-400 hover:text-foreground'
            }`}
          >
            <Pin size={16} />
            <span>Pinned Insights ({pinnedPosts.length})</span>
          </button>
        </div>

        {/* Tab Contents */}
        {(loading || tabLoading) ? (
          <SkeletonLoader type="feed" count={2} />
        ) : (
          (() => {
            const currentList = activeProfileTab === 'posts' 
              ? posts 
              : activeProfileTab === 'bookmarks' 
                ? bookmarks 
                : activeProfileTab === 'liked'
                  ? likedPosts
                  : pinnedPosts;

            if (currentList.length === 0) {
              return (
                <div className="p-12 text-center rounded-3xl bg-neutral-50/50 dark:bg-card/10 border border-dashed border-border flex flex-col items-center justify-center space-y-3">
                  <Activity size={32} className="text-neutral-300 dark:text-neutral-700" />
                  <div>
                    <h3 className="text-sm font-bold text-foreground">
                      {activeProfileTab === 'posts' 
                        ? 'Zero catalog records found' 
                        : activeProfileTab === 'bookmarks'
                          ? 'No saved blueprints found'
                          : activeProfileTab === 'liked'
                            ? 'No liked posts found'
                            : 'No pinned insights recorded'}
                    </h3>
                    <p className="text-xs text-neutral-400 mt-0.5">
                      {activeProfileTab === 'posts' 
                        ? 'This contributor has not submitted any system design blueprints yet.' 
                        : activeProfileTab === 'bookmarks'
                          ? 'Bookmark discussions in the feed to reference them here.'
                          : activeProfileTab === 'liked'
                            ? 'Like discussions in the feed to catalog them here.'
                            : 'None of this contributor\'s threads have been pinned by moderators.'}
                    </p>
                  </div>
                </div>
              );
            }

            return (
              <div className="space-y-4">
                {currentList.map((post) => (
                  <Link
                    key={post.id}
                    to={`/discussions/${post.id}`}
                    className="block p-5 rounded-2xl border border-border bg-white dark:bg-card/20 hover:bg-neutral-50/50 dark:hover:bg-neutral-900/20 hover:border-primary/10 transition-all shadow-sm group"
                  >
                    <div className="flex flex-col justify-between h-full">
                      <div className="flex items-center justify-between mb-2 text-[10px] text-neutral-400">
                        <div className="flex items-center space-x-2">
                          <Clock size={11} />
                          <span>{new Date(post.createdAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}</span>
                          {post.pinned && (
                            <span className="flex items-center space-x-0.5 text-amber-500 font-bold px-1.5 py-0.2 bg-amber-500/10 rounded-full text-[8px]">
                              <Pin size={8} className="fill-current" />
                              <span>Pinned</span>
                            </span>
                          )}
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-900 font-bold text-neutral-600 dark:text-neutral-400 uppercase">
                          {post.categoryName}
                        </span>
                      </div>

                      <h3 className="text-sm md:text-base font-bold text-foreground group-hover:text-primary transition-colors tracking-tight line-clamp-2 mb-1.5">
                        {post.title}
                      </h3>
                      
                      <p className="text-xs text-neutral-400 line-clamp-2 mb-3.5 leading-relaxed font-light">
                        {post.summary}
                      </p>

                      <div className="flex items-center justify-between pt-3 border-t border-neutral-100 dark:border-neutral-900">
                        <div className="flex items-center space-x-4">
                          <div className="flex items-center space-x-1 text-neutral-400 text-xs font-semibold">
                            <Heart size={13} />
                            <span>{post.likeCount}</span>
                          </div>
                          <div className="flex items-center space-x-1 text-neutral-400 text-xs font-semibold">
                            <MessageSquare size={13} />
                            <span>{post.commentCount}</span>
                          </div>
                          <div className="flex items-center space-x-1 text-neutral-400 text-xs font-semibold">
                            <Eye size={13} />
                            <span>{post.viewCount}</span>
                          </div>
                        </div>
                        {isAdmin && (
                          <button
                            onClick={(e) => handleDeletePost(post.id, e)}
                            className="p-1.5 rounded-lg hover:bg-red-500/10 text-neutral-400 hover:text-red-500 transition-colors"
                            title="Delete discussion thread"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            );
          })()
        )}
      </div>

    </div>
  );
};

export default UserProfilePage;
