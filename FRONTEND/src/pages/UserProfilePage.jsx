import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { selectCurrentUser } from '../redux/slices/authSlice';
import api from '../services/api';
import SkeletonLoader from '../components/SkeletonLoader';
import { renderRoleBadge } from '../components/CommentTree';
import { 
  User, Activity, Award, MessageSquare, Heart, Eye, 
  Clock, PlusCircle, Calendar, ShieldCheck, Bookmark, Pin, FileText, Trash2,
  Lock, Shield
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
  const [profilePrivate, setProfilePrivate] = useState(false);
  const [following, setFollowing] = useState(false);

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
    setProfilePrivate(false);
    try {
      // 1. Fetch user metadata
      const metaRes = await api.get(`/users/${userId}`);
      const meta = metaRes.data;
      setUsername(meta.username);
      setRoles(meta.roles || []);
      setTotalPostsCount(meta.postCount || 0);
      setTotalLikes(meta.totalLikes || 0);

      // 2. Load follow status if logged in and not own profile
      const isOwnProfile = currentUser?.id === parseInt(userId) || currentUser?.id === userId;
      const isAdmin = currentUser?.roles?.includes('ROLE_ADMIN');
      let isFollowing = false;

      if (currentUser && !isOwnProfile) {
        try {
          const followStatusRes = await api.get(`/users/${userId}/follow-status`);
          isFollowing = followStatusRes.data.following;
          setFollowing(isFollowing);
        } catch (err) {
          console.error("Failed to load follow status:", err);
        }
      }

      // 3. Check if private
      if (meta.isPrivate && !isOwnProfile && !isAdmin && !isFollowing) {
        setProfilePrivate(true);
        setPosts([]);
        setTotalComments(0);
        setLoading(false);
        return;
      }

      // 4. Fetch user posts if accessible
      const res = await api.get(`/discussions/user/${userId}`, {
        params: { page: 0, size: 100 }
      });
      
      const content = res.data.content;
      setPosts(content);
      setTotalPostsCount(res.data.totalElements);
      
      const commentsSum = content.reduce((acc, curr) => acc + curr.commentCount, 0);
      setTotalComments(commentsSum);

    } catch (e) {
      console.error('Failed to load user profile:', e);
      if (e.response?.status === 500 || e.response?.status === 403 || e.response?.status === 400 || e.response?.data?.message?.includes('private')) {
        setProfilePrivate(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleFollowToggle = async () => {
    if (!currentUser) {
      navigate('/login');
      return;
    }
    try {
      if (following) {
        await api.delete(`/users/${userId}/unfollow`);
        setFollowing(false);
        // re-load profile to lock it immediately if it's private
        loadUserProfile();
      } else {
        await api.post(`/users/${userId}/follow`);
        setFollowing(true);
        // re-load profile to load feeds and unlock
        loadUserProfile();
      }
    } catch (err) {
      console.error("Failed to toggle follow status:", err);
    }
  };

  useEffect(() => {
    if (!profilePrivate && userId) {
      loadBookmarks();
      loadPinnedPosts();
      loadLikedPosts();
    }
  }, [userId, profilePrivate]);

  const loadBookmarks = async () => {
    const isOwnProfile = currentUser?.id === parseInt(userId) || currentUser?.id === userId;
    if (!isOwnProfile) return;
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

  const isOwnProfile = currentUser?.id === parseInt(userId) || currentUser?.id === userId;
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
          
          {isOwnProfile ? (
            <Link
              to="/discussions/create"
              className="flex items-center space-x-1.5 px-4 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl shadow-md shadow-primary/10 transition-all"
            >
              <PlusCircle size={14} />
              <span>Submit Insight</span>
            </Link>
          ) : (
            <button
              onClick={handleFollowToggle}
              className={`flex items-center space-x-1.5 px-4 py-2 text-xs font-bold rounded-xl transition-all shadow-md ${
                following
                  ? 'bg-neutral-200 hover:bg-neutral-300 dark:bg-neutral-800 dark:hover:bg-neutral-750 text-foreground border border-border'
                  : 'bg-primary hover:bg-primary-hover text-white shadow-primary/10'
              }`}
            >
              {following ? (
                <>
                  <ShieldCheck size={14} />
                  <span>Following</span>
                </>
              ) : (
                <>
                  <PlusCircle size={14} />
                  <span>Follow</span>
                </>
              )}
            </button>
          )}
        </div>

      </div>

      {/* 2. Private Lock Screen or Metrics & Content */}
      {profilePrivate ? (
        <div className="p-12 text-center rounded-3xl bg-neutral-50/50 dark:bg-card/10 border border-dashed border-border flex flex-col items-center justify-center space-y-4 shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center shadow-md shadow-amber-500/5">
            <Lock size={26} />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-extrabold text-foreground Outfit">This Profile is Private</h3>
            <p className="text-xs text-neutral-400 font-semibold max-w-xs mx-auto leading-relaxed">
              Design blueprints and insights are private. Only the profile owner and administrators can view this content.
            </p>
          </div>
        </div>
      ) : (
        <>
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
        </>
      )}

    </div>
  );
};

export default UserProfilePage;
