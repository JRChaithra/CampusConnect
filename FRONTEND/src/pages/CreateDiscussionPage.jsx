import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { selectCategories } from '../redux/slices/postSlice';
import api from '../services/api';
import RichTextEditor from '../components/RichTextEditor';
import { ArrowLeft, Save, PlusCircle, AlertCircle, Info } from 'lucide-react';

export const CreateDiscussionPage = () => {
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('edit');

  const navigate = useNavigate();
  const categories = useSelector(selectCategories);

  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (editId) {
      loadPostForEdit();
    } else if (categories && categories.length > 0) {
      setCategoryId(categories[0].id.toString());
    }
  }, [editId, categories]);

  const loadPostForEdit = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/discussions/${editId}`);
      setTitle(res.data.title);
      setCategoryId(res.data.categoryId.toString());
      setContent(res.data.content);
    } catch (err) {
      console.error('Failed to load post for edit:', err);
      setError('Could not retrieve the post data for editing.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!title.trim()) {
      setError('Please provide a descriptive title.');
      return;
    }
    if (!categoryId) {
      setError('Please select a discussion category.');
      return;
    }
    if (!content.trim()) {
      setError('Content body cannot be empty.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        title: title,
        content: content,
        categoryId: parseInt(categoryId, 10)
      };

      if (editId) {
        await api.put(`/discussions/${editId}`, payload);
        navigate(`/discussions/${editId}`);
      } else {
        const res = await api.post('/discussions', payload);
        navigate(`/discussions/${res.data.id}`);
      }
    } catch (err) {
      console.error('Error saving discussion:', err);
      setError(err.response?.data?.message || 'Failed to save the discussion. Please check your inputs.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 select-text">
      
      {/* Return back link */}
      <button
        onClick={() => navigate(-1)}
        className="flex items-center space-x-1.5 text-xs font-bold text-neutral-400 hover:text-foreground transition-colors"
      >
        <ArrowLeft size={14} />
        <span>Cancel and Return</span>
      </button>

      <div className="mb-6">
        <h1 className="text-2xl md:text-3xl font-extrabold text-foreground tracking-tight Outfit">
          {editId ? 'Edit Discussion Thread' : 'Launch New Discussion'}
        </h1>
        <p className="text-xs md:text-sm text-neutral-400">
          {editId 
            ? 'Refine your systems architectural blueprint and re-submit for critique.' 
            : 'Formulate an elegant design proposal or system query to engage the collaborative knowledge pool.'}
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-xs flex items-center space-x-2 animate-slide-up">
          <AlertCircle size={16} className="flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Main submission form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        
        {/* Title and Category Row */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          
          {/* Title Text input */}
          <div className="md:col-span-8 space-y-1.5">
            <label className="text-xs font-bold text-neutral-500 uppercase tracking-wider pl-1">Discussion Title</label>
            <input
              type="text"
              placeholder="e.g. Scaling WebSockets to 500k active users on Spring Boot using Redis Streams..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-4 py-2.5 text-sm rounded-xl border border-border bg-white dark:bg-card/45 text-foreground outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary placeholder-neutral-400 transition-all font-semibold"
              required
            />
          </div>

          {/* Category Selector dropdown */}
          <div className="md:col-span-4 space-y-1.5">
            <label className="text-xs font-bold text-neutral-500 uppercase tracking-wider pl-1">Target Category</label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full px-4 py-2.5 text-sm rounded-xl border border-border bg-white dark:bg-card/45 text-foreground outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all font-semibold cursor-pointer"
              required
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id} className="dark:bg-card text-foreground">
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

        </div>

        {/* Rich Text Editor */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between pl-1">
            <label className="text-xs font-bold text-neutral-500 uppercase tracking-wider">Content Body</label>
            <div className="flex items-center space-x-1 text-[10px] text-neutral-400 font-semibold">
              <Info size={11} />
              <span>Supporting markdown rich formatting and code syntax highlighters.</span>
            </div>
          </div>
          
          <RichTextEditor
            value={content}
            onChange={setContent}
            placeholder="Outline your architectural challenge, paste relevant configurations, or specify deep microservice interfaces..."
          />
        </div>

        {/* Submit row */}
        <div className="flex items-center justify-end space-x-3 pt-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="px-5 py-2.5 rounded-xl border border-border hover:bg-neutral-50 dark:hover:bg-neutral-900 text-xs font-bold text-neutral-500 transition-all"
          >
            Cancel
          </button>
          
          <button
            type="submit"
            disabled={loading}
            className="flex items-center space-x-1.5 px-6 py-2.5 bg-primary text-white hover:bg-primary-hover text-xs font-bold rounded-xl shadow-lg shadow-primary/10 disabled:opacity-50 transition-all"
          >
            {loading ? (
              <span>Saving post data...</span>
            ) : (
              <>
                {editId ? <Save size={14} /> : <PlusCircle size={14} />}
                <span>{editId ? 'Save Blueprint' : 'Launch Thread'}</span>
              </>
            )}
          </button>
        </div>

      </form>

    </div>
  );
};

export default CreateDiscussionPage;
