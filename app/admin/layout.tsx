'use client';

import { ReactNode, useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { getStoredUser, api, User, clearAllAuthSession, resolveApiAssetUrl, AUTH_TOKEN_KEY } from '@/lib/api';
import { useAdminGuard } from '@/lib/useAdminGuard';
import { prefetch } from '@/lib/adminCache';

interface AdminLayoutProps {
  children: ReactNode;
}

const NAV_GROUPS = [
  {
    title: 'Kinh doanh & Bán hàng',
    items: [
      {
        href: '/admin',
        label: 'Bảng điều khiển',
        badgeKey: null,
        icon: (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM14 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1v-4zM14 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z" />
          </svg>
        ),
        exact: true,
      },
      {
        href: '/admin/orders',
        label: 'Quản lý đơn hàng',
        badgeKey: 'pendingOrders',
        icon: (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
          </svg>
        ),
      },
      {
        href: '/admin/refunds',
        label: 'Yêu cầu hoàn tiền',
        badgeKey: 'pendingRefunds',
        icon: (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
          </svg>
        ),
      },
      {
        href: '/admin/banners',
        label: 'Quản lý Banner',
        badgeKey: null,
        icon: (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        ),
      },
      {
        href: '/admin/vouchers',
        label: 'Khuyến mãi & Voucher',
        badgeKey: null,
        icon: (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
          </svg>
        ),
      },
    ],
  },
  {
    title: 'Kho hàng & Dịch vụ',
    items: [
      {
        href: '/admin/categories',
        label: 'Quản lý danh mục',
        badgeKey: null,
        icon: (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 5h7v6H4zM15 5h5v6h-5zM4 15h7v4H4zM15 15h5v4h-5z" />
          </svg>
        ),
      },
      {
        href: '/admin/products',
        label: 'Kho sản phẩm',
        badgeKey: 'lowStock',
        icon: (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
          </svg>
        ),
      },
      {
        href: '/admin/reviews',
        label: 'Đánh giá sản phẩm',
        badgeKey: null,
        icon: (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="m12 3 2.7 5.47 6.03.88-4.36 4.25 1.03 6.01L12 16.77l-5.4 2.84 1.03-6.01-4.36-4.25 6.03-.88L12 3z" />
          </svg>
        ),
      },
      {
        href: '/admin/support',
        label: 'Hỗ trợ khách hàng',
        badgeKey: 'unreadSupport',
        icon: (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
        ),
      },
      {
        href: '/admin/users',
        label: 'Tài khoản & Phân quyền',
        badgeKey: null,
        icon: (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
          </svg>
        ),
      },
    ],
  },
];

// Map route -> cache key + fetcher (for prefetch on hover)
const PREFETCH_MAP: Record<string, { key: string; fetcher: () => Promise<unknown> }> = {
  '/admin/users': { key: 'admin:users', fetcher: () => api.getUsers() },
  '/admin/orders': { key: 'admin:orders', fetcher: () => api.getOrders() },
  '/admin/refunds': { key: 'admin:refunds', fetcher: () => api.getRefundRequests() },
  '/admin/products': {
    key: 'admin:products',
    fetcher: async () => {
      const [prods, cats] = await Promise.all([api.getProducts(), api.getCategories()]);
      return { products: Array.isArray(prods) ? prods : [], categories: Array.isArray(cats) ? cats : [] };
    },
  },
  '/admin/reviews': { key: 'admin:reviews', fetcher: () => api.getAdminReviews() },
  '/admin/banners': {
    key: 'admin:banners',
    fetcher: async () => {
      const [promos, prods] = await Promise.all([api.getPromotions(), api.getProducts().catch(() => [])]);
      return { promotions: promos, products: prods };
    },
  },
  '/admin/categories': {
    key: 'admin:categories',
    fetcher: async () => {
      const [cats, prods] = await Promise.all([api.getCategories(), api.getProducts()]);
      return { categories: Array.isArray(cats) ? cats : [], products: Array.isArray(prods) ? prods : [] };
    },
  },
  '/admin/vouchers': { key: 'admin:vouchers', fetcher: () => api.getVouchers() },
};


export default function AdminLayout({ children }: AdminLayoutProps) {
  useAdminGuard();
  const pathname = usePathname();
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [avatarLoadFailed, setAvatarLoadFailed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [badges, setBadges] = useState<{ pendingOrders?: number; pendingRefunds?: number; lowStock?: number; unreadSupport?: number }>({});
  const [currentTime, setCurrentTime] = useState('');
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const adminAvatarSrc = (typeof window !== 'undefined' && currentUser?.UserID && localStorage.getItem(`devora_avatar_${currentUser.UserID}`))
    || (currentUser?.Avatar ? resolveApiAssetUrl(currentUser.Avatar, currentUser.UserID) : '');

  useEffect(() => {
    setAvatarLoadFailed(false);
  }, [adminAvatarSrc]);

  useEffect(() => {
    const refreshUser = (e?: StorageEvent | Event) => {
      if (e && 'key' in e && (e as StorageEvent).key) {
        const hasOwnSession = typeof window !== 'undefined' && Boolean(sessionStorage.getItem("user") && sessionStorage.getItem(AUTH_TOKEN_KEY));
        if (hasOwnSession) return;
      }
      setCurrentUser(getStoredUser());
    };
    refreshUser();
    window.addEventListener('user-updated', refreshUser);
    window.addEventListener('storage', refreshUser);

    const updateClock = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' • ' + now.toLocaleDateString('vi-VN'));
    };
    updateClock();
    const clockTimer = setInterval(updateClock, 1000);
    return () => {
      clearInterval(clockTimer);
      window.removeEventListener('user-updated', refreshUser);
      window.removeEventListener('storage', refreshUser);
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.add('admin-mode');
    document.documentElement.style.backgroundColor = '#020617';
    document.body.style.backgroundColor = '#020617';
    return () => {
      document.documentElement.classList.remove('admin-mode');
      document.documentElement.style.backgroundColor = '';
      document.body.style.backgroundColor = '';
    };
  }, []);

  useEffect(() => {
    async function fetchBadges() {
      try {
        const [ordersRes, productsRes, supportRes, refundsRes] = await Promise.allSettled([
          api.getOrders(),
          api.getProducts(),
          api.getSupportConversations(),
          api.getRefundRequests(),
        ]);

        let pendingCount = 0;
        if (ordersRes.status === 'fulfilled' && Array.isArray(ordersRes.value)) {
          pendingCount = ordersRes.value.filter((o) => (o.Status || '').toLowerCase() === 'pending').length;
        }

        let pendingRefundCount = 0;
        if (refundsRes.status === 'fulfilled' && Array.isArray(refundsRes.value)) {
          pendingRefundCount = refundsRes.value.length;
        }

        let lowStockCount = 0;
        if (productsRes.status === 'fulfilled' && Array.isArray(productsRes.value)) {
          lowStockCount = productsRes.value.filter((p) => Number(p.StockQuantity ?? 0) <= 5).length;
        }

        let unreadCount = 0;
        if (supportRes.status === 'fulfilled' && Array.isArray(supportRes.value)) {
          unreadCount = supportRes.value.length;
        }

        setBadges({
          pendingOrders: pendingCount,
          pendingRefunds: pendingRefundCount,
          lowStock: lowStockCount,
          unreadSupport: unreadCount,
        });
      } catch {}
    }

    void fetchBadges();
    const badgeTimer = setInterval(fetchBadges, 20000);
    return () => clearInterval(badgeTimer);
  }, []);

  const handleLogout = () => {
    clearAllAuthSession();
    router.push('/login?logout=1');
  };

  const getActiveLabel = () => {
    for (const group of NAV_GROUPS) {
      for (const item of group.items) {
        if (item.exact ? pathname === item.href : pathname.startsWith(item.href)) {
          return item.label;
        }
      }
    }
    return 'Bảng điều khiển';
  };

  return (
    <div className="admin-root-viewport h-screen w-full overflow-hidden bg-slate-950 text-slate-100 flex flex-col md:flex-row antialiased font-sans">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-60 h-screen bg-slate-950/95 border-r border-slate-800/80 p-3.5 shrink-0 select-none overflow-y-auto z-30">
        {/* Brand Header */}
        <div className="group flex items-center gap-3 px-3 py-3 mb-4 bg-gradient-to-r from-blue-900/20 via-indigo-900/10 to-transparent rounded-2xl border border-blue-500/20 shadow-sm">
          <img src="/devora-icon.png" alt="DEVORA" className="w-11 h-11 rounded-xl object-cover shadow-lg shadow-blue-500/25 ring-2 ring-blue-400/30 group-hover:scale-105 transition-transform shrink-0" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="font-black text-base tracking-tight text-white block group-hover:text-blue-300 transition">DEVORA</span>
              <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            </div>
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-blue-400 bg-blue-500/15 px-2 py-0.5 rounded-md border border-blue-500/30 inline-block mt-0.5">
              Admin Portal PRO
            </span>
          </div>
        </div>

        {/* Navigation Grouped List */}
        <nav className="space-y-6 flex-1">
          {NAV_GROUPS.map((group, groupIdx) => (
            <div key={groupIdx} className="space-y-1.5">
              <p className="px-3 text-[11px] font-black uppercase tracking-wider text-slate-400 mb-2.5">
                {group.title}
              </p>
              {group.items.map((item) => {
                const isActive = item.exact
                  ? pathname === item.href
                  : pathname.startsWith(item.href);

                const badgeVal = item.badgeKey ? badges[item.badgeKey as keyof typeof badges] : undefined;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onMouseEnter={() => { const p = PREFETCH_MAP[item.href]; if (p) prefetch(p.key, p.fetcher); }}
                    className={`group relative flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-colors ${
                      isActive
                        ? 'text-white font-extrabold'
                        : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900/60'
                    }`}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="adminSidebarActiveGlider"
                        className="absolute inset-0 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 shadow-md shadow-blue-600/30 ring-1 ring-white/20 z-0"
                        transition={{ type: "spring", stiffness: 450, damping: 32 }}
                      />
                    )}
                    <div className="relative z-10 flex items-center gap-3">
                      <span className={`transition-transform duration-200 group-hover:scale-110 ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-blue-400'}`}>
                        {item.icon}
                      </span>
                      <span>{item.label}</span>
                    </div>

                    {badgeVal !== undefined && badgeVal > 0 && (
                      <span className={`relative z-10 px-2 py-0.5 rounded-full text-[10px] font-black ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : item.badgeKey === 'pendingOrders'
                          ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                          : item.badgeKey === 'lowStock'
                          ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                          : 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                      }`}>
                        {badgeVal > 99 ? '99+' : badgeVal}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Quick Store Link & User Footer */}
        <div className="pt-4 mt-6 border-t border-slate-800/80 space-y-3">
          <Link
            href="/"
            className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold text-blue-300 bg-blue-950/40 hover:bg-blue-900/40 border border-blue-500/30 transition"
          >
            <div className="flex items-center gap-2.5">
              <svg className="w-4 h-4 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              <span>Trở về Trang chủ Shop</span>
            </div>
            <span className="text-[10px] font-bold text-white bg-blue-600 px-2 py-0.5 rounded-md">devora.id.vn</span>
          </Link>

          {/* Current Admin User Card */}
          {currentUser ? (
            <div className="p-3 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900/90 to-slate-950 border border-slate-800 flex items-center justify-between gap-3 shadow-sm">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 border border-blue-400/40 flex items-center justify-center font-black text-white text-sm shrink-0 shadow-sm overflow-hidden">
                  {adminAvatarSrc && !avatarLoadFailed ? (
                    <img
                      src={adminAvatarSrc}
                      alt={currentUser.FullName || 'Admin'}
                      onError={() => setAvatarLoadFailed(true)}
                      className="w-full h-full object-cover object-center"
                    />
                  ) : (
                    <span>{currentUser.FullName ? currentUser.FullName.charAt(0).toUpperCase() : 'A'}</span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-black text-white truncate">{currentUser.FullName || 'Quản trị viên'}</p>
                  <p className="text-[10px] font-semibold text-emerald-400 truncate">● Quản trị viên hệ thống</p>
                </div>
              </div>

              <button
                onClick={() => setShowLogoutConfirm(true)}
                title="Đăng xuất"
                className="p-2 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowLogoutConfirm(true)}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 transition text-left cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              <span>Đăng xuất</span>
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Top Header */}
      <div className="md:hidden flex items-center justify-between px-4 py-3.5 bg-slate-950/95 backdrop-blur-md border-b border-slate-800 shrink-0 z-40">
        <div className="flex items-center gap-2.5">
          <img src="/devora-icon.png" alt="DEVORA" className="w-8 h-8 rounded-lg object-cover shadow-md shrink-0" />
          <div>
            <span className="font-black text-sm tracking-tight text-white block">DEVORA ADMIN</span>
            <span className="text-[9px] font-bold text-blue-400">Portal v2.5</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 cursor-pointer"
            aria-label="Toggle menu"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              {mobileMenuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Nav */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-slate-950/98 backdrop-blur-2xl border-b border-slate-800 p-4 space-y-4 shrink-0 z-40 max-h-[80vh] overflow-y-auto">
          {NAV_GROUPS.map((group, gIdx) => (
            <div key={gIdx} className="space-y-1.5">
              <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">{group.title}</p>
              {group.items.map((item) => {
                const isActive = item.exact ? pathname === item.href : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition ${
                      isActive ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-900'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          ))}

          <div className="pt-3 border-t border-slate-800 flex justify-between items-center">
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 text-xs font-bold text-blue-400 hover:text-blue-300"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              <span>Trở về Trang chủ Shop</span>
            </Link>
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                setShowLogoutConfirm(true);
              }}
              className="text-xs font-bold text-rose-400 hover:text-rose-300 cursor-pointer"
            >
              Đăng xuất
            </button>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-full bg-slate-950 overflow-hidden">
        {/* Top bar for desktop */}
        <header className="sticky top-0 z-20 hidden md:flex items-center justify-between px-6 py-2.5 bg-slate-950/90 backdrop-blur-xl border-b border-slate-800/80 shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-xs font-medium">
              <span className="text-slate-400 font-semibold">Admin</span>
              <span className="text-slate-500">/</span>
              <span className="text-white font-bold bg-slate-800/80 px-2.5 py-1 rounded-lg border border-slate-700/60 shadow-xs">
                {getActiveLabel()}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {currentTime && (
              <div className="hidden lg:flex items-center gap-2 text-xs font-bold text-slate-400 bg-slate-900/80 px-3 py-1.5 rounded-xl border border-slate-800">
                <svg className="w-3.5 h-3.5 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>{currentTime}</span>
              </div>
            )}

            {currentUser && (
              <div className="flex items-center gap-2.5 bg-slate-900/90 border border-slate-800 rounded-xl px-2.5 py-1.5 shadow-sm">
                <div className="w-6 h-6 rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-600 border border-blue-400/40 flex items-center justify-center font-black text-white text-[11px] shrink-0 overflow-hidden">
                  {adminAvatarSrc && !avatarLoadFailed ? (
                    <img
                      src={adminAvatarSrc}
                      alt=""
                      onError={() => setAvatarLoadFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>{currentUser.FullName ? currentUser.FullName.charAt(0).toUpperCase() : 'A'}</span>
                  )}
                </div>
                <span className="text-xs font-bold text-slate-200 hidden sm:inline truncate max-w-[120px]">
                  {currentUser.FullName || 'Admin'}
                </span>
              </div>
            )}
          </div>
        </header>

        {/* Page Inner Container */}
        <main id="admin-main-scroll" className="flex-1 overflow-y-auto min-w-0 p-3 sm:p-5 lg:p-6">
          <div className="w-full min-h-full">
            {children}
          </div>
        </main>

        {/* Admin Dark Footer */}
        <footer className="py-2.5 px-6 border-t border-slate-800/80 bg-slate-950 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400 shrink-0 z-20">
          <div className="flex items-center gap-2 font-medium">
            <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block shadow-sm shadow-emerald-400/50 animate-pulse" />
            <span>Hệ thống DEVORA Admin Portal v2.5 • Máy chủ hoạt động ổn định</span>
          </div>
          <div className="flex items-center gap-4">
            <span>© {new Date().getFullYear()} DEVORA.ID.VN. Bản quyền quản trị hệ thống.</span>
          </div>
        </footer>
      </div>

      {/* Modal Xác nhận Đăng xuất Admin */}
      {showLogoutConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="w-full max-w-sm rounded-3xl bg-slate-900 p-6 shadow-2xl border border-slate-800 text-center space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-500 border border-amber-500/20">
              <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
            </div>
            <div>
              <h3 className="text-lg font-black text-white">Xác nhận đăng xuất?</h3>
              <p className="mt-1.5 text-xs text-slate-400">
                Bạn có chắc chắn muốn đăng xuất khỏi trang Quản trị viên không?
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(false)}
                className="w-full rounded-xl border border-slate-700 bg-slate-800/80 py-2.5 text-xs font-bold text-slate-300 hover:bg-slate-700 transition cursor-pointer"
              >
                Ở lại
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full rounded-xl bg-rose-600 py-2.5 text-xs font-bold text-white hover:bg-rose-500 transition cursor-pointer shadow-lg shadow-rose-600/30"
              >
                Đăng xuất
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
