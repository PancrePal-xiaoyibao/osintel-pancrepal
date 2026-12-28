import { submitCloudEmail, type EmailMode, type VerifyEmailCode } from '../lib/cloudEmailAuth';
import React, { useState, useEffect } from 'react';
import { changeRegion, cloudAuth, cloudReady, edgeAuth, domestic, firebaseReady } from '../lib/accountRegion';
import { 
  LogIn, 
  LogOut, 
  Mail, 
  Lock, 
  User as UserIcon, 
  Chrome, 
  CheckCircle, 
  AlertCircle, 
  X,
  Sparkles,
  ShieldCheck,
  Zap,
  Activity,
  ChevronDown
} from 'lucide-react';

interface UserAuthProps {
  onUserChanged: (user: any, isDemo?: boolean) => void;
  language: string;
  isInline?: boolean;
  currentUser?: any;
  isDemoUser?: boolean;
}

const localAuthEnabled = Boolean((import.meta as any).env?.DEV && (import.meta as any).env?.VITE_ENABLE_LOCAL_AUTH === 'true');

export default function UserAuth({ 
  onUserChanged, 
  language, 
  isInline = false,
  currentUser = null,
  isDemoUser: isDemoProp = false
}: UserAuthProps) {
  const [user, setUser] = useState<any>(currentUser);
  const [isDemoUser, setIsDemoUser] = useState(isDemoProp);
  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState<EmailMode>('login');
  
  // Forms state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [localPassword, setLocalPassword] = useState('');
  const [username, setUsername] = useState('');
  
  // Feedback
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Sync state with parent props
  useEffect(() => {
    setUser(currentUser);
  }, [currentUser]);

  useEffect(() => {
    setIsDemoUser(isDemoProp);
  }, [isDemoProp]);

  const ready = domestic ? (cloudReady || edgeAuth) : firebaseReady;
  const [verify, setVerify] = useState<null | VerifyEmailCode>(null);
  const [otp, setOtp] = useState('');
  const alive = React.useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);
  useEffect(() => {
    if (!isLoading) return;
    const timer = setTimeout(() => setError(language === 'ZH'
      ? '连接较慢，可切换地区、进入演示或刷新后重试。'
      : 'Slow connection. Switch regions, open the demo or reload to retry.'), 10000);
    return () => clearTimeout(timer);
  }, [isLoading, language]);

  const handleGoogleLogin = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const { auth, googleProvider, signInWithPopup } = await import('../firebase');
      await signInWithPopup(auth, googleProvider);
      setSuccess(language === 'ZH' ? 'Google 登录成功！' : 'Google Login successful!');
      setTimeout(() => {
        setIsOpen(false);
        setSuccess(null);
      }, 1500);
    } catch (err: any) {

      setError(err.message || 'Google Auth Error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || (!verify && mode !== 'code' && !password)) {
      setError(language === 'ZH' ? '请填写完整的邮箱及密码！' : 'Please fill all required fields!');
      return;
    }
    
    setIsLoading(true);
    setError(null);
    setSuccess(null);

    try {
      if (domestic) {
        const result = await submitCloudEmail(verify
          ? { mode: 'verify', verify, token: otp, registration: mode === 'register' }
          : mode === 'code' ? { mode, email } : { mode, email, password });
        if (!alive.current) return;
        if (result.step === 'verify') {
          setVerify(() => result.verify);
          setPassword('');
          setOtp('');
          setError(null);
          setSuccess(language === 'ZH' ? '请查收邮箱验证码。' : 'Check your email for a code.');
          return;
        }
        if (result.step === 'login') {
          setVerify(null);
          setMode('login');
          setOtp('');
          setPassword('');
          setSuccess(verify
            ? (language === 'ZH' ? '邮箱验证成功，请用密码登录。' : 'Email verified. Sign in with your password.')
            : (language === 'ZH' ? '请完成邮箱验证后登录。' : 'Verify your email and sign in.'));
          return;
        }
        setPassword('');
        setVerify(null);
        setOtp('');
        setIsOpen(false);
        onUserChanged(result.account, false);
        return;
      }
      const { auth, signInWithEmailAndPassword, createUserWithEmailAndPassword } = await import('../firebase');
      if (mode === 'login') {
        await signInWithEmailAndPassword(auth, email.trim(), password);
        setSuccess(language === 'ZH' ? '邮箱登录成功！' : 'Sign-in successful!');
      } else {
        await createUserWithEmailAndPassword(auth, email.trim(), password);
        setSuccess(language === 'ZH' ? '注册成功！' : 'Account created!');
      }
      setTimeout(() => {
        setIsOpen(false);
        setSuccess(null);
      }, 1500);
    } catch (err: any) {

      let errMsg = language === 'ZH' ? '登录或注册失败，请检查邮箱、密码及网络。' : 'Check your email, password and connection.';
      if (err?.code === 'auth/wrong-password') errMsg = '密码错误，请重新输入。';
      if (err?.code === 'auth/user-not-found') errMsg = '该账户不存在，请注册。';
      if (err?.code === 'auth/email-already-in-use') errMsg = language === 'ZH' ? '该邮箱已被注册，请直接登录。' : 'This email is registered. Sign in instead.';
      if (err?.code === 'auth/weak-password') errMsg = language === 'ZH' ? '请使用更强的密码。' : 'Choose a stronger password.';
      if (domestic && mode === 'code') errMsg = language === 'ZH' ? '验证码发送失败，请确认邮箱已注册或稍后重试。' : 'Could not send a code. Check your registered email or try later.';
      if (domestic && verify) errMsg = language === 'ZH' ? '验证失败，请检查验证码或返回重新申请。' : 'Check the code or go back to request another.';
      if (domestic && err?.message === 'limit') errMsg = language === 'ZH' ? '请求过于频繁，请稍等一分钟再试。' : 'Too many requests. Try again in a minute.';
      if (domestic && (err?.message === 'unavailable' || err?.name === 'TimeoutError')) errMsg = language === 'ZH' ? '账号服务暂不可用，可先进入演示。' : 'Account service unavailable. Try the demo.';
      setError(errMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLocalAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!localAuthEnabled) return;
    if (!username || !localPassword) {
      setError(language === 'ZH' ? '请填写用户名和密码！' : 'Please enter username and password!');
      return;
    }
    setIsLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password: localPassword, displayName })
      });
      const data = await resp.json();
      if (data.status !== 'ok') {
        setError(data.message || (language === 'ZH' ? '认证失败' : 'Auth failed'));
        return;
      }
      if (mode === 'register') {
        setSuccess(language === 'ZH' ? '注册成功，请使用账号登录。' : 'Registered! Please sign in.');
        setMode('login');
        return;
      }
      // Login success: persist local session and notify parent.
      try {
        localStorage.setItem('pancreas_local_auth', JSON.stringify({ token: data.token, user: data.user }));
      } catch (_) {
        // ignore storage failures
      }
      const u = { ...data.user, photoURL: null, emailVerified: true };
      setUser(u);
      setIsDemoUser(true);
      onUserChanged(u, true);
      setSuccess(language === 'ZH' ? '登录成功，正在进入...' : 'Login successful...');
      setTimeout(() => {
        setIsOpen(false);
        setSuccess(null);
      }, 700);
    } catch (_) {
      setError(language === 'ZH' ? '网络错误，请稍后重试。' : 'Network error, try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoLogin = () => {
    setPassword('');
    setLocalPassword('');
    setVerify(null);
    setOtp('');
    setIsOpen(false);
    onUserChanged({
      uid: 'demo-pancreas-osint-101',
      displayName: language === 'ZH' ? '演示用户' : 'Demo user'
    }, true);
  };

  const handleLogout = async () => {
    try {
      try {
        localStorage.removeItem('pancreas_local_auth');
      } catch (_) {
        // ignore
      }
      if (isDemoUser) {
        setUser(null);
        setIsDemoUser(false);
        onUserChanged(null);
      } else {
        if (domestic) {
          const result = await (await cloudAuth()).signOut();
          if (result?.error) throw result.error;
          onUserChanged(null);
        } else {
          const { auth, signOut } = await import('../firebase');
          await signOut(auth);
        }
      }
    } catch {
      setError(language === 'ZH' ? '退出失败，请重试。' : 'Sign-out failed. Try again.');
    }
  };

  const renderLoginForm = (showClose: boolean, inlineStyles: boolean) => {
    return (
      <div className={`w-full max-w-sm bg-[#0d0d11] border border-zinc-800 rounded-2xl p-6 shadow-2xl relative overflow-hidden flex flex-col font-sans text-left ${inlineStyles ? 'mx-auto border-purple-500/20 shadow-purple-950/10' : ''}`}>
        <div className="absolute top-0 right-0 w-[120px] h-[120px] bg-purple-500/[0.03] rounded-full blur-[60px] pointer-events-none"></div>

        {/* Close button */}
        {showClose && (
          <button 
            disabled={isLoading}
            onClick={() => {
              setIsOpen(false);
              setLocalPassword('');
              setVerify(null);
              setPassword('');
              setOtp('');
              setError(null);
              setSuccess(null);
            }}
            className="action-secondary absolute right-4 top-4 p-1 border rounded-lg transition cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        )}

        {/* Modal Title */}
        <div className="text-center space-y-1.5 mb-6">
          <div className="inline-flex p-2.5 bg-purple-500/10 border border-purple-550/25 rounded-xl text-purple-400 mb-1">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <h3 className="text-sm font-bold text-white tracking-wider uppercase font-sans">
            {language === 'ZH' ? '胰腺开源情报中心' : 'Pancreas OSINT'}
          </h3>
          <p className="text-[10px] text-zinc-400 max-w-[280px] mx-auto leading-normal">
            {language === 'ZH' 
              ? '国内和海外账号相互独立。患者画像仅保存在当前浏览器。'
              : 'Regional accounts are separate. Patient profiles stay in this browser.'}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-1 rounded-xl bg-zinc-950 p-1 mb-4">
          {[true, false].map(cn => (
            <button key={String(cn)} type="button" aria-pressed={cn === domestic}
              onClick={() => { if (cn !== domestic) changeRegion(cn); }}
              className="action-choice rounded-lg py-2 text-xs">
              {cn ? (language === 'ZH' ? '国内 · 腾讯云' : 'China · CloudBase') : (language === 'ZH' ? '海外 · Firebase' : 'Global · Firebase')}
            </button>
          ))}
        </div>
        {!ready && <p role="status" className="text-xs text-amber-300 mb-4">
          {domestic
            ? (language === 'ZH' ? '国内邮箱注册和登录暂未开放，可先进入演示。' : 'Domestic email registration and sign-in are unavailable. You can use the demo.')
            : (language === 'ZH' ? '该地区暂未开放登录，可切换地区或进入演示。' : 'Sign-in is unavailable here. Switch regions or open the demo.')}
        </p>}
        {domestic && ready && !verify && (
          <div className="grid grid-cols-2 gap-1 mb-4" role="group" aria-label={language === 'ZH' ? '邮箱账号' : 'Email account'}>
            {(['login', 'register'] as const).map(option => (
              <button key={option} type="button" disabled={isLoading} aria-pressed={option === 'login' ? mode !== 'register' : mode === option}
                className="action-choice rounded-lg py-2 text-sm"
                onClick={() => {
                  if (mode === option || (mode === 'code' && option === 'login')) return;
                  setMode(option);
                  setPassword('');
                  setError(null);
                  setSuccess(null);
                }}>
                {option === 'login' ? (language === 'ZH' ? '邮箱登录' : 'Sign in') : (language === 'ZH' ? '邮箱注册' : 'Sign up')}
              </button>
            ))}
          </div>
        )}
        {error && (
          <div role="alert" className="p-3 mb-4 bg-rose-950/20 border border-rose-900/30 text-rose-300 rounded-xl text-[11px] flex gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span className="leading-normal">{error}</span>
          </div>
        )}
        {success && (
          <div role="status" className="p-3 mb-4 bg-emerald-950/20 border border-emerald-950/30 text-emerald-300 rounded-xl text-[11px] flex gap-2 animate-pulse">
            <CheckCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span className="leading-normal">{success}</span>
          </div>
        )}

        {!domestic && ready && <>
        <div className="space-y-1.5 mb-4">
          <span className="text-[9.5px] font-bold text-zinc-500 uppercase tracking-wider font-mono">
            {language === 'ZH' ? '方式一：Google 账号安全快连' : 'Method 1: Sign in with Google'}
          </span>
          <button
            onClick={handleGoogleLogin}
            type="button"
            disabled={isLoading}
            className="action-secondary w-full py-2.5 border rounded-xl text-xs font-semibold cursor-pointer flex justify-center items-center gap-2 transition font-sans"
          >
            <Chrome className="h-4 w-4 text-rose-450" />
            <span>
              {language === 'ZH' ? '使用 Google 账号登录' : 'Sign in with Google'}
            </span>
          </button>
        </div>

        {/* Separator line style */}
        <div className="relative mb-4 flex items-center justify-center">
          <div className="absolute inset-0 border-t border-white/5"></div>
          <span className="relative bg-[#0d0d11] px-3 text-[9px] text-zinc-500 uppercase tracking-widest font-mono">
            {language === 'ZH' ? '方式二：电子邮箱及密码' : 'Email and password'}
          </span>
        </div>

        </>}
        {ready && (verify ? (
          <form onSubmit={handleEmailAuth} className="space-y-3 mb-4">
            <p className="text-xs break-all">{email.trim()}</p>
            <input required autoFocus aria-label={language === 'ZH' ? '邮箱验证码' : 'Email code'} disabled={isLoading} autoComplete="one-time-code" value={otp} onChange={e => setOtp(e.target.value)}
              placeholder={language === 'ZH' ? '邮箱验证码' : 'Email code'} className="w-full p-2 rounded bg-zinc-900 text-white" />
            <button disabled={isLoading || !otp.trim()} className="action-primary rounded-xl py-2 w-full text-sm">{language === 'ZH' ? '验证并继续' : 'Verify'}</button>
            <button disabled={isLoading} type="button" onClick={() => { setError(null); setVerify(null); setOtp(''); setSuccess(null); }} className="action-quiet ml-4 text-xs">{language === 'ZH' ? '返回' : 'Back'}</button>
          </form>
        ) : (
        <form onSubmit={handleEmailAuth} className="space-y-3 mb-5">
          {/* Email Address */}
          <div className="space-y-1">
            <label className="text-[9.5px] font-bold text-zinc-500 uppercase tracking-wider font-mono">
              {language === 'ZH' ? '电子邮箱 Email' : 'Email Address'}
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-2.5 text-zinc-500">
                <Mail className="h-3.5 w-3.5" />
              </span>
              <input
                type="email"
                autoComplete="username" disabled={isLoading}
                aria-label={language === 'ZH' ? '电子邮箱' : 'Email'}
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full bg-zinc-900 border border-white/10 hover:border-white/15 rounded-xl pl-9.5 pr-4 py-2 text-xs text-white placeholder-zinc-650 focus:outline-none focus:ring-1 focus:ring-(--choice)/40 font-mono"
              />
            </div>
          </div>

          {domestic && mode !== 'register' && (
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-zinc-300">{mode === 'code'
                ? (language === 'ZH' ? '邮箱验证码登录' : 'Email code')
                : (language === 'ZH' ? '密码登录' : 'Password login')}</span>
              <button type="button" disabled={isLoading} className="action-link py-1 underline underline-offset-4"
                onClick={() => {
                  setMode(mode === 'code' ? 'login' : 'code');
                  setPassword('');
                  setError(null);
                  setSuccess(null);
                }}>
                {mode === 'code' ? (language === 'ZH' ? '使用密码' : 'Use password')
                  : (language === 'ZH' ? '使用邮箱验证码' : 'Use email code')}
              </button>
            </div>
          )}
          {mode === 'code' ? (
            <p className="text-xs text-zinc-400">
              {language === 'ZH' ? '请使用已注册的邮箱。' : 'Use your registered email address.'}
            </p>
          ) : (
          <div className="space-y-1">
            <label className="text-[9.5px] font-bold text-zinc-500 uppercase tracking-wider font-mono">
              {language === 'ZH' ? '密码 Password' : 'Password'}
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-2.5 text-zinc-500">
                <Lock className="h-3.5 w-3.5" />
              </span>
              <input
                type="password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'} disabled={isLoading}
                aria-label={language === 'ZH' ? '密码' : 'Password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-zinc-900 border border-white/10 hover:border-white/15 rounded-xl pl-9.5 pr-4 py-2 text-xs text-white placeholder-zinc-655 focus:outline-none focus:ring-1 focus:ring-(--choice)/40 font-mono"
              />
            </div>
          </div>

          )}
          {domestic && mode === 'register' && <p className="text-xs text-zinc-400">
            {language === 'ZH' ? '请使用能接收验证码的邮箱。邮箱用于腾讯云账号认证。' : 'Use an inbox you can access for CloudBase email verification.'}
          </p>}
          <button
            type="submit"
            disabled={isLoading}
            className="action-primary w-full mt-2 py-2.5 rounded-xl text-xs font-bold cursor-pointer transition flex justify-center items-center gap-1.5 font-sans shadow"
          >
            {isLoading ? (
              <div className="h-4 w-4 rounded-full border-2 border-white/20 border-t-white animate-spin"></div>
            ) : (
              <>
                <Mail className="h-3.5 w-3.5" />
                <span>
                  {mode === 'code' ? (language === 'ZH' ? '发送登录验证码' : 'Send sign-in code')
                    : mode === 'login' ? (language === 'ZH' ? '立即邮箱登录' : 'Sign In Now')
                    : (language === 'ZH' ? '提交邮箱注册' : 'Submit Registration')}
                </span>
              </>
            )}
          </button>

          {!domestic && <div className="text-center pt-1.5">
            <button
              onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
              type="button"
              className="action-link text-[10px] transition cursor-pointer underline font-sans"
            >
              {mode === 'login'
                ? (language === 'ZH' ? "还没有账户？申请密码快速注册" : "Don't have an account? Sign up")
                : (language === 'ZH' ? "已经有账户？切换到密码登录模式" : "Already have an account? Sign in")}
            </button>
          </div>}
        </form>))}

        {localAuthEnabled && !verify && mode !== 'code' && <form onSubmit={handleLocalAuth} className="mt-5 w-full space-y-2.5 text-left">
          <div className="relative flex items-center justify-center py-0.5">
            <div className="absolute inset-0 border-t border-white/5"></div>
            <span className="relative bg-[#0d0d11] px-2 text-[8px] text-zinc-500 uppercase tracking-widest font-mono">
              {language === 'ZH' ? '账号密码登录 / 注册（测试）' : 'Username / Password (test)'}
            </span>
          </div>
          {mode === 'register' && (
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder={language === 'ZH' ? '昵称（可选）' : 'Display name (optional)'}
              className="w-full bg-zinc-900 border border-white/10 hover:border-white/15 rounded-xl px-3 py-1.5 text-xs text-white placeholder-zinc-650 focus:outline-none focus:ring-1 focus:ring-(--choice)/40 font-mono"
            />
          )}
          <div className="relative">
            <span className="absolute left-3 top-2 text-zinc-500"><UserIcon className="h-3.5 w-3.5" /></span>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder={language === 'ZH' ? '用户名' : 'Username'}
              className="w-full bg-zinc-900 border border-white/10 hover:border-white/15 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-zinc-650 focus:outline-none focus:ring-1 focus:ring-(--choice)/40 font-mono"
            />
          </div>
          <div className="relative">
            <span className="absolute left-3 top-2 text-zinc-500"><Lock className="h-3.5 w-3.5" /></span>
            <input
              type="password"
              value={localPassword}
              onChange={(e) => setLocalPassword(e.target.value)}
              placeholder={language === 'ZH' ? '密码' : 'Password'}
              className="w-full bg-zinc-900 border border-white/10 hover:border-white/15 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-zinc-650 focus:outline-none focus:ring-1 focus:ring-(--choice)/40 font-mono"
            />
          </div>
          <button
            type="submit"
            disabled={isLoading}
            className="action-primary w-full py-2 rounded-xl text-[11px] font-bold cursor-pointer transition flex justify-center items-center gap-1.5"
          >
            {isLoading ? (
              <div className="h-3.5 w-3.5 rounded-full border-2 border-white/20 border-t-white animate-spin"></div>
            ) : (
              <span>{mode === 'login' ? (language === 'ZH' ? '账号登录' : 'Sign In') : (language === 'ZH' ? '账号注册' : 'Register')}</span>
            )}
          </button>
          <div className="text-center">
            <button
              type="button"
              onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
              className="action-link text-[9px] transition cursor-pointer underline"
            >
              {mode === 'login'
                ? (language === 'ZH' ? '没有账号？点此注册' : 'No account? Register')
                : (language === 'ZH' ? '已有账号？切换登录' : 'Have an account? Sign in')}
            </button>
          </div>
        </form>}

        {/* Separator line style */}
        <div className="relative mb-3 flex items-center justify-center">
          <div className="absolute inset-0 border-t border-white/5"></div>
          <span className="relative bg-[#0d0d11] px-3 text-[9px] text-zinc-500 uppercase tracking-widest font-mono">
            {language === 'ZH' ? '体验专区' : 'Demo account'}
          </span>
        </div>

        {/* 3. One-click Demo simulated login - PLACED AT THE BOTTOM */}
        <button
          disabled={isLoading} onClick={handleDemoLogin}
          type="button"
          className="action-secondary w-full py-2.5 border rounded-xl text-xs font-bold cursor-pointer flex justify-center items-center gap-2 transition duration-150 relative overflow-hidden group font-sans shrink-0 active:scale-[0.98]"
        >
          <Zap className="h-4 w-4 text-purple-400 animate-pulse" />
          <span>
            {language === 'ZH' ? '🎯 极速一键模拟登录 (演示及评测专属)' : '🎯 Instant Demo Login'}
          </span>
          <span className="absolute right-2 top-1 text-[8px] bg-purple-500 text-white font-mono uppercase px-1 rounded scale-75 font-semibold">
            Demo
          </span>
        </button>

      </div>
    );
  };

  if (isInline) return user ? null : renderLoginForm(false, true);

  return (
    <div className="relative font-sans" id="user-auth-module">
      {user ? (
        <div className="flex items-center gap-3">
          {error && <span role="alert" className="text-xs text-rose-300">{error}</span>}
          <div className="flex flex-col text-right hidden sm:block">
            <span className="text-xs font-bold text-purple-300 tracking-wide font-sans truncate max-w-[140px]">
              {user.displayName || user.email?.split('@')[0] || 'Authenticated User'}
            </span>
            <span className="text-[10px] text-zinc-500 font-mono">
              {isDemoUser ? 'DEMO NODE' : 'CLOUD AUTH'}
            </span>
          </div>

          <div className="relative group">
            <div className="p-1 px-1.5 bg-zinc-900 border border-white/10 group-hover:border-purple-500/30 rounded-xl flex items-center gap-2">
              <div className="h-6 w-6 rounded-lg bg-(--action) text-[#fff] flex items-center justify-center text-[10px] font-bold shadow font-sans uppercase">
                {(user.displayName?.slice(0, 1) || user.email?.slice(0, 1) || 'U')}
              </div>
              
              <button 
                onClick={handleLogout}
                className="p-1.5 text-zinc-400 hover:text-rose-450 transition cursor-pointer"
                title={language === 'ZH' ? '退出登录' : 'Logout'}
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setIsOpen(true)}
          className="action-primary flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition shadow-lg active:scale-95 font-sans"
        >
          <LogIn className="h-3.5 w-3.5" />
          <span>{language === 'ZH' ? '登录 / 注册' : 'Sign In / Register'}</span>
        </button>
      )}

      {/* Auth Modal Container overlay */}
      {isOpen && (
        <div className="fixed inset-0 z-[9999] bg-black/90 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          {renderLoginForm(true, false)}
        </div>
      )}

    </div>
  );
}
