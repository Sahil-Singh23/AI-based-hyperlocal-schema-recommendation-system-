import { useState, useEffect } from 'react';
import { 
  User, Lock, Mail, MapPin, Wheat, DollarSign, Tag, 
  CheckCircle2, AlertCircle, Eye, EyeOff, LocateFixed, 
  Sparkles, ArrowRight, ShieldCheck, Sprout, LogIn, UserPlus,
  KeyRound, Send, ArrowLeft, RefreshCw, Key
} from 'lucide-react';
import { loginFarmer, registerFarmer, sendAuthOTP, resetFarmerPassword, resetFarmerPasswordWithToken } from '../services/api';
import { DISTRICT_PROFILES } from '../data/geoData';
import { NEARBY_VILLAGES_BY_DISTRICT } from '../pages/FarmerDashboard';

const FarmerAuthGateway = ({ onAuthSuccess }) => {
  const [mode, setMode] = useState('signin'); // 'signin' | 'register' | 'forgot'
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsMessage, setGpsMessage] = useState(null);
  const [recoveryToken, setRecoveryToken] = useState(null); // { access_token, refresh_token }

  // ─────────────────────────────────────────────────────────────
  // Sign In Form State
  // ─────────────────────────────────────────────────────────────
  const [loginForm, setLoginForm] = useState({
    email: '',
    password: ''
  });

  const [registerForm, setRegisterForm] = useState({
    email: '',
    password: '',
    name: '',
    state: 'Karnataka',
    district: 'Bengaluru Urban',
    village: 'Devanahalli',
    crop_type: 'Ragi',
    land_size: '3.0',
    annual_income: '150000',
    category: 'General',
    gender: 'Male',
    age: '42'
  });

  // ─────────────────────────────────────────────────────────────
  // Forgot Password Form State
  // ─────────────────────────────────────────────────────────────
  const [forgotStep, setForgotStep] = useState('email'); // 'email' | 'otp_reset'
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotOtp, setForgotOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [forgotCooldown, setForgotCooldown] = useState(0);

  const selectedStateDistricts = DISTRICT_PROFILES[registerForm.state] || {};
  const nearbyVillages = NEARBY_VILLAGES_BY_DISTRICT[registerForm.district] || [];

  useEffect(() => {
    let timer;
    if (forgotCooldown > 0) {
      timer = setTimeout(() => setForgotCooldown(prev => prev - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [forgotCooldown]);

  // Check for Supabase Auth Password Recovery Link in URL Hash
  useEffect(() => {
    const hash = window.location.hash;
    if (hash && (hash.includes('type=recovery') || hash.includes('access_token='))) {
      try {
        const params = new URLSearchParams(hash.replace(/^#/, ''));
        const accessToken = params.get('access_token');
        const refreshToken = params.get('refresh_token');
        if (accessToken) {
          setMode('forgot');
          setForgotStep('otp_reset');
          setRecoveryToken({ access_token: accessToken, refresh_token: refreshToken });
          setSuccessMsg('Supabase password reset link verified! Please enter your new password.');
          // Clean hash from URL for safety
          window.history.replaceState(null, '', window.location.pathname);
        }
      } catch (e) {
        console.warn('Error reading recovery hash:', e);
      }
    }
  }, []);

  // GPS Location Detection for Registration Form
  const detectLocationForRegistration = () => {
    if (!navigator.geolocation) {
      setGpsMessage('Geolocation is not supported by your browser.');
      return;
    }

    setGpsLoading(true);
    setGpsMessage('Acquiring precise GPS location coordinates...');

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          const response = await fetch(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
          );
          const data = await response.json();

          const detectedState = data.principalSubdivision || 'Karnataka';
          const localityInfo = data.localityInfo?.administrative || [];

          let rawDistrict = '';
          const districtObj = localityInfo.find(item => 
            item.description?.toLowerCase().includes('district') || 
            item.name?.toLowerCase().includes('district') ||
            item.adminLevel === 5
          );

          if (districtObj) {
            rawDistrict = districtObj.name.replace(/district/gi, '').trim();
          } else {
            rawDistrict = data.locality || data.city || '';
          }

          const stateMatch = Object.keys(DISTRICT_PROFILES).find(
            s => s.toLowerCase() === detectedState.toLowerCase()
          ) || 'Karnataka';

          const districtKeys = Object.keys(DISTRICT_PROFILES[stateMatch] || {});
          let matchedDistrict = 'Bengaluru Urban';
          const searchContext = `${rawDistrict} ${data.city || ''} ${data.locality || ''} ${localityInfo.map(l => l.name).join(' ')}`.toLowerCase();

          if (searchContext.includes('bangalore') || searchContext.includes('bengaluru')) {
            matchedDistrict = (searchContext.includes('rural') || searchContext.includes('doddaballapur') || searchContext.includes('nelamangala'))
              ? 'Bengaluru Rural'
              : 'Bengaluru Urban';
          } else {
            matchedDistrict = districtKeys.find(
              d => d.toLowerCase().includes(rawDistrict.toLowerCase()) || 
                   rawDistrict.toLowerCase().includes(d.toLowerCase())
            ) || districtKeys[0] || 'Bengaluru Urban';
          }

          const detectedVillage = data.locality || data.city || (localityInfo[localityInfo.length - 1]?.name) || 'Devanahalli';
          const distData = DISTRICT_PROFILES[stateMatch]?.[matchedDistrict];
          const suggestedCrop = (distData?.major_crops || distData?.crops)?.[0] || 'Ragi';

          setRegisterForm(prev => ({
            ...prev,
            state: stateMatch,
            district: matchedDistrict,
            village: detectedVillage,
            crop_type: suggestedCrop
          }));

          setGpsMessage(`📍 GPS Verified: ${matchedDistrict}, ${stateMatch} (${detectedVillage})`);
        } catch (err) {
          console.error('GPS reverse geocode error:', err);
          setGpsMessage('Unable to resolve district from coordinates. Please select manually.');
        } finally {
          setGpsLoading(false);
        }
      },
      (err) => {
        setGpsLoading(false);
        setGpsMessage(err.code === err.PERMISSION_DENIED ? 'Location permission denied. Select district manually.' : 'Failed to retrieve GPS signal.');
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  // ─────────────────────────────────────────────────────────────
  // Action Handlers
  // ─────────────────────────────────────────────────────────────

  // Handle Standard Sign In
  const handleSignIn = async (e) => {
    if (e) e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setLoading(true);

    try {
      const res = await loginFarmer({
        email: loginForm.email,
        password: loginForm.password
      });
      if (res?.user) {
        onAuthSuccess(res.user);
      }
    } catch (err) {
      setError(err.message || 'Invalid email or password.');
    } finally {
      setLoading(false);
    }
  };

  // Handle Farmer Account Registration with Supabase Auth
  const handleRegisterSubmit = async (e) => {
    if (e) e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!registerForm.name.trim()) {
      setError('Please provide the farmer full name.');
      return;
    }
    if (!registerForm.email.trim() || !registerForm.email.includes('@')) {
      setError('Please provide a valid email address.');
      return;
    }
    if (!registerForm.password || registerForm.password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);
    try {
      const res = await registerFarmer({
        ...registerForm,
        land_size: parseFloat(registerForm.land_size) || 3.0,
        annual_income: parseFloat(registerForm.annual_income) || 150000,
        age: parseInt(registerForm.age) || 42
      });

      if (res?.user) {
        setSuccessMsg('Farmer account created successfully! Entering dashboard...');
        setTimeout(() => {
          onAuthSuccess(res.user);
        }, 300);
      }
    } catch (err) {
      setError(err.message || 'Account registration failed. Please check your details.');
    } finally {
      setLoading(false);
    }
  };

  // Forgot Password Step 1: Request Reset Link / OTP
  const handleRequestForgotOTP = async (e) => {
    if (e) e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!forgotEmail.trim() || !forgotEmail.includes('@')) {
      setError('Please enter a valid registered email address.');
      return;
    }

    setLoading(true);
    try {
      const res = await sendAuthOTP(forgotEmail, 'reset');
      setForgotStep('otp_reset');
      setForgotCooldown(60);
      setSuccessMsg(res.message || `A Supabase password reset link and verification code have been dispatched to ${forgotEmail}. Please check your inbox or spam folder.`);
    } catch (err) {
      setError(err.message || 'No registered account found with this email.');
    } finally {
      setLoading(false);
    }
  };

  // Resend Forgot Password OTP / Reset Link
  const handleResendForgotOTP = async () => {
    if (forgotCooldown > 0) return;
    setError(null);
    setLoading(true);
    try {
      const res = await sendAuthOTP(forgotEmail, 'reset');
      setForgotCooldown(60);
      setSuccessMsg(res.message || `New password recovery email dispatched to ${forgotEmail}.`);
    } catch (err) {
      setError(err.message || 'Failed to resend recovery email.');
    } finally {
      setLoading(false);
    }
  };

  // Forgot Password Step 2: Submit Token Link or OTP & New Password
  const handleResetPassword = async (e) => {
    if (e) e.preventDefault();
    setError(null);

    // If NOT using verified recovery link, OTP code is required
    if (!recoveryToken && (!forgotOtp || forgotOtp.trim().length !== 6)) {
      setError('Please enter the 6-digit verification code received in your email.');
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match. Please re-enter.');
      return;
    }

    setLoading(true);
    try {
      if (recoveryToken?.access_token) {
        await resetFarmerPasswordWithToken({
          accessToken: recoveryToken.access_token,
          refreshToken: recoveryToken.refresh_token,
          newPassword: newPassword
        });
      } else {
        await resetFarmerPassword({
          email: forgotEmail,
          otp: forgotOtp.trim(),
          newPassword: newPassword
        });
      }

      setSuccessMsg('Password has been successfully updated in Supabase Auth! You can now sign in.');
      setLoginForm(prev => ({ ...prev, email: forgotEmail, password: '' }));
      setTimeout(() => {
        setMode('signin');
        setForgotStep('email');
        setForgotOtp('');
        setRecoveryToken(null);
        setNewPassword('');
        setConfirmPassword('');
      }, 1800);
    } catch (err) {
      setError(err.message || 'Failed to reset password. Please check your OTP or link.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto py-4 animate-in fade-in slide-in-from-bottom-4 duration-300">
      <div className="bg-white rounded-2xl border border-[#e5dfd3] shadow-sm overflow-hidden">
        
        {/* Banner Header */}
        <div className="bg-[#1a1614] text-[#fafbf7] p-7 relative overflow-hidden border-b border-white/10">
          <div className="absolute inset-0 am-hairline-grid pointer-events-none opacity-60" />
          <div className="absolute top-0 right-0 w-64 h-64 rounded-full bg-[#d77435]/10 blur-[90px] pointer-events-none"></div>
          
          <div className="relative z-10 flex items-center space-x-3.5 mb-2.5">
            <div className="w-11 h-11 rounded-xl bg-[#1f1b19] border border-white/10 text-[#d77435] flex items-center justify-center">
              <Sprout size={22} />
            </div>
            <div>
              <div className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#f2a679]">
                Official Farmer Advisory Portal
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#fafbf7]">
                {mode === 'forgot' ? 'Reset Account Password' : 'Farmer Authentication Gateway'}
              </h2>
            </div>
          </div>
          <p className="relative z-10 text-xs text-[#989693] max-w-lg leading-relaxed">
            {mode === 'signin' && 'Sign in to access your personalized agricultural welfare matches, schemes dossier, and weather insights.'}
            {mode === 'register' && 'Register your verified farmer profile with secure OTP verification for government schemes access.'}
            {mode === 'forgot' && 'Verify your farmer identity using a 6-digit OTP code to securely configure a new password.'}
          </p>

          {/* Mode Switcher Tabs */}
          {mode !== 'forgot' ? (
            <div className="relative z-10 flex items-center bg-[#1f1b19] p-1 rounded-full border border-white/10 mt-5 max-w-sm">
              <button
                type="button"
                onClick={() => { setMode('signin'); setError(null); setSuccessMsg(null); }}
                className={`flex-1 py-2 rounded-full text-xs font-medium flex items-center justify-center space-x-1.5 transition-all cursor-pointer ${
                  mode === 'signin'
                    ? 'bg-[#fafbf7] text-[#1a1614] font-semibold'
                    : 'text-[#989693] hover:text-[#fafbf7]'
                }`}
              >
                <LogIn size={13} />
                <span>Sign In</span>
              </button>

              <button
                type="button"
                onClick={() => { setMode('register'); setError(null); setSuccessMsg(null); }}
                className={`flex-1 py-2 rounded-full text-xs font-medium flex items-center justify-center space-x-1.5 transition-all cursor-pointer ${
                  mode === 'register'
                    ? 'bg-[#fafbf7] text-[#1a1614] font-semibold'
                    : 'text-[#989693] hover:text-[#fafbf7]'
                }`}
              >
                <UserPlus size={13} />
                <span>Create Account</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => { setMode('signin'); setError(null); setSuccessMsg(null); }}
              className="relative z-10 mt-5 inline-flex items-center space-x-1.5 text-xs text-[#f2a679] hover:text-[#fafbf7] bg-[#1f1b19] border border-white/10 px-3.5 py-1.5 rounded-full transition-colors cursor-pointer"
            >
              <ArrowLeft size={13} />
              <span>Back to Sign In</span>
            </button>
          )}
        </div>

        {/* Content Body */}
        <div className="p-6 sm:p-8 space-y-5">
          
          {/* Error Message */}
          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-800 p-4 rounded-xl flex items-start space-x-3 text-xs animate-shake">
              <AlertCircle size={16} className="text-rose-600 shrink-0 mt-0.5" />
              <div className="font-medium leading-relaxed">{error}</div>
            </div>
          )}

          {/* Success Message */}
          {successMsg && (
            <div className="bg-emerald-50 border border-emerald-200 text-[#1a1614] p-4 rounded-xl flex items-start space-x-3 text-xs">
              <CheckCircle2 size={16} className="text-[#2d6a4f] shrink-0 mt-0.5" />
              <div className="font-medium leading-relaxed">{successMsg}</div>
            </div>
          )}

          {/* MODE 1: SIGN IN */}
          {mode === 'signin' && (
            <form onSubmit={handleSignIn} className="space-y-4">
              <div>
                <label className="block font-mono text-[11px] font-medium text-[#66635f] uppercase tracking-[0.1em] mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#989693]" />
                  <input
                    type="email"
                    required
                    placeholder="Enter your registered email"
                    value={loginForm.email}
                    onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                    className="w-full pl-10 pr-4 py-2.5 bg-[#faf8f3] border border-[#e5dfd3] rounded-xl text-xs font-medium text-[#1a1614] focus:outline-none focus:ring-2 focus:ring-[#d77435]/40 focus:border-[#d77435] focus:bg-white transition-all"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block font-mono text-[11px] font-medium text-[#66635f] uppercase tracking-[0.1em]">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => { setMode('forgot'); setError(null); setSuccessMsg(null); setForgotEmail(loginForm.email); }}
                    className="text-xs font-medium text-[#d77435] hover:underline cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#989693]" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="Enter your account password"
                    value={loginForm.password}
                    onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                    className="w-full pl-10 pr-10 py-2.5 bg-[#faf8f3] border border-[#e5dfd3] rounded-xl text-xs font-medium text-[#1a1614] focus:outline-none focus:ring-2 focus:ring-[#d77435]/40 focus:border-[#d77435] focus:bg-white transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#989693] hover:text-[#1a1614] cursor-pointer p-1"
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-[#1a1614] hover:bg-[#26211e] text-[#fafbf7] font-medium text-xs rounded-full flex items-center justify-center space-x-2 transition-all disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
              >
                <span>{loading ? 'Authenticating...' : 'Sign In & Enter Dashboard'}</span>
                <ArrowRight size={14} className="text-[#d77435]" />
              </button>

              <div className="text-center pt-2">
                <span className="text-xs text-[#66635f]">Don't have an account yet? </span>
                <button
                  type="button"
                  onClick={() => { setMode('register'); setError(null); setSuccessMsg(null); }}
                  className="text-xs font-semibold text-[#d77435] hover:underline cursor-pointer"
                >
                  Create New Account
                </button>
              </div>
            </form>
          )}

          {/* MODE 2: CREATE ACCOUNT */}
          {mode === 'register' && (
            <div>
              <form onSubmit={handleRegisterSubmit} className="space-y-4">
                <div className="flex items-center justify-between pb-2.5 border-b border-dashed border-[#e5dfd3]">
                  <span className="text-xs font-semibold text-[#1a1614] flex items-center space-x-1.5">
                    <ShieldCheck size={15} className="text-[#d77435]" />
                    <span>Farmer Profile & Account Creation</span>
                  </span>
                  <span className="font-mono text-[10px] font-medium text-[#d77435] bg-[#fdf4ee] border border-[#d77435]/30 px-2.5 py-0.5 rounded-full">
                    Supabase Auth
                  </span>
                </div>

                  {/* Account Credentials */}
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-mono text-[11px] font-medium text-[#66635f] uppercase tracking-[0.08em] mb-1">
                        Email Address (For Verification) *
                      </label>
                      <input
                        type="email"
                        required
                        placeholder="farmer@karnataka.gov.in"
                        value={registerForm.email}
                        onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })}
                        className="w-full px-3 py-2 bg-[#faf8f3] border border-[#e5dfd3] rounded-xl text-xs font-medium text-[#1a1614] focus:outline-none focus:ring-2 focus:ring-[#d77435]/40 focus:border-[#d77435] focus:bg-white"
                      />
                    </div>

                    <div>
                      <label className="block font-mono text-[11px] font-medium text-[#66635f] uppercase tracking-[0.08em] mb-1">
                        Create Password *
                      </label>
                      <input
                        type="password"
                        required
                        placeholder="Minimum 6 characters"
                        value={registerForm.password}
                        onChange={(e) => setRegisterForm({ ...registerForm, password: e.target.value })}
                        className="w-full px-3 py-2 bg-[#faf8f3] border border-[#e5dfd3] rounded-xl text-xs font-medium text-[#1a1614] focus:outline-none focus:ring-2 focus:ring-[#d77435]/40 focus:border-[#d77435] focus:bg-white"
                      />
                    </div>
                  </div>

                  {/* Personal & Demographic Details */}
                  <div className="grid sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block font-mono text-[11px] font-medium text-[#66635f] uppercase tracking-[0.08em] mb-1">
                        Farmer Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Ramesh Patil"
                        value={registerForm.name}
                        onChange={(e) => setRegisterForm({ ...registerForm, name: e.target.value })}
                        className="w-full px-3 py-2 bg-[#faf8f3] border border-[#e5dfd3] rounded-xl text-xs font-medium text-[#1a1614] focus:outline-none focus:ring-2 focus:ring-[#d77435]/40 focus:border-[#d77435] focus:bg-white"
                      />
                    </div>

                    <div>
                      <label className="block font-mono text-[11px] font-medium text-[#66635f] uppercase tracking-[0.08em] mb-1">
                        Age
                      </label>
                      <input
                        type="number"
                        min="18"
                        max="100"
                        value={registerForm.age}
                        onChange={(e) => setRegisterForm({ ...registerForm, age: e.target.value })}
                        className="w-full px-3 py-2 bg-[#faf8f3] border border-[#e5dfd3] rounded-xl text-xs font-medium text-[#1a1614] focus:outline-none focus:ring-2 focus:ring-[#d77435]/40 focus:border-[#d77435]"
                      />
                    </div>
                  </div>

                  {/* GPS Auto-Detect Header */}
                  <div className="bg-[#faf8f3] border border-[#e5dfd3] rounded-xl p-3 flex items-center justify-between gap-2">
                    <div className="text-xs">
                      <div className="font-semibold text-[#1a1614] flex items-center space-x-1.5">
                        <MapPin size={14} className="text-[#d77435]" />
                        <span>Hyperlocal GPS District Resolution</span>
                      </div>
                      <p className="text-[11px] text-[#66635f]">Auto-fill district and village from device coordinates</p>
                    </div>
                    <button
                      type="button"
                      onClick={detectLocationForRegistration}
                      disabled={gpsLoading}
                      className="px-3.5 py-1.5 bg-white border border-[#e5dfd3] hover:border-[#d77435] rounded-full text-xs font-medium text-[#1a1614] hover:text-[#d77435] flex items-center space-x-1.5 transition-all cursor-pointer disabled:opacity-50"
                    >
                      <LocateFixed size={13} className={gpsLoading ? 'animate-spin' : ''} />
                      <span>{gpsLoading ? 'Detecting...' : 'Auto-GPS'}</span>
                    </button>
                  </div>

                  {gpsMessage && (
                    <div className="text-[11px] text-[#1a1614] bg-[#fdf4ee] border border-[#d77435]/30 p-2.5 rounded-xl font-medium">
                      {gpsMessage}
                    </div>
                  )}

                  {/* State & District Dropdowns */}
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-mono text-[11px] font-medium text-[#66635f] uppercase tracking-[0.08em] mb-1">
                        State
                      </label>
                      <select
                        value={registerForm.state}
                        onChange={(e) => {
                          const st = e.target.value;
                          const firstDist = Object.keys(DISTRICT_PROFILES[st] || {})[0] || 'Bengaluru Urban';
                          setRegisterForm({ ...registerForm, state: st, district: firstDist });
                        }}
                        className="w-full px-3 py-2 bg-[#faf8f3] border border-[#e5dfd3] rounded-xl text-xs font-medium text-[#1a1614] focus:outline-none focus:ring-2 focus:ring-[#d77435]/40 cursor-pointer"
                      >
                        {Object.keys(DISTRICT_PROFILES).map(st => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block font-mono text-[11px] font-medium text-[#66635f] uppercase tracking-[0.08em] mb-1">
                        District
                      </label>
                      <select
                        value={registerForm.district}
                        onChange={(e) => {
                          const dist = e.target.value;
                          const distData = DISTRICT_PROFILES[registerForm.state]?.[dist];
                          const suggestedCrop = (distData?.major_crops || distData?.crops)?.[0] || registerForm.crop_type;
                          setRegisterForm({ ...registerForm, district: dist, crop_type: suggestedCrop });
                        }}
                        className="w-full px-3 py-2 bg-[#faf8f3] border border-[#e5dfd3] rounded-xl text-xs font-medium text-[#1a1614] focus:outline-none focus:ring-2 focus:ring-[#d77435]/40 cursor-pointer"
                      >
                        {Object.keys(selectedStateDistricts).map(d => (
                          <option key={d} value={d}>{d}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Village / Taluk Input */}
                  <div>
                    <label className="block font-mono text-[11px] font-medium text-[#66635f] uppercase tracking-[0.08em] mb-1">
                      Village / Taluk / Hobli
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Devanahalli"
                      value={registerForm.village}
                      onChange={(e) => setRegisterForm({ ...registerForm, village: e.target.value })}
                      className="w-full px-3 py-2 bg-[#faf8f3] border border-[#e5dfd3] rounded-xl text-xs font-medium text-[#1a1614] focus:outline-none focus:ring-2 focus:ring-[#d77435]/40"
                    />

                    {nearbyVillages.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        <span className="text-[10px] text-[#66635f] mr-1 self-center">Quick Pick:</span>
                        {nearbyVillages.slice(0, 5).map(v => (
                          <button
                            key={v}
                            type="button"
                            onClick={() => setRegisterForm({ ...registerForm, village: v })}
                            className={`text-[11px] px-2.5 py-0.5 rounded-full border transition-all cursor-pointer ${
                              registerForm.village === v 
                                ? 'bg-[#1a1614] text-[#fafbf7] border-[#1a1614]' 
                                : 'bg-[#faf8f3] text-[#66635f] border-[#e5dfd3] hover:border-[#d77435]'
                            }`}
                          >
                            {v}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Crop & Land Size */}
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-mono text-[11px] font-medium text-[#66635f] uppercase tracking-[0.08em] mb-1">
                        Primary Crop
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Ragi, Sugarcane, Paddy"
                        value={registerForm.crop_type}
                        onChange={(e) => setRegisterForm({ ...registerForm, crop_type: e.target.value })}
                        className="w-full px-3 py-2 bg-[#faf8f3] border border-[#e5dfd3] rounded-xl text-xs font-medium text-[#1a1614] focus:outline-none focus:ring-2 focus:ring-[#d77435]/40"
                      />
                    </div>

                    <div>
                      <label className="block font-mono text-[11px] font-medium text-[#66635f] uppercase tracking-[0.08em] mb-1">
                        Landholding (Acres)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        min="0.1"
                        required
                        placeholder="e.g. 3.0"
                        value={registerForm.land_size}
                        onChange={(e) => setRegisterForm({ ...registerForm, land_size: e.target.value })}
                        className="w-full px-3 py-2 bg-[#faf8f3] border border-[#e5dfd3] rounded-xl text-xs font-medium text-[#1a1614] focus:outline-none focus:ring-2 focus:ring-[#d77435]/40"
                      />
                    </div>
                  </div>

                  {/* Category & Income */}
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-mono text-[11px] font-medium text-[#66635f] uppercase tracking-[0.08em] mb-1">
                        Social Category
                      </label>
                      <select
                        value={registerForm.category}
                        onChange={(e) => setRegisterForm({ ...registerForm, category: e.target.value })}
                        className="w-full px-3 py-2 bg-[#faf8f3] border border-[#e5dfd3] rounded-xl text-xs font-medium text-[#1a1614] focus:outline-none focus:ring-2 focus:ring-[#d77435]/40"
                      >
                        <option value="General">General</option>
                        <option value="OBC">OBC</option>
                        <option value="SC">SC (Scheduled Caste)</option>
                        <option value="ST">ST (Scheduled Tribe)</option>
                        <option value="Minority">Minority</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-mono text-[11px] font-medium text-[#66635f] uppercase tracking-[0.08em] mb-1">
                        Annual Income (₹)
                      </label>
                      <input
                        type="number"
                        step="10000"
                        required
                        placeholder="e.g. 150000"
                        value={registerForm.annual_income}
                        onChange={(e) => setRegisterForm({ ...registerForm, annual_income: e.target.value })}
                        className="w-full px-3 py-2 bg-[#faf8f3] border border-[#e5dfd3] rounded-xl text-xs font-medium text-[#1a1614] focus:outline-none focus:ring-2 focus:ring-[#d77435]/40"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 bg-[#1a1614] hover:bg-[#26211e] text-[#fafbf7] font-medium text-xs rounded-full flex items-center justify-center space-x-2 transition-all disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <UserPlus size={14} className="text-[#d77435]" />
                    <span>{loading ? 'Creating Farmer Account with Supabase...' : 'Create Farmer Account'}</span>
                  </button>
                </form>
              </div>
            )}

          {/* MODE 3: FORGOT PASSWORD */}
          {mode === 'forgot' && (
            <div>
              {forgotStep === 'email' ? (
                <form onSubmit={handleRequestForgotOTP} className="space-y-4">
                  <div className="bg-[#faf8f3] border border-[#e5dfd3] rounded-xl p-4 text-xs space-y-1">
                    <div className="font-semibold text-[#1a1614] flex items-center space-x-1.5">
                      <Key size={14} className="text-[#d77435]" />
                      <span>Farmer Password Recovery</span>
                    </div>
                    <p className="text-[#66635f] leading-relaxed">
                      Enter your registered email address below. We will generate and send a 6-digit security OTP to authorize your new password.
                    </p>
                  </div>

                  <div>
                    <label className="block font-mono text-[11px] font-medium text-[#66635f] uppercase tracking-[0.08em] mb-1.5">
                      Registered Email Address
                    </label>
                    <div className="relative">
                      <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#989693]" />
                      <input
                        type="email"
                        required
                        placeholder="e.g. farmer@karnataka.gov.in"
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 bg-[#faf8f3] border border-[#e5dfd3] rounded-xl text-xs font-medium text-[#1a1614] focus:outline-none focus:ring-2 focus:ring-[#d77435]/40 focus:bg-white transition-all"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 bg-[#1a1614] hover:bg-[#26211e] text-[#fafbf7] font-medium text-xs rounded-full flex items-center justify-center space-x-2 transition-all disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <Send size={14} className="text-[#d77435]" />
                    <span>{loading ? 'Sending Supabase Reset Email...' : 'Send Supabase Reset Email'}</span>
                  </button>
                </form>
              ) : (
                <form onSubmit={handleResetPassword} className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-200">
                  <div className="flex items-center justify-between pb-2 border-b border-dashed border-[#e5dfd3]">
                    <button
                      type="button"
                      onClick={() => { setForgotStep('email'); setRecoveryToken(null); }}
                      className="text-xs font-medium text-[#66635f] hover:text-[#1a1614] flex items-center space-x-1 cursor-pointer"
                    >
                      <ArrowLeft size={14} />
                      <span>Change Email</span>
                    </button>
                    <span className="font-mono text-[10px] font-medium text-[#d77435] bg-[#fdf4ee] border border-[#d77435]/30 px-2.5 py-0.5 rounded-full">
                      Step 2 of 2: Password Update
                    </span>
                  </div>

                  {recoveryToken ? (
                    <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-center space-x-2 text-xs text-[#1a1614]">
                      <CheckCircle2 size={16} className="text-[#2d6a4f] shrink-0" />
                      <div>
                        <span className="font-semibold">Verified via Supabase Email Recovery Link!</span>
                        <p className="text-[11px] text-[#66635f]">Enter and confirm your new password below.</p>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <label className="block font-mono text-[11px] font-medium text-[#66635f] uppercase tracking-[0.08em] mb-1">
                        Enter 6-Digit Verification Code / Token *
                      </label>
                      <input
                        type="text"
                        maxLength={6}
                        required
                        placeholder="123456"
                        value={forgotOtp}
                        onChange={(e) => setForgotOtp(e.target.value.replace(/[^0-9]/g, ''))}
                        className="w-full text-center font-mono text-lg font-semibold tracking-[0.3em] py-2 bg-[#faf8f3] border border-[#e5dfd3] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#d77435]/40 focus:bg-white"
                      />
                      <p className="text-[11px] text-[#66635f] mt-1 text-center">
                        Enter the code from your Supabase email, or simply click the link in the email.
                      </p>
                    </div>
                  )}

                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-mono text-[11px] font-medium text-[#66635f] uppercase tracking-[0.08em] mb-1">
                        New Password *
                      </label>
                      <div className="relative">
                        <input
                          type={showNewPassword ? 'text' : 'password'}
                          required
                          placeholder="At least 6 characters"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          className="w-full px-3 py-2 pr-9 bg-[#faf8f3] border border-[#e5dfd3] rounded-xl text-xs font-medium text-[#1a1614] focus:outline-none focus:ring-2 focus:ring-[#d77435]/40 focus:bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPassword(!showNewPassword)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#989693] hover:text-[#1a1614] cursor-pointer"
                        >
                          {showNewPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block font-mono text-[11px] font-medium text-[#66635f] uppercase tracking-[0.08em] mb-1">
                        Confirm New Password *
                      </label>
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        required
                        placeholder="Re-enter new password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full px-3 py-2 bg-[#faf8f3] border border-[#e5dfd3] rounded-xl text-xs font-medium text-[#1a1614] focus:outline-none focus:ring-2 focus:ring-[#d77435]/40 focus:bg-white"
                      />
                    </div>
                  </div>

                  {!recoveryToken && (
                    <div className="flex items-center justify-between text-xs pt-1">
                      <span className="text-[#66635f]">Didn't receive the email?</span>
                      <button
                        type="button"
                        onClick={handleResendForgotOTP}
                        disabled={forgotCooldown > 0 || loading}
                        className="font-semibold text-[#d77435] hover:underline disabled:opacity-50 cursor-pointer"
                      >
                        {forgotCooldown > 0 ? `Resend in ${forgotCooldown}s` : 'Resend Email'}
                      </button>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading || (!recoveryToken && forgotOtp.length !== 6) || !newPassword}
                    className="w-full py-3 bg-[#1a1614] hover:bg-[#26211e] text-[#fafbf7] font-medium text-xs rounded-full flex items-center justify-center space-x-2 transition-all disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <CheckCircle2 size={15} className="text-[#d77435]" />
                    <span>{loading ? 'Updating Password with Supabase...' : (recoveryToken ? 'Update Supabase Password' : 'Verify & Update Password')}</span>
                  </button>
                </form>
              )}
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default FarmerAuthGateway;
