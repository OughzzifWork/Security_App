import React from 'react';
import { 
  X, 
  History, 
  Car, 
  User, 
  Calendar, 
  Building, 
  CheckCircle2, 
  Clock, 
  Database,
  ArrowRight
} from 'lucide-react';
import { PlateAuthorization, AuditLog } from '../types';

interface PlateHistoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  plate: PlateAuthorization | null;
  historyLogs: AuditLog[];
}

export const PlateHistoryDrawer: React.FC<PlateHistoryDrawerProps> = ({
  isOpen,
  onClose,
  plate,
  historyLogs
}) => {
  if (!isOpen || !plate) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/30 backdrop-blur-xs flex justify-end">
      <div className="w-full max-w-md bg-white border-l border-blue-100 h-full shadow-2xl flex flex-col justify-between text-slate-900 animate-in slide-in-from-right duration-200">
        {/* Top Header */}
        <div className="p-6 bg-gradient-to-r from-blue-50/80 via-indigo-50/50 to-purple-50/40 border-b border-blue-100 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs">
              <History className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 tracking-tight">
                Historique & Traçabilité
              </h2>
              <div className="font-mono text-xs font-black text-blue-900 bg-white border border-blue-300 px-2.5 py-0.5 rounded-lg inline-block mt-0.5 shadow-2xs">
                {plate.licensePlate}
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-white/80 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-white">
          {/* Plate Summary Card */}
          <div className="bg-blue-50/30 border border-blue-100 rounded-2xl p-4 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-bold uppercase text-[10px]">Propriétaire :</span>
              <strong className="text-slate-900 font-bold">{plate.owner}</strong>
            </div>
            {plate.company && (
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-bold uppercase text-[10px]">Entreprise :</span>
                <span className="text-blue-900 font-semibold">{plate.company}</span>
              </div>
            )}
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-bold uppercase text-[10px]">Statut Actuel :</span>
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                plate.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'
              }`}>
                {plate.status}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-bold uppercase text-[10px]">Créé le :</span>
              <span className="text-slate-700 font-mono text-[11px]">
                {new Date(plate.createdAt).toLocaleDateString('fr-FR')} par @{plate.createdBy}
              </span>
            </div>
          </div>

          {/* Audit Trail Timeline */}
          <div>
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-4">
              Ligne du Temps des Événements & Synchronisations SQL
            </h3>

            {historyLogs.length === 0 ? (
              <div className="py-8 text-center text-slate-400 text-xs">
                Aucun historique enregistré pour ce véhicule.
              </div>
            ) : (
              <div className="relative border-l-2 border-blue-200 ml-3 space-y-6 pb-2">
                {historyLogs.map((log) => (
                  <div key={log.id} className="relative pl-6">
                    {/* Timeline Node Icon */}
                    <div className="absolute -left-[9px] top-0.5 w-4 h-4 rounded-full bg-blue-600 border-2 border-white flex items-center justify-center shadow-xs"></div>

                    <div className="bg-white border border-blue-100 p-3.5 rounded-xl text-xs space-y-1.5 shadow-2xs hover:border-blue-300 transition">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900">{log.actionType}</span>
                        <span className="text-[10px] font-mono text-slate-400">
                          {new Date(log.timestamp).toLocaleTimeString('fr-FR')}
                        </span>
                      </div>

                      <p className="text-slate-600 text-xs">{log.details}</p>

                      {log.reason && (
                        <div className="text-[11px] text-blue-900 font-medium italic bg-blue-50/40 p-2 rounded-lg border border-blue-100">
                          Motif : "{log.reason}"
                        </div>
                      )}

                      <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-blue-50">
                        <span>Agent : <strong className="text-slate-700">@{log.username}</strong></span>
                        <span className="font-mono text-emerald-700 font-bold">{log.sqlExecutionStatus}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-blue-100 bg-white">
          <button
            onClick={onClose}
            className="w-full py-2.5 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold rounded-xl border border-blue-200 transition"
          >
            Fermer le Panneau
          </button>
        </div>
      </div>
    </div>
  );
};
