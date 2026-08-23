import React, { useState } from 'react';
import { 
  PanelLeft, 
  PanelLeftClose, 
  Menu,
  Plus, 
  Database, 
  ChevronDown, 
  ShieldCheck, 
  Car,
  Bell,
  CheckCircle2, 
  AlertTriangle,
  Scan,
  Edit3,
  LogOut,
  KeyRound
} from 'lucide-react';
import { User, SystemStats } from '../types';
import { ChangePasswordModal } from './ChangePasswordModal';

interface TopHeaderProps {
  title: string;
  currentUser: User;
  onLogout: () => void;
  onToggleSidebar: () => void;
  onOpenMobileMenu?: () => void;
  sidebarCollapsed: boolean;
  onQuickAdd: (mode?: 'manual' | 'scan') => void;
  stats: SystemStats | null;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  title,
  currentUser,
  onLogout,
  onToggleSidebar,
  onOpenMobileMenu,
  sidebarCollapsed,
  onQuickAdd,
  stats
}) => {
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [quickAddDropdownOpen, setQuickAddDropdownOpen] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .substring(0, 2)
      .toUpperCase();
  };

  return (
    <header className="h-16 bg-white/90 backdrop-blur-md border-b border-blue-100 px-3 sm:px-6 flex items-center justify-between sticky top-0 z-30 select-none shadow-2xs">
      {/* Left: Hamburger / Sidebar Toggle & Title */}
      <div className="flex items-center space-x-2 sm:space-x-3 min-w-0">
        {/* Mobile Hamburger Button */}
        <button
          onClick={onOpenMobileMenu || onToggleSidebar}
          id="btn-mobile-hamburger"
          className="md:hidden p-2 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-xl transition min-h-[44px] min-w-[44px] flex items-center justify-center"
          aria-label="Ouvrir le menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Desktop Sidebar Collapse Button */}
        <button
          onClick={onToggleSidebar}
          id="btn-toggle-sidebar"
          className="hidden md:flex p-1.5 text-blue-500 hover:text-blue-700 hover:bg-blue-50 rounded-xl transition"
          title="Afficher/masquer le menu"
        >
          {sidebarCollapsed ? (
            <PanelLeft className="w-5 h-5" />
          ) : (
            <PanelLeftClose className="w-5 h-5" />
          )}
        </button>

        <h1 className="text-sm sm:text-base md:text-lg font-bold text-slate-900 tracking-tight truncate">
          {title}
        </h1>
      </div>

      {/* Right: Actions & User Avatar */}
      <div className="flex items-center space-x-2 sm:space-x-3 flex-shrink-0">
        {/* SQL Status Chip (Desktop) */}
        <div 
          className={`hidden lg:flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-bold border shadow-2xs ${
            stats?.sqlStatus === 'CONNECTED'
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-rose-50 text-rose-700 border-rose-200'
          }`}
          title="État de la synchronisation SQL"
        >
          <span className={`w-2 h-2 rounded-full ${stats?.sqlStatus === 'CONNECTED' ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
          <span>{stats?.sqlStatus === 'CONNECTED' ? 'SQL Connecté' : 'SQL Déconnecté'}</span>
        </div>

        {/* Quick Add with Dropdown / Action */}
        <div className="relative">
          <button
            onClick={() => onQuickAdd('manual')}
            id="btn-header-add"
            className="flex items-center space-x-1.5 px-3 py-2 sm:px-3.5 sm:py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl text-xs font-bold transition shadow-xs min-h-[40px]"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Ajouter Plaque</span>
            <span className="sm:hidden">Ajouter</span>
          </button>
        </div>

        {/* User Profile Avatar with dropdown */}
        <div className="relative">
          <button
            onClick={() => setUserDropdownOpen(!userDropdownOpen)}
            id="btn-user-profile-header"
            className="flex items-center space-x-2 p-1 rounded-xl hover:bg-blue-50/60 transition cursor-pointer text-left min-h-[44px]"
          >
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-bold flex items-center justify-center text-xs shadow-xs flex-shrink-0">
              {getInitials(currentUser.fullName)}
            </div>
            <div className="hidden sm:block leading-tight pr-1">
              <div className="text-xs font-bold text-slate-800">
                {currentUser.fullName}
              </div>
              <div className="text-[10px] font-bold text-blue-600 uppercase tracking-wider">
                {currentUser.role === 'SUPER_ADMIN' ? 'ADMIN' : 'AGENT SÉCURITÉ'}
              </div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-blue-400 hidden sm:block" />
          </button>

          {/* User Profile Dropdown */}
          {userDropdownOpen && (
            <div className="absolute right-0 mt-2 w-64 bg-white border border-blue-100 rounded-2xl shadow-xl py-2 z-50 animate-in fade-in zoom-in-95 duration-150">
              <div className="px-4 py-3 border-b border-blue-50 bg-blue-50/40">
                <div className="text-[11px] font-bold uppercase tracking-wider text-blue-600">
                  Session Active
                </div>
                <div className="text-xs font-bold text-slate-800 mt-0.5">
                  {currentUser.fullName}
                </div>
                <div className="text-[10px] font-semibold text-slate-500 mt-0.5">
                  @{currentUser.username} · {currentUser.badgeNumber || 'N/A'}
                </div>
              </div>

              <div className="p-2">
                <button
                  onClick={() => {
                    setUserDropdownOpen(false);
                    setPasswordModalOpen(true);
                  }}
                  className="w-full text-left px-3 py-2.5 text-xs flex items-center space-x-2.5 rounded-xl text-slate-700 hover:bg-blue-50 transition min-h-[44px] font-bold"
                >
                  <KeyRound className="w-4 h-4 text-blue-600" />
                  <span>Changer le mot de passe</span>
                </button>
                <button
                  onClick={() => {
                    setUserDropdownOpen(false);
                    onLogout();
                  }}
                  className="w-full text-left px-3 py-2.5 text-xs flex items-center space-x-2.5 rounded-xl text-rose-600 hover:bg-rose-50 transition min-h-[44px] font-bold"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Se Déconnecter</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Change Password Modal */}
      <ChangePasswordModal
        isOpen={passwordModalOpen}
        onClose={() => setPasswordModalOpen(false)}
      />
    </header>
  );
};
