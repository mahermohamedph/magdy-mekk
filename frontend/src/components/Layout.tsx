import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Sidebar } from './Sidebar';
import { useSocket } from '@/hooks/useSocket';
import { Phone, Code2, Sparkles } from 'lucide-react';

export const Layout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  useSocket();

  return (
    <div className="min-h-screen relative">
      {/* Main Navbar */}
      <Navbar onMenuClick={() => setSidebarOpen(!sidebarOpen)} />
      
      {/* Content Area */}
      <div className="flex pt-16">
        <Sidebar isOpen={sidebarOpen} />
        <main
          className={`flex-1 transition-all duration-400 ease-out ${
            sidebarOpen ? 'mr-72' : 'mr-0'
          } min-h-screen relative z-10 pb-16`}
        >
          {/* Content Wrapper with Animation */}
          <div className="p-6 lg:p-8 animate-fade-in">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Professional Developer Footer */}
      <footer className="fixed bottom-0 left-0 right-0 bg-gradient-to-r from-primary-950 via-primary-900 to-primary-950 text-white z-40 border-t border-gold-500/20 shadow-lg">
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-gold-500/5 to-transparent"></div>
        <div className="relative flex items-center justify-center gap-6 py-2.5 px-6">
          {/* Company Info */}
          <div className="flex items-center gap-2 text-xs">
            <div className="flex items-center gap-1.5">
              <Code2 className="w-3.5 h-3.5 text-gold-400" />
              <span className="text-slate-300">Developed by</span>
            </div>
            <span className="font-bold text-gold-400 tracking-wide">Active Technology</span>
          </div>
          
          {/* Separator */}
          <div className="w-px h-4 bg-primary-700"></div>
          
          {/* Contact */}
          <div className="flex items-center gap-2 text-xs">
            <Phone className="w-3.5 h-3.5 text-gold-400" />
            <a 
              href="tel:01011206670" 
              className="font-semibold text-white hover:text-gold-400 transition-colors duration-200 tracking-wide"
              dir="ltr"
            >
              01011206670
            </a>
          </div>
          
          {/* Separator */}
          <div className="w-px h-4 bg-primary-700"></div>
          
          {/* Premium Badge */}
          <div className="flex items-center gap-1.5 text-xs">
            <Sparkles className="w-3.5 h-3.5 text-gold-400 animate-pulse" />
            <span className="text-slate-400 font-medium">Premium Solutions</span>
          </div>
        </div>
      </footer>
    </div>
  );
};


