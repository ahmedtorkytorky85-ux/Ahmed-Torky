import React, { useState } from 'react';
import { CartItem, MenuItem, RestaurantInfo } from '../types/menu';
import { X, Plus, Minus, Trash2, ShoppingBag, Send, Phone, Wallet, Copy, Check } from 'lucide-react';
import confetti from 'canvas-confetti';
import {
  sanitizeText,
  sanitizePhone,
  sanitizeWhatsappDigits,
  openStandardWhatsApp,
  reconcileCartWithMenu
} from '../utils/security';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cart: CartItem[];
  menuItems?: MenuItem[];
  onUpdateQuantity: (cartId: string, delta: number) => void;
  onRemoveItem: (cartId: string) => void;
  onClearCart: () => void;
  restaurant: RestaurantInfo;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  cart,
  menuItems,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  restaurant
}) => {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [orderType, setOrderType] = useState<'delivery' | 'pickup'>('delivery');
  const [copiedCash, setCopiedCash] = useState(false);
  const [isSending, setIsSending] = useState(false);

  const handleCopyCash = () => {
    navigator.clipboard?.writeText('01094450011');
    setCopiedCash(true);
    setTimeout(() => setCopiedCash(false), 2000);
  };

  if (!isOpen) return null;

  const verifiedCart =
    menuItems && menuItems.length > 0 ? reconcileCartWithMenu(cart, menuItems) : cart;
  const totalAmount = verifiedCart.reduce((acc, item) => acc + item.price * item.quantity, 0);

  const stripWhatsAppFormat = (text: string) => text.replace(/[*_~`]/g, '');

  const handleSendWhatsAppOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (verifiedCart.length === 0 || isSending) return;
    setIsSending(true);
    setTimeout(() => setIsSending(false), 1500);

    // Trigger confetti
    try {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 }
      });
    } catch {
      // ignore
    }

    // Sanitize user-entered fields and verify restaurant WhatsApp target before building message
    const safeName = stripWhatsAppFormat(sanitizeText(customerName, 80));
    const safePhone = sanitizePhone(customerPhone, 20);
    const safeAddress = stripWhatsAppFormat(sanitizeText(customerAddress, 180));
    const safeNotes = stripWhatsAppFormat(sanitizeText(notes, 200));
    const cleanNumber = sanitizeWhatsappDigits(restaurant.whatsappNumber) || '201094450011';

    // Format Arabic WhatsApp message using verified catalog prices
    let message = `*طلب جديد من منيو ${stripWhatsAppFormat(sanitizeText(restaurant.name, 80))}* 🍕\n\n`;
    if (safeName) message += `👤 *اسم العميل:* ${safeName}\n`;
    if (safePhone) message += `📱 *رقم الهاتف:* ${safePhone}\n`;
    if (safeAddress) message += `📍 *عنوان التوصيل:* ${safeAddress}\n\n`;

    message += `📋 *تفاصيل الطلب:*\n`;
    message += `------------------------\n`;
    verifiedCart.forEach((item, index) => {
      const safeItemName = stripWhatsAppFormat(sanitizeText(item.name, 100));
      const safeVariant = stripWhatsAppFormat(sanitizeText(item.variantLabel, 30));
      message += safeVariant
        ? `${index + 1}. *${safeItemName}* (${safeVariant})\n`
        : `${index + 1}. *${safeItemName}*\n`;
      message += `   العدد: ${item.quantity} × ${item.price} ج.م = ${item.quantity * item.price} ج.م\n`;
    });
    message += `------------------------\n`;
    message += `💰 *الإجمالي النهائي:* ${totalAmount} جنيه مصري\n`;
    message += `🛵 *طريقة الاستلام:* ${orderType === 'delivery' ? 'توصيل دليفري' : 'استلام من المحل'}\n`;
    if (safeNotes) message += `📝 *ملاحظات خاصة:* ${safeNotes}\n`;
    message += `\nشكراً لكم ونتمنى لكم وجبة شهية! ✨`;

    openStandardWhatsApp(cleanNumber, message);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden animate-in fade-in duration-200">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-slate-950/75 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Drawer */}
      <div className="absolute inset-y-0 left-0 max-w-full flex">
        <div className="w-screen max-w-md bg-slate-900 border-r border-amber-500/30 shadow-2xl flex flex-col justify-between text-right">
          
          {/* Header */}
          <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                <ShoppingBag size={20} />
              </div>
              <div>
                <h2 className="font-black text-lg text-white">سلة الطلبات</h2>
                <p className="text-xs text-slate-400">
                  {cart.length === 0 ? 'السلة فارغة حالياً' : `${cart.length} أصناف في طلبك`}
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>

          {/* Cart Items List */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400">
                <div className="text-5xl mb-3">🛒</div>
                <p className="font-bold text-white text-base">سلة طلباتك فارغة</p>
                <p className="text-xs mt-1">تصفح المنيو واختر وجباتك المفضلة وأضفها للسلة</p>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between text-xs pb-1 border-b border-slate-800">
                  <span className="font-bold text-slate-300">الأصناف المختارة:</span>
                  <button
                    onClick={onClearCart}
                    className="text-red-400 hover:text-red-300 font-medium cursor-pointer"
                  >
                    تفريغ السلة
                  </button>
                </div>

                <div className="space-y-2.5">
                  {cart.map((item) => (
                    <div
                      key={item.cartId}
                      className="bg-slate-950 p-3 rounded-2xl border border-slate-800 flex items-center justify-between gap-3"
                    >
                      <div className="flex-1 min-w-0">
                        <h4 className="font-bold text-white text-sm truncate">
                          {item.name}
                        </h4>
                        <div className="flex items-center gap-2 mt-0.5">
                          {item.variantLabel && (
                            <span className="text-[11px] bg-slate-800 text-amber-300 px-2 py-0.5 rounded-md font-bold">
                              {item.variantLabel}
                            </span>
                          )}
                          <span className="text-xs font-['Cairo'] tabular-nums font-bold text-slate-400">
                            {item.price} ج.م
                          </span>
                        </div>
                      </div>

                      {/* Quantity Controls */}
                      <div className="flex items-center gap-2 shrink-0">
                        <div className="flex items-center bg-slate-900 border border-slate-700 rounded-xl p-0.5">
                          <button
                            onClick={() => onUpdateQuantity(item.cartId, -1)}
                            className="p-1 hover:bg-slate-800 rounded-lg text-slate-300 cursor-pointer"
                          >
                            <Minus size={13} />
                          </button>
                          <span className="px-2 text-xs font-bold font-['Cairo'] tabular-nums text-white">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => onUpdateQuantity(item.cartId, 1)}
                            className="p-1 hover:bg-slate-800 rounded-lg text-slate-300 cursor-pointer"
                          >
                            <Plus size={13} />
                          </button>
                        </div>

                        <button
                          onClick={() => onRemoveItem(item.cartId)}
                          className="p-1.5 text-red-400 hover:text-red-300 hover:bg-slate-900 rounded-lg cursor-pointer"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Footer & Checkout with WhatsApp */}
          {cart.length > 0 && (
            <div className="p-4 sm:p-5 border-t border-slate-800 bg-slate-950/95 space-y-3">
              {/* Order Type Toggle */}
              <div className="pt-2 border-t border-slate-800">
                <span className="block text-[11px] font-bold text-slate-400 mb-1.5">طريقة الاستلام:</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setOrderType('delivery')}
                    className={`p-2 rounded-xl border text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      orderType === 'delivery'
                        ? 'bg-emerald-950/60 border-emerald-400 text-emerald-300 font-black'
                        : 'bg-slate-900 border-slate-700 text-slate-300 font-bold hover:border-amber-400'
                    }`}
                  >
                    <span>🛵 توصيل دليفري</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setOrderType('pickup')}
                    className={`p-2 rounded-xl border text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      orderType === 'pickup'
                        ? 'bg-amber-950/50 border-amber-400 text-amber-300 font-black'
                        : 'bg-slate-900 border-slate-700 text-slate-300 font-bold hover:border-amber-400'
                    }`}
                  >
                    <span>🏪 استلام من المطعم</span>
                  </button>
                </div>
              </div>

              {/* Customer Info Form */}
              <div className="space-y-2 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    maxLength={80}
                    placeholder="اسم العميل"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500 font-['Cairo']"
                  />
                  <input
                    type="tel"
                    dir="ltr"
                    maxLength={20}
                    placeholder="رقم الهاتف للتواصل"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-white placeholder-slate-400 font-['Cairo'] tabular-nums text-right focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <input
                  type="text"
                  maxLength={180}
                  placeholder="عنوان التوصيل بالتفصيل (إيتاي البارود - الشارع - رقم العمارة)"
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500 font-['Cairo']"
                />

                <input
                  type="text"
                  maxLength={200}
                  placeholder="ملاحظات الطلب (بدون بصل، شطة زيادة، إلخ...)"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500 font-['Cairo']"
                />
              </div>

              {/* Total Bill Calculation Box */}
              <div className="p-3 rounded-2xl bg-slate-900/90 border-2 border-emerald-500/40 space-y-1">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>عدد الوجبات والأصناف:</span>
                  <span className="font-['Cairo'] tabular-nums font-bold text-white">
                    {cart.reduce((sum, i) => sum + i.quantity, 0)} صنف
                  </span>
                </div>
                <div className="pt-1.5 border-t border-slate-800 flex items-center justify-between">
                  <div className="flex flex-col">
                    <span className="font-black text-sm text-amber-300">
                      إجمالي الفاتورة والحساب:
                    </span>
                    <span className="text-[10px] text-slate-400">
                      (الأسعار رسمية ومحدثة من المطعم)
                    </span>
                  </div>
                  <div className="flex items-baseline gap-1 text-emerald-400">
                    <span className="text-3xl font-black font-['Cairo'] tabular-nums tracking-tight">
                      {totalAmount}
                    </span>
                    <span className="text-xs font-black text-amber-300">
                      ج.م
                    </span>
                  </div>
                </div>
              </div>

              {/* Direct Phone & Vodafone Cash Section */}
              <div className="space-y-1.5 pt-1">
                <span className="block text-[11px] font-bold text-amber-400 text-center">
                  📞 للطلب هاتفياً أو التحويل عبر فودافون كاش:
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl bg-gradient-to-b from-red-950/90 to-slate-900 border-2 border-red-500/80 p-2 flex flex-col items-center justify-between gap-1.5 shadow-md">
                    <span className="w-full text-center bg-red-600 text-white rounded-md px-1.5 py-0.5 text-[10px] font-black flex items-center justify-center gap-1">
                      <Wallet size={10} className="text-amber-200" />
                      <span>فودافون كاش</span>
                    </span>
                    <a
                      href="tel:01094450011"
                      className="text-amber-300 hover:text-white font-black text-sm flex items-center justify-center gap-1 font-['Cairo'] tabular-nums"
                    >
                      <span dir="ltr">01094450011</span>
                    </a>
                    <button
                      type="button"
                      onClick={handleCopyCash}
                      className="w-full bg-white hover:bg-amber-100 text-red-800 rounded-lg px-2 py-1 text-[10px] font-black flex items-center justify-center gap-1 cursor-pointer transition-colors"
                      title="اضغط لنسخ رقم فودافون كاش"
                    >
                      <span>{copiedCash ? 'تم نسخ الكاش ✓' : 'نسخ رقم الكاش'}</span>
                      {copiedCash ? <Check size={10} className="text-emerald-700" /> : <Copy size={10} />}
                    </button>
                  </div>

                  <a
                    href="tel:01159001520"
                    className="rounded-xl bg-slate-900 hover:bg-slate-800 border border-amber-400/60 p-2 text-amber-300 font-black flex flex-col items-center justify-center gap-1.5 shadow-sm transition-transform active:scale-95"
                  >
                    <span className="text-[10px] text-slate-300 font-bold flex items-center gap-1">
                      <Phone size={11} className="text-emerald-400" />
                      <span>خط الدليفري</span>
                    </span>
                    <span dir="ltr" className="text-sm font-['Cairo'] tabular-nums text-white">
                      01159001520
                    </span>
                    <span className="text-[10px] text-emerald-400 font-bold">اضغط للاتصال</span>
                  </a>
                </div>
              </div>

              {/* Direct WhatsApp Order Button */}
              <button
                type="submit"
                disabled={isSending}
                onClick={handleSendWhatsAppOrder}
                className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-emerald-500 via-emerald-600 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-black text-sm flex items-center justify-center gap-2 shadow-xl shadow-emerald-600/30 transition-transform active:scale-95 cursor-pointer disabled:opacity-60"
              >
                <Send size={16} />
                <span>{isSending ? 'جارٍ فتح واتساب...' : 'إرسال الفاتورة والطلب عبر الواتساب فوراً 📲'}</span>
              </button>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
