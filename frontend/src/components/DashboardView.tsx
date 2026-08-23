import React, { useState } from 'react';
import { 
  Building2,
  FileText, 
  TrendingUp, 
  Users, 
  Car, 
  CheckCircle2, 
  XCircle,
  AlertTriangle, 
  ArrowUpRight, 
  ShieldCheck, 
  ShieldAlert,
  Plus, 
  Activity, 
  Database,
  Clock,
  Sparkles,
  ArrowRight,
  RefreshCw,
  Search,
  Check,
  Calendar,
  Download,
  Fuel,
  Truck,
  Edit3,
  History,
  AlertCircle
} from 'lucide-react';
import { PlateAuthorization, SystemStats, AuditLog, UserRole } from '../types';

interface DashboardViewProps {
  stats: SystemStats | null;
  plates: PlateAuthorization[];
  recentAuditLogs: AuditLog[];
  userRole: UserRole;
  onAddPlateClick: () => void;
  onViewAllPlates: () => void;
  onViewHistory: (plate: PlateAuthorization) => void;
  onEditPlate?: (plate: PlateAuthorization) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  stats,
  plates,
  recentAuditLogs,
  userRole,
  onAddPlateClick,
  onViewAllPlates,
  onViewHistory,
  onEditPlate
}) => {
  const [quickFilterSearch, setQuickFilterSearch] = useState('');

  const totalPlates = plates.length;
  const activePlatesCount = plates.filter(p => p.status === 'ACTIVE').length;
  const inactivePlatesCount = plates.filter(p => p.status === 'INACTIVE').length;
  const expiredPlatesCount = plates.filter(p => p.status === 'EXPIRED').length;

  const todayStr = new Date().toISOString().split('T')[0];

  // Calculate expiring soon plates (within next 30 days)
  const expiringSoonPlates = plates.filter(p => {
    if (!p.validUntil) return false;
    const diffDays = Math.round((new Date(p.validUntil).getTime() - new Date().getTime()) / 86400000);
    return diffDays >= 0 && diffDays <= 30;
  });

  // Calculate companies/fleets breakdown
  const companyCounts: { [key: string]: number } = {};
  plates.forEach(p => {
    const comp = p.company && p.company.trim() ? p.company.trim() : 'Particuliers & Visiteurs';
    companyCounts[comp] = (companyCounts[comp] || 0) + 1;
  });

  const sortedCompanies = Object.entries(companyCounts)
    .sort((a, b) => b[1] - a[1]);

  const activePercent = totalPlates > 0 ? Math.round((activePlatesCount / totalPlates) * 100) : 100;

  // Filtered plates for quick search
  const filteredPlates = quickFilterSearch.trim()
    ? plates.filter(p => 
        p.licensePlate.toLowerCase().includes(quickFilterSearch.toLowerCase()) ||
        p.owner.toLowerCase().includes(quickFilterSearch.toLowerCase()) ||
        (p.company && p.company.toLowerCase().includes(quickFilterSearch.toLowerCase()))
      )
    : plates;

  // Export Whitelist as CSV
  const handleExportCSV = () => {
    const headers = ['Plaque', 'Propriétaire', 'Entreprise', 'Statut', 'Valide Du', 'Valide Au', 'Notes'];
    const rows = plates.map(p => [
      `"${p.licensePlate}"`,
      `"${p.owner}"`,
      `"${p.company || ''}"`,
      `"${p.status}"`,
      `"${p.validFrom || ''}"`,
      `"${p.validUntil || 'Permanent'}"`,
      `"${(p.notes || '').replace(/"/g, '""')}"`
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `whitelist_vehicules_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 pb-12 w-full">
      {/* 1. Top 4 Metric KPI Cards with full-width responsive columns */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 w-full">
        {/* Card 1: TOTAL VÉHICULES ENREGISTRÉS */}
        <div className="bg-gradient-to-br from-blue-50/90 via-white to-sky-50/50 border border-blue-200/80 rounded-2xl p-5 shadow-xs flex items-center justify-between hover:shadow-md hover:border-blue-300 transition">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-blue-600">
              VÉHICULES ENREGISTRÉS
            </div>
            <div className="text-3xl font-black text-blue-950 mt-1">
              {totalPlates}
            </div>
            <div className="text-[11px] text-blue-600/80 font-semibold mt-0.5">
              Base whitelist & synchronisation SQL
            </div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white shadow-xs flex items-center justify-center flex-shrink-0">
            <Car className="w-6 h-6" />
          </div>
        </div>

        {/* Card 2: AUTORISATIONS ACTIVES */}
        <div className="bg-gradient-to-br from-emerald-50/90 via-white to-teal-50/50 border border-emerald-200/80 rounded-2xl p-5 shadow-xs flex items-center justify-between hover:shadow-md hover:border-emerald-300 transition">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
              AUTORISATIONS ACTIVES
            </div>
            <div className="text-3xl font-black text-emerald-600 mt-1">
              {activePlatesCount}
            </div>
            <div className="text-[11px] text-emerald-700 font-bold mt-0.5 flex items-center space-x-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>{activePercent}% du parc autorisé</span>
            </div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-500 text-white shadow-xs flex items-center justify-center flex-shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
        </div>

        {/* Card 3: EXPIRANT BIENTÔT OU EXPOSÉS */}
        <div className="bg-gradient-to-br from-amber-50/90 via-white to-orange-50/50 border border-amber-200/80 rounded-2xl p-5 shadow-xs flex items-center justify-between hover:shadow-md hover:border-amber-300 transition">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
              À RENOUVELER / EXPIRÉS
            </div>
            <div className="text-3xl font-black text-amber-900 mt-1">
              {expiringSoonPlates.length + expiredPlatesCount}
            </div>
            <div className="text-[11px] text-amber-700 font-semibold mt-0.5">
              {expiringSoonPlates.length} sous 30 jours · {expiredPlatesCount} expirés
            </div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-amber-500 text-white shadow-xs flex items-center justify-center flex-shrink-0">
            <Calendar className="w-6 h-6" />
          </div>
        </div>

        {/* Card 4: FLOTTES & ENTREPRISES */}
        <div className="bg-gradient-to-br from-purple-50/90 via-white to-indigo-50/50 border border-purple-200/80 rounded-2xl p-5 shadow-xs flex items-center justify-between hover:shadow-md hover:border-purple-300 transition">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-purple-700">
              FLOTTES & ENTREPRISES
            </div>
            <div className="text-3xl font-black text-purple-950 mt-1">
              {Object.keys(companyCounts).length}
            </div>
            <div className="text-[11px] text-purple-600/80 font-semibold mt-0.5">
              Groupes et services répertoriés
            </div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-purple-500 text-white shadow-xs flex items-center justify-center flex-shrink-0">
            <Building2 className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* 2. Action & Hub Banner (Full-Width) */}
      <div className="bg-gradient-to-r from-blue-50/90 via-indigo-50/60 to-purple-50/40 border border-blue-200/80 p-5 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-2xs w-full">
        <div className="flex items-center space-x-3.5">
          <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center flex-shrink-0 shadow-xs">
            <Car className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 tracking-tight">
              Centre de Gestion de la Whitelist & Enregistrement des Véhicules
            </h2>
            <p className="text-xs text-slate-600 font-medium">
              Ajoutez des plaques d'immatriculation ou exportez la liste des autorisations.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleExportCSV}
            className="px-3.5 py-2 bg-white hover:bg-blue-50 text-blue-700 border border-blue-200 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 shadow-2xs cursor-pointer"
            title="Télécharger la liste complète au format CSV"
          >
            <Download className="w-3.5 h-3.5 text-blue-600" />
            <span>Exporter CSV</span>
          </button>

          <button
            onClick={onAddPlateClick}
            id="btn-dashboard-add-plate"
            className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition flex items-center space-x-1.5 shadow-xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nouvelle Plaque</span>
          </button>
        </div>
      </div>

      {/* 3. EXPIRING SOON & RENEWAL WATCHLIST (Alert Panel Full Width) */}
      {expiringSoonPlates.length > 0 && (
        <div className="bg-amber-50/40 border border-amber-200/80 rounded-2xl p-5 shadow-xs space-y-4 w-full">
          <div className="flex items-center justify-between pb-2 border-b border-amber-200/60">
            <div className="flex items-center space-x-2 text-amber-900 font-bold text-sm">
              <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <span>Véhicules dont la Validité Expire Prochainement (Sous 30 Jours)</span>
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-300">
              {expiringSoonPlates.length} à renouveler
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {expiringSoonPlates.map((p) => {
              const diffDays = Math.round((new Date(p.validUntil!).getTime() - new Date().getTime()) / 86400000);
              return (
                <div key={p.id} className="bg-white border border-amber-200 rounded-xl p-3 shadow-2xs flex items-center justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <span className="font-mono font-black text-xs bg-amber-50 text-amber-950 px-2 py-0.5 rounded border border-amber-300">
                        {p.licensePlate}
                      </span>
                      <span className="text-xs font-bold text-slate-800 truncate max-w-[130px]">
                        {p.owner}
                      </span>
                    </div>
                    <div className="text-[10px] text-amber-700 font-semibold flex items-center space-x-1">
                      <Calendar className="w-3 h-3" />
                      <span>Expire le {p.validUntil} ({diffDays === 0 ? "Aujourd'hui" : `dans ${diffDays}j`})</span>
                    </div>
                  </div>

                  {onEditPlate && (
                    <button
                      onClick={() => onEditPlate(p)}
                      className="px-2.5 py-1 text-[11px] font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg border border-indigo-200 transition"
                      title="Prolonger la validité"
                    >
                      Renouveler
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 5. 2-Column Grid: Flottes & Typologie des Véhicules */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 w-full">
        {/* Left Card: Par Entreprises & Flottes */}
        <div className="bg-white border border-blue-100 rounded-2xl p-6 shadow-xs space-y-6">
          <div className="flex items-center justify-between pb-2 border-b border-blue-50">
            <div className="flex items-center space-x-2 text-slate-800 font-bold text-sm">
              <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Building2 className="w-4 h-4" />
              </div>
              <span>Répartition par Flottes & Entreprises</span>
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              {Object.keys(companyCounts).length} Flottes
            </span>
          </div>

          <div className="space-y-4 max-h-[320px] overflow-y-auto pr-1">
            {sortedCompanies.slice(0, 6).map(([compName, count]) => {
              const pct = totalPlates > 0 ? Math.round((count / totalPlates) * 100) : 0;
              return (
                <div key={compName} className="space-y-1.5 p-2 rounded-xl hover:bg-blue-50/30 transition">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-900 uppercase tracking-tight">{compName}</span>
                    <span className="font-bold text-blue-700">{count} véhicule{count > 1 ? 's' : ''} ({pct}%)</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div 
                      className="bg-gradient-to-r from-emerald-400 to-teal-500 h-2 rounded-full transition-all duration-500" 
                      style={{ width: `${pct}%` }} 
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Card: Statut & Catégories d'Accès */}
        <div className="bg-white border border-blue-100 rounded-2xl p-6 shadow-xs space-y-6">
          <div className="flex items-center justify-between pb-2 border-b border-blue-50">
            <div className="flex items-center space-x-2 text-slate-800 font-bold text-sm">
              <div className="w-7 h-7 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <span>Statut des Autorisations Whitelist</span>
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200">
              {totalPlates} Total
            </span>
          </div>

          <div className="space-y-4">
            {/* Category 1: Accès Permanent Actif */}
            <div className="space-y-1.5 p-2.5 rounded-xl hover:bg-blue-50/30 transition">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center space-x-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 flex-shrink-0"></span>
                  <span className="font-bold text-slate-900">Autorisations Actives (Valides)</span>
                </div>
                <div className="text-right">
                  <span className="font-bold text-emerald-700">{activePlatesCount}</span>
                  <span className="text-[10px] text-slate-500 ml-1.5 font-bold">{activePercent}%</span>
                </div>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                <div 
                  className="bg-gradient-to-r from-emerald-500 to-teal-500 h-2 rounded-full transition-all duration-500" 
                  style={{ width: `${activePercent}%` }} 
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium">
                <span>Statut : <strong className="text-emerald-600 font-bold">Autorisé</strong></span>
                <span>Synchronisation SQL : <strong className="text-blue-700 font-semibold">Active</strong></span>
              </div>
            </div>

            {/* Category 2: Accès Suspendus */}
            <div className="space-y-1.5 p-2.5 rounded-xl hover:bg-blue-50/30 transition">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center space-x-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500 flex-shrink-0"></span>
                  <span className="font-bold text-slate-900">Suspendus Temporairement (Inactifs)</span>
                </div>
                <div className="text-right">
                  <span className="font-bold text-amber-700">{inactivePlatesCount}</span>
                  <span className="text-[10px] text-slate-500 ml-1.5 font-bold">
                    {totalPlates > 0 ? Math.round((inactivePlatesCount / totalPlates) * 100) : 0}%
                  </span>
                </div>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                <div 
                  className="bg-gradient-to-r from-amber-400 to-orange-500 h-2 rounded-full transition-all duration-500" 
                  style={{ width: `${totalPlates > 0 ? (inactivePlatesCount / totalPlates) * 100 : 0}%` }} 
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium">
                <span>Statut : <strong className="text-amber-700 font-semibold">Désactivé</strong></span>
                <span>Modifiable par : <strong className="text-slate-700 font-semibold">Agents & Super Admin</strong></span>
              </div>
            </div>

            {/* Category 3: Autorisations Expirées */}
            <div className="space-y-1.5 p-2.5 rounded-xl hover:bg-blue-50/30 transition">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center space-x-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500 flex-shrink-0"></span>
                  <span className="font-bold text-slate-900">Autorisations Expirées</span>
                </div>
                <div className="text-right">
                  <span className="font-bold text-rose-700">{expiredPlatesCount}</span>
                  <span className="text-[10px] text-slate-500 ml-1.5 font-bold">
                    {totalPlates > 0 ? Math.round((expiredPlatesCount / totalPlates) * 100) : 0}%
                  </span>
                </div>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                <div 
                  className="bg-gradient-to-r from-rose-400 to-red-500 h-2 rounded-full transition-all duration-500" 
                  style={{ width: `${totalPlates > 0 ? (expiredPlatesCount / totalPlates) * 100 : 0}%` }} 
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium">
                <span>Statut : <strong className="text-rose-600 font-bold">Non Valide</strong></span>
                <span>Action : <strong className="text-indigo-600 font-semibold">Renouveler la date</strong></span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 6. Bottom 2-Column Grid: Dernières Inscriptions & Traçabilité SQL */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 w-full">
        {/* Bottom Left Card: Dernières Plaques Enregistrées */}
        <div className="bg-white border border-blue-100 rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-blue-50">
            <div className="flex items-center space-x-2 text-slate-800 font-bold text-sm">
              <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                <Car className="w-4 h-4" />
              </div>
              <span>Dernières Autorisations Enregistrées</span>
            </div>
            <button
              onClick={onViewAllPlates}
              className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center space-x-1"
            >
              <span>Voir tout ({plates.length})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-blue-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={quickFilterSearch}
              onChange={(e) => setQuickFilterSearch(e.target.value)}
              placeholder="Recherche rapide de plaque sur le tableau de bord..."
              className="w-full bg-blue-50/20 border border-blue-200 text-slate-900 rounded-xl pl-9 pr-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="divide-y divide-blue-50/60">
            {filteredPlates.slice(0, 6).map((p) => (
              <div key={p.id} className="py-2.5 flex items-center justify-between hover:bg-blue-50/30 transition px-2 rounded-xl">
                <div className="flex items-center space-x-3">
                  <span className="font-mono font-black text-xs bg-white text-blue-950 px-2.5 py-1 rounded-lg border-2 border-blue-400 shadow-2xs">
                    {p.licensePlate}
                  </span>
                  <div>
                    <div className="font-bold text-slate-800 text-xs">{p.owner}</div>
                    <div className="text-[11px] text-slate-500">{p.company || 'Particulier'}</div>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                    p.status === 'ACTIVE'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                  }`}>
                    {p.status}
                  </span>
                  <button
                    onClick={() => onViewHistory(p)}
                    title="Voir l'historique"
                    className="p-1.5 text-blue-500 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition"
                  >
                    <History className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Right Card: Traçabilité & Journal d'Audit */}
        <div className="bg-white border border-blue-100 rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-blue-50">
            <div className="flex items-center space-x-2 text-slate-800 font-bold text-sm">
              <div className="w-7 h-7 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
                <Activity className="w-4 h-4" />
              </div>
              <span>Traçabilité & Journal des Actions SQL</span>
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200">
              Audit Actif
            </span>
          </div>

          <div className="divide-y divide-purple-50/60">
            {recentAuditLogs.slice(0, 6).map((log) => (
              <div key={log.id} className="py-2.5 flex items-center justify-between text-xs hover:bg-purple-50/30 px-2 rounded-xl transition">
                <div className="space-y-0.5 max-w-[70%]">
                  <div className="font-bold text-slate-900 flex items-center space-x-2 truncate">
                    <span className="truncate">{log.details || log.action}</span>
                    {log.licensePlate && (
                      <span className="font-mono text-[10px] bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded text-blue-900 font-bold flex-shrink-0">
                        {log.licensePlate}
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-slate-500 flex items-center space-x-2 font-medium">
                    <span>Par <strong className="text-indigo-600">@{log.user}</strong></span>
                    <span>·</span>
                    <span>{new Date(log.timestamp).toLocaleTimeString('fr-FR')}</span>
                  </div>
                </div>

                <div className="flex items-center space-x-1.5 flex-shrink-0">
                  <span className="font-mono text-[10px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    {log.result}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
