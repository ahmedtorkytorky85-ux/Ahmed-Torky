import React, { useState } from 'react';
import { RestaurantInfo, MenuItem, MenuCategory } from '../types/menu';
import { X, Check, Download, Upload, Phone, Store, Shield, AlertTriangle } from 'lucide-react';
import {
  validateImportedBackup,
  validateRestaurantInfo,
  changeAdminPasscode
} from '../utils/security';

interface RestaurantSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  restaurant: RestaurantInfo;
  onSave: (updated: RestaurantInfo) => void;
  items: MenuItem[];
  categories: MenuCategory[];
  onImportData: (items: MenuItem[], categories: MenuCategory[], restaurant: RestaurantInfo) => void;
}

const MAX_BACKUP_FILE_BYTES = 1_500_000;

export const RestaurantSettingsModal: React.FC<RestaurantSettingsModalProps> = ({
  isOpen,
  onClose,
  restaurant,
  onSave,
  items,
  categories,
  onImportData
}) => {
  const [formData, setFormData] = useState<RestaurantInfo>({ ...restaurant });
  const [phonesText, setPhonesText] = useState(restaurant.deliveryPhones.join(', '));
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);

  // Admin passcode update fields
  const [currentPasscode, setCurrentPasscode] = useState('');
  const [newPasscode, setNewPasscode] = useState('');
  const [passcodeMsg, setPasscodeMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [isUpdatingPasscode, setIsUpdatingPasscode] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const phones = phonesText
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean);

    const validated = validateRestaurantInfo(
      {
        ...formData,
        deliveryPhones: phones
      },
      restaurant
    );

    onSave(validated);
    onClose();
  };

  const handleExportBackup = () => {
    const validatedRest = validateRestaurantInfo(formData, restaurant);
    const backup = {
      exportDate: new Date().toISOString(),
      restaurant: validatedRest,
      categories,
      items
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `menu_backup_${validatedRest.name.replace(/[^a-zA-Z0-9\u0600-\u06FF]+/g, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    setImportSuccess(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_BACKUP_FILE_BYTES) {
      setImportError('حجم الملف كبير جداً (الحد الأقصى 1.5 ميجابايت).');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const rawText = event.target?.result;
      if (typeof rawText !== 'string') {
        setImportError('تعذر قراءة محتوى الملف.');
        return;
      }

      const validated = validateImportedBackup(rawText, restaurant);
      if (!validated) {
        setImportError('ملف النسخة الاحتياطية غير صالح أو يحتوي على بيانات غير مطابقة.');
        return;
      }

      onImportData(validated.items, validated.categories, validated.restaurant);
      setImportSuccess('تم استيراد والتحقق من نسخة المنيو بنجاح!');
      setTimeout(() => {
        onClose();
      }, 900);
    };
    reader.onerror = () => {
      setImportError('حدث خطأ أثناء قراءة الملف.');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleUpdatePasscode = async () => {
    setPasscodeMsg(null);
    if (!currentPasscode.trim() || newPasscode.trim().length < 6) {
      setPasscodeMsg({
        type: 'err',
        text: 'أدخل الرمز الحالي واختر رمزاً جديداً من 6 أحرف أو أرقام على الأقل.'
      });
      return;
    }
    setIsUpdatingPasscode(true);
    try {
      const res = await changeAdminPasscode(currentPasscode, newPasscode);
      if (res.ok) {
        setCurrentPasscode('');
        setNewPasscode('');
        setPasscodeMsg({ type: 'ok', text: 'تم تحديث رمز قفل الإدارة بنجاح 🔒' });
      } else {
        setPasscodeMsg({ type: 'err', text: res.error || 'تعذر تغيير رمز المرور.' });
      }
    } catch {
      setPasscodeMsg({ type: 'err', text: 'حدث خطأ أثناء تحديث الرمز.' });
    } finally {
      setIsUpdatingPasscode(false);
    }
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        className="bg-slate-900 border-2 border-amber-500/50 rounded-3xl max-w-lg w-full p-6 shadow-2xl overflow-y-auto max-h-[90vh] text-right"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Store className="text-amber-400" size={22} />
            <h2 className="text-lg font-black text-white">
              إعدادات وبيانات المطعم والأمان
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs sm:text-sm">
          
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">
              اسم المطعم
            </label>
            <input
              type="text"
              required
              maxLength={80}
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-white font-bold focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">
              الوصف والشعار الترويجي
            </label>
            <input
              type="text"
              maxLength={120}
              value={formData.tagline}
              onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">
              أرقام هواتف الدليفري (افصل بينها بفاصلة ,)
            </label>
            <div className="relative">
              <Phone size={15} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                dir="ltr"
                maxLength={100}
                value={phonesText}
                onChange={(e) => setPhonesText(e.target.value)}
                placeholder="01012345678, 01123456789"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl pr-10 pl-3 py-2 text-white font-mono focus:outline-none focus:border-amber-500 text-right"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">
              رقم الواتساب لاستقبال الطلبات (مع كود الدولة مثل 201012345678)
            </label>
            <input
              type="text"
              dir="ltr"
              maxLength={18}
              value={formData.whatsappNumber}
              onChange={(e) => setFormData({ ...formData, whatsappNumber: e.target.value })}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-white font-mono focus:outline-none focus:border-amber-500 text-left"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                العنوان
              </label>
              <input
                type="text"
                maxLength={140}
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                ساعات العمل
              </label>
              <input
                type="text"
                maxLength={100}
                value={formData.workingHours}
                onChange={(e) => setFormData({ ...formData, workingHours: e.target.value })}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">
              شريط الإعلانات أعلى الصفحة
            </label>
            <input
              type="text"
              maxLength={220}
              value={formData.announcement || ''}
              onChange={(e) => setFormData({ ...formData, announcement: e.target.value })}
              placeholder="مثال: خصم 10% على كل طلبات الأونلاين اليوم!"
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* Admin Passcode Security Update Section */}
          <div className="p-3 bg-slate-950 rounded-2xl border border-sky-500/35 space-y-2.5">
            <h4 className="text-xs font-bold text-sky-300 flex items-center gap-1.5">
              <Shield size={14} />
              <span>تغيير رمز قفل لوحة الإدارة:</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="password"
                autoComplete="current-password"
                maxLength={64}
                placeholder="الرمز الحالي"
                value={currentPasscode}
                onChange={(e) => setCurrentPasscode(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-sky-400"
              />
              <input
                type="password"
                autoComplete="new-password"
                maxLength={64}
                placeholder="الرمز الجديد (6 أحرف+)"
                value={newPasscode}
                onChange={(e) => setNewPasscode(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-sky-400"
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={isUpdatingPasscode}
                onClick={handleUpdatePasscode}
                className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {isUpdatingPasscode ? 'جارٍ التحديث...' : 'تحديث رمز الإدارة'}
              </button>
              {passcodeMsg && (
                <span
                  className={`text-[11px] font-bold ${
                    passcodeMsg.type === 'ok' ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {passcodeMsg.text}
                </span>
              )}
            </div>
          </div>

          {/* Backup & Restore section */}
          <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 space-y-2">
            <h4 className="text-xs font-bold text-amber-400">
              النسخ الاحتياطي ونقل المنيو:
            </h4>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleExportBackup}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer border border-slate-700"
              >
                <Download size={13} />
                <span>تحميل نسخة احتياطية (JSON)</span>
              </button>

              <label className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer border border-slate-700">
                <Upload size={13} />
                <span>استيراد نسخة من ملف</span>
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={handleImportBackup}
                  className="hidden"
                />
              </label>
            </div>
            {importError && (
              <p className="text-[11px] text-red-400 font-bold flex items-center gap-1">
                <AlertTriangle size={12} />
                <span>{importError}</span>
              </p>
            )}
            {importSuccess && (
              <p className="text-[11px] text-emerald-400 font-bold flex items-center gap-1">
                <Check size={12} />
                <span>{importSuccess}</span>
              </p>
            )}
          </div>

          {/* Submit */}
          <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold hover:bg-slate-700 cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 text-xs font-black hover:from-amber-400 hover:to-orange-400 shadow-lg shadow-amber-500/25 flex items-center gap-1.5 cursor-pointer"
            >
              <Check size={15} />
              <span>حفظ البيانات</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
