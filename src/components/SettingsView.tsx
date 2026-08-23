import React, { useState } from 'react';
import { 
  Settings as SettingsIcon, 
  Printer, 
  Database, 
  Users, 
  FileText, 
  ShieldCheck,
  Cpu,
  Sliders,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import { ScannerSettingsView } from './ScannerSettingsView';
import { SqlConfigView } from './SqlConfigView';
import { UserManagementView } from './UserManagementView';
import { AuditLogsView } from './AuditLogsView';
import { SystemStats } from '../types';

export type SettingsSubTab = 'scanners' | 'sql' | 'users' | 'audit';

interface SettingsViewProps {
  initialSubTab?: SettingsSubTab;
  stats?: SystemStats | null;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ 
  initialSubTab = 'scanners',
  stats
}) => {
  const [activeSubTab, setActiveSubTab] = useState<SettingsSubTab>(initialSubTab);

  const tabs = [
    {
      id: 'scanners' as SettingsSubTab,
      label: 'Scanners Physiques (HP)',
      description: 'Liaison TWAIN, WIA, Réseau eSCL et Banc de Test en direct',
      icon: Printer,
      badge: 'HP',
      badgeColor: 'bg-blue-100 text-blue-800'
    },
    {
      id: 'sql' as SettingsSubTab,
      label: 'Base SQL Barrières Desktop',
      description: 'Synchronisation MSSQL, PostgreSQL, MySQL & SQLite',
      icon: Database,
      badge: stats?.sqlStatus === 'CONNECTED' ? 'Connecté' : 'Vérifier',
      badgeColor: stats?.sqlStatus === 'CONNECTED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
    },
    {
      id: 'users' as SettingsSubTab,
      label: 'Utilisateurs & Droits',
      description: 'Comptes agents de sécurité, superviseurs et super administrateurs',
      icon: Users,
      badge: 'RBAC',
      badgeColor: 'bg-indigo-100 text-indigo-800'
    },
    {
      id: 'audit' as SettingsSubTab,
      label: "Journal d'Audit & Sécurité",
      description: 'Traçabilité immuable des modifications de plaques et synchronisations',
      icon: FileText,
      badge: 'Logs',
      badgeColor: 'bg-slate-100 text-slate-800'
    }
  ];

  return (
    <div className="space-y-6 w-full animate-in fade-in duration-200">
      {/* Settings Navigation Bar */}
      <div className="bg-white border border-blue-100 rounded-3xl p-3 sm:p-4 shadow-xs">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSubTab(tab.id)}
                className={`flex flex-col sm:flex-row items-start sm:items-center justify-between p-3 sm:p-4 rounded-2xl border transition-all text-left group cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-br from-blue-600 to-indigo-700 text-white border-blue-600 shadow-md shadow-blue-500/20'
                    : 'bg-slate-50/70 hover:bg-blue-50/60 border-slate-200 text-slate-700'
                }`}
              >
                <div className="flex items-center space-x-3 min-w-0">
                  <div className={`p-2 rounded-xl flex-shrink-0 transition-colors ${
                    isActive ? 'bg-white/20 text-white' : 'bg-white text-blue-600 border border-blue-100 group-hover:border-blue-300'
                  }`}>
                    <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-extrabold truncate">
                      {tab.label}
                    </div>
                    <div className={`text-[10px] hidden sm:block truncate ${
                      isActive ? 'text-blue-100/90 font-medium' : 'text-slate-500'
                    }`}>
                      {tab.description}
                    </div>
                  </div>
                </div>

                {tab.badge && (
                  <span className={`mt-2 sm:mt-0 text-[10px] font-black px-2 py-0.5 rounded-full flex-shrink-0 ${
                    isActive ? 'bg-white text-blue-900 shadow-xs' : tab.badgeColor
                  }`}>
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Settings Sub-Tab Content */}
      <div className="transition-all duration-150">
        {activeSubTab === 'scanners' && <ScannerSettingsView />}
        {activeSubTab === 'sql' && <SqlConfigView />}
        {activeSubTab === 'users' && <UserManagementView />}
        {activeSubTab === 'audit' && <AuditLogsView />}
      </div>
    </div>
  );
};
