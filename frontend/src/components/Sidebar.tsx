import { NavLink, useLocation } from 'react-router-dom';
import { useState } from 'react';
import {
  LayoutDashboard,
  Calendar,
  Users,
  Package,
  Building2,
  Bus,
  CreditCard,
  Wallet,
  Settings,
  Plane,
  TrendingUp,
  BarChart3,
  Shield,
  Target,
  Clock,
  BarChart2,
  Briefcase,
  Crown,
  Sparkles,
  ChevronDown,
  ChevronRight,
  MessageSquare,
  Hotel,
  ShoppingCart,
  Activity,
  Ship,
} from 'lucide-react';
import { useAuthStore } from '@/store/auth';
import { usePermissions } from '@/hooks/usePermissions';

interface SidebarProps {
  isOpen: boolean;
}

// Professional menu items with categories - Organized logically
const menuItems = [
  // ========== MAIN DASHBOARD ==========
  { path: '/', label: 'لوحة التحكم', icon: LayoutDashboard, module: 'dashboard', category: 'main', order: 1 },

  // ========== OPERATIONS - الإدارات والعمليات ==========
  { path: '/bookings', label: 'إدارة حجوزات العملاء', icon: Calendar, module: 'bookings', category: 'operations', order: 2 },
  { path: '/upcoming', label: 'الرحلات القادمة', icon: Plane, module: 'bookings', category: 'operations', order: 3 },
  { path: '/internal-trips', label: 'إدارة الرحلات الداخلية', icon: Ship, module: 'bookings', category: 'operations', order: 4 },
  { path: '/flights', label: 'إدارة الطيران', icon: Plane, module: 'bookings', category: 'operations', order: 5 },
  { path: '/b2b-bookings', label: 'إدارة الشركات B2B', icon: Briefcase, module: 'bookings', category: 'operations', order: 6 },
  { path: '/partners-management', label: 'إدارة الشريكات', icon: Building2, module: 'partners', category: 'operations', order: 7 },
  { path: '/pilgrimage', label: 'إدارة الحج والعمرة والتأشيرات', icon: Users, module: 'bookings', category: 'operations', order: 8 },

  // ========== SERVICES - الخدمات ==========
  // { path: '/packages', label: 'الباكيدجات', icon: Package, module: 'packages', category: 'services', order: 9 }, // Hidden from sidebar but still accessible in booking forms
  { path: '/individual-room-bookings', label: 'إدارة الغرف', icon: Hotel, module: 'hotels', category: 'operations', order: 9 },
  { path: '/hotel-management', label: 'إدارة الفنادق', icon: Hotel, module: 'hotels', category: 'services', order: 10 },
  { path: '/buses', label: 'إدارة الحافلات', icon: Bus, module: 'buses', category: 'services', order: 11 },
  { path: '/customer-bus-bookings', label: 'حجوزات العملاء - الحافلات', icon: Bus, module: 'buses', category: 'services', order: 12 },

  // ========== FINANCE - المالية ==========
  { path: '/payments', label: 'المدفوعات', icon: CreditCard, module: 'payments', category: 'finance', order: 13 },
  { path: '/petty-cash', label: 'الخزنة', icon: Wallet, module: 'treasury', category: 'finance', order: 14 },

  // ========== ANALYTICS - التحليلات ==========
  { path: '/employees-stats', label: 'إحصائيات الموظفين', icon: BarChart3, module: 'users', category: 'analytics', order: 15 },

  // ========== SYSTEM - النظام ==========
  { path: '/settings', label: 'الإعدادات', icon: Settings, module: 'settings', category: 'system', order: 16 },
  { path: '/modifications-tracking', label: 'متابعة التعديلات', icon: Activity, module: 'settings', category: 'system', order: 17 },
];

// Customer Service Section Items
const customerServiceItems = [
  { path: '/customers', label: 'العملاء', icon: Users },
  { path: '/leads', label: 'العملاء المحتملين', icon: Target },
  { path: '/follow-ups', label: 'المتابعات القادمة', icon: Clock },
  { path: '/crm', label: 'CRM - إدارة العلاقات', icon: TrendingUp },
  { path: '/after-sales', label: 'خدمة ما بعد البيع', icon: MessageSquare },
  { path: '/sales-management', label: 'إدارة المبيعات', icon: ShoppingCart },
];

export const Sidebar = ({ isOpen }: SidebarProps) => {
  const { user } = useAuthStore();
  const { canAccess } = usePermissions();
  const location = useLocation();
  const [isCustomerServiceOpen, setIsCustomerServiceOpen] = useState(() => {
    // Check if current path is in customer service items
    return customerServiceItems.some(item => location.pathname === item.path);
  });

  if (!isOpen) return null;

  // Permission-based filtering
  const role = user?.role;
  let visibleItems = menuItems;

  // Admin & Manager: Show everything
  if (role === 'Admin' || role === 'Manager') {
    visibleItems = menuItems;
  }
  // Other roles: Filter by permissions
  else {
    visibleItems = menuItems.filter(item => {
      if (item.module === 'dashboard') return true;
      return canAccess(item.module);
    });
  }

  // Check if customer service items should be visible
  const shouldShowCustomerService = role === 'Admin' || role === 'Manager' || canAccess('customers');

  return (
    <aside className="fixed top-16 right-0 h-[calc(100vh-7rem)] w-72 bg-gradient-to-b from-primary-950 via-primary-900 to-primary-950 shadow-2xl border-l border-gold-500/20 animate-slide-right flex flex-col overflow-hidden">
      {/* Premium Glass Effect Overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-gold-500/5 via-transparent to-primary-500/5 pointer-events-none"></div>

      {/* Professional Header */}
      <div className="relative p-5 border-b border-primary-700/30 bg-gradient-to-r from-primary-950/80 to-primary-900/80 backdrop-blur-xl flex-shrink-0">
        <div className="flex items-center gap-4">
          <div className="relative">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 via-amber-500 to-amber-600 flex items-center justify-center shadow-lg transform rotate-3 hover:rotate-0 transition-transform duration-300">
              <Crown className="w-6 h-6 text-white drop-shadow-sm" />
            </div>
            <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-primary-900 animate-pulse"></div>
          </div>
          <div>
            <h3 className="text-white font-bold text-base tracking-wide">مرحباً بك</h3>
            <p className="text-amber-400/90 text-sm font-semibold">{user?.name || 'مستخدم'}</p>
          </div>
        </div>
      </div>

      <nav className="relative flex-1 p-3 space-y-1 overflow-y-auto scrollbar-thin scrollbar-thumb-primary-700 scrollbar-track-transparent">
        {visibleItems.length === 0 && !shouldShowCustomerService ? (
          <div className="text-center py-12 px-4">
            <div className="w-20 h-20 mx-auto mb-4 rounded-2xl bg-primary-800/50 flex items-center justify-center backdrop-blur-sm">
              <Shield className="w-10 h-10 text-primary-400" />
            </div>
            <p className="text-primary-200 text-sm font-bold">
              لا توجد صلاحيات
            </p>
            <p className="text-primary-400 text-xs mt-2 font-medium">
              يرجى التواصل مع المسؤول
            </p>
          </div>
        ) : (
          <>
            {/* Regular Menu Items - Sorted by order */}
            {visibleItems
              .sort((a, b) => (a.order || 999) - (b.order || 999))
              .map((item, index) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) =>
                    `group flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 relative overflow-hidden ${isActive
                      ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-white shadow-lg shadow-amber-500/25'
                      : 'hover:bg-white/10 text-primary-200 hover:text-white'
                    }`
                  }
                  style={{ animationDelay: `${index * 30}ms` }}
                >
                  {/* Shimmer Effect on Hover */}
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700 ease-out"></div>

                  {/* Icon Container */}
                  <div className="relative z-10 flex-shrink-0 w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center group-hover:bg-white/15 transition-all duration-300">
                    <item.icon className="w-4.5 h-4.5 group-hover:scale-110 transition-transform duration-300" />
                  </div>

                  {/* Label */}
                  <span className="font-semibold relative z-10 text-sm">{item.label}</span>
                </NavLink>
              ))}

            {/* Divider before Customer Service */}
            {shouldShowCustomerService && visibleItems.length > 0 && (
              <div className="my-4 border-t border-primary-700/30"></div>
            )}

            {/* Customer Service Section - At the bottom */}
            {shouldShowCustomerService && (
              <div className="mt-auto">
                <button
                  onClick={() => setIsCustomerServiceOpen(!isCustomerServiceOpen)}
                  className={`w-full group flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 relative overflow-hidden ${isCustomerServiceOpen
                    ? 'bg-gradient-to-r from-purple-500 to-purple-600 text-white shadow-lg shadow-purple-500/25'
                    : 'hover:bg-white/10 text-primary-200 hover:text-white'
                    }`}
                >
                  {/* Shimmer Effect */}
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700 ease-out"></div>

                  {/* Icon Container */}
                  <div className="relative z-10 flex-shrink-0 w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center group-hover:bg-white/15 transition-all duration-300">
                    <Users className="w-4.5 h-4.5 group-hover:scale-110 transition-transform duration-300" />
                  </div>

                  {/* Label */}
                  <span className="font-semibold relative z-10 text-sm flex-1 text-right">إدارة خدمة العملاء</span>

                  {/* Chevron */}
                  <div className="relative z-10">
                    {isCustomerServiceOpen ? (
                      <ChevronDown className="w-4 h-4" />
                    ) : (
                      <ChevronRight className="w-4 h-4" />
                    )}
                  </div>
                </button>

                {/* Submenu */}
                {isCustomerServiceOpen && (
                  <div className="mt-2 mr-4 space-y-1">
                    {customerServiceItems.map((item) => {
                      const isActive = location.pathname === item.path;
                      return (
                        <NavLink
                          key={item.path}
                          to={item.path}
                          className={({ isActive }) =>
                            `group flex items-center gap-3 px-4 py-2 rounded-lg transition-all duration-300 relative overflow-hidden ${isActive
                              ? 'bg-purple-600/30 text-white border-r-2 border-purple-400'
                              : 'hover:bg-white/5 text-primary-300 hover:text-white'
                            }`
                          }
                        >
                          {/* Icon */}
                          <div className="relative z-10 flex-shrink-0 w-7 h-7 rounded-lg bg-white/5 flex items-center justify-center">
                            <item.icon className="w-3.5 h-3.5" />
                          </div>

                          {/* Label */}
                          <span className="font-medium relative z-10 text-xs">{item.label}</span>
                        </NavLink>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </nav>

      {/* Premium Footer */}
      <div className="relative flex-shrink-0 p-4 border-t border-primary-700/30 bg-gradient-to-r from-primary-950/90 to-primary-900/90 backdrop-blur-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-400 animate-pulse" />
            <span className="text-xs font-bold text-amber-400/90">Premium</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-primary-300">
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse shadow-lg shadow-green-500/50"></div>
            <span className="font-medium">متصل</span>
          </div>
        </div>
      </div>
    </aside>
  );
};
