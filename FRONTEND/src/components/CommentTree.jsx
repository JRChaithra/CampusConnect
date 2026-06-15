import React, { useState } from 'react';
import { MessageSquare, Heart, Edit, Trash2, Reply, Send, CornerDownRight } from 'lucide-react';

export const renderRoleBadge = (roles) => {
  if (!roles || roles.length === 0) return null;
  if (roles.includes('ROLE_ADMIN')) {
    return (
      <span className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 text-[9px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wider">
        Admin
      </span>
    );
  }
  if (roles.includes('ROLE_CREATOR') || roles.includes('ROLE_MODERATOR')) {
    return (
      <span className="bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 text-[9px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wider">
        Moderator
      </span>
    );
  }
  return (
    <span className="bg-neutral-500/10 text-neutral-500 dark:text-neutral-400 border border-neutral-500/15 text-[9px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wider">
      User
    </span>
  );
};

export const CommentTree = ({ comments, currentUserId, userRoles = [], onAddReply, onEditComment, onDeleteComment }) => {
  
  // Custom single node comment renderer to support deep recursive nesting
  const CommentNodeItem = ({ node, depth = 0 }) => {
    const [isReplying, setIsReplying] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [replyText, setReplyText] = useState('');
    const [editText, setEditText] = useState(node.content);

    const isOwner = node.userId === currentUserId;
    const isAdmin = userRoles.includes('ROLE_ADMIN');
    const isCreator = userRoles.includes('ROLE_CREATOR');
    const canDelete = isOwner || isAdmin || isCreator;
    const canEdit = isOwner && !node.deleted;

    const handleReplySubmit = (e) => {
      e.preventDefault();
      if (!replyText.trim()) return;
      onAddReply(node.id, replyText);
      setReplyText('');
      setIsReplying(false);
    };

    const handleEditSubmit = (e) => {
      e.preventDefault();
      if (!editText.trim()) return;
      onEditComment(node.id, editText);
      setIsEditing(false);
    };

    const formatDate = (dateStr) => {
      if (!dateStr) return '';
      const date = new Date(dateStr);
      return date.toLocaleDateString(undefined, { hour: '2-digit', minute: '2-digit' });
    };

    return (
      <div className={`group flex flex-col mb-4 ${depth > 0 ? 'ml-6 mt-3 border-l-2 border-primary/10 pl-4 relative' : ''}`}>
        
        {/* Reply vertical line connector decoration */}
        {depth > 0 && (
          <div className="absolute left-[-2px] top-4 w-4 h-6 border-b-2 border-l-2 border-primary/10 rounded-bl-lg pointer-events-none" />
        )}

        <div className="glass p-4 rounded-2xl relative transition-all duration-300 hover:border-primary/20 bg-white/40 dark:bg-card/40">
          
          {/* Header Metadata */}
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center space-x-2">
              <div className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs uppercase shadow-sm">
                {node.username ? node.username[0].toUpperCase() : 'U'}
              </div>
              <div className="flex flex-col">
                <div className="flex items-center space-x-1.5">
                  <span className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                    {node.username}
                  </span>
                  {renderRoleBadge(node.userRoles)}
                </div>
                <span className="text-[10px] text-neutral-400">
                  {formatDate(node.createdAt)}
                </span>
              </div>
            </div>

            {/* Quick action buttons */}
            <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
              {canEdit && (
                <button
                  onClick={() => setIsEditing(!isEditing)}
                  className="p-1 rounded-md text-neutral-400 hover:text-primary hover:bg-neutral-100 dark:hover:bg-neutral-850"
                  title="Edit comment"
                >
                  <Edit size={13} />
                </button>
              )}
              {canDelete && !node.deleted && (
                <button
                  onClick={() => onDeleteComment(node.id)}
                  className="p-1 rounded-md text-neutral-400 hover:text-red-500 hover:bg-neutral-100 dark:hover:bg-neutral-850"
                  title="Delete comment"
                >
                  <Trash2 size={13} />
                </button>
              )}
            </div>
          </div>

          {/* Comment Body Content */}
          {isEditing ? (
            <form onSubmit={handleEditSubmit} className="mt-2 flex space-x-2">
              <input
                type="text"
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                className="flex-1 px-3 py-1.5 text-sm rounded-xl border border-border bg-background text-foreground outline-none focus:border-primary"
              />
              <button
                type="submit"
                className="px-3 py-1.5 text-xs font-semibold bg-primary text-white rounded-xl hover:bg-primary-hover flex items-center space-x-1"
              >
                <Send size={12} />
                <span>Save</span>
              </button>
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="px-3 py-1.5 text-xs font-semibold bg-neutral-200 dark:bg-neutral-800 text-foreground rounded-xl"
              >
                Cancel
              </button>
            </form>
          ) : (
            <p className={`text-sm leading-relaxed ${node.deleted ? 'text-neutral-400 italic' : 'text-neutral-700 dark:text-neutral-300'}`}>
              {node.content}
            </p>
          )}

          {/* Comment Actions Footer */}
          {!node.deleted && !isEditing && (
            <div className="flex items-center space-x-4 mt-3 pt-2 border-t border-border/40">
              <button
                onClick={() => setIsReplying(!isReplying)}
                className="flex items-center space-x-1 text-xs text-neutral-500 hover:text-primary transition-colors"
              >
                <Reply size={13} className="scale-x-[-1]" />
                <span>Reply</span>
              </button>
            </div>
          )}
        </div>

        {/* Inline Reply Input Block */}
        {isReplying && (
          <form onSubmit={handleReplySubmit} className="ml-6 mt-2 flex items-center space-x-2 animate-slide-up">
            <CornerDownRight size={15} className="text-neutral-400" />
            <input
              type="text"
              placeholder={`Reply to ${node.username}...`}
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              className="flex-1 px-4 py-2 text-sm rounded-xl border border-border bg-card text-foreground outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              autoFocus
            />
            <button
              type="submit"
              className="p-2 bg-primary text-white rounded-xl hover:bg-primary-hover shadow-sm transition-colors"
            >
              <Send size={15} />
            </button>
            <button
              type="button"
              onClick={() => setIsReplying(false)}
              className="px-3 py-2 text-xs font-semibold bg-neutral-200 dark:bg-neutral-800 text-foreground rounded-xl"
            >
              Cancel
            </button>
          </form>
        )}

        {/* Recursive Children Rendering */}
        {node.children && node.children.length > 0 && (
          <div className="flex flex-col">
            {node.children.map((child) => (
              <CommentNodeItem key={child.id} node={child} depth={depth + 1} />
            ))}
          </div>
        )}
      </div>
    );
  };

  if (!comments || comments.length === 0) {
    return (
      <div className="text-center py-8 glass rounded-2xl border border-border bg-white/20 dark:bg-card/20">
        <MessageSquare className="mx-auto text-neutral-400 mb-2" size={32} />
        <p className="text-sm text-neutral-500 font-medium">No comments published yet. Be the first to start the thread!</p>
      </div>
    );
  }

  return (
    <div className="w-full select-text">
      {comments.map((rootComment) => (
        <CommentNodeItem key={rootComment.id} node={rootComment} depth={0} />
      ))}
    </div>
  );
};

export default CommentTree;
