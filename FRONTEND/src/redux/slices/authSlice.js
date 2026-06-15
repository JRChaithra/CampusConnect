import { createSlice } from '@reduxjs/toolkit';

// Retrieve credentials from localStorage for persistent sessions
const getInitialState = () => {
  try {
    const token = localStorage.getItem('token');
    const refreshToken = localStorage.getItem('refreshToken');
    const userStr = localStorage.getItem('user');
    
    if (token && userStr) {
      const user = JSON.parse(userStr);
      return {
        token,
        refreshToken,
        user,
        isAuthenticated: true,
        loading: false,
        error: null,
      };
    }
  } catch (e) {
    console.error('Error loading persistent session auth state:', e);
  }
  
  return {
    token: null,
    refreshToken: null,
    user: null,
    isAuthenticated: false,
    loading: false,
    error: null,
  };
};

const authSlice = createSlice({
  name: 'auth',
  initialState: getInitialState(),
  reducers: {
    setCredentials: (state, action) => {
      const { token, refreshToken, userId, username, email, roles } = action.payload;
      state.token = token;
      state.refreshToken = refreshToken || token;
      // userId comes from backend AuthResponse
      state.user = { id: userId, username, email, roles: roles || ['ROLE_USER'] };
      state.isAuthenticated = true;
      state.error = null;

      // Persist in localStorage
      localStorage.setItem('token', token);
      localStorage.setItem('refreshToken', refreshToken || token);
      localStorage.setItem('user', JSON.stringify(state.user));
    },
    updateTokens: (state, action) => {
      const { token, refreshToken } = action.payload;
      state.token = token;
      state.refreshToken = refreshToken;
      localStorage.setItem('token', token);
      localStorage.setItem('refreshToken', refreshToken);
    },
    logout: (state) => {
      state.token = null;
      state.refreshToken = null;
      state.user = null;
      state.isAuthenticated = false;

      // Clear localStorage
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('user');
    },
    setAuthError: (state, action) => {
      state.error = action.payload;
    },
    setAuthLoading: (state, action) => {
      state.loading = action.payload;
    }
  }
});

export const { setCredentials, updateTokens, logout, setAuthError, setAuthLoading } = authSlice.actions;
export default authSlice.reducer;
export const selectCurrentUser = (state) => state.auth.user;
export const selectIsAuthenticated = (state) => state.auth.isAuthenticated;
export const selectAuthToken = (state) => state.auth.token;
