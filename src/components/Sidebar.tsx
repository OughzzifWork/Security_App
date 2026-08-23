import React from 'react';
import { 
  LayoutDashboard, 
  Car, 
  FileText, 
  Database, 
  Users, 
  Building2, 
  LogOut, 
  Shield, 
  ShieldCheck, 
  ChevronRight, 
  UserCheck, 
  X,
  Scan,
  Printer,
  Settings
} from 'lucide-react';
import { User, SystemStats } from '../types';

interface SidebarProps {
  currentUser: User;
  activeTab: string;
  onSelectTab: (tab: string) => void;
  onLogoutOrSwitch: () => void;
  stats: SystemStats | null;
  collapsed?: boolean;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentUser,
  activeTab,
  onSelectTab,
  onLogoutOrSwitch,
  stats,
  collapsed = false,
  mobileOpen = false,
  onCloseMobile
}) => {
  const menuItems = [
    {
      id: 'dashboard',
      label: 'Tableau de bord',
      icon: LayoutDashboard,
      roles: ['SUPER_ADMIN', 'SECURITY_AGENT', 'VIEWER'],
      badge: null,
    },
    {
      id: 'whitelist',
      label: 'Whitelist des Plaques',
      icon: Car,
      roles: ['SUPER_ADMIN', 'SECURITY_AGENT', 'VIEWER'],
      badge: stats ? `${stats.activePlates}` : null,
    },
    {
      id: 'fleets',
      label: 'Flottes & Entreprises',
      icon: Building2,
      roles: ['SUPER_ADMIN', 'SECURITY_AGENT', 'VIEWER'],
      badge: null,
    },
    {
      id: 'settings',
      label: 'Paramètres',
      icon: Settings,
      roles: ['SUPER_ADMIN'],
      badge: stats?.sqlStatus === 'CONNECTED' ? 'SQL: OK' : 'Config',
    }
  ];

  const filteredMenuItems = menuItems.filter(item => 
    item.roles.includes(currentUser.role)
  );

  const handleItemClick = (id: string) => {
    onSelectTab(id);
    if (onCloseMobile) {
      onCloseMobile();
    }
  };

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {mobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-xs md:hidden animate-in fade-in duration-200"
          aria-hidden="true"
        />
      )}

      {/* Main Sidebar (Fixed on desktop, Slide-over on mobile) */}
      <aside 
        className={`bg-white/95 md:bg-white/90 backdrop-blur-md border-r border-blue-100 flex flex-col justify-between h-screen fixed md:sticky top-0 transition-all duration-300 z-50 md:z-40 select-none shadow-xl md:shadow-none ${
          // Desktop sizing
          collapsed ? 'md:w-20' : 'md:w-64'
        } ${
          // Mobile responsive slide-over drawer
          mobileOpen 
            ? 'left-0 w-72 translate-x-0' 
            : '-translate-x-full md:translate-x-0'
        }`}
      >
        {/* Top Brand Logo & Identity */}
        <div>
          <div className="p-4 sm:p-5 border-b border-blue-50 flex items-center justify-between">
            <div className="flex items-center space-x-3 overflow-hidden">
              <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-xs flex-shrink-0">
                <ShieldCheck className="w-6 h-6" />
              </div>
              {(!collapsed || mobileOpen) && (
                <div className="leading-tight">
                  <div className="flex items-center space-x-1">
                    <span className="font-extrabold text-base tracking-tight text-slate-900">
                      SecuPlate
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold text-blue-600">
                    Whitelist & Immatriculations
                  </span>
                </div>
              )}
            </div>

            {/* Mobile Close Button */}
            {onCloseMobile && (
              <button
                onClick={onCloseMobile}
                className="md:hidden p-2 text-slate-400 hover:text-slate-600 rounded-xl min-h-[44px] min-w-[44px] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>

          {/* User Mini-Profile Card */}
          {(!collapsed || mobileOpen) && (
            <div className="px-4 pt-4 pb-2">
              <div className="bg-blue-50/60 border border-blue-200/70 rounded-xl p-3 flex items-center justify-between transition group shadow-2xs">
                <div className="min-w-0 flex-1 pr-2">
                  <div className="font-bold text-xs text-slate-800 truncate" title={currentUser.fullName}>
                    {currentUser.fullName}
                  </div>
                  <div className="flex items-center space-x-1.5 mt-0.5 text-[10px] font-semibold text-slate-600">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 flex-shrink-0 animate-pulse"></span>
                    <span className="text-emerald-700 font-bold uppercase tracking-wider">
                      {currentUser.role === 'SUPER_ADMIN' ? 'ADMIN' : 'AGENT'}
                    </span>
                    <span className="text-blue-300">·</span>
                    <span className="text-blue-700 font-medium uppercase truncate">
                      POSTE SÉCURITÉ
                    </span>
                  </div>
                </div>
                <div className="text-blue-600 flex-shrink-0">
                  <Shield className="w-4 h-4" />
                </div>
              </div>
            </div>
          )}

          {/* Vertical Navigation Links */}
          <nav className="px-3 py-3 space-y-1 overflow-y-auto max-h-[calc(100vh-240px)]">
            {filteredMenuItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => handleItemClick(item.id)}
                  id={`nav-${item.id}`}
                  className={`w-full flex items-center justify-between px-3.5 py-3 md:py-2.5 rounded-xl text-xs font-semibold transition-all min-h-[44px] ${
                    isActive
                      ? 'bg-blue-50/80 text-blue-700 font-bold border border-blue-200/80 shadow-2xs'
                      : 'text-slate-600 hover:text-blue-700 hover:bg-blue-50/50'
                  }`}
                  title={item.label}
                >
                  <div className="flex items-center space-x-3 min-w-0">
                    <Icon className={`w-4 h-4 flex-shrink-0 transition-colors ${
                      isActive ? 'text-blue-600' : 'text-slate-500 group-hover:text-blue-600'
                    }`} />
                    {(!collapsed || mobileOpen) && (
                      <span className="truncate text-xs sm:text-xs font-medium">{item.label}</span>
                    )}
                  </div>

                  {(!collapsed || mobileOpen) && (
                    <div className="flex items-center space-x-1.5 flex-shrink-0">
                      {item.badge && (
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          isActive
                            ? 'bg-white text-blue-800 shadow-2xs border border-blue-100'
                            : item.badge === 'OK'
                            ? 'bg-teal-100 text-teal-800'
                            : item.badge === 'ERR'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-blue-100/70 text-blue-700'
                        }`}>
                          {item.badge}
                        </span>
                      )}
                      {isActive && (
                        <ChevronRight className="w-3.5 h-3.5 text-blue-500 opacity-80" />
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Footer Action */}
        <div className="p-3 border-t border-blue-50 pb-6 md:pb-3">
          <button
            onClick={onLogoutOrSwitch}
            id="btn-logout"
            className="w-full flex items-center space-x-3 px-3.5 py-3 md:py-2.5 rounded-xl text-xs font-semibold text-rose-600 hover:text-rose-800 hover:bg-rose-50/80 transition min-h-[44px]"
            title="Changer de profil ou déconnexion"
          >
            <LogOut className="w-4 h-4 flex-shrink-0" />
            {(!collapsed || mobileOpen) && <span>Changer de profil</span>}
          </button>
        </div>
      </aside>
    </>
  );
};
