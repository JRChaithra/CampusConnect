import React from 'react';

export const SkeletonLoader = ({ type = 'post', count = 3 }) => {
  const renderItems = () => {
    return Array.from({ length: count }).map((_, idx) => {
      // "feed" and "post" render the same card skeleton
      if (type === 'post' || type === 'feed') {
        return (
          <div key={idx} className="glass p-6 rounded-2xl mb-4 border border-border animate-pulse">
            <div className="flex items-center space-x-3 mb-4">
              <div className="w-8 h-8 rounded-full bg-neutral-200 dark:bg-neutral-800" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-1/4 rounded bg-neutral-200 dark:bg-neutral-800" />
                <div className="h-2 w-12 rounded bg-neutral-200 dark:bg-neutral-800" />
              </div>
            </div>
            <div className="h-6 w-3/4 rounded bg-neutral-200 dark:bg-neutral-800 mb-2" />
            <div className="h-3 w-full rounded bg-neutral-200 dark:bg-neutral-800 mb-2" />
            <div className="h-3 w-5/6 rounded bg-neutral-200 dark:bg-neutral-800 mb-4" />
            <div className="flex space-x-4">
              <div className="h-6 w-16 rounded-full bg-neutral-200 dark:bg-neutral-800" />
              <div className="h-6 w-16 rounded-full bg-neutral-200 dark:bg-neutral-800" />
            </div>
          </div>
        );
      }
      
      if (type === 'sidebar') {
        return (
          <div key={idx} className="p-3 mb-2 animate-pulse space-y-2">
            <div className="h-4 w-3/4 rounded bg-neutral-200 dark:bg-neutral-800" />
            <div className="h-2.5 w-1/2 rounded bg-neutral-200 dark:bg-neutral-800" />
          </div>
        );
      }

      if (type === 'comment') {
        return (
          <div key={idx} className="pl-6 border-l border-border mb-4 animate-pulse space-y-3">
            <div className="flex items-center space-x-2">
              <div className="w-6 h-6 rounded-full bg-neutral-200 dark:bg-neutral-800" />
              <div className="h-3 w-20 rounded bg-neutral-200 dark:bg-neutral-800" />
            </div>
            <div className="h-3 w-full rounded bg-neutral-200 dark:bg-neutral-800" />
            <div className="h-3 w-5/6 rounded bg-neutral-200 dark:bg-neutral-800" />
          </div>
        );
      }

      // "discussion" type — full page skeleton
      if (type === 'discussion') {
        return (
          <div key={idx} className="space-y-6 animate-pulse">
            <div className="h-8 w-3/4 rounded bg-neutral-200 dark:bg-neutral-800" />
            <div className="h-4 w-1/4 rounded bg-neutral-200 dark:bg-neutral-800" />
            <div className="space-y-3">
              <div className="h-4 w-full rounded bg-neutral-200 dark:bg-neutral-800" />
              <div className="h-4 w-full rounded bg-neutral-200 dark:bg-neutral-800" />
              <div className="h-4 w-5/6 rounded bg-neutral-200 dark:bg-neutral-800" />
            </div>
          </div>
        );
      }

      return null;
    });
  };

  return <div className="w-full">{renderItems()}</div>;
};

export default SkeletonLoader;
