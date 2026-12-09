import React, { useState } from 'react';
import { MenuItem, MenuCategory, RestaurantInfo, CartItem } from '../types/menu';
import {
  Phone,
  MapPin,
  ShoppingBag,
  MessageCircle,
  Search,
  Wallet,
  Copy,
  Check,
  QrCode,
  X
} from 'lucide-react';
import { SalsabeelWordmark } from './SalsabeelWordmark';
import { DigitalMenuQrCard } from './DigitalMenuQrCard';
import { sanitizeText, sanitizeWhatsappDigits, buildWhatsAppApiUrl, openStandardWhatsApp } from '../utils/security';

const FOOD_IMAGES = {
  pizza: '/assets/aistudio/image_86369f0e.png',
  feteer: '/assets/aistudio/image_10b572b6.png',
  sweetFeteer: '/assets/aistudio/image_f37f8769.png',
  crepeCloseUp: '/assets/aistudio/WhatsApp_Image_2026-11-02_at_4.22.17_PM_653e5048.jpeg',
  pasta: '/assets/aistudio/image_37498677.png',
  syrian: '/assets/aistudio/image_56a48c70.png',
  burger: '/assets/aistudio/image_924d197e.png',
  hawawshi: '/assets/aistudio/image_e348ded2.png',
  calzone: '/assets/aistudio/image_d9fc330f.png',
  pizzaPullBg: '/assets/aistudio/image_37d749be.png',
  brandLogoCoin: '/assets/aistudio/WhatsApp_Image_2026-11-17_at_4.54.01_PM_27ba9516.jpeg',
  juicesBanner: '/assets/aistudio/image_dcb1bb24.png'
};

interface CustomerMenuViewProps {
  restaurant: RestaurantInfo;
  categories: MenuCategory[];
  items: MenuItem[];
  cart: CartItem[];
  onAddToCart: (item: MenuItem, variantLabel: string, price: number) => void;
  onOpenCart: () => void;
}

export const CustomerMenuView: React.FC<CustomerMenuViewProps> = ({
  restaurant,
  categories,
  items,
  cart,
  onAddToCart,
  onOpenCart
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [lastAddedItem, setLastAddedItem] = useState<string | null>(null);
  const [copiedCash, setCopiedCash] = useState(false);
  const [activeNavCat, setActiveNavCat] = useState<string | null>(null);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);

  const handleCopyCash = () => {
    navigator.clipboard?.writeText('01094450011');
    setCopiedCash(true);
    setTimeout(() => setCopiedCash(false), 2000);
  };

  const totalCartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const totalCartPrice = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const handleAdd = (item: MenuItem, variantLabel: string, price: number) => {
    onAddToCart(item, variantLabel, price);
    setLastAddedItem(`${item.id}-${variantLabel}`);
    setTimeout(() => {
      setLastAddedItem(null);
    }, 1100);
  };

  const scrollToCategory = (catId: string) => {
    setActiveNavCat(catId);
    const el = document.getElementById(`customer-cat-${catId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Column 1 (Right in RTL): بيتزا إيطالي + السلطات والإضافات
  const pizzaCategory = categories.find((c) => c.id === 'pizza');
  const sidesCategory = categories.find((c) => c.id === 'sides');

  // Column 2: فطاير حادق + فطاير حلو
  const savoryPiesCategory = categories.find((c) => c.id === 'savory-pies');
  const sweetPiesCategory = categories.find((c) => c.id === 'sweet-pies');

  // Column 3: مكرونات + سندوتشات
  const pastaCategory = categories.find((c) => c.id === 'pasta');
  const sandwichesCategory = categories.find((c) => c.id === 'sandwiches');

  // Column 4 (Left in RTL): كريب | كونو + كريب حلو
  const crepesCategory = categories.find((c) => c.id === 'crepes');
  const sweetCrepesCategory = categories.find((c) => c.id === 'sweet-crepes');

  // Secondary Featured Sections below the 4-column board
  const hawawshiCategory = categories.find((c) => c.id === 'hawawshi');
  const calzoneCategory = categories.find((c) => c.id === 'calzone');
  const juicesCategory = categories.find((c) => c.id === 'juices');

  const normalizedQuery = sanitizeText(searchQuery, 60).toLowerCase();

  const getCatItems = (catId?: string) => {
    if (!catId) return [];
    const catList = items.filter((i) => i.categoryId === catId);
    if (!normalizedQuery) return catList;
    return catList.filter(
      (i) =>
        i.name.toLowerCase().includes(normalizedQuery) ||
        (i.description && i.description.toLowerCase().includes(normalizedQuery))
    );
  };

  const totalSearchMatches = normalizedQuery
    ? items.filter(
        (i) =>
          i.name.toLowerCase().includes(normalizedQuery) ||
          (i.description && i.description.toLowerCase().includes(normalizedQuery))
      ).length
    : items.length;

  const getCategoryBadgeImage = (catId: string) => {
    switch (catId) {
      case 'pizza':
        return FOOD_IMAGES.pizza;
      case 'savory-pies':
        return FOOD_IMAGES.feteer;
      case 'sweet-pies':
        return FOOD_IMAGES.sweetFeteer;
      case 'pasta':
        return FOOD_IMAGES.pasta;
      case 'sandwiches':
        return FOOD_IMAGES.syrian;
      case 'crepes':
      case 'sweet-crepes':
        return FOOD_IMAGES.crepeCloseUp;
      case 'hawawshi':
        return FOOD_IMAGES.hawawshi;
      case 'calzone':
        return FOOD_IMAGES.calzone;
      case 'juices':
        return FOOD_IMAGES.juicesBanner;
      default:
        return null;
    }
  };

  const renderSection = (category?: MenuCategory) => {
    if (!category) return null;
    const catItems = getCatItems(category.id);
    if (catItems.length === 0) return null;

    const isSides = category.id === 'sides';
    const effectiveSizeLabels = isSides ? ['وسط', 'كبير'] : category.sizeLabels;
    const hasMultipleSizes = Boolean(effectiveSizeLabels && effectiveSizeLabels.length > 1);
    const badgeImg = getCategoryBadgeImage(category.id);
    const isCrepesSplit = category.id === 'crepes' && hasMultipleSizes;

    return (
      <section
        id={`customer-cat-${category.id}`}
        className="scroll-mt-24 flex flex-col rounded-2xl overflow-hidden mb-4 last:mb-0 bg-[#e0f2fe] border-2 border-sky-400 shadow-md"
      >
        {/* Deep Navy & Sky-Blue Category Header Ribbon with Gold Trim & Bold White Arabic Title */}
        <div className="bg-gradient-to-r from-[#012f52] via-[#025b96] to-[#012f52] border-b-2 border-amber-400 text-white py-2.5 px-3 flex items-center justify-center shadow-sm">
          <div className="flex items-center gap-2 text-center">
            <span className="text-amber-300 text-base font-black select-none">★</span>
            {badgeImg ? (
              <img
                src={badgeImg}
                alt={category.name}
                referrerPolicy="no-referrer"
                className="w-7 h-7 rounded-full object-cover border-2 border-amber-300 shadow-xs shrink-0 bg-slate-900"
              />
            ) : (
              <span className="text-lg leading-none select-none" aria-hidden="true">
                {category.icon}
              </span>
            )}
            <h2 className="text-[20px] sm:text-[22px] font-black font-['Cairo'] text-white tracking-wide drop-shadow-[0_2px_3px_rgba(0,0,0,0.65)]">
              {category.name}
            </h2>
            <span className="text-amber-300 text-base font-black select-none">★</span>
          </div>
        </div>

        {/* Section Body — Light Ice Sky Blue */}
        <div className="p-2 sm:p-2.5 flex-1 flex flex-col bg-[#f0f9ff]">
          {/* Size Header Row */}
          {hasMultipleSizes && effectiveSizeLabels ? (
            <div className="flex items-center justify-between py-1.5 px-2.5 border-b-2 border-[#0284c7]/70 mb-2 bg-[#bae6fd] rounded-lg text-[#01223d] font-black shadow-2xs">
              <span className="text-right text-[#01223d] font-black text-[15.5px] sm:text-[16px] font-['Cairo']">
                الصنف
              </span>
              <div className="flex items-center gap-1.5 text-center shrink-0">
                {effectiveSizeLabels.map((lbl, idx) => (
                  <React.Fragment key={idx}>
                    {idx > 0 && isCrepesSplit && (
                      <span className="w-[2px] h-4 bg-[#025b96]/80 rounded-full mx-0.5 shrink-0" />
                    )}
                    <span
                      className={`${
                        lbl.length > 5
                          ? 'w-[70px] sm:w-[76px]'
                          : category.id === 'hawawshi'
                          ? 'w-[56px] sm:w-[62px]'
                          : 'w-[48px] sm:w-[52px]'
                      } text-center font-black text-[#01223d] text-[15px] sm:text-[15.5px] font-['Cairo'] whitespace-nowrap`}
                    >
                      {lbl}
                    </span>
                  </React.Fragment>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between py-1.5 px-2.5 border-b-2 border-[#0284c7]/70 mb-2 bg-[#bae6fd] rounded-lg text-[#01223d] font-black shadow-2xs">
              <span className="text-right text-[#01223d] font-black text-[15.5px] sm:text-[16px] font-['Cairo']">
                الصنف
              </span>
              <span className="text-center font-black text-[#01223d] text-[15px] sm:text-[15.5px] font-['Cairo'] px-2">
                السعر
              </span>
            </div>
          )}

          {/* Item Rows — Uniform Large Bold Font (NO Auto-Shrinking) + Dotted Leader Lines */}
          <div className="divide-y divide-sky-200/70">
            {catItems.map((item, idx) => {
              const isCombo = Boolean(item.tags?.includes('combo'));
              const isMatchSearch =
                Boolean(searchQuery.trim()) &&
                item.name.toLowerCase().includes(searchQuery.toLowerCase().trim());
              const isEven = idx % 2 === 0;

              return (
                <div
                  key={item.id}
                  className={`flex items-center justify-between gap-1.5 py-1.5 px-1.5 rounded-lg transition-colors ${
                    isMatchSearch
                      ? 'bg-[#fef08a] ring-2 ring-[#025b96]'
                      : isCombo
                      ? 'bg-amber-100 border border-amber-400'
                      : isEven
                      ? 'bg-[#f0f9ff] hover:bg-sky-100/80'
                      : 'bg-[#e6f4fe] hover:bg-sky-200/70'
                  }`}
                >
                  {/* Right Side: Fixed Bold Item Name + Dotted Leader Line */}
                  <div className="flex-1 min-w-0 flex items-baseline gap-1.5">
                    <span className="font-black font-['Cairo'] text-[17px] sm:text-[18px] text-slate-950 leading-snug break-words select-text [text-shadow:0_0_0.3px_rgba(2,6,23,0.28)]">
                      {item.name}
                    </span>
                    {item.tags?.includes('popular') && !isCombo && (
                      <span
                        className="text-amber-500 text-[14px] font-black shrink-0"
                        title="الأكثر طلباً"
                      >
                        ★
                      </span>
                    )}
                    {item.tags?.includes('spicy') && (
                      <span
                        className="text-[13px] shrink-0 select-none"
                        title="حار"
                      >
                        🌶️
                      </span>
                    )}
                    {/* Continuous Dotted Leader Line Connecting Item Name to Left Prices */}
                    <span
                      aria-hidden="true"
                      className="flex-1 min-w-[10px] border-b-2 border-dotted border-sky-500/70 self-end mb-1.5"
                    />
                  </div>

                  {/* Left Side: Aligned Price Columns */}
                  <div className="flex items-center gap-1.5 shrink-0 font-['Cairo'] tabular-nums">
                    {!isSides && hasMultipleSizes && effectiveSizeLabels ? (
                      effectiveSizeLabels.map((sizeLabel, sIdx) => {
                        const dividerEl =
                          sIdx > 0 && isCrepesSplit ? (
                            <span className="w-[2px] h-6 bg-sky-500/70 rounded-full mx-0.5 shrink-0" />
                          ) : null;

                        const priceObj = item.prices.find(
                          (pr) => pr.label.trim() === sizeLabel.trim()
                        );
                        if (!priceObj) {
                          return (
                            <React.Fragment key={sIdx}>
                              {dividerEl}
                              <div className="w-[48px] sm:w-[52px] h-9 flex items-center justify-center font-black font-['Cairo'] select-none text-[16px] text-sky-400">
                                -
                              </div>
                            </React.Fragment>
                          );
                        }

                        const isJustAdded = lastAddedItem === `${item.id}-${priceObj.label}`;

                        return (
                          <React.Fragment key={sIdx}>
                            {dividerEl}
                            <button
                              type="button"
                              onClick={() => handleAdd(item, priceObj.label, priceObj.price)}
                              className={`${
                                sizeLabel.length > 5
                                  ? 'w-[70px] sm:w-[76px]'
                                  : category.id === 'hawawshi'
                                  ? 'w-[56px] sm:w-[62px]'
                                  : 'w-[48px] sm:w-[52px]'
                              } h-9 text-center font-black font-['Cairo'] tabular-nums text-[17.5px] sm:text-[18.5px] rounded-lg cursor-pointer transition-all active:scale-95 flex items-center justify-center relative group/btn border-2 ${
                                isJustAdded
                                  ? 'bg-[#15803d] border-[#166534] text-white shadow-sm'
                                  : 'bg-white border-sky-400/80 text-[#01223d] hover:bg-[#025b96] hover:border-[#ffe600] hover:text-white shadow-2xs'
                              }`}
                              title={`إضافة ${item.name} (${priceObj.label}) بسعر ${priceObj.price} ج.م`}
                            >
                              <span>{priceObj.price}</span>
                            </button>
                          </React.Fragment>
                        );
                      })
                    ) : (
                      item.prices.map((p, pIdx) => {
                        const isJustAdded = lastAddedItem === `${item.id}-${p.label}`;
                        const hasMeaningfulLabel =
                          item.categoryId !== 'crepes' &&
                          item.categoryId !== 'sweet-crepes' &&
                          item.categoryId !== 'calzone' &&
                          item.categoryId !== 'juices' &&
                          Boolean(p.label?.trim()) &&
                          p.label !== 'السعر' &&
                          p.label !== 'عادي';

                        if (p.price <= 0) {
                          return (
                            <span
                              key={pIdx}
                              className="min-w-[56px] px-2 h-9 text-center font-black font-['Cairo'] text-[12px] rounded-lg flex items-center justify-center border border-sky-300 bg-sky-100 text-[#012f52] select-none"
                            >
                              متاح
                            </span>
                          );
                        }

                        return (
                          <React.Fragment key={pIdx}>
                            {pIdx > 0 && item.categoryId === 'juices' && item.prices.length === 2 && (
                              <span className="text-sky-600 font-black text-sm select-none">-</span>
                            )}
                            <button
                              type="button"
                              onClick={() => handleAdd(item, p.label, p.price)}
                              className={`${
                                isSides ? 'w-[48px] sm:w-[52px]' : 'min-w-[54px] px-2'
                              } h-9 text-center font-black font-['Cairo'] tabular-nums text-[17.5px] sm:text-[18.5px] rounded-lg cursor-pointer transition-all active:scale-95 flex items-center justify-center border-2 group/btn ${
                                isJustAdded
                                  ? 'bg-[#15803d] border-[#166534] text-white shadow-sm'
                                  : 'bg-white border-sky-400/80 text-[#01223d] hover:bg-[#025b96] hover:border-[#ffe600] hover:text-white shadow-2xs'
                              }`}
                              title={
                                hasMeaningfulLabel
                                  ? `إضافة ${item.name} (${p.label}) بسعر ${p.price} ج.م`
                                  : `إضافة ${item.name} بسعر ${p.price} ج.م`
                              }
                            >
                              <span>{p.price}</span>
                            </button>
                          </React.Fragment>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    );
  };

  const quickNavCategories = [
    { title: 'بيتزا إيطالي', image: FOOD_IMAGES.pizza, icon: '🍕', targetCat: 'pizza' },
    { title: 'فطاير حادق', image: FOOD_IMAGES.feteer, icon: '🥟', targetCat: 'savory-pies' },
    { title: 'كريب | كونو', image: FOOD_IMAGES.crepeCloseUp, icon: '🌯', targetCat: 'crepes' },
    { title: 'مكرونات', image: FOOD_IMAGES.pasta, icon: '🍝', targetCat: 'pasta' },
    { title: 'سندوتشات', image: FOOD_IMAGES.syrian, icon: '🥪', targetCat: 'sandwiches' },
    { title: 'فطاير حلو', image: FOOD_IMAGES.sweetFeteer, icon: '🥧', targetCat: 'sweet-pies' },
    { title: 'كريب حلو', image: FOOD_IMAGES.crepeCloseUp, icon: '🥞', targetCat: 'sweet-crepes' },
    { title: 'حواوشي إيطالي', image: FOOD_IMAGES.hawawshi, icon: '🫓', targetCat: 'hawawshi' },
    { title: 'كالزوني إيطالي', image: FOOD_IMAGES.calzone, icon: '🥐', targetCat: 'calzone' },
    { title: 'سلطات وإضافات', image: null, icon: '🍟', targetCat: 'sides' },
    { title: 'عصائر وآيس كريم', image: FOOD_IMAGES.juicesBanner, icon: '🥤', targetCat: 'juices' }
  ];

  return (
    <div
      className="min-h-screen flex flex-col font-['Cairo',sans-serif] selection:bg-[#025b96] selection:text-white pb-24"
      style={{
        background: 'radial-gradient(circle at 50% 8%, #e0f2fe 0%, #bae6fd 35%, #7dd3fc 75%, #38bdf8 100%)'
      }}
      dir="rtl"
    >
      {/* 1. CLEAN 3-ZONE TOP BAR (Brand + Search + Actions) */}
      <header className="no-print sticky top-0 z-40 bg-[#012b4a]/95 backdrop-blur-md border-b-2 border-amber-400 px-3 sm:px-6 py-2 shadow-md text-white">
        <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Brand Title */}
          <a
            href="#top"
            className="text-lg sm:text-xl font-black text-white whitespace-nowrap shrink-0 tracking-wide hover:text-[#ffe600] transition-colors"
          >
            {restaurant.name}
          </a>

          {/* Zone 2: Quick Search */}
          <div className="relative flex-1 max-w-md">
            <Search size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-sky-200" />
            <input
              type="text"
              maxLength={60}
              placeholder="ابحث عن أي صنف..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(sanitizeText(e.target.value, 60))}
              className="w-full bg-[#023b63] border border-sky-400/50 rounded-lg pr-9 pl-7 py-1.5 text-sm text-white placeholder-sky-200/75 focus:outline-none focus:border-amber-400 font-['Cairo']"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="مسح البحث"
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-sky-200 hover:text-white text-xs font-bold cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>

          {/* Zone 3: QR Code & Cart Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsQrModalOpen(true)}
              className="flex items-center gap-1.5 bg-[#023b63] hover:bg-[#034a7b] border border-sky-400/60 text-sky-100 hover:text-white font-black text-xs sm:text-sm px-2.5 sm:px-3 py-2 rounded-lg shadow-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="عرض وتحميل باركود المنيو الرقمي"
            >
              <QrCode size={15} className="text-[#ffe600]" />
              <span className="hidden sm:inline">باركود</span>
            </button>

            <button
              type="button"
              onClick={onOpenCart}
              className="flex items-center gap-2 bg-[#025b96] hover:bg-[#0369a1] border border-amber-400 text-white font-black text-xs sm:text-sm px-3.5 py-2 rounded-lg shadow-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ShoppingBag size={15} className="text-[#ffe600]" />
              <span>الفاتورة</span>
              {totalCartCount > 0 && (
                <span className="font-['Cairo'] tabular-nums text-[#ffe600] font-black">
                  ({totalCartCount})
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* 2. MAIN MENU SHEET — SKY BLUE & DEEP NAVY WITH SUBTLE FOOD BACKDROP */}
      <main id="top" className="w-full max-w-[1440px] mx-auto px-2 sm:px-4 py-3 sm:py-5">
        <div
          className="rounded-3xl border-4 border-sky-400 shadow-2xl overflow-hidden relative"
          style={{
            background: 'radial-gradient(circle at 50% 8%, #e0f2fe 0%, #bae6fd 35%, #7dd3fc 75%, #38bdf8 100%)'
          }}
        >
          {/* TOP HERO HEADER — DEEP NAVY SKY-BLUE WITH GOLD BORDER & SUBTLE FOOD DETAILS */}
          <div className="relative bg-gradient-to-r from-[#01223d] via-[#013b66] to-[#01223d] border-b-4 border-amber-400 px-4 sm:px-7 py-5 overflow-hidden text-white">
            {/* Subtle Food Photography Details in the Top Background */}
            <div className="absolute inset-0 pointer-events-none select-none overflow-hidden">
              <img
                src={FOOD_IMAGES.pizzaPullBg}
                alt=""
                referrerPolicy="no-referrer"
                className="absolute -right-8 -top-6 w-80 sm:w-[440px] h-full object-cover opacity-15"
              />
              <img
                src={FOOD_IMAGES.pasta}
                alt=""
                referrerPolicy="no-referrer"
                className="hidden md:block absolute left-10 -bottom-6 w-72 h-full object-cover opacity-15"
              />
              <div className="absolute inset-0 bg-gradient-to-l from-[#01223d]/85 via-[#013b66]/80 to-[#01223d]/85" />
            </div>

            <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-4">
              {/* Right: Logo + Bold Brand Wordmark */}
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-gradient-to-b from-[#ffe600] via-[#fbbf24] to-[#b45309] p-1 border-2 border-white shadow-lg shrink-0">
                  <div className="w-full h-full rounded-full overflow-hidden bg-[#4a2612]">
                    <img
                      src={FOOD_IMAGES.brandLogoCoin}
                      alt={restaurant.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover scale-[1.14]"
                    />
                  </div>
                </div>
                <div className="text-right">
                  <div className="flex items-center gap-2">
                    <span className="text-[#ffe600] text-xl sm:text-2xl font-black">★</span>
                    <div className="flex items-center gap-2" aria-label={restaurant.name}>
                      <span className="text-2xl sm:text-4xl font-black text-white font-['Cairo'] leading-none drop-shadow">
                        بيتزا
                      </span>
                      <SalsabeelWordmark
                        variant="red-white"
                        idPrefix="cust-sky-hdr"
                        className="h-14 sm:h-[72px] w-auto -my-2 drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)]"
                      />
                    </div>
                    <span className="text-[#ffe600] text-xl sm:text-2xl font-black">★</span>
                  </div>
                  <p className="text-sm sm:text-base font-black text-[#ffe600] mt-1.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)]">
                    {restaurant.tagline}
                  </p>
                </div>
              </div>

              {/* Center: Branch Address */}
              <div className="bg-[#08223d]/90 border border-sky-300/60 rounded-2xl px-4 py-2.5 flex items-center gap-2.5 shadow-md">
                <MapPin size={18} className="text-[#ffe600] shrink-0" />
                <div className="text-right">
                  <div className="text-[11px] font-bold text-sky-200">مقر وموقع المحل:</div>
                  <div className="text-sm font-black text-white">{restaurant.address}</div>
                </div>
              </div>

              {/* Left: Organized Delivery & Vodafone Cash Card */}
              <div className="bg-[#08223d]/95 border-2 border-[#ffe600] rounded-2xl p-2.5 sm:p-3 text-white shadow-xl flex flex-col gap-2 min-w-[270px]">
                {/* Row 1: Highlighted Vodafone Cash (01094450011) */}
                <div className="bg-gradient-to-l from-[#991b1b] via-[#b91c1c] to-[#7f1d1d] border border-amber-300/80 rounded-xl px-3 py-1.5 flex items-center justify-between gap-2.5 shadow-sm">
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="w-6 h-6 rounded-lg bg-white text-[#b91c1c] flex items-center justify-center shadow-xs">
                      <Wallet size={13} />
                    </span>
                    <div className="text-right leading-tight">
                      <div className="text-[11px] font-black text-white">فودافون كاش</div>
                      <div className="text-[9.5px] font-bold text-amber-200">وواتساب الطلبات</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5" dir="ltr">
                    <a
                      href="tel:01094450011"
                      className="font-['Cairo'] tabular-nums font-black text-base sm:text-lg text-[#ffe600] hover:text-white transition-colors"
                    >
                      01094450011
                    </a>
                    <button
                      type="button"
                      onClick={handleCopyCash}
                      className="bg-white hover:bg-amber-100 text-[#991b1b] rounded-lg px-2 py-1 inline-flex items-center gap-1 text-[10px] font-['Cairo'] font-black cursor-pointer transition-colors shadow-xs"
                      dir="rtl"
                      title="اضغط لنسخ رقم فودافون كاش"
                    >
                      {copiedCash ? <Check size={11} className="text-emerald-700" /> : <Copy size={11} />}
                      <span>{copiedCash ? 'تم النسخ' : 'نسخ'}</span>
                    </button>
                  </div>
                </div>

                {/* Row 2: Direct Delivery Line (01159001520) */}
                <div className="bg-[#ffe600] rounded-xl px-3 py-1.5 flex items-center justify-between gap-2.5 text-slate-950">
                  <div className="flex items-center gap-1.5">
                    <span className="w-6 h-6 rounded-lg bg-[#012b4a] text-[#ffe600] flex items-center justify-center shrink-0">
                      <Phone size={13} />
                    </span>
                    <span className="text-[11px] font-black text-[#012b4a]">دليفري واتصال</span>
                  </div>
                  <a
                    href="tel:01159001520"
                    dir="ltr"
                    className="font-['Cairo'] tabular-nums font-black text-base sm:text-lg text-slate-950 hover:text-[#025b96] transition-colors leading-none"
                  >
                    01159001520
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* QUICK-ACCESS CATEGORY NAVIGATION BAR */}
          <nav
            aria-label="أقسام المنيو"
            className="px-3 sm:px-5 pt-3.5 pb-3 border-b-2 border-sky-400/80 bg-[#e0f2fe]/90"
          >
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
              {quickNavCategories.map((card, idx) => {
                const isActive = activeNavCat === card.targetCat;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => scrollToCategory(card.targetCat)}
                    className={`rounded-xl px-2.5 py-2 flex items-center justify-between gap-2 border-2 transition-all active:scale-[0.98] active:bg-[#012f52] active:text-white cursor-pointer group whitespace-nowrap ${
                      isActive
                        ? 'bg-[#025b96] text-white border-[#012f52] shadow-md'
                        : 'bg-gradient-to-b from-[#bae6fd] to-[#7dd3fc] hover:bg-none hover:bg-[#025b96] text-slate-950 hover:text-white border-[#0284c7]/75 hover:border-[#012f52] shadow-sm hover:shadow-md'
                    }`}
                  >
                    <span
                      className={`text-[13.5px] sm:text-[14.5px] font-black truncate transition-colors ${
                        isActive ? 'text-white' : 'text-slate-950 group-hover:text-white'
                      }`}
                    >
                      {card.title}
                    </span>
                    {card.image ? (
                      <img
                        src={card.image}
                        alt=""
                        referrerPolicy="no-referrer"
                        className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full object-cover border-2 shadow-xs shrink-0 bg-slate-900 ${
                          isActive ? 'border-white' : 'border-amber-400 group-hover:border-white'
                        }`}
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-base border-2 shadow-xs shrink-0 bg-[#012f52] ${
                          isActive ? 'border-white' : 'border-amber-400 group-hover:border-white'
                        }`}
                      >
                        {card.icon}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </nav>

          {/* 4-COLUMN VERTICAL MENU BLOCKS (RTL: Right to Left) */}
          <div className="p-2.5 sm:p-4">
            {normalizedQuery && (
              <div className="mb-3.5 bg-[#012b4a] text-white border-2 border-amber-400 rounded-xl px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 shadow-sm">
                <div className="text-xs sm:text-sm font-black">
                  نتائج البحث عن <span className="text-[#ffe600]">"{searchQuery.trim()}"</span>:{' '}
                  <span className="font-['Cairo'] tabular-nums text-[#ffe600]">
                    {totalSearchMatches}
                  </span>{' '}
                  صنف
                </div>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs px-3 py-1 rounded-lg cursor-pointer transition-colors"
                >
                  عرض المنيو بالكامل ✕
                </button>
              </div>
            )}

            {normalizedQuery && totalSearchMatches === 0 ? (
              <div className="bg-[#f0f9ff] border-2 border-sky-400 rounded-2xl p-8 text-center shadow-sm">
                <p className="text-lg font-black text-[#01223d] mb-2">
                  لا توجد أصناف مطابقة للبحث "{searchQuery.trim()}"
                </p>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="bg-[#025b96] hover:bg-[#012f52] text-white font-black text-sm px-5 py-2 rounded-xl cursor-pointer transition-colors"
                >
                  إعادة عرض جميع الأصناف
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5 items-start">
                  {/* Column 1 (Far Right): بيتزا إيطالي + السلطات والإضافات */}
                  <div className="flex flex-col">
                    {renderSection(pizzaCategory)}
                    {renderSection(sidesCategory)}
                  </div>

                  {/* Column 2: فطاير حادق + فطاير حلو */}
                  <div className="flex flex-col">
                    {renderSection(savoryPiesCategory)}
                    {renderSection(sweetPiesCategory)}
                  </div>

                  {/* Column 3: مكرونات + سندوتشات */}
                  <div className="flex flex-col">
                    {renderSection(pastaCategory)}
                    {renderSection(sandwichesCategory)}
                  </div>

                  {/* Column 4 (Far Left): كريب | كونو + كريب حلو */}
                  <div className="flex flex-col">
                    {renderSection(crepesCategory)}
                    {renderSection(sweetCrepesCategory)}
                  </div>
                </div>

                {/* SECONDARY 2/3-COLUMN ROW: حواوشي إيطالي + كالزوني إيطالي + عصائر و آيس كريم */}
                {(hawawshiCategory || calzoneCategory || juicesCategory) && (
                  <div className="mt-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5 items-start">
                    {renderSection(hawawshiCategory)}
                    {renderSection(calzoneCategory)}
                    {renderSection(juicesCategory)}
                  </div>
                )}
              </>
            )}
          </div>

          {/* CLEAN SKY/NAVY FOOTER */}
          <footer className="bg-[#012b4a] border-t-4 border-amber-400 px-5 py-3 text-sky-100 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs font-bold">
            <div className="flex items-center gap-2">
              <span className="text-[#ffe600]">★</span>
              <span className="font-black text-sm text-white">{restaurant.name}</span>
              <span>·</span>
              <span>{restaurant.tagline}</span>
              <span className="text-[#ffe600]">★</span>
            </div>

            <div className="flex items-center gap-1.5">
              <MapPin size={13} className="text-[#ffe600]" />
              <span className="text-white">{restaurant.address}</span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5 font-['Cairo'] tabular-nums" dir="ltr">
              <a
                href="tel:01094450011"
                className="inline-flex items-center gap-1.5 bg-[#b91c1c] hover:bg-[#991b1b] text-white border border-amber-300/70 rounded-lg px-2.5 py-1 text-xs font-black transition-colors"
                title="فودافون كاش واتصال"
              >
                <span className="text-[#ffe600]">01094450011</span>
                <span dir="rtl" className="text-[10px] bg-white text-[#991b1b] px-1.5 py-0.5 rounded font-black">
                  فودافون كاش
                </span>
              </a>
              <span className="text-sky-300">·</span>
              <a href="tel:01159001520" className="text-[#ffe600] hover:text-white font-black text-xs">
                01159001520
              </a>
            </div>
          </footer>
        </div>
      </main>

      {/* 3. COMPACT STICKY BOTTOM ORDER BAR */}
      <div className="no-print fixed bottom-2.5 left-1/2 -translate-x-1/2 z-40 w-[94%] max-w-3xl">
        <div className="bg-[#01223d]/95 backdrop-blur-md border-2 border-amber-400 rounded-2xl px-4 py-2.5 shadow-2xl flex items-center justify-between gap-3 text-white">
          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="text-[11px] font-bold text-sky-200">
                {totalCartCount === 0
                  ? 'اضغط على أي سعر لإضافته للفاتورة'
                  : `سلة الطلبات (${totalCartCount} صنف)`}
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-xs text-sky-100 font-bold">الإجمالي:</span>
                <span className="text-xl sm:text-2xl font-black font-['Cairo'] tabular-nums text-[#ffe600]">
                  {totalCartPrice}
                </span>
                <span className="text-xs font-black text-sky-100">ج.م</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={buildWhatsAppApiUrl(sanitizeWhatsappDigits(restaurant.whatsappNumber) || '201094450011')}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => {
                e.preventDefault();
                openStandardWhatsApp(sanitizeWhatsappDigits(restaurant.whatsappNumber) || '201094450011');
              }}
              className="flex py-2 px-2.5 sm:px-3 rounded-lg bg-[#15803d] hover:bg-[#166534] text-white font-black text-xs items-center gap-1.5 whitespace-nowrap"
            >
              <MessageCircle size={14} />
              <span>واتساب</span>
            </a>

            <button
              type="button"
              onClick={onOpenCart}
              className="py-2 px-4 rounded-lg bg-[#025b96] hover:bg-[#0369a1] border border-amber-400 text-white font-black text-xs sm:text-sm flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <ShoppingBag size={15} className="text-[#ffe600]" />
              <span>عرض الفاتورة</span>
            </button>
          </div>
        </div>
      </div>
      {/* 4. STANDALONE MINIMAL DIGITAL MENU QR CODE MODAL */}
      {isQrModalOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200"
          dir="rtl"
          onClick={() => setIsQrModalOpen(false)}
        >
          <div
            className="relative bg-slate-900 border-2 border-sky-400 rounded-3xl w-full max-w-xs sm:max-w-sm shadow-2xl p-5 pt-11"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setIsQrModalOpen(false)}
              aria-label="إغلاق نافذة الباركود"
              className="absolute top-3 left-3 p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>

            <DigitalMenuQrCard restaurant={restaurant} allowUrlCustomization={false} />
          </div>
        </div>
      )}
    </div>
  );
};
