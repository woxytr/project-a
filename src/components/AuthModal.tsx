import React, { useState } from 'react';
import { useFirebase } from '../context/FirebaseContext';

interface AuthModalProps {
  onShowToast: (message: string) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ onShowToast }) => {
  const { 
    isAuthModalOpen, 
    authModalMode, 
    closeAuthModal, 
    openAuthModal, 
    login, 
    loginWithEmail, 
    registerWithEmail 
  } = useFirebase();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isAuthModalOpen) return null;

  const getFriendlyErrorMessage = (err: any) => {
    const code = err?.code || '';
    switch (code) {
      case 'auth/email-already-in-use':
        return 'Bu e-posta adresiyle zaten kayıtlı bir hesap var.';
      case 'auth/invalid-email':
        return 'Lütfen geçerli bir e-posta adresi girin.';
      case 'auth/weak-password':
        return 'Şifreniz en az 6 karakter uzunluğunda olmalıdır.';
      case 'auth/user-not-found':
        return 'Bu e-posta adresine ait bir hesap bulunamadı.';
      case 'auth/wrong-password':
      case 'auth/invalid-credential':
        return 'E-posta veya şifre hatalı. Lütfen kontrol edin.';
      case 'auth/popup-closed-by-user':
        return 'Google giriş penceresi kapatıldı.';
      case 'auth/operation-not-allowed':
        return 'Bu giriş yöntemi Firebase Console üzerinde etkinleştirilmelidir.';
      case 'auth/unauthorized-domain':
        return 'Bu alan adı Firebase Authentication yetkili alan adları listesinde değil.';
      case 'auth/network-request-failed':
        return 'Ağ bağlantısı kurulamadı. İnternet bağlantınızı kontrol edin.';
      case 'auth/too-many-requests':
        return 'Çok fazla başarısız deneme yapıldı. Lütfen biraz bekleyip tekrar deneyin.';
      default:
        return err?.message || 'Bir hata oluştu. Lütfen tekrar deneyin.';
    }
  };

  const handleClose = () => {
    setPassword('');
    setErrorMessage(null);
    closeAuthModal();
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!email.trim() || !password.trim()) {
      setErrorMessage('Lütfen tüm alanları doldurun.');
      return;
    }

    setIsLoading(true);
    try {
      await loginWithEmail(email.trim(), password);
      onShowToast('Başarıyla giriş yapıldı! Hoş geldin 🎬');
      handleClose();
    } catch (err: any) {
      setErrorMessage(getFriendlyErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!email.trim() || !password.trim() || !displayName.trim()) {
      setErrorMessage('Lütfen ad, e-posta ve şifre alanlarını doldurun.');
      return;
    }

    if (password.length < 6) {
      setErrorMessage('Şifreniz en az 6 karakter olmalıdır.');
      return;
    }

    setIsLoading(true);
    try {
      await registerWithEmail(email.trim(), password, displayName.trim(), username.trim());
      onShowToast('Hesabınız oluşturuldu ve Firestore\'a kaydedildi! Hoş geldin 🍿');
      handleClose();
    } catch (err: any) {
      setErrorMessage(getFriendlyErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMessage(null);
    setIsLoading(true);
    try {
      const signedInUser = await login();
      if (signedInUser) {
        onShowToast('Google ile başarıyla giriş yapıldı! 🎉');
        handleClose();
      }
    } catch (err: any) {
      setErrorMessage(getFriendlyErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  const isSignIn = authModalMode === 'signin';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      {/* Background ambient glow */}
      <div className="absolute inset-0 pointer-events-none opacity-20 filter blur-3xl overflow-hidden -z-10">
        <div className="absolute top-1/4 left-1/4 w-72 h-72 rounded-full bg-[#62f9ee]"></div>
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full bg-[#7701d0]"></div>
      </div>

      {/* Modal Card */}
      <div
        className="relative w-full max-w-md bg-[#1a1b20]/95 backdrop-blur-2xl rounded-3xl p-6 shadow-2xl border border-[#343439]/70 flex flex-col gap-4 text-[#e3e2e8] animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with Title & Close button */}
        <div className="flex items-center justify-between pb-1 border-b border-[#343439]/40">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-[#62f9ee] to-[#7701d0] flex items-center justify-center text-[#00201e] shadow-md">
              <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                movie
              </span>
            </div>
            <div>
              <h2 className="font-headline-sm text-base font-bold text-white tracking-tight">
                WatchWith Hesabı
              </h2>
              <p className="text-[11px] text-[#bacac7]">
                Senkronize sinema deneyimine katılın
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="w-8 h-8 rounded-full bg-[#292a2e] flex items-center justify-center text-[#bacac7] hover:text-white transition-colors active:scale-90"
            type="button"
            aria-label="Kapat"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        {/* Segmented Mode Tabs: Giriş Yap vs Kayıt Ol */}
        <div className="flex items-center p-1 bg-[#0d0e12] rounded-full border border-[#343439]/50">
          <button
            type="button"
            onClick={() => {
              setErrorMessage(null);
              openAuthModal('signin');
            }}
            className={`flex-1 py-2 rounded-full font-label-md text-xs font-semibold transition-all cursor-pointer ${
              isSignIn
                ? 'bg-[#62f9ee] text-[#003734] shadow-[0_0_12px_rgba(98,249,238,0.35)]'
                : 'text-[#bacac7] hover:text-white'
            }`}
          >
            Giriş Yap
          </button>
          <button
            type="button"
            onClick={() => {
              setErrorMessage(null);
              openAuthModal('signup');
            }}
            className={`flex-1 py-2 rounded-full font-label-md text-xs font-semibold transition-all cursor-pointer ${
              !isSignIn
                ? 'bg-[#62f9ee] text-[#003734] shadow-[0_0_12px_rgba(98,249,238,0.35)]'
                : 'text-[#bacac7] hover:text-white'
            }`}
          >
            Kayıt Ol
          </button>
        </div>

        {/* Error Alert Box */}
        {errorMessage && (
          <div className="p-3 rounded-xl bg-[#93000a]/25 border border-[#ffb4ab]/30 flex items-start gap-2.5 text-xs text-[#ffb4ab]">
            <span className="material-symbols-outlined text-[18px] shrink-0 text-[#ffb4ab]">
              error
            </span>
            <span className="flex-1 leading-snug">{errorMessage}</span>
          </div>
        )}

        {/* Form Body */}
        {isSignIn ? (
          /* Sign In Form */
          <form onSubmit={handleSignIn} className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-semibold text-[#bacac7]" htmlFor="signin-email">
                E-posta Adresi
              </label>
              <div className="relative flex items-center bg-[#0d0e12] rounded-xl border border-[#343439]/60 px-3 py-2.5 focus-within:border-[#62f9ee] transition-all">
                <span className="material-symbols-outlined text-[#859491] text-[18px] mr-2">mail</span>
                <input
                  id="signin-email"
                  type="email"
                  required
                  placeholder="ornek@email.com"
                  className="w-full bg-transparent text-xs text-white placeholder:text-[#859491] focus:outline-none"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={isLoading}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-semibold text-[#bacac7]" htmlFor="signin-password">
                Şifre
              </label>
              <div className="relative flex items-center bg-[#0d0e12] rounded-xl border border-[#343439]/60 px-3 py-2.5 focus-within:border-[#62f9ee] transition-all">
                <span className="material-symbols-outlined text-[#859491] text-[18px] mr-2">lock</span>
                <input
                  id="signin-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••"
                  className="w-full bg-transparent text-xs text-white placeholder:text-[#859491] focus:outline-none"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-[#859491] hover:text-white"
                  aria-label="Şifreyi Göster"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    {showPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-2 py-3 px-4 rounded-xl bg-gradient-to-r from-[#62f9ee] to-[#dcb8ff] text-[#00201e] font-label-lg text-xs font-bold shadow-[0_0_16px_rgba(98,249,238,0.35)] active:scale-98 transition-all hover:brightness-105 cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
            >
              {isLoading ? (
                <>
                  <span className="w-4 h-4 rounded-full border-2 border-[#00201e] border-t-transparent animate-spin"></span>
                  <span>Giriş Yapılıyor...</span>
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-[18px]">login</span>
                  <span>Giriş Yap</span>
                </>
              )}
            </button>
          </form>
        ) : (
          /* Sign Up Form */
          <form onSubmit={handleSignUp} className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-semibold text-[#bacac7]" htmlFor="signup-name">
                Ad Soyad
              </label>
              <div className="relative flex items-center bg-[#0d0e12] rounded-xl border border-[#343439]/60 px-3 py-2.5 focus-within:border-[#62f9ee] transition-all">
                <span className="material-symbols-outlined text-[#859491] text-[18px] mr-2">person</span>
                <input
                  id="signup-name"
                  type="text"
                  required
                  placeholder="Eren Kara"
                  className="w-full bg-transparent text-xs text-white placeholder:text-[#859491] focus:outline-none"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  disabled={isLoading}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-semibold text-[#bacac7]" htmlFor="signup-username">
                Kullanıcı Adı (İsteğe bağlı)
              </label>
              <div className="relative flex items-center bg-[#0d0e12] rounded-xl border border-[#343439]/60 px-3 py-2.5 focus-within:border-[#62f9ee] transition-all">
                <span className="material-symbols-outlined text-[#859491] text-[18px] mr-2">alternate_email</span>
                <input
                  id="signup-username"
                  type="text"
                  placeholder="erenk"
                  className="w-full bg-transparent text-xs text-white placeholder:text-[#859491] focus:outline-none"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  disabled={isLoading}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-semibold text-[#bacac7]" htmlFor="signup-email">
                E-posta Adresi
              </label>
              <div className="relative flex items-center bg-[#0d0e12] rounded-xl border border-[#343439]/60 px-3 py-2.5 focus-within:border-[#62f9ee] transition-all">
                <span className="material-symbols-outlined text-[#859491] text-[18px] mr-2">mail</span>
                <input
                  id="signup-email"
                  type="email"
                  required
                  placeholder="ornek@email.com"
                  className="w-full bg-transparent text-xs text-white placeholder:text-[#859491] focus:outline-none"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={isLoading}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-semibold text-[#bacac7]" htmlFor="signup-password">
                  Şifre
                </label>
                <span className="text-[10px] text-[#859491]">Min. 6 karakter</span>
              </div>
              <div className="relative flex items-center bg-[#0d0e12] rounded-xl border border-[#343439]/60 px-3 py-2.5 focus-within:border-[#62f9ee] transition-all">
                <span className="material-symbols-outlined text-[#859491] text-[18px] mr-2">lock</span>
                <input
                  id="signup-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  placeholder="••••••••"
                  className="w-full bg-transparent text-xs text-white placeholder:text-[#859491] focus:outline-none"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-[#859491] hover:text-white"
                  aria-label="Şifreyi Göster"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    {showPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-2 py-3 px-4 rounded-xl bg-gradient-to-r from-[#62f9ee] to-[#dcb8ff] text-[#00201e] font-label-lg text-xs font-bold shadow-[0_0_16px_rgba(98,249,238,0.35)] active:scale-98 transition-all hover:brightness-105 cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
            >
              {isLoading ? (
                <>
                  <span className="w-4 h-4 rounded-full border-2 border-[#00201e] border-t-transparent animate-spin"></span>
                  <span>Kayıt Yapılıyor...</span>
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-[18px]">person_add</span>
                  <span>Kayıt Ol &amp; Aramıza Katıl</span>
                </>
              )}
            </button>
          </form>
        )}

        {/* Divider */}
        <div className="relative flex items-center justify-center my-1">
          <div className="absolute inset-x-0 h-px bg-[#343439]/60"></div>
          <span className="relative px-3 bg-[#1a1b20] text-[11px] text-[#859491] uppercase tracking-wider">
            veya
          </span>
        </div>

        {/* Google Authentication Button */}
        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={isLoading}
          className="w-full py-2.5 px-4 rounded-xl bg-[#292a2e] hover:bg-[#343439] text-white font-label-md text-xs font-semibold flex items-center justify-center gap-2 border border-[#343439] active:scale-98 transition-all disabled:opacity-50 cursor-pointer shadow-sm"
        >
          {/* Official Google 'G' Logo SVG */}
          <svg className="w-4 h-4" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
          <span>Google ile Devam Et</span>
        </button>

        {/* Footer switch prompt */}
        <div className="text-center pt-1">
          {isSignIn ? (
            <p className="text-[11px] text-[#bacac7]">
              Hesabın yok mu?{' '}
              <button
                type="button"
                onClick={() => {
                  setErrorMessage(null);
                  openAuthModal('signup');
                }}
                className="text-[#62f9ee] font-bold hover:underline cursor-pointer"
              >
                Hemen Kayıt Ol
              </button>
            </p>
          ) : (
            <p className="text-[11px] text-[#bacac7]">
              Zaten bir hesabın var mı?{' '}
              <button
                type="button"
                onClick={() => {
                  setErrorMessage(null);
                  openAuthModal('signin');
                }}
                className="text-[#62f9ee] font-bold hover:underline cursor-pointer"
              >
                Giriş Yap
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
