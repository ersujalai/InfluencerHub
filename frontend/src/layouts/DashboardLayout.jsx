import React, { useState } from 'react';
import { Link, useLocation, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import NotificationBell from '../components/NotificationBell';
import Logo from '../components/Logo';
import AIChatbox from '../components/AIChatbox';
import {
  FiHome, FiSearch, FiBriefcase, FiMessageSquare,
  FiMail, FiTrendingUp, FiCreditCard, FiSettings,
  FiLogOut, FiMenu, FiX, FiUser, FiVideo, FiSun, FiMoon
} from 'react-icons/fi';

const DashboardLayout = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(() => {
    const saved = localStorage.getItem('sidebar_collapsed');
    return saved === 'true';
  });

  const role = user?.role?.toUpperCase();

  // Define sidebar navigation items based on role
  const getNavItems = () => {
    switch (role) {
      case 'CREATOR':
        return [
          { name: 'Dashboard', path: '/creator/dashboard', icon: FiHome },
          { name: 'My Offers', path: '/creator/offers', icon: FiBriefcase },
          { name: 'Messages', path: '/creator/chat', icon: FiMessageSquare },
          { name: 'Video Meetings', path: '/creator/meetings', icon: FiVideo },
          { name: 'Wallet & Payments', path: '/creator/wallet', icon: FiCreditCard },
          { name: 'My Profile', path: '/creator/profile', icon: FiUser },
          { name: 'Security Settings', path: '/creator/settings', icon: FiSettings },
        ];
      case 'BUSINESS':
        return [
          { name: 'Dashboard', path: '/business/dashboard', icon: FiHome },
          { name: 'Find Creators', path: '/business/search', icon: FiSearch },
          { name: 'Campaigns', path: '/business/campaigns', icon: FiBriefcase },
          { name: 'Messages', path: '/business/chat', icon: FiMessageSquare },
          { name: 'Video Meetings', path: '/business/meetings', icon: FiVideo },
          { name: 'Payments', path: '/business/wallet', icon: FiCreditCard },
          { name: 'Company Profile', path: '/business/profile', icon: FiUser },
          { name: 'Security Settings', path: '/business/settings', icon: FiSettings },
        ];
      case 'ADMIN':
        return [
          { name: 'Overview', path: '/admin/dashboard', icon: FiHome },
          { name: 'Manage Users', path: '/admin/users', icon: FiUser },
          { name: 'Verification Approvals', path: '/admin/approvals', icon: FiBriefcase },
          { name: 'Platform Transactions', path: '/admin/transactions', icon: FiCreditCard },
          { name: 'Platform Settings', path: '/admin/settings', icon: FiSettings },
        ];
      default:
        return [];
    }
  };

  const navItems = getNavItems();

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 overflow-hidden relative">
      {/* Sidebar - Desktop */}
      <aside className={`hidden md:flex flex-col bg-gray-900/60 border-r border-gray-800/80 backdrop-blur-md h-screen fixed top-0 left-0 z-40 transition-all duration-300 ${isCollapsed ? 'w-20' : 'w-64'
        }`}>
        {/* Logo Section */}
        <div className={`px-4 flex items-center border-b border-gray-800/80 transition-all duration-300 ${isCollapsed ? 'py-4 gap-3 flex-col justify-center' : 'h-16 flex-row justify-between'
          }`}>
          <Link to="/" className="flex items-center transition-transform duration-300 hover:scale-105 active:scale-95">
            <Logo expanded={!isCollapsed} />
          </Link>
          <button
            onClick={() => {
              setIsCollapsed(prev => {
                const next = !prev;
                localStorage.setItem('sidebar_collapsed', String(next));
                return next;
              });
            }}
            className="p-1.5 text-gray-400 hover:text-indigo-400 hover:bg-gray-800/40 rounded-lg transition-all flex-shrink-0"
            title={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
          >
            <FiMenu className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;
            return (
              <Link
                key={item.name}
                to={item.path}
                title={isCollapsed ? item.name : ''}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group text-sm font-medium ${isCollapsed ? 'justify-center' : ''
                  } ${isActive
                    ? 'bg-gradient-to-r from-indigo-500/10 to-purple-500/10 text-indigo-400 border-l-4 border-indigo-500 shadow-[0_0_15px_-3px_rgba(99,102,241,0.2)]'
                    : 'text-gray-400 hover:bg-gray-800/40 hover:text-gray-200'
                  }`}
              >
                <Icon className={`w-5 h-5 flex-shrink-0 ${isActive ? 'text-indigo-400' : 'text-gray-400 group-hover:text-gray-200'}`} />
                {!isCollapsed && <span className="truncate transition-opacity duration-300">{item.name}</span>}
              </Link>
            );
          })}
        </nav>

        {/* User profile footer */}
        <div className="p-4 border-t border-gray-800/80 bg-gray-950/40">
          {isCollapsed ? (
            <div className="flex flex-col items-center gap-3 w-full">
              <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center font-bold text-white text-sm" title={`${user?.username} (${role?.toLowerCase()})`}>
                {user?.username?.charAt(0).toUpperCase()}
              </div>
              <button
                onClick={logout}
                className="p-2 text-gray-500 hover:text-red-400 rounded-lg hover:bg-red-500/10 transition-colors"
                title="Logout"
              >
                <FiLogOut className="w-5 h-5" />
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3 overflow-hidden">
                <div className="flex-shrink-0 w-9 h-9 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center font-bold text-white text-sm">
                  {user?.username?.charAt(0).toUpperCase()}
                </div>
                <div className="overflow-hidden">
                  <p className="text-sm font-semibold truncate text-gray-200">{user?.username}</p>
                  <p className="text-xs text-gray-500 capitalize truncate">{role?.toLowerCase()}</p>
                </div>
              </div>
              <button
                onClick={logout}
                className="p-2 text-gray-500 hover:text-red-400 rounded-lg hover:bg-red-500/10 transition-colors"
                title="Logout"
              >
                <FiLogOut className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Sidebar - Mobile drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden bg-black/60 backdrop-blur-sm">
          <div className="flex flex-col w-64 bg-gray-950 border-r border-gray-800 animate-slide-in">
            <div className="h-16 px-6 flex items-center justify-between border-b border-gray-800">
              <Logo expanded={true} />
              <button onClick={() => setSidebarOpen(false)} className="text-gray-400 hover:text-white">
                <FiX className="w-6 h-6" />
              </button>
            </div>
            <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
              {navItems.map((item) => {
                const isActive = location.pathname === item.path;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.name}
                    to={item.path}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 text-sm font-medium ${isActive
                      ? 'bg-indigo-500/10 text-indigo-400 border-l-4 border-indigo-500'
                      : 'text-gray-400 hover:bg-gray-800/40 hover:text-gray-200'
                      }`}
                  >
                    <Icon className="w-5 h-5" />
                    {item.name}
                  </Link>
                );
              })}
            </nav>
            <div className="p-4 border-t border-gray-800 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-indigo-500 flex items-center justify-center font-bold text-white text-xs">
                  {user?.username?.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="text-xs font-semibold text-gray-200">{user?.username}</p>
                  <p className="text-[10px] text-gray-500 capitalize">{role?.toLowerCase()}</p>
                </div>
              </div>
              <button onClick={logout} className="p-2 text-gray-500 hover:text-red-400">
                <FiLogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className={`flex-1 flex flex-col min-h-screen overflow-hidden transition-all duration-300 ${isCollapsed ? 'md:ml-20' : 'md:ml-64'
        }`}>
        {/* Header */}
        <header className={`fixed top-0 right-0 h-16 px-6 flex items-center justify-between bg-gray-900/40 border-b border-gray-800/80 backdrop-blur-md z-30 transition-all duration-300 ${isCollapsed ? 'left-0 md:left-20' : 'left-0 md:left-64'
          }`}>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(true)}
              className="md:hidden p-2 text-gray-400 hover:text-white hover:bg-gray-800/50 rounded-lg"
              title="Open Sidebar"
            >
              <FiMenu className="w-5 h-5" />
            </button>
            <h2 className="text-lg font-semibold text-gray-200">
              {navItems.find(item => item.path === location.pathname)?.name || 'Dashboard'}
            </h2>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={toggleTheme}
              className="p-2 text-gray-400 hover:text-indigo-400 hover:bg-gray-800/40 rounded-xl transition-all"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {theme === 'dark' ? <FiSun className="w-5 h-5" /> : <FiMoon className="w-5 h-5" />}
            </button>
            <NotificationBell />
            {/* Status indicators / Info badges */}
            <span className="hidden sm:inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 capitalize">
              {role?.toLowerCase()} Mode
            </span>
          </div>
        </header>

        {/* Content Outlet */}
        <main className="flex-1 p-6 overflow-y-auto bg-gray-950 mt-16 h-[calc(100vh-64px)]">
          <Outlet />
        </main>

        {/* Persistent AI Chatbot Assistant */}
        <AIChatbox />
      </div>
    </div>
  );
};

export default DashboardLayout;
