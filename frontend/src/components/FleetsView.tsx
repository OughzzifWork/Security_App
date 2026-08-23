import React, { useState } from 'react';
import { 
  Building2, 
  Car, 
  ShieldCheck, 
  Users, 
  Search, 
  Plus, 
  ChevronRight, 
  Filter, 
  Calendar,
  Sparkles
} from 'lucide-react';
import { PlateAuthorization, UserRole } from '../types';

interface FleetsViewProps {
  plates: PlateAuthorization[];
  userRole: UserRole;
  onSelectPlate: (plate: PlateAuthorization) => void;
  onAddPlateForCompany: (companyName: string) => void;
}

export const FleetsView: React.FC<FleetsViewProps> = ({
  plates,
  userRole,
  onSelectPlate,
  onAddPlateForCompany
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFleet, setSelectedFleet] = useState<string | null>(null);

  // Group plates by company
  const fleetMap: { [company: string]: PlateAuthorization[] } = {};
  plates.forEach(p => {
    const comp = p.company && p.company.trim() ? p.company.trim() : 'Particuliers & Visiteurs';
    if (!fleetMap[comp]) fleetMap[comp] = [];
    fleetMap[comp].push(p);
  });

  const fleetEntries = Object.entries(fleetMap).filter(([compName, compPlates]) => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      compName.toLowerCase().includes(q) ||
      compPlates.some(p => p.licensePlate.toLowerCase().includes(q) || p.owner.toLowerCase().includes(q))
    );
  });

  const totalFleets = Object.keys(fleetMap).length;
  const activeFleetsCount = Object.values(fleetMap).filter(list => list.some(p => p.status === 'ACTIVE')).length;

  return (
    <div className="space-y-6 pb-12">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-blue-50/80 via-indigo-50/50 to-purple-50/40 border border-blue-100 p-6 rounded-2xl shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-lg font-bold text-slate-900 tracking-tight">
              Flottes & Entreprises Partenaires
            </h1>
            <span className="px-2.5 py-0.5 bg-blue-100/80 text-blue-700 font-bold text-xs rounded-full border border-blue-200">
              {totalFleets} Flottes
            </span>
          </div>
          <p className="text-xs text-slate-600 mt-1 font-medium">
            Gestion groupée des véhicules par entreprise, service interne ou flotte de transport autorisée.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <div className="relative">
            <Search className="w-4 h-4 text-blue-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Rechercher une entreprise..."
              className="bg-white border border-blue-200 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 w-64 shadow-2xs"
            />
          </div>
        </div>
      </div>

      {/* Fleets Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {fleetEntries.map(([companyName, compPlates]) => {
          const activeCount = compPlates.filter(p => p.status === 'ACTIVE').length;
          const inactiveCount = compPlates.length - activeCount;
          const isSelected = selectedFleet === companyName;

          return (
            <div 
              key={companyName}
              className={`bg-white border rounded-2xl p-5 shadow-xs transition-all ${
                isSelected 
                  ? 'border-blue-500 ring-2 ring-blue-100 shadow-sm' 
                  : 'border-blue-100 hover:border-blue-300'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-50 to-indigo-50 border border-blue-100 text-blue-600 flex items-center justify-center flex-shrink-0 font-bold text-sm shadow-2xs">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">{companyName}</h3>
                    <div className="text-[11px] text-blue-600/80 font-semibold">
                      {compPlates.length} véhicule{compPlates.length > 1 ? 's' : ''} affecté{compPlates.length > 1 ? 's' : ''}
                    </div>
                  </div>
                </div>

                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  activeCount > 0 
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                    : 'bg-amber-50 text-amber-700 border border-amber-200'
                }`}>
                  {activeCount} Actif{activeCount > 1 ? 's' : ''}
                </span>
              </div>

              {/* Progress bar */}
              <div className="mt-4 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium">
                  <span>Taux d'accès autorisé</span>
                  <span className="font-bold text-blue-900">
                    {Math.round((activeCount / compPlates.length) * 100)}%
                  </span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                  <div 
                    className="bg-gradient-to-r from-emerald-400 to-teal-500 h-2 rounded-full transition-all" 
                    style={{ width: `${(activeCount / compPlates.length) * 100}%` }}
                  />
                </div>
              </div>

              {/* Plate badges preview */}
              <div className="mt-4 pt-3 border-t border-blue-50 space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Plaques de la flotte :
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {compPlates.map((p) => (
                    <div 
                      key={p.id}
                      className="group/badge relative"
                    >
                      <button
                        onClick={() => onSelectPlate(p)}
                        className="font-mono text-[10px] font-extrabold px-2 py-0.5 rounded-lg bg-white border border-blue-300 hover:border-blue-600 text-blue-950 shadow-2xs transition flex items-center space-x-1"
                        title={`Conducteur: ${p.owner}`}
                      >
                        <span>{p.licensePlate}</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Quick Actions */}
              <div className="mt-4 pt-3 border-t border-blue-50 flex items-center justify-end text-xs">
                {(userRole === 'SUPER_ADMIN' || userRole === 'SECURITY_AGENT') && (
                  <button
                    onClick={() => onAddPlateForCompany(companyName)}
                    className="text-blue-600 hover:text-blue-800 font-bold text-[11px] flex items-center space-x-1"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Ajouter Véhicule</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
