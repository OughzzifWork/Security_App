import React, { useState } from 'react';
import { 
  Search, 
  Plus, 
  Filter, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  Clock, 
  History, 
  Edit3, 
  Power, 
  Trash2, 
  Camera, 
  ShieldCheck, 
  RefreshCw, 
  Building, 
  Calendar, 
  AlertCircle, 
  Car,
  FileCheck,
  User,
  Scan,
  Download,
  ChevronDown,
  ChevronUp,
  Sparkles
} from 'lucide-react';
import { PlateAuthorization, PlateStatus, UserRole, PlateFormData } from '../types';
import { CarteGriseScannerSection } from './CarteGriseScannerSection';

interface WhitelistViewProps {
  plates: PlateAuthorization[];
  userRole: UserRole;
  currentUsername: string;
  onAddPlateClick: (mode?: 'manual' | 'scan') => void;
  onEditPlateClick: (plate: PlateAuthorization) => void;
  onViewHistoryClick: (plate: PlateAuthorization) => void;
  onToggleStatus: (plateId: string, newStatus: 'ACTIVE' | 'INACTIVE', reason?: string) => Promise<void>;
  onDeletePlate: (plateId: string, reason: string) => Promise<void>;
  onSaveCarteGrisePlate?: (carteGriseData: {
    licensePlate: string;
    owner: string;
    company: string;
    description: string;
    validUntil?: string;
  }) => Promise<void>;
  onRefresh: () => void;
  loading: boolean;
}

export const WhitelistView: React.FC<WhitelistViewProps> = ({
  plates,
  userRole,
  currentUsername,
  onAddPlateClick,
  onEditPlateClick,
  onViewHistoryClick,
  onToggleStatus,
  onDeletePlate,
  onSaveCarteGrisePlate,
  onRefresh,
  loading
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [showInlineScanner, setShowInlineScanner] = useState(false);
  
  // Status toggle confirmation state
  const [confirmTogglePlate, setConfirmTogglePlate] = useState<{
    plate: PlateAuthorization;
    targetStatus: 'ACTIVE' | 'INACTIVE';
  } | null>(null);
  const [toggleReason, setToggleReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  // Delete modal state (Super Admin only)
  const [confirmDeletePlate, setConfirmDeletePlate] = useState<PlateAuthorization | null>(null);
  const [deleteReason, setDeleteReason] = useState('');

  // Filtering
  const filteredPlates = plates.filter(plate => {
    if (searchTerm.trim()) {
      const q = searchTerm.trim().toUpperCase();
      const match = 
        plate.licensePlate.toUpperCase().includes(q) ||
        plate.owner.toUpperCase().includes(q) ||
        (plate.company && plate.company.toUpperCase().includes(q)) ||
        (plate.notes && plate.notes.toUpperCase().includes(q));
      if (!match) return false;
    }

    if (statusFilter !== 'ALL') {
      if (plate.status !== statusFilter) return false;
    }

    return true;
  });

  const getStatusBadge = (status: PlateStatus) => {
    switch (status) {
      case 'ACTIVE':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-2xs">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1.5 animate-pulse"></span>
            ACTIVE
          </span>
        );
      case 'INACTIVE':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 shadow-2xs">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mr-1.5"></span>
            INACTIVE
          </span>
        );
      case 'EXPIRED':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 shadow-2xs">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 mr-1.5"></span>
            EXPIRED
          </span>
        );
    }
  };

  const getValidityDisplay = (plate: PlateAuthorization) => {
    if (!plate.validUntil) {
      return (
        <span className="text-emerald-700 text-xs font-semibold flex items-center space-x-1">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          <span>Permanent</span>
        </span>
      );
    }

    const todayStr = new Date().toISOString().split('T')[0];
    const isExpired = plate.validUntil < todayStr;
    const diffDays = Math.round((new Date(plate.validUntil).getTime() - new Date().getTime()) / 86400000);

    return (
      <div className="text-xs">
        <div className="text-slate-800 font-mono font-medium flex items-center space-x-1">
          <Calendar className="w-3 h-3 text-slate-400" />
          <span>{plate.validUntil}</span>
        </div>
        <div className={`text-[11px] mt-0.5 font-medium ${
          isExpired ? 'text-rose-600' : diffDays <= 7 ? 'text-amber-600' : 'text-slate-400'
        }`}>
          {isExpired ? `Expiré il y a ${Math.abs(diffDays)}j` : diffDays === 0 ? "Expire aujourd'hui" : `${diffDays} jours restants`}
        </div>
      </div>
    );
  };

  const handleExecuteToggleStatus = async () => {
    if (!confirmTogglePlate) return;
    setActionLoading(true);
    try {
      await onToggleStatus(confirmTogglePlate.plate.id, confirmTogglePlate.targetStatus, toggleReason);
      setConfirmTogglePlate(null);
      setToggleReason('');
    } finally {
      setActionLoading(false);
    }
  };

  const handleExecuteDelete = async () => {
    if (!confirmDeletePlate || !deleteReason.trim()) return;
    setActionLoading(true);
    try {
      await onDeletePlate(confirmDeletePlate.id, deleteReason.trim());
      setConfirmDeletePlate(null);
      setDeleteReason('');
    } finally {
      setActionLoading(false);
    }
  };

  const handleExportCSV = () => {
    const headers = ['Plaque', 'Proprietaire', 'Entreprise', 'Statut', 'Date_Validite', 'Notes', 'Modifie_Par', 'Date_Maj'];
    const rows = plates.map(p => [
      p.licensePlate,
      `"${(p.owner || '').replace(/"/g, '""')}"`,
      `"${(p.company || '').replace(/"/g, '""')}"`,
      p.status,
      p.validUntil || 'Permanent',
      `"${(p.notes || '').replace(/"/g, '""')}"`,
      p.updatedBy,
      p.updatedAt
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `whitelist_plaques_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const counts = {
    all: plates.length,
    active: plates.filter(p => p.status === 'ACTIVE').length,
    inactive: plates.filter(p => p.status === 'INACTIVE').length,
    expired: plates.filter(p => p.status === 'EXPIRED').length,
  };

  const canModify = userRole === 'SUPER_ADMIN' || userRole === 'SECURITY_AGENT';

  return (
    <div className="space-y-5 pb-16">
      {/* Top Banner / Actions Bar */}
      <div className="bg-gradient-to-r from-blue-50/90 via-indigo-50/60 to-purple-50/40 border border-blue-100 p-4 sm:p-6 rounded-2xl sm:rounded-3xl shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight flex items-center space-x-2">
            <span>Plaques d'Immatriculation & Whitelist</span>
            <span className="text-xs font-bold text-blue-700 bg-blue-100/80 px-2.5 py-0.5 rounded-full border border-blue-200">
              {filteredPlates.length} / {plates.length}
            </span>
          </h1>
          <p className="text-xs text-slate-600 mt-1 font-medium">
            Gestion des autorisations d'accès aux véhicules synchronisées avec la base de données SQL.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onRefresh}
            disabled={loading}
            title="Actualiser la liste"
            className="min-h-[44px] min-w-[44px] p-2.5 bg-white hover:bg-blue-50 text-blue-700 rounded-xl border border-blue-200 shadow-2xs transition flex items-center justify-center"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-blue-600' : ''}`} />
          </button>

          <button
            onClick={handleExportCSV}
            title="Exporter la liste en CSV"
            className="min-h-[44px] px-3 py-2 bg-white hover:bg-blue-50 text-slate-700 font-bold text-xs rounded-xl border border-blue-200 shadow-2xs transition flex items-center space-x-1.5"
          >
            <Download className="w-4 h-4 text-blue-600" />
            <span className="hidden sm:inline">Exporter CSV</span>
          </button>
        </div>
      </div>

      {/* Input Method Selector Card (Saisie Manuelle vs. Scanner Carte Grise) */}
      {canModify && (
        <div className="bg-white border border-blue-200/90 rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-blue-50">
            <div>
              <div className="flex items-center space-x-2">
                <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse"></span>
                <h2 className="text-xs sm:text-sm font-bold text-slate-900 uppercase tracking-wide">
                  Ajout Rapide de Véhicule : Choisissez votre méthode
                </h2>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Renseignez manuellement les champs ou numérisez instantanément la carte grise avec l'OCR.
              </p>
            </div>

            {/* Quick Toggle for Inline Scanner */}
            <button
              type="button"
              onClick={() => setShowInlineScanner(!showInlineScanner)}
              className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center space-x-1 self-start sm:self-auto py-1"
            >
              <span>{showInlineScanner ? 'Masquer le scanner intégré' : 'Afficher le scanner intégré'}</span>
              {showInlineScanner ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>

          {/* 2 Big Touch Action Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3">
            {/* Option 1: Saisie Manuelle */}
            <button
              type="button"
              onClick={() => onAddPlateClick('manual')}
              id="btn-whitelist-add-manual"
              className="p-4 rounded-2xl bg-gradient-to-br from-blue-50/70 via-white to-blue-50/30 hover:bg-blue-100/50 border border-blue-200 hover:border-blue-400 text-left transition shadow-2xs group min-h-[64px] flex items-center justify-between"
            >
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs flex-shrink-0 group-hover:scale-105 transition-transform">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900 group-hover:text-blue-900">
                    ✍️ Saisie Manuelle
                  </div>
                  <div className="text-[11px] text-slate-500 font-medium">
                    Saisir plaque, nom, société et validité
                  </div>
                </div>
              </div>
              <Plus className="w-4 h-4 text-blue-600 flex-shrink-0" />
            </button>

            {/* Option 2: Scanner Physique HP & Carte Grise */}
            <button
              type="button"
              onClick={() => {
                setShowInlineScanner(true);
                // Also can open modal in scan mode directly:
                onAddPlateClick('scan');
              }}
              id="btn-whitelist-add-scan"
              className="p-4 rounded-2xl bg-gradient-to-br from-indigo-50/80 via-white to-purple-50/40 hover:bg-indigo-100/50 border border-indigo-200 hover:border-indigo-400 text-left transition shadow-2xs group min-h-[64px] flex items-center justify-between"
            >
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 text-white flex items-center justify-center shadow-xs flex-shrink-0 group-hover:scale-105 transition-transform">
                  <Scan className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900 group-hover:text-indigo-900 flex items-center space-x-1.5">
                    <span>🖨️ Scanner Physique HP / OCR</span>
                    <span className="text-[10px] bg-blue-100 text-blue-700 font-mono px-1.5 py-0.2 rounded font-bold">Ctrl+V</span>
                  </div>
                  <div className="text-[11px] text-slate-500 font-medium">
                    Numérisation directe HP (WIA/TWAIN) ou collage presse-papier
                  </div>
                </div>
              </div>
              <Sparkles className="w-4 h-4 text-indigo-600 flex-shrink-0" />
            </button>
          </div>

          {/* Inline Collapsible Scanner */}
          {showInlineScanner && onSaveCarteGrisePlate && (
            <div className="mt-4 pt-4 border-t border-blue-100 animate-in fade-in duration-200">
              <CarteGriseScannerSection
                onSaveToWhitelist={onSaveCarteGrisePlate}
                onEditInForm={(data) => {
                  onAddPlateClick('manual');
                }}
              />
            </div>
          )}
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="bg-white border border-blue-100 p-4 rounded-2xl shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative flex-1 md:max-w-md">
          <Search className="w-4 h-4 text-blue-400 absolute left-3.5 top-3.5" />
          <input
            type="text"
            id="search-plates-input"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Rechercher plaque, titulaire, société..."
            className="w-full bg-blue-50/30 border border-blue-200/80 text-slate-900 placeholder-slate-400 rounded-xl pl-10 pr-4 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition min-h-[44px]"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-3 top-3 text-xs text-blue-500 hover:text-blue-700 font-bold"
            >
              Effacer
            </button>
          )}
        </div>

        {/* Status Filter Chips (Scrollable on mobile) */}
        <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
          <button
            onClick={() => setStatusFilter('ALL')}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex-shrink-0 ${
              statusFilter === 'ALL'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-blue-700 hover:bg-blue-50'
            }`}
          >
            Toutes <span className="ml-1 text-[11px] opacity-80">({counts.all})</span>
          </button>
          <button
            onClick={() => setStatusFilter('ACTIVE')}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex-shrink-0 ${
              statusFilter === 'ACTIVE'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-emerald-700 hover:bg-emerald-50'
            }`}
          >
            Actives <span className="ml-1 text-[11px] opacity-80">({counts.active})</span>
          </button>
          <button
            onClick={() => setStatusFilter('INACTIVE')}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex-shrink-0 ${
              statusFilter === 'INACTIVE'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'text-amber-700 hover:bg-amber-50'
            }`}
          >
            Inactives <span className="ml-1 text-[11px] opacity-80">({counts.inactive})</span>
          </button>
          <button
            onClick={() => setStatusFilter('EXPIRED')}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex-shrink-0 ${
              statusFilter === 'EXPIRED'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'text-rose-700 hover:bg-rose-50'
            }`}
          >
            Expirées <span className="ml-1 text-[11px] opacity-80">({counts.expired})</span>
          </button>
        </div>
      </div>

      {/* MOBILE VIEW: Touch Cards (< md screens) */}
      <div className="block md:hidden space-y-3">
        {filteredPlates.length === 0 ? (
          <div className="bg-white border border-blue-100 rounded-2xl p-8 text-center text-slate-400">
            <Car className="w-8 h-8 mx-auto mb-2 text-blue-300" />
            <p className="font-bold text-slate-700 text-sm">Aucune plaque trouvée</p>
            <p className="text-xs mt-1 text-slate-500">
              Modifiez votre recherche ou utilisez la saisie / scan ci-dessus.
            </p>
          </div>
        ) : (
          filteredPlates.map((plate) => (
            <div
              key={plate.id}
              className="bg-white border border-blue-100 rounded-2xl p-4 shadow-xs space-y-3"
            >
              {/* Card Header: Plate & Status */}
              <div className="flex items-start justify-between gap-2">
                <div className="font-mono font-extrabold text-sm tracking-wider bg-white text-blue-950 px-3 py-1.5 rounded-xl border-2 border-blue-400 shadow-2xs flex items-center space-x-1.5">
                  <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                  <span>{plate.licensePlate}</span>
                </div>
                {getStatusBadge(plate.status)}
              </div>

              {/* Owner & Fleet */}
              <div className="space-y-1">
                <div className="font-bold text-sm text-slate-900">{plate.owner}</div>
                {plate.company && (
                  <div className="text-xs text-blue-600 font-semibold flex items-center space-x-1">
                    <Building className="w-3.5 h-3.5 text-blue-400" />
                    <span>{plate.company}</span>
                  </div>
                )}
              </div>

              {/* Validity & Notes */}
              <div className="bg-blue-50/40 rounded-xl p-2.5 space-y-1 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-medium">Validité :</span>
                  <div>{getValidityDisplay(plate)}</div>
                </div>
                {plate.notes && (
                  <div className="text-slate-600 text-[11px] pt-1 border-t border-blue-100/60 truncate">
                    {plate.notes}
                  </div>
                )}
              </div>

              {/* Mobile Actions with >= 44px touch targets */}
              <div className="flex items-center justify-end space-x-2 pt-2 border-t border-blue-50">
                <button
                  type="button"
                  onClick={() => onViewHistoryClick(plate)}
                  className="min-h-[44px] min-w-[44px] px-3 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold rounded-xl flex items-center justify-center space-x-1 transition"
                  title="Historique"
                >
                  <History className="w-4 h-4" />
                  <span>Audit</span>
                </button>

                {canModify && (
                  <button
                    type="button"
                    onClick={() => onEditPlateClick(plate)}
                    className="min-h-[44px] min-w-[44px] px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold rounded-xl flex items-center justify-center space-x-1 transition"
                    title="Modifier"
                  >
                    <Edit3 className="w-4 h-4" />
                    <span>Modifier</span>
                  </button>
                )}

                {canModify && plate.status !== 'EXPIRED' && (
                  <button
                    type="button"
                    onClick={() => setConfirmTogglePlate({
                      plate,
                      targetStatus: plate.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'
                    })}
                    className={`min-h-[44px] min-w-[44px] p-2.5 rounded-xl transition flex items-center justify-center ${
                      plate.status === 'ACTIVE'
                        ? 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                        : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                    }`}
                    title={plate.status === 'ACTIVE' ? 'Suspendre' : 'Activer'}
                  >
                    <Power className="w-4 h-4" />
                  </button>
                )}

                {userRole === 'SUPER_ADMIN' && (
                  <button
                    type="button"
                    onClick={() => setConfirmDeletePlate(plate)}
                    className="min-h-[44px] min-w-[44px] p-2.5 bg-rose-50 text-rose-600 hover:bg-rose-100 rounded-xl transition flex items-center justify-center"
                    title="Supprimer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* DESKTOP VIEW: Data Table (>= md screens) */}
      <div className="hidden md:block bg-white border border-blue-100 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-gradient-to-r from-blue-50/70 via-indigo-50/40 to-purple-50/30 text-blue-900 uppercase tracking-wider text-[11px] border-b border-blue-100 font-extrabold">
                <th className="py-3.5 px-4">Plaque d'Immatriculation</th>
                <th className="py-3.5 px-4">Propriétaire & Entreprise</th>
                <th className="py-3.5 px-4">Statut</th>
                <th className="py-3.5 px-4">Période de Validité</th>
                <th className="py-3.5 px-4">Notes / Modèle</th>
                <th className="py-3.5 px-4">Dernière Modification</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-50/60 text-slate-700">
              {filteredPlates.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <Car className="w-8 h-8 mx-auto mb-2 text-blue-300" />
                    <p className="font-bold text-slate-700">Aucune plaque ne correspond aux critères de recherche.</p>
                    <p className="text-[11px] mt-1 text-slate-500">
                      {searchTerm ? 'Essayez de modifier vos termes de recherche.' : 'Utilisez la saisie ou le scan pour ajouter un véhicule.'}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredPlates.map((plate) => (
                  <tr 
                    key={plate.id} 
                    id={`plate-row-${plate.id}`}
                    className="hover:bg-blue-50/30 transition-colors group"
                  >
                    {/* License Plate Badge */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center space-x-2">
                        <div className="font-mono font-extrabold text-xs tracking-wider bg-white text-blue-950 px-2.5 py-1 rounded-lg border-2 border-blue-400 shadow-2xs flex items-center space-x-1.5 group-hover:border-blue-600 transition">
                          <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                          <span>{plate.licensePlate}</span>
                        </div>
                        {plate.syncStatus === 'SYNC_ERROR' && (
                          <span title="Erreur de synchronisation SQL" className="text-rose-500">
                            <AlertCircle className="w-4 h-4" />
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Owner & Company */}
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">{plate.owner}</div>
                      {plate.company && plate.company !== plate.owner && (
                        <div className="text-[11px] text-blue-600 flex items-center space-x-1 mt-0.5 font-semibold">
                          <Building className="w-3 h-3 text-blue-400" />
                          <span>{plate.company}</span>
                        </div>
                      )}
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-4">
                      {getStatusBadge(plate.status)}
                    </td>

                    {/* Validity Period */}
                    <td className="py-3.5 px-4">
                      {getValidityDisplay(plate)}
                    </td>

                    {/* Notes */}
                    <td className="py-3.5 px-4 max-w-xs truncate text-slate-600 font-medium" title={plate.notes || ''}>
                      {plate.notes || <span className="text-slate-300 italic font-normal">—</span>}
                    </td>

                    {/* Last Modified */}
                    <td className="py-3.5 px-4">
                      <div className="text-slate-800 font-semibold text-[11px]">
                        {new Date(plate.updatedAt).toLocaleDateString('fr-FR', {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric'
                        })}
                      </div>
                      <div className="text-[10px] text-indigo-600 font-medium">
                        par @{plate.updatedBy}
                      </div>
                    </td>

                    {/* Actions Menu */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end space-x-1">
                        {/* View History Drawer */}
                        <button
                          onClick={() => onViewHistoryClick(plate)}
                          title="Historique & Traçabilité"
                          className="p-2 text-blue-500 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition min-h-[36px] min-w-[36px] flex items-center justify-center"
                        >
                          <History className="w-4 h-4" />
                        </button>

                        {/* Edit Plate */}
                        {canModify && (
                          <button
                            onClick={() => onEditPlateClick(plate)}
                            title="Modifier"
                            className="p-2 text-indigo-500 hover:text-indigo-700 hover:bg-indigo-50 rounded-lg transition min-h-[36px] min-w-[36px] flex items-center justify-center"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                        )}

                        {/* Quick Toggle Status */}
                        {canModify && plate.status !== 'EXPIRED' && (
                          <button
                            onClick={() => setConfirmTogglePlate({
                              plate,
                              targetStatus: plate.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'
                            })}
                            title={plate.status === 'ACTIVE' ? 'Suspendre' : 'Activer'}
                            className={`p-2 rounded-lg transition min-h-[36px] min-w-[36px] flex items-center justify-center ${
                              plate.status === 'ACTIVE'
                                ? 'text-amber-500 hover:text-amber-700 hover:bg-amber-50'
                                : 'text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50'
                            }`}
                          >
                            <Power className="w-4 h-4" />
                          </button>
                        )}

                        {/* Delete Plate (Super Admin Only) */}
                        {userRole === 'SUPER_ADMIN' && (
                          <button
                            onClick={() => setConfirmDeletePlate(plate)}
                            title="Supprimer définitivement"
                            className="p-2 text-rose-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition min-h-[36px] min-w-[36px] flex items-center justify-center"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Confirmation Modal for Toggle Status */}
      {confirmTogglePlate && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-md overflow-hidden text-slate-900 animate-in fade-in zoom-in-95 duration-150">
            <div className="p-6 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
                <Power className="w-6 h-6" />
              </div>

              <div className="text-center">
                <h3 className="font-bold text-base text-slate-900">
                  {confirmTogglePlate.targetStatus === 'ACTIVE' ? 'Réactiver l’autorisation' : 'Suspendre l’autorisation'}
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Modifier le statut de la plaque <strong className="font-mono text-slate-800">{confirmTogglePlate.plate.licensePlate}</strong> en <strong className="uppercase">{confirmTogglePlate.targetStatus}</strong> ?
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Motif de l'opération (journal d'audit) :
                </label>
                <textarea
                  rows={2}
                  value={toggleReason}
                  onChange={(e) => setToggleReason(e.target.value)}
                  placeholder="Ex: Demande de la direction, véhicule en maintenance..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900"
                />
              </div>

              <div className="flex items-center space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmTogglePlate(null);
                    setToggleReason('');
                  }}
                  className="flex-1 min-h-[44px] py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={handleExecuteToggleStatus}
                  disabled={actionLoading}
                  className={`flex-1 min-h-[44px] py-2.5 text-white text-xs font-bold rounded-xl shadow-xs transition ${
                    confirmTogglePlate.targetStatus === 'ACTIVE'
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-amber-600 hover:bg-amber-700'
                  }`}
                >
                  {actionLoading ? 'Mise à jour...' : 'Confirmer le Changement'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal for Permanent Deletion */}
      {confirmDeletePlate && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-md overflow-hidden text-slate-900 animate-in fade-in zoom-in-95 duration-150">
            <div className="p-6 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
                <Trash2 className="w-6 h-6" />
              </div>

              <div className="text-center">
                <h3 className="font-bold text-base text-slate-900">
                  Suppression Définitive de Plaque
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Cette action supprimera la plaque <strong className="font-mono text-slate-800">{confirmDeletePlate.licensePlate}</strong> de la base SQL.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Motif obligatoire de suppression *
                </label>
                <input
                  type="text"
                  value={deleteReason}
                  onChange={(e) => setDeleteReason(e.target.value)}
                  placeholder="Ex: Fin de contrat de leasing, départ collaborateur..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500 text-slate-900"
                  required
                />
              </div>

              <div className="flex items-center space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmDeletePlate(null);
                    setDeleteReason('');
                  }}
                  className="flex-1 min-h-[44px] py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={handleExecuteDelete}
                  disabled={actionLoading || !deleteReason.trim()}
                  className="flex-1 min-h-[44px] py-2.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-xs transition"
                >
                  {actionLoading ? 'Suppression...' : 'Supprimer Définitivement'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
