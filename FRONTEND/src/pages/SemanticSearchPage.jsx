import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { selectCategories } from '../redux/slices/postSlice';
import { selectIsAuthenticated } from '../redux/slices/authSlice';
import api from '../services/api';
import SkeletonLoader from '../components/SkeletonLoader';
import { 
  Search, Layers, Sparkles, AlertCircle, Heart, 
  MessageSquare, Eye, Bookmark, Share2, ShieldCheck 
} from 'lucide-react';

export const SemanticSearchPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryParam = searchParams.get('q') || '';

  const dispatch = useDispatch();
  const categories = useSelector(selectCategories);
  const isAuthenticated = useSelector(selectIsAuthenticated);

  const [query, setQuery] = useState(queryParam);
  const [categoryId, setCategoryId] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [shareSuccessId, setShareSuccessId] = useState(null);

  useEffect(() => {
    setQuery(queryParam);
    if (queryParam) {
      triggerSearch(queryParam, categoryId);
    } else {
      setResults([]);
    }
  }, [queryParam]);

  const triggerSearch = async (searchQuery, catFilterId) => {
    if (!searchQuery.trim()) return;
    setLoading(true);
    setError('');
    
    try {
      const params = { q: searchQuery, limit: 12 };
      if (catFilterId) {
        params.categoryId = parseInt(catFilterId, 10);
      }
      
      const res = await api.get('/search', { params });
      setResults(res.data);
    } catch (err) {
      console.error('Failed to run semantic query:', err);
      setError('The vector parsing layer could not process this prompt. Please check your query or server logs.');
    } finally {
      setLoading(false);
    }
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSearchParams({ q: query });
    triggerSearch(query, categoryId);
  };

  const handleLike = async (postId, index, e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) return;

    // Optimistic toggle in local page state
    const updatedResults = [...results];
    const item = updatedResults[index];
    const nextLiked = !item.post.isLikedByMe;
    item.post.isLikedByMe = nextLiked;
    item.post.likeCount += nextLiked ? 1 : -1;
    setResults(updatedResults);

    try {
      await api.post(`/discussions/${postId}/like`);
    } catch (err) {
      console.error(err);
      // Revert state
      item.post.isLikedByMe = !nextLiked;
      item.post.likeCount += !nextLiked ? 1 : -1;
      setResults([...updatedResults]);
    }
  };

  const handleBookmark = async (postId, index, e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) return;

    const updatedResults = [...results];
    const item = updatedResults[index];
    const nextSaved = !item.post.isSavedByMe;
    item.post.isSavedByMe = nextSaved;
    setResults(updatedResults);

    try {
      await api.post(`/discussions/${postId}/save`);
    } catch (err) {
      console.error(err);
      item.post.isSavedByMe = !nextSaved;
      setResults([...updatedResults]);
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
    <div className="space-y-8 select-text">
      
      {/* Introduction Header */}
      <div className="max-w-xl">
        <h1 className="text-2xl md:text-3xl font-extrabold text-foreground tracking-tight flex items-center space-x-2 Outfit">
          <Sparkles className="text-primary animate-pulse" size={24} />
          <span>AI-Powered Semantic Engine</span>
        </h1>
        <p className="text-xs md:text-sm text-neutral-400 mt-2 leading-relaxed">
          Leverage high-dimensional Vector embeddings. Type questions naturally (e.g. <em>"how do we handle horizontal scaling"</em>) to calculate cosine similarity matches in real time.
        </p>
      </div>

      {/* Modern Search bar Form card */}
      <form onSubmit={handleFormSubmit} className="glass p-5 md:p-6 rounded-3xl border border-border/80 shadow-md space-y-4">
        
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {/* Main search Prompt field */}
          <div className="md:col-span-8 flex items-center space-x-2.5 bg-neutral-50 dark:bg-neutral-900 border border-border px-4 py-2.5 rounded-xl transition-all focus-within:ring-2 focus-within:ring-primary/20">
            <Search size={18} className="text-neutral-400" />
            <input
              type="text"
              placeholder="Query system concepts: docker database replications, websocket clusters..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="bg-transparent border-0 text-sm outline-none w-full text-foreground placeholder-neutral-400 font-medium"
              required
            />
          </div>

          {/* Category Narrower */}
          <div className="md:col-span-4 flex items-center space-x-2 bg-neutral-50 dark:bg-neutral-900 border border-border px-3 py-2 rounded-xl">
            <Layers size={16} className="text-neutral-400" />
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="bg-transparent border-0 text-xs font-semibold outline-none w-full text-foreground cursor-pointer"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id} className="dark:bg-neutral-950">
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Action button */}
        <div className="flex items-center justify-between pt-2">
          <div className="flex items-center space-x-1.5 text-[10px] text-neutral-400 font-semibold pl-1">
            <ShieldCheck size={13} className="text-green-500" />
            <span>Hybrid offline Locality-Sensitive Hashing simulator is active.</span>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex items-center space-x-1.5 px-6 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl shadow-md shadow-primary/10 transition-all disabled:opacity-50"
          >
            <span>{loading ? 'Consulting AI Vector Index...' : 'Analyze Semantic Space'}</span>
          </button>
        </div>

      </form>

      {/* Error display */}
      {error && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-xs flex items-center space-x-2 animate-slide-up">
          <AlertCircle size={16} className="flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Results Rendering block */}
      {loading ? (
        <div className="space-y-4">
          <SkeletonLoader type="feed" count={3} />
        </div>
      ) : results.length === 0 && queryParam ? (
        <div className="p-12 text-center rounded-3xl bg-neutral-50/50 dark:bg-card/25 border border-dashed border-border flex flex-col items-center justify-center space-y-3">
          <AlertCircle size={32} className="text-neutral-400" />
          <div>
            <h3 className="text-sm font-bold text-foreground">Zero vector candidates matched</h3>
            <p className="text-xs text-neutral-400 mt-1 max-w-xs leading-relaxed">
              No discussions fell inside the high-dimensional cosine similarity threshold for that query. Try broader keywords!
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {results.map((item, index) => {
            const post = item.post;
            const matchPercentage = Math.round(item.relevanceScore * 100);
            
            // Tailor score badge color based on strength
            let scoreBadgeColor = 'from-emerald-500 to-teal-500 text-white';
            if (matchPercentage < 40) {
              scoreBadgeColor = 'from-neutral-500 to-gray-500 text-white';
            } else if (matchPercentage < 70) {
              scoreBadgeColor = 'from-violet-500 to-primary text-white';
            }

            return (
              <Link
                key={post.id}
                to={`/discussions/${post.id}`}
                className="block p-5 md:p-6 rounded-2xl border border-border/80 bg-white dark:bg-card/20 hover:bg-neutral-50/50 dark:hover:bg-neutral-900/20 transition-all hover:border-primary/10 shadow-sm relative group"
              >
                <div className="flex flex-col justify-between h-full">
                  
                  {/* Top Header Row with Similarity score gauge */}
                  <div className="flex items-center justify-between mb-3.5">
                    <div className="flex items-center space-x-2.5 text-[11px] text-neutral-400">
                      <span className="font-bold text-neutral-700 dark:text-neutral-300">@{post.authorName}</span>
                      <span>•</span>
                      <span>{new Date(post.createdAt).toLocaleDateString(undefined, { dateStyle: 'short' })}</span>
                    </div>

                    <div className={`flex items-center space-x-1 px-3 py-1 bg-gradient-to-r ${scoreBadgeColor} font-black tracking-tight rounded-xl text-[10px] shadow-sm uppercase`}>
                      <span>{matchPercentage}% Cosine Match</span>
                    </div>
                  </div>

                  {/* Title & Summary */}
                  <div>
                    <h3 className="text-base md:text-lg font-bold text-foreground mb-2 group-hover:text-primary transition-colors tracking-tight line-clamp-2">
                      {post.title}
                    </h3>
                    <p className="text-xs md:text-sm text-neutral-500 dark:text-neutral-400 font-light mb-4 line-clamp-2 leading-relaxed">
                      {post.summary}
                    </p>
                  </div>

                  {/* Footer interactions */}
                  <div className="flex items-center justify-between pt-3.5 border-t border-neutral-100 dark:border-neutral-900">
                    <div className="flex items-center space-x-4">
                      {/* Likes count */}
                      <button
                        onClick={(e) => handleLike(post.id, index, e)}
                        className={`flex items-center space-x-1.5 text-xs font-semibold transition-colors ${
                          post.isLikedByMe ? 'text-red-500' : 'text-neutral-400 hover:text-red-500'
                        }`}
                      >
                        <Heart size={14} className={post.isLikedByMe ? 'fill-red-500 text-red-500' : ''} />
                        <span>{post.likeCount}</span>
                      </button>

                      {/* Comments count */}
                      <div className="flex items-center space-x-1.5 text-neutral-400 text-xs font-semibold">
                        <MessageSquare size={14} />
                        <span>{post.commentCount}</span>
                      </div>

                      {/* Views count */}
                      <div className="flex items-center space-x-1.5 text-neutral-400 text-xs font-semibold">
                        <Eye size={14} />
                        <span>{post.viewCount}</span>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2">
                      {/* Share link copy */}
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

                      {/* Bookmark save */}
                      <button
                        onClick={(e) => handleBookmark(post.id, index, e)}
                        className={`p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors ${
                          post.isSavedByMe ? 'text-primary' : 'text-neutral-400 hover:text-primary'
                        }`}
                        title="Save discussion"
                      >
                        <Bookmark size={14} className={post.isSavedByMe ? 'fill-current' : ''} />
                      </button>
                    </div>

                  </div>

                </div>
              </Link>
            );
          })}
        </div>
      )}

    </div>
  );
};

export default SemanticSearchPage;
