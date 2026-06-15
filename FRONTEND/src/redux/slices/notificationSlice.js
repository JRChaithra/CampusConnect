import { createSlice } from '@reduxjs/toolkit';

const notificationSlice = createSlice({
  name: 'notifications',
  initialState: {
    notificationsList: [],
    unreadCount: 0,
    wsConnected: false,
    loading: false
  },
  reducers: {
    setNotificationsList: (state, action) => {
      const { content, first } = action.payload;
      if (first) {
        state.notificationsList = content;
      } else {
        const existingIds = new Set(state.notificationsList.map(n => n.id));
        const newNotifs = content.filter(n => !existingIds.has(n.id));
        state.notificationsList = [...state.notificationsList, ...newNotifs];
      }
      state.loading = false;
    },
    setUnreadCount: (state, action) => {
      state.unreadCount = action.payload;
    },
    setWsConnected: (state, action) => {
      state.wsConnected = action.payload;
    },
    addNotification: (state, action) => {
      const notif = action.payload;
      // Prepend to show at top of notifications lists
      state.notificationsList = [notif, ...state.notificationsList];
      state.unreadCount += 1;
    },
    markReadInStore: (state, action) => {
      const notifId = action.payload;
      const idx = state.notificationsList.findIndex(n => n.id === notifId);
      if (idx !== -1 && !state.notificationsList[idx].read) {
        state.notificationsList[idx].read = true;
        state.unreadCount = Math.max(0, state.unreadCount - 1);
      }
    },
    markAllReadInStore: (state) => {
      state.notificationsList = state.notificationsList.map(n => ({ ...n, read: true }));
      state.unreadCount = 0;
    },
    setNotifLoading: (state, action) => {
      state.loading = action.payload;
    }
  }
});

export const {
  setNotificationsList,
  setUnreadCount,
  setWsConnected,
  addNotification,
  markReadInStore,
  markAllReadInStore,
  setNotifLoading
} = notificationSlice.actions;

export default notificationSlice.reducer;
export const selectUnreadCount = (state) => state.notifications.unreadCount;
export const selectNotificationsList = (state) => state.notifications.notificationsList;
export const selectWsConnected = (state) => state.notifications.wsConnected;
