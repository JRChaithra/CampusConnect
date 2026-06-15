import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectCurrentUser } from '../redux/slices/authSlice';
import api from '../services/api';
import SkeletonLoader from '../components/SkeletonLoader';
import { renderRoleBadge } from '../components/CommentTree';
import { 
  Users, Search, Shield, Lock, Unlock, Calendar, 
  FileText, Heart, ShieldAlert, ArrowRight, UserCheck
} from 'lucide-react';

export const UsersDirectoryPage = () => {
  const [usersList, setUsersList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [privacyFilter, setPrivacyFilter] = useState('all'); // 'all', 'public', 'private'
  
  const currentUser = useSelector(selectCurrentUser);
  const navigate = useNavigate();

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await api.get('/users');
      setUsersList(res.data);
    } catch (e) {
      console.error('Failed to load user directory:', e);
    } finally {
      setLoading(false);
    }
  };

  const filteredUsers = usersList.filter(user => {
    const matchesSearch = user.username?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          user.email?.toLowerCase().includes(searchQuery.toLowerCase());
    
    if (privacyFilter === 'public') {
      return matchesSearch && !user.isPrivate;
    } else if (privacyFilter === 'private') {
      return matchesSearch && user.isPrivate;
    }
    return matchesSearch;
  });

  return (
    <div className="space-y-8 select-text">
      
      {/* Page Header */}
      <div className="p-6 md:p-8 rounded-3xl glass border border-border/80 shadow-md relative overflow-hidden">
        <div className="absolute top-0 right-0 w-48 h-48 rounded-full bg-primary/5 blur-3xl pointer-events-none" />
        <div className="flex flex-col md:flex-row items-center md:items-start md:space-x-6">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-primary to-cyan-500 text-white flex items-center justify-center font-bold text-2xl shadow-lg shadow-primary/10 mb-4 md:mb-0">
            <Users size={28} />
          </div>
          <div className="space-y-1 text-center md:text-left">
            <h1 className="text-xl md:text-2xl font-extrabold text-foreground Outfit">Campus Collaborators</h1>
            <p className="text-xs text-neutral-400 font-semibold leading-relaxed max-w-lg">
              Explore the profile directory of campus specialists, view contributions, and identify design visibility preferences.
            </p>
          </div>
        </div>
      </div>

      {/* Filters Area */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-center bg-white/40 dark:bg-neutral-900/10 p-4 rounded-2xl border border-border">
        {/* Search Input */}
        <div className="relative w-full sm:w-80">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-neutral-400">
            <Search size={16} />
          </span>
          <input
            type="text"
            placeholder="Search collaborators..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-border bg-white/50 dark:bg-neutral-900/40 rounded-xl outline-none focus:border-primary/50 focus:ring-4 focus:ring-primary/10 transition-all font-semibold placeholder-neutral-400 text-xs text-foreground"
          />
        </div>

        {/* Tab Filters */}
        <div className="flex bg-neutral-100 dark:bg-neutral-900/60 p-1 rounded-xl w-full sm:w-auto">
          <button
            onClick={() => setPrivacyFilter('all')}
            className={`flex-1 sm:flex-initial px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
              privacyFilter === 'all'
                ? 'bg-white dark:bg-neutral-800 text-foreground shadow-sm'
                : 'text-neutral-400 hover:text-foreground'
            }`}
          >
            All ({usersList.length})
          </button>
          <button
            onClick={() => setPrivacyFilter('public')}
            className={`flex-1 sm:flex-initial px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
              privacyFilter === 'public'
                ? 'bg-white dark:bg-neutral-800 text-foreground shadow-sm'
                : 'text-neutral-400 hover:text-foreground'
            }`}
          >
            Public ({usersList.filter(u => !u.isPrivate).length})
          </button>
          <button
            onClick={() => setPrivacyFilter('private')}
            className={`flex-1 sm:flex-initial px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
              privacyFilter === 'private'
                ? 'bg-white dark:bg-neutral-800 text-foreground shadow-sm'
                : 'text-neutral-400 hover:text-foreground'
            }`}
          >
            Private ({usersList.filter(u => u.isPrivate).length})
          </button>
        </div>
      </div>

      {/* Directory Grid */}
      {loading ? (
        <SkeletonLoader type="feed" count={3} />
      ) : filteredUsers.length === 0 ? (
        <div className="p-12 text-center rounded-3xl bg-neutral-50/50 dark:bg-card/10 border border-dashed border-border flex flex-col items-center justify-center space-y-3">
          <ShieldAlert size={32} className="text-neutral-300 dark:text-neutral-700" />
          <div>
            <h3 className="text-sm font-bold text-foreground">No collaborators found</h3>
            <p className="text-xs text-neutral-400 mt-0.5">Try adjusting your search terms or filters.</p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredUsers.map((userItem) => {
            const isSelf = currentUser?.id === userItem.id;
            const Icon = userItem.isPrivate ? Lock : Unlock;
            return (
              <div
                key={userItem.id}
                onClick={() => navigate(`/profile/${userItem.id}`)}
                className="p-5 rounded-2xl border border-border bg-white dark:bg-card/20 hover:bg-neutral-50/50 dark:hover:bg-neutral-900/20 hover:border-primary/10 transition-all shadow-sm flex flex-col justify-between cursor-pointer group"
              >
                {/* Header Section */}
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3.5">
                    {/* User Profile Avatar */}
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-primary/10 to-cyan-500/10 text-primary flex items-center justify-center font-bold text-lg uppercase group-hover:from-primary group-hover:to-cyan-500 group-hover:text-white transition-all shadow-sm">
                      {userItem.username ? userItem.username[0].toUpperCase() : 'U'}
                    </div>
                    
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-sm text-foreground group-hover:text-primary transition-colors">
                          @{userItem.username}
                        </span>
                        {isSelf && (
                          <span className="inline-flex items-center space-x-1 px-2 py-0.2 bg-primary/10 text-primary text-[8px] font-bold rounded-full uppercase">
                            <UserCheck size={8} />
                            <span>You</span>
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1 items-center">
                        {renderRoleBadge(userItem.roles)}
                      </div>
                    </div>
                  </div>

                  {/* Privacy Status Badge */}
                  <span className={`inline-flex items-center space-x-1 px-2.5 py-1 text-[9px] font-bold rounded-xl uppercase shadow-sm border ${
                    userItem.isPrivate
                      ? 'bg-amber-500/10 text-amber-500 border-amber-500/15'
                      : 'bg-emerald-500/10 text-emerald-500 border-emerald-500/15'
                  }`}>
                    <Icon size={10} />
                    <span>{userItem.isPrivate ? 'Private' : 'Public'}</span>
                  </span>
                </div>

                {/* Metrics */}
                <div className="grid grid-cols-2 gap-4 mt-6 pt-4 border-t border-neutral-100 dark:border-neutral-900 text-xs">
                  <div className="flex items-center space-x-2 text-neutral-400">
                    <FileText size={14} className="text-neutral-400" />
                    <span className="font-semibold text-foreground">{userItem.postCount}</span>
                    <span>insights</span>
                  </div>
                  <div className="flex items-center space-x-2 text-neutral-400">
                    <Heart size={14} className="text-neutral-400" />
                    <span className="font-semibold text-foreground">{userItem.totalLikes}</span>
                    <span>likes</span>
                  </div>
                </div>

                {/* Footer details */}
                <div className="flex items-center justify-between mt-4 pt-3 border-t border-neutral-100/50 dark:border-neutral-900/50 text-[10px] text-neutral-400 font-semibold">
                  <div className="flex items-center space-x-1.5">
                    <Calendar size={11} />
                    <span>Joined {new Date(userItem.createdAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}</span>
                  </div>
                  <span className="flex items-center text-primary opacity-0 group-hover:opacity-100 transition-opacity">
                    <span>View Space</span>
                    <ArrowRight size={10} className="ml-1" />
                  </span>
                </div>

              </div>
            );
          })}
        </div>
      )}

    </div>
  );
};

export default UsersDirectoryPage;
