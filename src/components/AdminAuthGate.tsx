import React, { useState, useEffect } from 'react';
import { Lock, ShieldCheck, KeyRound, Eye, EyeOff, ArrowRight, AlertTriangle } from 'lucide-react';
import {
  hasAdminPasscode,
  setupInitialAdminPasscode,
  verifyAdminPasscode,
  getAdminLockoutRemainingSec,
  validateNewPasscodeStrength
} from '../utils/security';

interface AdminAuthGateProps {
  restaurantName: string;
  onAuthenticated: () => void;
  onBackToCustomerMenu: () => void;
}

export const AdminAuthGate: React.FC<AdminAuthGateProps> = ({
  restaurantName,
  onAuthenticated,
  onBackToCustomerMenu
}) => {
  const [isFirstRun, setIsFirstRun] = useState<boolean>(() => !hasAdminPasscode());
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lockoutSec, setLockoutSec] = useState<number>(() => getAdminLockoutRemainingSec());

  useEffect(() => {
    setIsFirstRun(!hasAdminPasscode());
  }, []);

  useEffect(() => {
    if (lockoutSec <= 0) return;
    const timer = setInterval(() => {
      const rem = getAdminLockoutRemainingSec();
      setLockoutSec(rem);
      if (rem <= 0) {
        setError(null);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [lockoutSec]);

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const strengthErr = validateNewPasscodeStrength(passcode);
    if (strengthErr) {
      setError(strengthErr);
      return;
    }
    if (passcode.trim() !== confirmPasscode.trim()) {
      setError('رمزا المرور غير متطابقين.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await setupInitialAdminPasscode(passcode);
      if (res.ok) {
        setPasscode('');
        setConfirmPasscode('');
        onAuthenticated();
      } else {
        setError(res.error || 'تعذر حفظ رمز الإدارة.');
        setIsFirstRun(!hasAdminPasscode());
      }
    } catch {
      setError('حدث خطأ أثناء تشفير وحفظ الرمز.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!passcode.trim()) {
      setError('أدخل رمز الإدارة أولاً.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await verifyAdminPasscode(passcode);
      if (res.ok) {
        setPasscode('');
        onAuthenticated();
      } else {
        if (res.remainingSec) {
          setLockoutSec(res.remainingSec);
        }
        setError(res.error || 'رمز المرور غير صحيح.');
      }
    } catch {
      setError('تعذر التحقق من رمز المرور.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4 font-['Cairo',sans-serif]"
      style={{
        background: 'radial-gradient(circle at 50% 10%, #025b96 0%, #012f52 55%, #01192e 100%)'
      }}
      dir="rtl"
    >
      <div className="w-full max-w-md bg-[#061d36]/95 border-2 border-amber-400/80 rounded-3xl p-6 sm:p-8 shadow-2xl text-white">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#0284c7] to-[#012f52] border-2 border-amber-400 flex items-center justify-center shadow-lg mb-3">
            {isFirstRun ? (
              <ShieldCheck size={32} className="text-[#ffe600]" />
            ) : (
              <Lock size={30} className="text-[#ffe600]" />
            )}
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-white">
            {isFirstRun ? 'تفعيل حماية لوحة الإدارة' : 'لوحة إدارة المنيو محمية'}
          </h1>
          <p className="text-xs sm:text-sm text-sky-200 mt-1.5 leading-relaxed">
            {isFirstRun
              ? `قم بتعيين رمز مرور سري خاص بك لحماية تعديلات الأسعار وإعدادات ${restaurantName}.`
              : `أدخل رمز المرور السري للدخول إلى لوحة تعديل الأسعار والطباعة الخاصة بـ ${restaurantName}.`}
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-950/75 border border-red-400/70 text-red-100 text-xs font-bold flex items-center gap-2">
            <AlertTriangle size={16} className="text-red-300 shrink-0" />
            <span>
              {lockoutSec > 0
                ? `تم القفل مؤقتاً للحماية. حاول مجدداً بعد ${lockoutSec} ثانية.`
                : error}
            </span>
          </div>
        )}

        <form onSubmit={isFirstRun ? handleSetup : handleVerify} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-sky-200 mb-1.5">
              {isFirstRun ? 'رمز المرور الجديد (6 أحرف أو أرقام على الأقل)' : 'رمز المرور السري'}
            </label>
            <div className="relative">
              <KeyRound size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-sky-300" />
              <input
                type={showPasscode ? 'text' : 'password'}
                autoComplete={isFirstRun ? 'new-password' : 'current-password'}
                required
                minLength={isFirstRun ? 6 : 1}
                maxLength={64}
                disabled={lockoutSec > 0 || isSubmitting}
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-[#01182c] border-2 border-sky-500/60 focus:border-amber-400 rounded-xl pr-10 pl-10 py-2.5 text-sm text-white font-bold focus:outline-none disabled:opacity-60"
              />
              <button
                type="button"
                onClick={() => setShowPasscode((prev) => !prev)}
                aria-label={showPasscode ? 'إخفاء الرمز' : 'إظهار الرمز'}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-sky-300 hover:text-white cursor-pointer"
              >
                {showPasscode ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {isFirstRun && (
            <div>
              <label className="block text-xs font-bold text-sky-200 mb-1.5">
                تأكيد رمز المرور الجديد
              </label>
              <div className="relative">
                <KeyRound size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-sky-300" />
                <input
                  type={showPasscode ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  minLength={6}
                  maxLength={64}
                  disabled={isSubmitting}
                  value={confirmPasscode}
                  onChange={(e) => setConfirmPasscode(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#01182c] border-2 border-sky-500/60 focus:border-amber-400 rounded-xl pr-10 pl-3 py-2.5 text-sm text-white font-bold focus:outline-none"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={lockoutSec > 0 || isSubmitting}
            className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#ffe600] to-[#fbbf24] hover:brightness-105 text-slate-950 font-black text-sm shadow-lg transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer"
          >
            {isSubmitting
              ? 'جارٍ التحقق المشفر...'
              : isFirstRun
              ? 'حفظ الرمز والدخول للوحة الإدارة'
              : 'فتح لوحة الإدارة'}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-sky-500/30 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBackToCustomerMenu}
            className="w-full py-2.5 px-4 rounded-xl bg-[#023b63] hover:bg-[#025b96] border border-sky-400/50 text-sky-100 hover:text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <ArrowRight size={15} />
            <span>العودة إلى منيو العملاء</span>
          </button>
        </div>
      </div>
    </div>
  );
};
