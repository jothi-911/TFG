import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from '@/components/dashboard/Sidebar';
import { Menu } from 'lucide-react';
import logoImg from '@/assets/images/logo.png';

export function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex flex-col md:flex-row relative overflow-hidden">
      {/* Mobile Top Navigation */}
      <div className="md:hidden h-16 bg-[#1D1F4C] flex items-center justify-between px-4 sticky top-0 z-20 shadow-md w-full">
        <img src={logoImg} alt="TFG Logo" className="h-7 w-auto object-contain" />
        <button 
          onClick={() => setSidebarOpen(true)}
          className="text-white p-2 rounded-lg hover:bg-white/10 transition-colors"
        >
          <Menu className="w-6 h-6" />
        </button>
      </div>

      {/* Sidebar with mobile overlay */}
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Main Content Area */}
      <main className="flex-1 w-full md:ml-[260px] min-h-[calc(100vh-4rem)] md:min-h-screen overflow-x-hidden">
        <Outlet />
      </main>
    </div>
  );
}
