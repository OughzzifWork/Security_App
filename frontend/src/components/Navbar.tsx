import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  Database, 
  History, 
  FileText, 
  Settings, 
  Users, 
  Car, 
  LayoutDashboard, 
  CheckCircle2, 
  AlertTriangle, 
  Clock, 
  ChevronDown,
  LogOut,
  Sparkles
} from 'lucide-react';
import { User, UserRole, SystemStats } from '../types';

interface NavbarProps {
  currentUser: User;
  allUsers: User[];
  onSwitchUser: (userId: string) => void;
  activeTab: string;
  onSelectTab: (tab: string) => void;
  stats: SystemStats | null;
  onOpenBarrierSim: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentUser,
  allUsers,
  onSwitchUser,
  activeTab,
  onSelectTab,
  stats,
  onOpenBarrierSim
}) => {
  const [time, setTime] = useState<string>('');
  const [showUserDropdown, setShowUserDropdown] = useState(false);

  useEffect(() => {
    const update = () => {
      const now = new Date();
      setTime(now.toLocaleTimeString('en-US', { hour12: false }));
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, []);

  const getRoleBadge = (role: UserRole) => {
    switch (role) {
      case 'SUPER_ADMIN':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-purple-100 text-purple-800 border border-purple-200">
            Super Admin
          </span>
        );
      case 'SECURITY_AGENT':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
            Security Agent
          </span>
        );
      case 'VIEWER':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
            Viewer
          </span>
        );
    }
  };

  const navItems = [
    { id: 'whitelist', label: 'Plate Whitelist', icon: Car, roles: ['SUPER_ADMIN', 'SECURITY_AGENT', 'VIEWER'] },
    { id: 'dashboard', label: 'Overview', icon: LayoutDashboard, roles: ['SUPER_ADMIN', 'SECURITY_AGENT', 'VIEWER'] },
    { id: 'history', label: 'History & Trace', icon: History, roles: ['SUPER_ADMIN', 'SECURITY_AGENT', 'VIEWER'] },
    { id: 'audit', label: 'Audit Logs', icon: FileText, roles: ['SUPER_ADMIN'] },
    { id: 'sql', label: 'SQL Integration', icon: Database, roles: ['SUPER_ADMIN'] },
    { id: 'users', label: 'User Accounts', icon: Users, roles: ['SUPER_ADMIN'] },
  ];

  return (
    <header className="bg-slate-900 text-slate-100 border-b border-slate-800 sticky top-0 z-30 shadow-md">
      {/* Top Header Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Title */}
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-600 flex items-center justify-center text-white shadow-inner font-black text-xl tracking-tight">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-bold text-base tracking-tight text-white">
                  Barrier Whitelist Manager
                </span>
                <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 bg-slate-800 text-slate-400 rounded border border-slate-700">
                  v1.2 Secure
                </span>
              </div>
              <p className="text-xs text-slate-400 hidden sm:block">
                Dedicated Access Control & SQL Integration Service
              </p>
            </div>
          </div>

          {/* Center Info: Live Clock & SQL Status */}
          <div className="hidden md:flex items-center space-x-4">
            {/* Clock */}
            <div className="flex items-center space-x-1.5 px-3 py-1 bg-slate-800/80 rounded-md border border-slate-700/60 text-xs font-mono text-slate-300">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span>{time || '00:00:00'}</span>
              <span className="text-slate-500">|</span>
              <span>2026-08-23</span>
            </div>

            {/* Desktop DB Status Badge */}
            <div 
              className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-md text-xs font-medium border ${
                stats?.sqlStatus === 'CONNECTED'
                  ? 'bg-emerald-950/40 text-emerald-300 border-emerald-800/60'
                  : 'bg-rose-950/40 text-rose-300 border-rose-800/60'
              }`}
              title={stats?.sqlStatus === 'CONNECTED' ? 'Connected to MSSQL Barrier DB' : 'SQL Sync Offline'}
            >
              {stats?.sqlStatus === 'CONNECTED' ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  <Database className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Desktop DB: Connected</span>
                </>
              ) : (
                <>
                  <span className="w-2 h-2 rounded-full bg-rose-400"></span>
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                  <span>Desktop DB: Offline</span>
                </>
              )}
            </div>

            {/* Barrier Gate Camera Simulator Trigger */}
            <button
              onClick={onOpenBarrierSim}
              id="btn-open-barrier-sim"
              className="flex items-center space-x-1.5 px-3 py-1 bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/40 rounded-md text-xs font-medium transition"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>Test Barrier Gate</span>
            </button>
          </div>

          {/* Right User & Role Switcher */}
          <div className="relative">
            <button
              onClick={() => setShowUserDropdown(!showUserDropdown)}
              id="btn-user-menu"
              className="flex items-center space-x-2.5 p-1.5 sm:px-3 sm:py-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 border border-slate-700 text-left transition"
            >
              <div className="w-7 h-7 rounded-full bg-slate-700 flex items-center justify-center text-xs font-bold text-slate-200 uppercase border border-slate-600">
                {currentUser.username.substring(0, 2)}
              </div>
              <div className="hidden sm:block">
                <div className="text-xs font-semibold text-slate-200 leading-tight">
                  {currentUser.fullName}
                </div>
                <div className="text-[11px] text-slate-400 flex items-center space-x-1.5">
                  <span>@{currentUser.username}</span>
                  <span>•</span>
                  <span>{getRoleBadge(currentUser.role)}</span>
                </div>
              </div>
              <ChevronDown className="w-4 h-4 text-slate-400" />
            </button>

            {/* User Dropdown / Role Switcher for seamless testing */}
            {showUserDropdown && (
              <div className="absolute right-0 mt-2 w-72 bg-slate-800 border border-slate-700 rounded-lg shadow-xl py-2 z-50">
                <div className="px-3 py-2 border-b border-slate-700 text-xs text-slate-400">
                  <div className="font-semibold text-slate-300">Active Session: {currentUser.fullName}</div>
                  <div className="text-[11px] text-slate-400">Badge ID: {currentUser.badgeNumber}</div>
                </div>

                <div className="px-3 pt-2 pb-1 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  Switch Active Role (Testing)
                </div>

                {allUsers.map((user) => (
                  <button
                    key={user.id}
                    onClick={() => {
                      onSwitchUser(user.id);
                      setShowUserDropdown(false);
                    }}
                    className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-slate-700 transition ${
                      currentUser.id === user.id ? 'bg-slate-700/60 font-semibold text-white' : 'text-slate-300'
                    }`}
                  >
                    <div>
                      <div className="text-slate-200">{user.fullName}</div>
                      <div className="text-[10px] text-slate-400">@{user.username} ({user.badgeNumber})</div>
                    </div>
                    <div>{getRoleBadge(user.role)}</div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Navigation Tabs Bar */}
      <div className="bg-slate-950/80 border-t border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex space-x-1 sm:space-x-2 py-1.5 overflow-x-auto">
            {navItems
              .filter(item => item.roles.includes(currentUser.role))
              .map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    id={`nav-tab-${item.id}`}
                    onClick={() => onSelectTab(item.id)}
                    className={`flex items-center space-x-2 px-3 py-2 rounded-md text-xs font-medium whitespace-nowrap transition ${
                      isActive
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
          </nav>
        </div>
      </div>
    </header>
  );
};
