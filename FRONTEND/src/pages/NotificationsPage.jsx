import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { 
  selectNotificationsList, setNotificationsList, markReadInStore, 
  markAllReadInStore, setUnreadCount, setNotifLoading 
} from '../redux/slices/notificationSlice';
import api from '../services/api';
import SkeletonLoader from '../components/SkeletonLoader';
import { 
  Bell, CheckCheck, Inbox, Heart, MessageSquare, 
  ShieldAlert, Clock, ChevronRight, Eye 
} from 'lucide-react';

export const NotificationsPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  
  const notifications = useSelector(selectNotificationsList);
  const loading = useSelector((state) => state.notifications.loading);

  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);

  useEffect(() => {
    loadNotifications(0, true);
  }, []);

  const loadNotifications = async (pageNum, isReset = false) => {
    dispatch(setNotifLoading(pageNum === 0));
    try {
      const res = await api.get('/notifications', {
        params: {
          page: pageNum,
          size: 15
        }
      });
      
      dispatch(setNotificationsList({
        content: res.data.content,
        first: pageNum === 0 || isReset
      }));
      setHasMore(!res.data.last);
      setPage(pageNum);

      // Re-sync unread count
      const countRes = await api.get('/notifications/unread-count');
      dispatch(setUnreadCount(countRes.data.unreadCount));
    } catch (e) {
      console.error('Failed to load notifications:', e);
    } finally {
      dispatch(setNotifLoading(false));
    }
  };

  const handleLoadMore = () => {
    if (!loading && hasMore) {
      loadNotifications(page + 1, false);
    }
  };

  const handleMarkAsRead = async (notifId, postId) => {
    try {
      await api.put(`/notifications/${notifId}/read`);
      dispatch(markReadInStore(notifId));
      if (postId) {
        navigate(`/discussions/${postId}`);
      }
    } catch (e) {
      console.error('Error marking notification as read:', e);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await api.put('/notifications/read-all');
      dispatch(markAllReadInStore());
    } catch (e) {
      console.error('Error marking all notifications as read:', e);
    }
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
    return `${diffInDays} days ago`;
  };

  // Helper to determine notification icon
  const getNotificationIcon = (type) => {
    switch (type) {
      case 'LIKE':
        return <Heart className="text-red-500 fill-red-500" size={16} />;
      case 'COMMENT':
      case 'REPLY':
        return <MessageSquare className="text-primary fill-primary/10" size={16} />;
      case 'SYSTEM':
      case 'MODERATION':
        return <ShieldAlert className="text-amber-500" size={16} />;
      default:
        return <Bell className="text-neutral-400" size={16} />;
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 select-text">
      
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-foreground tracking-tight flex items-center space-x-2 Outfit">
            <Bell className="text-primary" size={24} />
            <span>Activity Feed</span>
          </h1>
          <p className="text-xs md:text-sm text-neutral-400 mt-1">
            Real-time alerts generated across your active discussion nodes.
          </p>
        </div>

        {notifications.some(n => !n.read) && (
          <button
            onClick={handleMarkAllAsRead}
            className="flex items-center space-x-1.5 px-4 py-2 bg-neutral-100 dark:bg-neutral-900 hover:bg-neutral-200 dark:hover:bg-neutral-800 text-xs font-bold text-neutral-600 dark:text-neutral-300 rounded-xl transition-all shadow-sm"
          >
            <CheckCheck size={14} />
            <span>Mark all read</span>
          </button>
        )}
      </div>

      {/* Notifications list block */}
      {loading && page === 0 ? (
        <div className="space-y-3">
          <SkeletonLoader type="feed" count={3} />
        </div>
      ) : notifications.length === 0 ? (
        <div className="p-16 text-center rounded-3xl bg-neutral-50/50 dark:bg-card/25 border border-dashed border-border flex flex-col items-center justify-center space-y-4">
          <Inbox size={42} className="text-neutral-300 dark:text-neutral-700" />
          <div className="max-w-xs space-y-1">
            <h3 className="text-sm font-bold text-foreground">Inbox is pristine</h3>
            <p className="text-xs text-neutral-400 leading-relaxed">
              No live updates have been registered yet. Your content reviews will appear here.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((notif) => (
            <div
              key={notif.id}
              onClick={() => handleMarkAsRead(notif.id, notif.targetPostId)}
              className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-start justify-between relative group ${
                notif.read 
                  ? 'bg-white dark:bg-card/20 border-border/80 text-neutral-600 dark:text-neutral-400' 
                  : 'bg-primary/[0.02] border-primary/20 text-foreground font-medium shadow-sm hover:bg-primary/[0.04]'
              }`}
            >
              
              {/* Left indicator blue dot */}
              {!notif.read && (
                <div className="absolute left-2.5 top-[22px] w-2 h-2 rounded-full bg-primary animate-pulse" />
              )}

              <div className="flex items-start space-x-3.5 pl-3">
                {/* Visual Icon descriptor */}
                <div className="w-8 h-8 rounded-xl bg-neutral-100 dark:bg-neutral-900 border border-border/40 flex items-center justify-center flex-shrink-0 mt-0.5">
                  {getNotificationIcon(notif.type)}
                </div>

                <div className="space-y-1 min-w-0">
                  <p className="text-xs md:text-sm text-neutral-800 dark:text-neutral-200 leading-relaxed pl-0.5">
                    {notif.message}
                  </p>
                  
                  <div className="flex items-center space-x-2 pl-0.5 text-[10px] text-neutral-400">
                    <Clock size={11} />
                    <span>{formatDistanceToNow(notif.createdAt)}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-2.5 self-center">
                <span className="text-[10px] text-neutral-400 font-bold uppercase opacity-0 group-hover:opacity-100 transition-opacity">
                  Inspect
                </span>
                <ChevronRight size={16} className="text-neutral-400 flex-shrink-0" />
              </div>

            </div>
          ))}

          {/* Load older button */}
          {hasMore && (
            <button
              onClick={handleLoadMore}
              disabled={loading}
              className="w-full py-3.5 border border-border border-dashed hover:border-solid hover:bg-neutral-50 dark:hover:bg-neutral-900/30 text-xs font-bold text-neutral-500 rounded-2xl transition-all shadow-sm"
            >
              {loading ? 'Consulting alert node...' : 'View Older Alerts'}
            </button>
          )}

        </div>
      )}

    </div>
  );
};

export default NotificationsPage;
