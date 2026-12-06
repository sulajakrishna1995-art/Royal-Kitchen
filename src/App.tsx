import { useEffect, useMemo, useState } from 'react';
import {
  Crown,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  ShoppingBag,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import {
  MENU_CATEGORIES,
  MENU_ITEMS,
  type DietaryType,
  type MenuCategoryId,
  type MenuItem,
  type MenuVariant,
} from './data/menu';
import {
  KITCHEN_DISPLAY_PHONE,
  PACKING_CHARGE,
  buildWhatsAppUrl,
} from './data/kitchenConfig';
import { MenuItemCard } from './components/MenuItemCard';
import { OrderBagDrawer, type CartItem } from './components/OrderBagDrawer';
import { PaymentQrCard } from './components/PaymentQrCard';
import { KitchenGeofenceMap } from './components/KitchenGeofenceMap';

const LOGO_SRC = '/assets/aistudio/Royal_Kitchen.jpg_3877acf3.webp';

type CategoryFilter = 'all' | MenuCategoryId;
type DietaryFilter = 'all' | DietaryType;

const CATEGORY_FILTER_TABS: { id: CategoryFilter; label: string }[] = (
  [
    { id: 'all', label: 'All Menu' },
    { id: 'south-indian', label: 'South Indian' },
    { id: 'breads', label: 'Breads' },
    { id: 'rice', label: 'Rice & Biryani' },
    { id: 'curry', label: 'Curry & Bhaji' },
    { id: 'fast-foods', label: 'Fast Foods' },
    { id: 'beverages', label: 'Beverages' },
    { id: 'dessert', label: 'Dessert' },
  ] as { id: CategoryFilter; label: string }[]
).filter(
  (tab) => tab.id === 'all' || MENU_ITEMS.some((item) => item.category === tab.id)
);

export default function App() {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('all');
  const [dietaryFilter, setDietaryFilter] = useState<DietaryFilter>('all');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isBagOpen, setIsBagOpen] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  useEffect(() => {
    const handleQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
  }, []);

  const getItemKey = (itemId: string, variantId?: string) =>
    variantId ? `${itemId}__${variantId}` : itemId;

  const getCartQuantity = (itemId: string, variantId?: string) => {
    const key = getItemKey(itemId, variantId);
    return cart.find((entry) => entry.key === key)?.quantity ?? 0;
  };

  const handleAddToCart = (item: MenuItem, variant?: MenuVariant) => {
    const key = getItemKey(item.id, variant?.id);
    setCart((prev) => {
      const existing = prev.find((entry) => entry.key === key);
      if (existing) {
        return prev.map((entry) =>
          entry.key === key ? { ...entry, quantity: entry.quantity + 1 } : entry
        );
      }
      return [...prev, { key, item, variant, quantity: 1 }];
    });
  };

  const handleUpdateQuantity = (
    itemId: string,
    variantId: string | undefined,
    delta: number
  ) => {
    const key = getItemKey(itemId, variantId);
    setCart((prev) =>
      prev
        .map((entry) =>
          entry.key === key
            ? { ...entry, quantity: entry.quantity + delta }
            : entry
        )
        .filter((entry) => entry.quantity > 0)
    );
  };

  const handleRemoveItem = (key: string) => {
    setCart((prev) => prev.filter((entry) => entry.key !== key));
  };

  const handleClearCart = () => {
    setCart([]);
  };

  const totalBagCount = cart.reduce((sum, entry) => sum + entry.quantity, 0);
  const totalBagSubtotal = cart.reduce((sum, entry) => {
    const price = entry.variant ? entry.variant.price : entry.item.price;
    return sum + price * entry.quantity;
  }, 0);
  const totalBagPayable = totalBagCount > 0 ? totalBagSubtotal + PACKING_CHARGE : 0;

  const filteredSections = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    return MENU_CATEGORIES.filter(
      (cat) => activeCategory === 'all' || cat.id === activeCategory
    )
      .map((category) => {
        const items = MENU_ITEMS.filter((item) => {
          if (item.category !== category.id) return false;
          if (dietaryFilter !== 'all' && item.dietary !== dietaryFilter) return false;
          if (!normalizedQuery) return true;
          const matchesName = item.name.toLowerCase().includes(normalizedQuery);
          const matchesDesc = item.description?.toLowerCase().includes(normalizedQuery);
          const matchesVariant = item.variants?.some((v) =>
            v.label.toLowerCase().includes(normalizedQuery)
          );
          return Boolean(matchesName || matchesDesc || matchesVariant);
        });
        return { category, items };
      })
      .filter((section) => section.items.length > 0);
  }, [activeCategory, dietaryFilter, searchQuery]);

  const totalVisibleItems = filteredSections.reduce(
    (sum, section) => sum + section.items.length,
    0
  );

  const jumpToCategory = (catId: CategoryFilter) => {
    setActiveCategory(catId);
    const el = document.getElementById('menu');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const resetAllFilters = () => {
    setSearchQuery('');
    setActiveCategory('all');
    setDietaryFilter('all');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#33251D]">
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-[#E6E1D6]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Title */}
          <a
            href="#top"
            className="font-display text-xl font-bold tracking-tight text-[#33251D] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C7742] rounded"
          >
            Royal Kitchen
          </a>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5C5048]"
          >
            <a
              href="#menu"
              onClick={() => setActiveCategory('all')}
              className="hover:text-[#33251D] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Menu
            </a>
            <a
              href="#menu"
              onClick={() => setActiveCategory('curry')}
              className="hover:text-[#33251D] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Curries
            </a>
            <a
              href="#menu"
              onClick={() => setActiveCategory('beverages')}
              className="hover:text-[#33251D] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Beverages
            </a>
            <a
              href="#location"
              className="hover:text-[#33251D] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Location
            </a>
          </nav>

          {/* Zone 3: 1 primary action */}
          <button
            type="button"
            onClick={() => setIsBagOpen(true)}
            className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 text-xs font-semibold tracking-wide text-[#FAF9F6] bg-[#33251D] rounded-lg hover:bg-[#4A362B] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C7742]"
          >
            <ShoppingBag className="w-4 h-4" aria-hidden="true" />
            <span>
              Order Bag
              {totalBagCount > 0 ? ` (${totalBagCount} · ₹${totalBagPayable})` : ''}
            </span>
          </button>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Section with Royal Kitchen Logo Prominently Displayed Above */}
        <section className="border-b border-[#E6E1D6] bg-white">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 py-12 lg:py-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              {/* Logo Showcase Column */}
              <div className="lg:col-span-5 flex justify-center">
                <div className="w-full max-w-[340px] bg-white border border-[#E6E1D6] rounded-2xl p-6 sm:p-8 flex flex-col items-center justify-center shadow-[0_12px_36px_-20px_rgba(51,37,29,0.18)]">
                  {!logoFailed ? (
                    <img
                      src={LOGO_SRC}
                      alt="Royal Kitchen Official Logo"
                      referrerPolicy="no-referrer"
                      onError={() => setLogoFailed(true)}
                      className="w-full max-w-[260px] h-auto object-contain"
                    />
                  ) : (
                    <div className="w-full aspect-square flex flex-col items-center justify-center bg-[#FAF9F6] border border-[#E6E1D6] rounded-xl p-6 text-center">
                      <Crown className="w-12 h-12 text-[#8C7742] mb-3" aria-hidden="true" />
                      <span className="font-display text-2xl font-bold text-[#33251D]">
                        Royal Kitchen
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Editorial Title & Dombivli West Story Column */}
              <div className="lg:col-span-7 text-center lg:text-left">
                <p className="text-xs sm:text-sm font-medium text-[#856F39] tracking-wide">
                  <span>Dombivli West, Thane</span>
                  <span aria-hidden="true" className="mx-2 text-[#CBBFA6]">·</span>
                  <span>South Indian Tiffin, Curries &amp; Fast Food</span>
                </p>

                <h1
                  className="mt-3 font-display font-bold text-[#33251D] tracking-tight leading-[1.12] text-balance"
                  style={{ fontSize: 'clamp(2.25rem, 4vw, 3.35rem)' }}
                >
                  Freshly Prepared Tiffin, Homestyle Curries &amp; Chai
                </h1>

                <p className="mt-4 text-base text-[#5C5048] leading-relaxed max-w-2xl mx-auto lg:mx-0">
                  Welcome to Royal Kitchen in Dombivli West. From steaming idlis, crisp butter and ghee dosas, and lacy appams with egg maffas to rich 250 g and 500 g curries, biryanis, Mumbai vada pav, and fresh mango shakes—every dish is cooked fresh to order.
                </p>

                <div className="mt-7 flex flex-wrap items-center justify-center lg:justify-start gap-3.5">
                  <a
                    href="#menu"
                    onClick={() => setActiveCategory('all')}
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 text-sm font-semibold text-[#FAF9F6] bg-[#33251D] rounded-lg hover:bg-[#4A362B] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C7742]"
                  >
                    <UtensilsCrossed className="w-4 h-4" aria-hidden="true" />
                    <span>Browse Complete Menu</span>
                  </a>
                  <a
                    href={buildWhatsAppUrl('Hi Royal Kitchen, I would like to place an order.')}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 text-sm font-semibold text-white bg-[#256D3F] rounded-lg hover:bg-[#1E5933] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C7742]"
                  >
                    <MessageCircle className="w-4 h-4" aria-hidden="true" />
                    <span>WhatsApp {KITCHEN_DISPLAY_PHONE}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => jumpToCategory('curry')}
                    className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 text-sm font-semibold text-[#33251D] bg-[#FAF9F6] border border-[#D8CFBE] rounded-lg hover:border-[#8C7742] hover:bg-[#F4F1EA] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C7742]"
                  >
                    Chef Recommended Curries
                  </button>
                </div>
              </div>
            </div>

            {/* 4-Column Summary Strip below Hero Split */}
            <div className="mt-12 pt-8 border-t border-[#EFECE4] grid grid-cols-2 lg:grid-cols-4 gap-6">
              <div>
                <p className="text-xs font-medium text-[#7A6D63]">Location</p>
                <p className="mt-1 text-sm font-semibold text-[#33251D]">
                  Dombivli West, Thane
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-[#7A6D63]">WhatsApp &amp; Phone</p>
                <a
                  href={buildWhatsAppUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-block text-sm font-semibold text-[#256D3F] hover:underline tabular-nums"
                >
                  {KITCHEN_DISPLAY_PHONE}
                </a>
              </div>
              <div>
                <p className="text-xs font-medium text-[#7A6D63]">Payment Accepted</p>
                <a
                  href="#payment"
                  className="mt-1 inline-block text-sm font-semibold text-[#33251D] hover:underline"
                >
                  Google Pay / UPI &amp; Cash
                </a>
              </div>
              <div>
                <p className="text-xs font-medium text-[#7A6D63]">Kitchen Hours</p>
                <p className="mt-1 text-sm font-semibold text-[#33251D] tabular-nums">
                  7:30 AM – 10:30 PM Daily
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Complete Interactive Menu Catalog */}
        <section id="menu" className="max-w-6xl mx-auto px-5 sm:px-8 py-12 lg:py-16">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E6E1D6]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#856F39]">
                Royal Kitchen · Dombivli West
              </p>
              <h2 className="mt-1 font-display text-3xl font-bold text-[#33251D] text-balance">
                Complete Kitchen Menu
              </h2>
            </div>

            {/* Search & Dietary Controls */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="relative flex-1 sm:w-64">
                <Search
                  className="w-4 h-4 text-[#8A7D74] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search dosa, appam, kurma, tea..."
                  aria-label="Search menu items"
                  className="w-full min-h-[40px] pl-9 pr-8 py-2 text-sm bg-white border border-[#DDD5C5] rounded-lg text-[#33251D] placeholder:text-[#9A8E85] focus:outline-none focus:border-[#8C7742]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7A6D63] hover:text-[#33251D]"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div
                className="inline-flex items-center p-1 bg-[#EFECE4] rounded-lg shrink-0"
                role="group"
                aria-label="Filter by dietary preference"
              >
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'veg', label: 'Pure Veg' },
                    { id: 'egg', label: 'Egg' },
                  ] as const
                ).map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setDietaryFilter(option.id)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      dietaryFilter === option.id
                        ? 'bg-white text-[#33251D] shadow-sm'
                        : 'text-[#5C5048] hover:text-[#33251D]'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Category Filter Tabs */}
          <div className="mt-5 flex items-center gap-2 overflow-x-auto pb-2" role="tablist" aria-label="Menu Categories">
            {CATEGORY_FILTER_TABS.map((tab) => {
              const isActive = activeCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveCategory(tab.id)}
                  className={`min-h-[38px] px-4 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C7742] ${
                    isActive
                      ? 'bg-[#33251D] text-[#FAF9F6] border-[#33251D]'
                      : 'bg-white text-[#4E4037] border-[#E0D9CA] hover:border-[#8C7742]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Menu Sections */}
          {totalVisibleItems === 0 ? (
            <div className="mt-10 bg-white border border-[#E6E1D6] rounded-xl p-10 text-center">
              <h3 className="font-display text-xl font-semibold text-[#33251D]">
                No matching dishes found
              </h3>
              <p className="mt-2 text-sm text-[#665B54]">
                Try another search term or clear your category and dietary filters.
              </p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="mt-5 min-h-[40px] px-5 py-2 text-xs font-semibold text-[#FAF9F6] bg-[#33251D] rounded-lg hover:bg-[#4A362B] transition-colors"
              >
                Show Full Menu
              </button>
            </div>
          ) : (
            <div className="mt-10 space-y-14">
              {filteredSections.map(({ category, items }) => (
                <section key={category.id} aria-labelledby={`heading-${category.id}`}>
                  <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-3 border-b border-[#E6E1D6]">
                    <div>
                      <h3
                        id={`heading-${category.id}`}
                        className="font-display text-2xl font-semibold text-[#33251D]"
                      >
                        {category.title}
                      </h3>
                      <p className="mt-1 text-sm text-[#665B54]">{category.subtitle}</p>
                    </div>
                    <span className="text-xs font-medium text-[#7A6D63] tabular-nums whitespace-nowrap shrink-0">
                      {items.length} {items.length === 1 ? 'item' : 'items'}
                    </span>
                  </div>

                  <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {items.map((item) => (
                      <MenuItemCard
                        key={item.id}
                        item={item}
                        getCartQuantity={getCartQuantity}
                        onAddToCart={handleAddToCart}
                        onUpdateQuantity={handleUpdateQuantity}
                      />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </section>

        {/* Location & Kitchen Info Section */}
        <section id="location" className="border-t border-[#E6E1D6] bg-white">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 py-12 lg:py-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-6">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#856F39]">
                  Visit or Order Locally
                </p>
                <h2 className="mt-1.5 font-display text-3xl font-bold text-[#33251D] text-balance">
                  Royal Kitchen, Dombivli West
                </h2>
                <p className="mt-3 text-sm sm:text-base text-[#5C5048] leading-relaxed max-w-xl">
                  Serving Dombivli West with fresh South Indian breakfast tiffins, crispy dosas, homestyle chapatis &amp; parottas, rich 250 g and 500 g curries, biryanis, snacks, and hot beverages every day.
                </p>

                <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-5 pt-6 border-t border-[#EFECE4]">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#7A6D63]">
                      <MapPin className="w-3.5 h-3.5 text-[#856F39]" aria-hidden="true" />
                      <span>Address</span>
                    </div>
                    <p className="mt-1.5 text-sm font-medium text-[#33251D] leading-relaxed">
                      Royal Kitchen
                      <br />
                      Dombivli West, Thane
                      <br />
                      Maharashtra 421202
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#7A6D63]">
                      WhatsApp &amp; Phone Orders
                    </p>
                    <div className="mt-1.5 space-y-2">
                      <p className="text-sm font-semibold text-[#33251D] tabular-nums">
                        {KITCHEN_DISPLAY_PHONE}
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          href={buildWhatsAppUrl('Hi Royal Kitchen, I would like to place an order.')}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#256D3F] rounded-lg hover:bg-[#1E5933] transition-colors"
                        >
                          <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>WhatsApp Chat</span>
                        </a>
                        <a
                          href={`tel:${KITCHEN_DISPLAY_PHONE.replace(/\s+/g, '')}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#33251D] bg-[#FAF9F6] border border-[#D8CFBE] rounded-lg hover:border-[#8C7742] transition-colors"
                        >
                          <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Call Kitchen</span>
                        </a>
                      </div>
                    </div>
                  </div>
                </div>

                <div id="payment" className="mt-6">
                  <PaymentQrCard />
                </div>
              </div>

              <div id="geofence" className="lg:col-span-6">
                <KitchenGeofenceMap />
              </div>
            </div>

            <div className="mt-8 bg-[#FAF9F6] border border-[#E6E1D6] rounded-xl p-6 sm:p-8">
              <h3 className="font-display text-xl font-semibold text-[#33251D]">
                Quick Menu Directory
              </h3>
              <p className="mt-1 text-sm text-[#665B54]">
                Jump directly to any section of the Royal Kitchen menu.
              </p>
              <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {MENU_CATEGORIES.filter((cat) =>
                  MENU_ITEMS.some((i) => i.category === cat.id)
                ).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => jumpToCategory(cat.id)}
                    className="text-left px-3.5 py-2.5 bg-white border border-[#E6E1D6] rounded-lg hover:border-[#8C7742] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C7742]"
                  >
                    <span className="block text-sm font-semibold text-[#33251D] truncate">
                      {cat.title.replace('Recommended for You — ', '')}
                    </span>
                    <span className="block text-xs text-[#7A6D63] tabular-nums mt-0.5">
                      {MENU_ITEMS.filter((i) => i.category === cat.id).length} items
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Clean Minimal Footer */}
      <footer className="border-t border-[#E6E1D6] bg-[#FAF9F6] pb-20 md:pb-0">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#665B54]">
          <p>
            © {new Date().getFullYear()} Royal Kitchen · Dombivli West. All menu prices in INR (₹).
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <a
              href={buildWhatsAppUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#256D3F] hover:underline"
            >
              WhatsApp: {KITCHEN_DISPLAY_PHONE}
            </a>
            <a href="#payment" className="hover:text-[#33251D] transition-colors">
              Google Pay QR
            </a>
            <a href="#top" className="hover:text-[#33251D] transition-colors">
              Back to Top
            </a>
            <a href="#menu" className="hover:text-[#33251D] transition-colors">
              Full Menu
            </a>
            <button
              type="button"
              onClick={() => setIsBagOpen(true)}
              className="hover:text-[#33251D] transition-colors"
            >
              Order Bag
            </button>
          </div>
        </div>
      </footer>

      {/* Compact Mobile Sticky Bag Bar (only shown when items added, well under 15% height) */}
      {totalBagCount > 0 && !isBagOpen && (
        <div className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#33251D] text-[#FAF9F6] px-4 py-2.5 border-t border-[#4A362B] flex items-center justify-between gap-3">
          <div className="text-xs">
            <span className="font-semibold tabular-nums">
              {totalBagCount} {totalBagCount === 1 ? 'item' : 'items'}
            </span>
            <span aria-hidden="true" className="mx-1.5 text-[#CBBFA6]">·</span>
            <span className="font-semibold tabular-nums">₹{totalBagPayable}</span>
          </div>
          <button
            type="button"
            onClick={() => setIsBagOpen(true)}
            className="min-h-[36px] px-4 py-1.5 text-xs font-semibold bg-[#FAF9F6] text-[#33251D] rounded-md whitespace-nowrap shrink-0"
          >
            View Order Bag
          </button>
        </div>
      )}

      {/* Slide-Over Order Bag Drawer */}
      <OrderBagDrawer
        isOpen={isBagOpen}
        onClose={() => setIsBagOpen(false)}
        items={cart}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
      />
    </div>
  );
}
