import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from '../layouts/MainLayout';
import AuthGuard from './guards/AuthGuard';
import RoleGuard from './guards/RoleGuard';

// Page Components
import HomePage from '../pages/HomePage';
import AuthPage from '../pages/AuthPage';
import CreateDiscussionPage from '../pages/CreateDiscussionPage';
import DiscussionDetailPage from '../pages/DiscussionDetailPage';
import UserProfilePage from '../pages/UserProfilePage';
import SemanticSearchPage from '../pages/SemanticSearchPage';
import NotificationsPage from '../pages/NotificationsPage';
import SavedPostsPage from '../pages/SavedPostsPage';
import AdminDashboard from '../pages/AdminDashboard';
import UsersDirectoryPage from '../pages/UsersDirectoryPage';

export const AppRoutes = () => {
  return (
    <Routes>
      {/* 1. Public Authentication Route */}
      <Route path="/login" element={<AuthPage />} />

      {/* 2. Main Site Routes (Sidebar Frame Layout) */}
      <Route path="/" element={<MainLayout />}>
        {/* Public Views */}
        <Route index element={<HomePage />} />
        <Route path="discussions/:id" element={<DiscussionDetailPage />} />
        <Route path="profile/:userId" element={<UserProfilePage />} />
        <Route path="search" element={<SemanticSearchPage />} />
        <Route path="users" element={<UsersDirectoryPage />} />

        {/* Authenticated User Protected Views */}
        <Route 
          path="discussions/create" 
          element={
            <AuthGuard>
              <CreateDiscussionPage />
            </AuthGuard>
          } 
        />
        <Route 
          path="saved" 
          element={
            <AuthGuard>
              <SavedPostsPage />
            </AuthGuard>
          } 
        />
        <Route 
          path="notifications" 
          element={
            <AuthGuard>
              <NotificationsPage />
            </AuthGuard>
          } 
        />

        {/* Admin & Creator Bounded Moderation Dashboard */}
        <Route 
          path="admin" 
          element={
            <AuthGuard>
              <RoleGuard allowedRoles={['ROLE_ADMIN', 'ROLE_CREATOR', 'ROLE_MODERATOR', 'ROLE_USER']}>
                <AdminDashboard />
              </RoleGuard>
            </AuthGuard>
          } 
        />

        {/* Dynamic Fallback Catch-All */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
};

export default AppRoutes;
