import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { 
  setActiveDiscussion, setActiveCommentsTree, addCommentToTree,
  toggleLikePostInStore, toggleSavePostInStore, setCommentsLoading, setPostsLoading 
} from '../redux/slices/postSlice';
import { selectCurrentUser, selectIsAuthenticated } from '../redux/slices/authSlice';
import api from '../services/api';
import CommentTree, { renderRoleBadge } from '../components/CommentTree';
import SkeletonLoader from '../components/SkeletonLoader';
import { parseMarkdownToHtml } from '../utils/markdown';
import { 
  ArrowLeft, Heart, MessageSquare, Eye, Pin, Bookmark, Share2, 
  Trash2, Edit, AlertOctagon, Send, CornerDownRight, Flag 
} from 'lucide-react';

export const DiscussionDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const post = useSelector((state) => state.posts.activeDiscussion);
  const comments = useSelector((state) => state.posts.activeCommentsTree);
  const loading = useSelector((state) => state.posts.loading);
  const commentsLoading = useSelector((state) => state.posts.commentsLoading);
  const currentUser = useSelector(selectCurrentUser);
  const isAuthenticated = useSelector(selectIsAuthenticated);

  const [newCommentText, setNewCommentText] = useState('');
  const [reportReason, setReportReason] = useState('');
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportSuccess, setReportSuccess] = useState(false);
  const [shareSuccess, setShareSuccess] = useState(false);

  useEffect(() => {
    loadPostData();
  }, [id]);

  const loadPostData = async () => {
    dispatch(setPostsLoading(true));
    dispatch(setCommentsLoading(true));
    try {
      // 1. Fetch Post Detail
      const postRes = await api.get(`/discussions/${id}`);
      dispatch(setActiveDiscussion(postRes.data));

      // 2. Fetch comments tree
      const commentsRes = await api.get(`/comments/post/${id}`);
      dispatch(setActiveCommentsTree(commentsRes.data));
    } catch (e) {
      console.error('Failed to load discussion details:', e);
      navigate('/');
    } finally {
      dispatch(setPostsLoading(false));
      dispatch(setCommentsLoading(false));
    }
  };

  const handleLike = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    const currentLiked = post.isLikedByMe;
    dispatch(toggleLikePostInStore({ postId: post.id, liked: !currentLiked }));
    try {
      await api.post(`/discussions/${post.id}/like`);
    } catch (e) {
      console.error('Failed to toggle like:', e);
      dispatch(toggleLikePostInStore({ postId: post.id, liked: currentLiked }));
    }
  };

  const handleBookmark = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    const currentSaved = post.isSavedByMe;
    dispatch(toggleSavePostInStore({ postId: post.id, saved: !currentSaved }));
    try {
      await api.post(`/discussions/${post.id}/save`);
    } catch (e) {
      console.error('Failed to toggle save:', e);
      dispatch(toggleSavePostInStore({ postId: post.id, saved: currentSaved }));
    }
  };

  const handlePin = async () => {
    const nextPin = !post.isPinned;
    try {
      await api.put(`/discussions/${post.id}/pin`, null, {
        params: { pin: nextPin }
      });
      dispatch(setActiveDiscussion({ ...post, isPinned: nextPin }));
    } catch (e) {
      console.error('Failed to toggle pin:', e);
    }
  };

  const handleDeletePost = async () => {
    if (window.confirm('Are you absolutely sure you want to delete this discussion thread? This cannot be undone.')) {
      try {
        await api.delete(`/discussions/${post.id}`);
        navigate('/');
      } catch (e) {
        console.error('Failed to delete post:', e);
      }
    }
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href)
      .then(() => {
        setShareSuccess(true);
        setTimeout(() => setShareSuccess(false), 2000);
      });
  };

  // Add Comment (Root or Nested)
  const handleAddComment = async (parentId = null, text = null) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    
    const content = text || newCommentText;
    if (!content.trim()) return;

    try {
      const res = await api.post(`/comments/post/${post.id}`, {
        content: content,
        parentId: parentId
      });
      
      // Add node into local tree store
      dispatch(addCommentToTree(res.data));
      
      if (!parentId) {
        setNewCommentText('');
      }
    } catch (e) {
      console.error('Failed to add comment:', e);
    }
  };

  const handleEditComment = async (commentId, content) => {
    try {
      const res = await api.put(`/comments/${commentId}`, { content });
      // Reload comments tree to sync full sorting/rendering
      const commentsRes = await api.get(`/comments/post/${post.id}`);
      dispatch(setActiveCommentsTree(commentsRes.data));
    } catch (e) {
      console.error('Failed to update comment:', e);
    }
  };

  const handleDeleteComment = async (commentId) => {
    if (window.confirm('Delete this comment?')) {
      try {
        await api.delete(`/comments/${commentId}`);
        // Reload comments tree
        const commentsRes = await api.get(`/comments/post/${post.id}`);
        dispatch(setActiveCommentsTree(commentsRes.data));
      } catch (e) {
        console.error('Failed to delete comment:', e);
      }
    }
  };

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    if (!reportReason.trim()) return;
    try {
      await api.post(`/discussions/${post.id}/report`, {
        reason: reportReason
      });
      setReportSuccess(true);
      setReportReason('');
      setTimeout(() => {
        setShowReportModal(false);
        setReportSuccess(false);
      }, 2000);
    } catch (err) {
      console.error('Failed to file report:', err);
    }
  };

  const isAuthor = currentUser?.id === post?.authorId;
  const isAdmin = currentUser?.roles?.includes('ROLE_ADMIN');
  const isModerator = currentUser?.roles?.some(r => ['ROLE_ADMIN', 'ROLE_CREATOR', 'ROLE_MODERATOR'].includes(r));

  if (loading || !post) {
    return <SkeletonLoader type="discussion" />;
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto select-text">
      
      {/* Back to feed button */}
      <button 
        onClick={() => navigate(-1)}
        className="flex items-center space-x-1.5 text-xs font-bold text-neutral-400 hover:text-foreground transition-colors"
      >
        <ArrowLeft size={14} />
        <span>Return to Feed</span>
      </button>

      {/* Main post layout */}
      <article className="p-6 md:p-8 rounded-3xl relative overflow-hidden glass shadow-md">
        
        {/* Pinned banner ornament */}
        {post.isPinned && (
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-300" />
        )}

        {/* Header line metadata */}
        <div className="flex items-center justify-between mb-5 text-[11px] md:text-xs text-neutral-500">
          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-1.5">
              <span className="font-bold text-neutral-700 dark:text-neutral-300">@{post.authorName}</span>
              {renderRoleBadge(post.authorRoles)}
            </div>
            <span>•</span>
            <span>{new Date(post.createdAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}</span>
            {post.isPinned && (
              <span className="flex items-center space-x-1 text-amber-500 font-bold px-2 py-0.5 bg-amber-500/10 rounded-full text-[9px]">
                <Pin size={10} className="fill-current" />
                <span>Pinned Insight</span>
              </span>
            )}
          </div>
          
          <span className="px-3 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-900 font-bold tracking-tight text-neutral-600 dark:text-neutral-400 uppercase text-[10px]">
            {post.categoryName}
          </span>
        </div>

        {/* Title */}
        <h1 className="text-2xl md:text-3xl font-extrabold text-foreground tracking-tight mb-6 leading-tight">
          {post.title}
        </h1>

        {/* Core Rich HTML Content block */}
        <div 
          className="rich-content text-neutral-700 dark:text-neutral-300 leading-relaxed font-light text-sm md:text-base border-b border-border/60 pb-6 mb-6"
          dangerouslySetInnerHTML={{ __html: parseMarkdownToHtml(post.content) }}
        />

        {/* Post Actions Footer */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            
            {/* Like */}
            <button
              onClick={handleLike}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all ${
                post.isLikedByMe 
                  ? 'bg-red-500/10 border-red-500/20 text-red-500 shadow-sm' 
                  : 'border-border text-neutral-400 hover:text-red-500 hover:bg-neutral-50 dark:hover:bg-neutral-900'
              }`}
            >
              <Heart 
                size={14} 
                className={post.isLikedByMe ? 'fill-red-500 text-red-500' : ''}
              />
              <span>{post.likeCount} Likes</span>
            </button>

            {/* Comments Counter display */}
            <div className="flex items-center space-x-1.5 px-3 py-1.5 border border-border rounded-xl text-neutral-400 text-xs font-bold">
              <MessageSquare size={14} />
              <span>{post.commentCount} Comments</span>
            </div>

            {/* Views counter */}
            <div className="flex items-center space-x-1.5 px-3 py-1.5 text-neutral-400 text-xs font-semibold">
              <Eye size={14} />
              <span>{post.viewCount} Views</span>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            
            {/* Copy share link */}
            <button
              onClick={handleShare}
              className="p-2 rounded-xl border border-border text-neutral-400 hover:text-foreground hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-colors relative"
              title="Copy share link"
            >
              <Share2 size={15} />
              {shareSuccess && (
                <span className="absolute bottom-full mb-1.5 right-0 px-2 py-0.5 bg-neutral-950 text-white rounded text-[9px] font-bold shadow-md whitespace-nowrap animate-slide-up">
                  Copied link!
                </span>
              )}
            </button>

            {/* Bookmark */}
            <button
              onClick={handleBookmark}
              className={`p-2 rounded-xl border transition-colors ${
                post.isSavedByMe 
                  ? 'border-primary/20 bg-primary/10 text-primary' 
                  : 'border-border text-neutral-400 hover:text-primary hover:bg-neutral-50 dark:hover:bg-neutral-900'
              }`}
              title="Save Post"
            >
              <Bookmark size={15} className={post.isSavedByMe ? 'fill-current' : ''} />
            </button>

            {/* Pin action for moderators */}
            {isModerator && (
              <button
                onClick={handlePin}
                className={`p-2 rounded-xl border transition-colors ${
                  post.isPinned 
                    ? 'border-amber-500/20 bg-amber-500/10 text-amber-500' 
                    : 'border-border text-neutral-400 hover:text-amber-500 hover:bg-neutral-50 dark:hover:bg-neutral-900'
                }`}
                title="Toggle Pin"
              >
                <Pin size={15} className={post.isPinned ? 'fill-current' : ''} />
              </button>
            )}

            {/* Edit / Delete actions for Author or Moderator */}
            {isAuthor && (
              <Link
                to={`/discussions/create?edit=${post.id}`}
                className="p-2 rounded-xl border border-border text-neutral-400 hover:text-primary hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-colors"
                title="Edit Thread"
              >
                <Edit size={15} />
              </Link>
            )}

            {(isAuthor || isAdmin) && (
              <button
                onClick={handleDeletePost}
                className="p-2 rounded-xl border border-border text-neutral-400 hover:text-red-500 hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-colors"
                title="Delete Thread"
              >
                <Trash2 size={15} />
              </button>
            )}

            {/* Report flag modal trigger */}
            {isAuthenticated && !isAuthor && (
              <button
                onClick={() => setShowReportModal(true)}
                className="p-2 rounded-xl border border-border text-neutral-400 hover:text-red-500 hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-colors"
                title="Report Post"
              >
                <Flag size={15} />
              </button>
            )}

          </div>
        </div>

      </article>

      {/* Report Modal */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in">
          <div className="w-full max-w-md bg-white dark:bg-card border border-border rounded-3xl p-6 shadow-2xl animate-slide-up relative">
            <h3 className="text-base font-extrabold text-foreground mb-2 flex items-center space-x-2">
              <AlertOctagon size={18} className="text-red-500" />
              <span>Flag content violation</span>
            </h3>
            <p className="text-xs text-neutral-400 mb-4 leading-relaxed">
              Moderators will inspect this discussion node immediately. Please state precisely what standard this post violates (e.g. spam, security leaks).
            </p>

            {reportSuccess ? (
              <div className="py-4 text-center text-sm font-semibold text-green-500">
                Report filed successfully. Thank you.
              </div>
            ) : (
              <form onSubmit={handleReportSubmit} className="space-y-4">
                <textarea
                  rows="3"
                  placeholder="The content leaks production API tokens in line 42 code block..."
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full p-3 text-sm rounded-xl border border-border bg-neutral-50 dark:bg-neutral-900 text-foreground outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary placeholder-neutral-400 resize-none"
                  required
                />
                <div className="flex items-center justify-end space-x-2">
                  <button
                    type="button"
                    onClick={() => setShowReportModal(false)}
                    className="px-4 py-2 bg-neutral-200 dark:bg-neutral-800 text-foreground text-xs font-bold rounded-xl"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white text-xs font-bold rounded-xl shadow-md"
                  >
                    File Report
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* COMMENTING SECTION VIEW                             */}
      {/* ==================================================== */}
      <section className="space-y-6">
        <h2 className="text-lg font-extrabold text-foreground tracking-tight pl-1">
          Discussion Thread
        </h2>

        {/* Add comment entry panel */}
        {isAuthenticated ? (
          <div className="p-4 rounded-2xl flex items-start space-x-3.5 shadow-md glass">
            <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs uppercase flex-shrink-0">
              {currentUser.username ? currentUser.username[0].toUpperCase() : 'U'}
            </div>
            
            <div className="flex-1 space-y-3">
              <textarea
                rows="2"
                placeholder="Share your technical opinion or suggestion..."
                value={newCommentText}
                onChange={(e) => setNewCommentText(e.target.value)}
                className="w-full text-sm bg-transparent border-0 outline-none placeholder-neutral-400 text-foreground resize-none leading-relaxed"
              />
              <div className="flex items-center justify-between pt-2 border-t border-neutral-100 dark:border-neutral-900">
                <span className="text-[10px] text-neutral-400">Supporting markdown plaintext inputs</span>
                <button
                  onClick={() => handleAddComment(null)}
                  disabled={!newCommentText.trim()}
                  className="flex items-center space-x-1 px-4 py-1.5 bg-primary text-white text-xs font-bold rounded-xl hover:bg-primary-hover shadow-sm disabled:opacity-50 transition-all"
                >
                  <Send size={12} />
                  <span>Send Comment</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-4 text-center rounded-2xl border border-border bg-neutral-50/50 dark:bg-card/10 text-xs text-neutral-500">
            Please{' '}
            <Link to="/login" className="text-primary font-bold hover:underline">
              log in
            </Link>{' '}
            to join this technical system review session.
          </div>
        )}

        {/* Comments Tree list render */}
        {commentsLoading ? (
          <div className="space-y-3 pl-2">
            <SkeletonLoader type="feed" count={2} />
          </div>
        ) : (
          <div className="pl-1">
            <CommentTree
              comments={comments}
              currentUserId={currentUser?.id}
              userRoles={currentUser?.roles || []}
              onAddReply={handleAddComment}
              onEditComment={handleEditComment}
              onDeleteComment={handleDeleteComment}
            />
          </div>
        )}
      </section>

    </div>
  );
};

export default DiscussionDetailPage;
