import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { 
  selectSavedDiscussions, setSavedDiscussions, setPostsLoading, 
  toggleLikePostInStore, toggleSavePostInStore 
} from '../redux/slices/postSlice';
import api from '../services/api';
import SkeletonLoader from '../components/SkeletonLoader';
import { 
  Bookmark, Inbox, Heart, MessageSquare, Eye, Share2, Compass 
} from 'lucide-react';

export const SavedPostsPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const savedPosts = useSelector(selectSavedDiscussions);
  const loading = useSelector((state) => state.posts.loading);

  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [shareSuccessId, setShareSuccessId] = useState(null);

  useEffect(() => {
    loadSavedPosts(0, true);
  }, []);

  const loadSavedPosts = async (pageNum, isReset = false) => {
    dispatch(setPostsLoading(pageNum === 0));
    try {
      const res = await api.get('/discussions/saved', {
        params: {
          page: pageNum,
          size: 10
        }
      });
      
      const newContent = isReset ? res.data.content : [...savedPosts, ...res.data.content];
      // Keep it unique by ID
      const uniqueContent = Array.from(new Map(newContent.map(item => [item.id, item])).values());

      dispatch(setSavedDiscussions(uniqueContent));
      setHasMore(!res.data.last);
      setPage(pageNum);
    } catch (e) {
      console.error('Error fetching bookmarked discussions:', e);
    } finally {
      dispatch(setPostsLoading(false));
    }
  };

  const handleLoadMore = () => {
    if (!loading && hasMore) {
      loadSavedPosts(page + 1, false);
    }
  };

  const handleLike = async (postId, e) => {
    e.preventDefault();
    e.stopPropagation();
    
    // Find item
    const currentPost = savedPosts.find(p => p.id === postId);
    if (!currentPost) return;
    const nextLiked = !currentPost.isLikedByMe;
    
    dispatch(toggleLikePostInStore({ postId, liked: nextLiked }));
    
    try {
      await api.post(`/discussions/${postId}/like`);
    } catch (err) {
      console.error(err);
      dispatch(toggleLikePostInStore({ postId, liked: !nextLiked }));
    }
  };

  const handleRemoveBookmark = async (postId, e) => {
    e.preventDefault();
    e.stopPropagation();

    // Optimistically remove from display list
    dispatch(toggleSavePostInStore({ postId, saved: false }));
    const filtered = savedPosts.filter(p => p.id !== postId);
    dispatch(setSavedDiscussions(filtered));

    try {
      await api.post(`/discussions/${postId}/save`);
    } catch (err) {
      console.error('Failed to remove bookmark:', err);
      // Reload on error
      loadSavedPosts(0, true);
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
      });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 select-text">
      
      {/* Header section */}
      <div>
        <h1 className="text-2xl md:text-3xl font-extrabold text-foreground tracking-tight flex items-center space-x-2 Outfit">
          <Bookmark className="text-primary" size={24} />
          <span>Bookmarked Insights</span>
        </h1>
        <p className="text-xs md:text-sm text-neutral-400 mt-1">
          Your personal catalog of system designs, code fragments, and architectural blue sheets.
        </p>
      </div>

      {/* Main List layout */}
      {loading && page === 0 ? (
        <div className="space-y-4">
          <SkeletonLoader type="feed" count={2} />
        </div>
      ) : savedPosts.length === 0 ? (
        <div className="p-16 text-center rounded-3xl bg-neutral-50/50 dark:bg-card/25 border border-dashed border-border flex flex-col items-center justify-center space-y-4">
          <Inbox size={42} className="text-neutral-300 dark:text-neutral-700" />
          <div className="max-w-xs space-y-1">
            <h3 className="text-sm font-bold text-foreground">No bookmarked threads</h3>
            <p className="text-xs text-neutral-400 leading-relaxed mb-4">
              Click the bookmark icon on any discussion card to store it in your personal workspace directory.
            </p>
            <Link
              to="/"
              className="inline-flex items-center space-x-1.5 px-4 py-2.5 bg-primary text-white text-xs font-semibold rounded-xl hover:bg-primary-hover shadow-sm transition-all"
            >
              <Compass size={14} />
              <span>Browse Discussions</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {savedPosts.map((post) => (
            <article
              key={post.id}
              onClick={() => navigate(`/discussions/${post.id}`)}
              className="p-5 md:p-6 rounded-2xl border border-border bg-white dark:bg-card/20 hover:bg-neutral-50/50 dark:hover:bg-neutral-900/20 hover:border-primary/10 transition-all shadow-sm flex flex-col justify-between group cursor-pointer"
            >
              <div>
                {/* Meta details */}
                <div className="flex items-center justify-between mb-3 text-[11px] text-neutral-400">
                  <div className="flex items-center space-x-2.5">
                    <span className="font-bold text-neutral-700 dark:text-neutral-300">@{post.authorName}</span>
                    <span>•</span>
                    <span>{new Date(post.createdAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}</span>
                  </div>

                  <span className="px-2.5 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-900 font-bold tracking-tight text-neutral-600 dark:text-neutral-400 uppercase text-[9px]">
                    {post.categoryName}
                  </span>
                </div>

                {/* Title */}
                <h3 className="text-base md:text-lg font-bold text-foreground mb-2 group-hover:text-primary transition-colors tracking-tight line-clamp-2">
                  {post.title}
                </h3>
                <p className="text-xs md:text-sm text-neutral-500 dark:text-neutral-400 font-light mb-4 line-clamp-2 leading-relaxed">
                  {post.summary}
                </p>
              </div>

              {/* Interactions bar */}
              <div className="flex items-center justify-between pt-3.5 border-t border-neutral-100 dark:border-neutral-900">
                <div className="flex items-center space-x-4">
                  {/* Like Button */}
                  <button
                    onClick={(e) => handleLike(post.id, e)}
                    className={`flex items-center space-x-1.5 text-xs font-semibold transition-colors ${
                      post.isLikedByMe ? 'text-red-500' : 'text-neutral-400 hover:text-red-500'
                    }`}
                  >
                    <Heart size={14} className={post.isLikedByMe ? 'fill-red-500 text-red-500' : ''} />
                    <span>{post.likeCount}</span>
                  </button>

                  {/* Comment Count */}
                  <div className="flex items-center space-x-1.5 text-neutral-400 text-xs font-semibold">
                    <MessageSquare size={14} />
                    <span>{post.commentCount}</span>
                  </div>

                  {/* View Count */}
                  <div className="flex items-center space-x-1.5 text-neutral-400 text-xs font-semibold">
                    <Eye size={14} />
                    <span>{post.viewCount}</span>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  {/* Share button */}
                  <button
                    onClick={(e) => handleShare(post.id, e)}
                    className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-400 hover:text-foreground transition-colors relative"
                    title="Copy discussion link"
                  >
                    <Share2 size={14} />
                    {shareSuccessId === post.id && (
                      <span className="absolute bottom-full mb-1 right-0 px-2 py-0.5 bg-neutral-950 text-white rounded text-[9px] font-bold shadow-md whitespace-nowrap animate-slide-up">
                        Copied link!
                      </span>
                    )}
                  </button>

                  {/* Un-Bookmark button */}
                  <button
                    onClick={(e) => handleRemoveBookmark(post.id, e)}
                    className="p-1.5 rounded-lg hover:bg-neutral-150 dark:hover:bg-neutral-800 text-primary hover:text-red-500 transition-colors"
                    title="Remove from directory"
                  >
                    <Bookmark size={14} className="fill-current" />
                  </button>
                </div>
              </div>

            </article>
          ))}

          {/* Load older button */}
          {hasMore && (
            <button
              onClick={handleLoadMore}
              disabled={loading}
              className="w-full py-3.5 border border-border border-dashed hover:border-solid hover:bg-neutral-50 dark:hover:bg-neutral-900/30 text-xs font-bold text-neutral-500 rounded-2xl transition-all shadow-sm"
            >
              {loading ? 'Consulting bookmark node...' : 'View Older Bookmarks'}
            </button>
          )}

        </div>
      )}

    </div>
  );
};

export default SavedPostsPage;
