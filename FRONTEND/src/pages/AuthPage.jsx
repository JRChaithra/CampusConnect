import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { setCredentials, setAuthError, setAuthLoading } from '../redux/slices/authSlice';
import api from '../services/api';
import { Mail, Lock, User, ShieldAlert, ArrowRight, Activity, Cpu, Shield } from 'lucide-react';

const getAuthErrorMessage = (err, fallback) => (
  err.response?.data?.message ||
  err.response?.data?.detail?.message ||
  fallback
);

export const AuthPage = () => {
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'register';

  const [isRegister, setIsRegister] = useState(initialMode);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [validationError, setValidationError] = useState('');

  const navigate = useNavigate();
  const dispatch = useDispatch();

  const { loading, error: authError, isAuthenticated } = useSelector((state) => state.auth);

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/');
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    setIsRegister(searchParams.get('mode') === 'register');
  }, [searchParams]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setValidationError('');
    dispatch(setAuthError(null));

    // ---------------- REGISTER VALIDATION ----------------
    if (isRegister) {
      if (!username || !email || !password) {
        setValidationError('Please fill out all fields.');
        return;
      }

      if (!email.includes('@')) {
        setValidationError("Email must contain '@'");
        return;
      }

      if (password !== confirmPassword) {
        setValidationError('Passwords do not match.');
        return;
      }

      if (password.length < 6) {
        setValidationError('Password must be at least 6 characters.');
        return;
      }

      if (!/[A-Z]/.test(password)) {
        setValidationError("Password must contain at least one uppercase letter.");
        return;
      }
    }

    // ---------------- LOGIN VALIDATION ----------------
    else {
      if (!email || !password) {
        setValidationError('Please enter email and password.');
        return;
      }

      if (!/[A-Z]/.test(password)) {
        setValidationError("Password must contain at least one uppercase letter.");
        return;
      }
    }

    dispatch(setAuthLoading(true));

    try {
      // ---------------- REGISTER API ----------------
      if (isRegister) {
        const res = await api.post('/auth/register', {
          username,
          email,
          password,
          isPrivate
        });

        // Backend returns AuthResponse: { token, refreshToken, userId, username, email, roles }
        dispatch(setCredentials(res.data));
        navigate('/');
      }

      // ---------------- LOGIN API ----------------
      else {
        const res = await api.post('/auth/login', {
          email,
          password
        });

        // Backend returns AuthResponse: { token, refreshToken, userId, username, email, roles }
        dispatch(setCredentials(res.data));
        navigate('/');
      }

    } catch (err) {
      console.error(err);

      dispatch(
        setAuthError(
          getAuthErrorMessage(err, 'Authentication failed. Please check your credentials.')
        )
      );
    } finally {
      dispatch(setAuthLoading(false));
    }
  };

  const handleDirectDemoLogin = async (roleType) => {
    dispatch(setAuthError(null));
    setValidationError('');
    dispatch(setAuthLoading(true));

    let demoEmail = '';
    let demoPassword = '';

    if (roleType === 'admin') {
      demoEmail = 'chaithra@gmail.com';
      demoPassword = 'Admin@123';
    } else if (roleType === 'creator') {
      demoEmail = 'yamini@gmail.com';
      demoPassword = 'Password123';
    } else {
      demoEmail = 'vyshnavi@gmail.com';
      demoPassword = 'Password123';
    }

    try {
      const res = await api.post('/auth/login', {
        email: demoEmail,
        password: demoPassword
      });
      dispatch(setCredentials(res.data));
      navigate('/');
    } catch (err) {
      console.error(err);
      dispatch(
        setAuthError(
          getAuthErrorMessage(err, 'Demo login failed. Please check your network.')
        )
      );
    } finally {
      dispatch(setAuthLoading(false));
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-background px-4 py-12">

      <div className="w-full max-w-md glass rounded-3xl p-8 md:p-10 shadow-2xl relative border border-border/60 overflow-hidden animate-slide-up">
        
        {/* Background glow ornaments */}
        <div className="absolute top-[-20%] right-[-20%] w-48 h-48 rounded-full bg-primary/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-[-10%] left-[-10%] w-40 h-40 rounded-full bg-cyan-500/5 blur-3xl pointer-events-none" />

        {/* Brand header */}
        <div className="flex flex-col items-center mb-8 text-center">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-primary to-cyan-500 text-white flex items-center justify-center font-bold text-xl shadow-lg shadow-primary/25 mb-3">
            CC
          </div>
          <h1 className="font-extrabold text-2xl tracking-tight bg-gradient-to-r from-primary to-cyan-400 bg-clip-text text-transparent Outfit">
            CampusConnect
          </h1>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 font-semibold">
            {isRegister ? 'Create your campus collaborator account' : 'Sign in to access discussions'}
          </p>
        </div>

        {/* ERROR */}
        {(validationError || authError) && (
          <div className="mb-5 p-4 bg-red-500/10 border border-red-500/20 text-red-500 text-xs font-semibold rounded-xl flex items-center space-x-2 animate-slide-up">
            <ShieldAlert size={16} className="flex-shrink-0" />
            <span>{validationError || authError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">

          {isRegister && (
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-neutral-400">
                <User size={18} />
              </span>
              <input
                type="text"
                placeholder="Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full pl-11 pr-4 py-3 border border-border bg-white/50 dark:bg-neutral-900/40 rounded-xl outline-none focus:border-primary/50 focus:ring-4 focus:ring-primary/10 transition-all font-semibold placeholder-neutral-400 text-sm text-foreground"
                required
              />
            </div>
          )}

          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-neutral-400">
              <Mail size={18} />
            </span>
            <input
              type="email"
              placeholder="Email Address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full pl-11 pr-4 py-3 border border-border bg-white/50 dark:bg-neutral-900/40 rounded-xl outline-none focus:border-primary/50 focus:ring-4 focus:ring-primary/10 transition-all font-semibold placeholder-neutral-400 text-sm text-foreground"
              required
            />
          </div>

          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-neutral-400">
              <Lock size={18} />
            </span>
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full pl-11 pr-4 py-3 border border-border bg-white/50 dark:bg-neutral-900/40 rounded-xl outline-none focus:border-primary/50 focus:ring-4 focus:ring-primary/10 transition-all font-semibold placeholder-neutral-400 text-sm text-foreground"
              required
            />
          </div>

          {isRegister && (
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-neutral-400">
                <Lock size={18} />
              </span>
              <input
                type="password"
                placeholder="Confirm Password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full pl-11 pr-4 py-3 border border-border bg-white/50 dark:bg-neutral-900/40 rounded-xl outline-none focus:border-primary/50 focus:ring-4 focus:ring-primary/10 transition-all font-semibold placeholder-neutral-400 text-sm text-foreground"
                required
              />
            </div>
          )}

          {isRegister && (
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-neutral-400">
                <Shield size={18} />
              </span>
              <select
                value={isPrivate ? 'private' : 'public'}
                onChange={(e) => setIsPrivate(e.target.value === 'private')}
                className="w-full pl-11 pr-4 py-3 border border-border bg-white/50 dark:bg-neutral-900/40 rounded-xl outline-none focus:border-primary/50 focus:ring-4 focus:ring-primary/10 transition-all font-semibold text-sm text-foreground appearance-none cursor-pointer"
              >
                <option value="public" className="bg-white dark:bg-neutral-900 text-foreground">Public Account (Posts visible to everyone)</option>
                <option value="private" className="bg-white dark:bg-neutral-900 text-foreground">Private Account (Posts visible only to you)</option>
              </select>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary hover:bg-primary-hover text-white py-3 rounded-xl font-bold shadow-md shadow-primary/20 hover:shadow-primary/30 transition-all text-sm flex items-center justify-center space-x-2"
          >
            <span>{loading ? 'Processing...' : isRegister ? 'Register Account' : 'Sign In'}</span>
            {!loading && <ArrowRight size={16} />}
          </button>

          {!isRegister && (
            <div className="pt-2 space-y-2">
              <div className="relative flex py-1 items-center">
                <div className="flex-grow border-t border-border/80"></div>
                <span className="flex-shrink mx-3 text-neutral-400 text-[10px] font-bold uppercase tracking-wider">Or Quick Demo Logins</span>
                <div className="flex-grow border-t border-border/80"></div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handleDirectDemoLogin('admin')}
                  disabled={loading}
                  className="flex flex-col items-center justify-center border border-border/80 hover:border-primary/40 bg-white/40 dark:bg-neutral-900/25 py-2.5 rounded-xl hover:bg-primary/5 transition-all text-center group"
                >
                  <Shield size={16} className="text-primary group-hover:scale-110 transition-transform mb-1" />
                  <span className="text-[11px] font-bold text-foreground">Admin</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleDirectDemoLogin('creator')}
                  disabled={loading}
                  className="flex flex-col items-center justify-center border border-border/80 hover:border-cyan-500/40 bg-white/40 dark:bg-neutral-900/25 py-2.5 rounded-xl hover:bg-cyan-500/5 transition-all text-center group"
                >
                  <Cpu size={16} className="text-cyan-500 group-hover:scale-110 transition-transform mb-1" />
                  <span className="text-[11px] font-bold text-foreground">Moderator</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleDirectDemoLogin('user')}
                  disabled={loading}
                  className="flex flex-col items-center justify-center border border-border/80 hover:border-emerald-500/40 bg-white/40 dark:bg-neutral-900/25 py-2.5 rounded-xl hover:bg-emerald-500/5 transition-all text-center group"
                >
                  <User size={16} className="text-emerald-500 group-hover:scale-110 transition-transform mb-1" />
                  <span className="text-[11px] font-bold text-foreground">User</span>
                </button>
              </div>
            </div>
          )}

        </form>

        <p className="mt-6 text-sm text-center font-medium text-neutral-500">
          {isRegister ? (
            <span>
              Already have an account?{' '}
              <button onClick={() => setIsRegister(false)} className="text-primary hover:underline font-bold">
                Login
              </button>
            </span>
          ) : (
            <span>
              New to the platform?{' '}
              <button onClick={() => setIsRegister(true)} className="text-primary hover:underline font-bold">
                Register
              </button>
            </span>
          )}
        </p>

      </div>
    </div>
  );
};

export default AuthPage;
