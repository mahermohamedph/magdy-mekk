import { useState } from 'react';
import { Menu, Bell, LogOut, Plane, Sparkles, ArrowRightLeft } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/store/auth';
import { useNavigate } from 'react-router-dom';
import { NotificationDropdown } from './NotificationDropdown';
import api from '@/lib/api';

interface NavbarProps {
  onMenuClick: () => void;
}

export const Navbar = ({ onMenuClick }: NavbarProps) => {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [showNotifications, setShowNotifications] = useState(false);

  // Fetch unread count
  const { data: unreadData } = useQuery({
    queryKey: ['notifications-unread-count'],
    queryFn: async () => {
      try {
        const response = await api.get('/notifications', { params: { unread: 'true' } });
        return response.data.data || [];
      } catch (error: any) {
        if (error.response?.status === 401) {
          return [];
        }
        return [];
      }
    },
    refetchInterval: 5000,
    retry: false,
    enabled: !!user,
  });

  // ✅ Fetch pending transfers count for accountant
  const { data: pendingTransfersData } = useQuery({
    queryKey: ['pending-transfers-count-navbar'],
    queryFn: async () => {
      try {
        const response = await api.get('/accountant-transfers', { params: { status: 'pending' } });
        return response.data.data || [];
      } catch (error: any) {
        if (error.response?.status === 401) {
          return [];
        }
        return [];
      }
    },
    refetchInterval: 10000, // Check every 10 seconds
    retry: false,
    enabled: !!user,
  });

  const unreadCount = unreadData?.length || 0;
  const pendingTransfersCount = pendingTransfersData?.length || 0;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="bg-gradient-to-r from-slate-950 via-primary-950 to-slate-950 h-16 fixed top-0 right-0 left-0 z-50 border-b border-amber-500/10">
      {/* Premium Background Effects */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-amber-500/5 via-transparent to-amber-500/5"></div>
        <div className="absolute top-0 left-1/4 w-96 h-1 bg-gradient-to-r from-transparent via-amber-500/30 to-transparent blur-sm"></div>
        <div className="absolute bottom-0 right-1/4 w-96 h-px bg-gradient-to-r from-transparent via-amber-500/20 to-transparent"></div>
      </div>
      
      <div className="relative flex items-center justify-between h-full px-4 lg:px-6">
        {/* Left Section - Menu & Logo */}
        <div className="flex items-center gap-3">
          {/* Menu Button */}
          <button
            onClick={onMenuClick}
            className="group p-2.5 rounded-xl bg-white/5 hover:bg-amber-500 text-white transition-all duration-300 hover:shadow-lg hover:shadow-amber-500/25"
            title="القائمة"
          >
            <Menu className="w-5 h-5 group-hover:rotate-180 transition-transform duration-500" />
          </button>
          
          {/* Premium Logo */}
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 via-amber-500 to-amber-600 flex items-center justify-center shadow-lg shadow-amber-500/30 transform -rotate-3 group-hover:rotate-0 transition-transform">
                <Plane className="w-6 h-6 text-white transform -rotate-45" />
              </div>
              <div className="absolute -top-1 -right-1 w-4 h-4 bg-gradient-to-br from-amber-300 to-amber-500 rounded-full flex items-center justify-center">
                <Sparkles className="w-2.5 h-2.5 text-white" />
              </div>
            </div>
            <div className="hidden sm:block">
              <h1 className="text-lg font-black text-white tracking-wide">
                نظام إدارة السياحة
              </h1>
              <p className="text-[10px] text-amber-400/80 font-semibold -mt-0.5 tracking-wider">TOURISM MANAGEMENT SYSTEM</p>
            </div>
          </div>
        </div>

        {/* Right Section - Actions */}
        <div className="flex items-center gap-2 lg:gap-3">
          {/* ✅ Pending Transfers Counter (for Accountant) */}
          {pendingTransfersCount > 0 && (
            <div className="relative">
              <button
                onClick={() => navigate('/accounting?tab=transfers')}
                className="group relative p-2.5 rounded-xl bg-white/5 hover:bg-yellow-500 text-white transition-all duration-300 hover:shadow-lg hover:shadow-yellow-500/25"
                title="التحويلات المعلقة للمحاسب"
              >
                <ArrowRightLeft className={`w-5 h-5 ${pendingTransfersCount > 0 ? 'animate-pulse' : ''}`} />
                <span className="absolute -top-1.5 -right-1.5 bg-gradient-to-r from-yellow-500 to-orange-600 text-white text-[10px] font-bold rounded-full min-w-[20px] h-5 flex items-center justify-center animate-pulse border-2 border-slate-950 shadow-lg px-1">
                  {pendingTransfersCount > 99 ? '99+' : pendingTransfersCount}
                </span>
              </button>
            </div>
          )}

          {/* Notifications */}
          <div className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="group relative p-2.5 rounded-xl bg-white/5 hover:bg-amber-500 text-white transition-all duration-300 hover:shadow-lg hover:shadow-amber-500/25"
              title="الإشعارات"
            >
              <Bell className={`w-5 h-5 ${showNotifications ? 'animate-bounce' : ''}`} />
              {unreadCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-gradient-to-r from-red-500 to-rose-600 text-white text-[10px] font-bold rounded-full min-w-[20px] h-5 flex items-center justify-center animate-pulse border-2 border-slate-950 shadow-lg px-1">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>
            
            <NotificationDropdown 
              isOpen={showNotifications}
              onClose={() => setShowNotifications(false)}
            />
          </div>

          {/* User Profile */}
          <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-amber-500/30 transition-all duration-300 cursor-pointer">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-white font-bold text-sm shadow-md">
              {user?.name?.charAt(0)?.toUpperCase() || 'A'}
            </div>
            <div className="hidden md:block text-sm">
              <p className="font-bold text-white text-xs">{user?.name || 'مدير النظام'}</p>
              <p className="text-amber-400/80 text-[10px] font-semibold">{user?.role || 'Admin'}</p>
            </div>
          </div>

          {/* Logout Button */}
          <button
            onClick={handleLogout}
            className="group p-2.5 rounded-xl bg-red-500/20 hover:bg-red-500 text-red-400 hover:text-white transition-all duration-300 hover:shadow-lg hover:shadow-red-500/25"
            title="تسجيل الخروج"
          >
            <LogOut className="w-5 h-5 group-hover:-translate-x-0.5 transition-transform duration-300" />
          </button>
        </div>
      </div>
    </nav>
  );
};


