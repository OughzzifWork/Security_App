import React, { useState, useEffect } from 'react';
import { 
  FileText, 
  Search, 
  Filter, 
  Download, 
  Calendar, 
  User, 
  Database, 
  CheckCircle2, 
  XCircle, 
  AlertCircle,
  RefreshCw,
  Clock,
  ArrowUpDown,
  Car
} from 'lucide-react';
import { api } from '../services/apiClient';
import { AuditLog, AuditAction } from '../types';

export const AuditLogsView: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [actionFilter, setActionFilter] = useState<string>('ALL');

  useEffect(() => {
    loadLogs();
  }, []);

  const loadLogs = async () => {
    setLoading(true);
    try {
      const auditLogs = await api.getAuditLogs();
      setLogs(auditLogs || []);
    } finally {
      setLoading(false);
    }
  };

  const filteredLogs = logs.filter(log => {
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      const match = 
        (log.user && log.user.toLowerCase().includes(q)) ||
        (log.details && log.details.toLowerCase().includes(q)) ||
        (log.licensePlate && log.licensePlate.toLowerCase().includes(q)) ||
        (log.action && log.action.toLowerCase().includes(q));
      if (!match) return false;
    }

    if (actionFilter !== 'ALL') {
      if (log.action !== actionFilter) return false;
    }

    return true;
  });

  const getActionBadge = (action: AuditAction) => {
    switch (action) {
      case 'ADD_PLATE':
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">Ajout Plaque</span>;
      case 'UPDATE_PLATE':
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">Modification</span>;
      case 'DISABLE_PLATE':
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">Désactivation</span>;
      case 'ENABLE_PLATE':
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">Réactivation</span>;
      case 'DELETE_PLATE':
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">Suppression</span>;
      case 'SIMULATE_BARRIER_EVENT':
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200">Passage Barrière</span>;
      case 'UPDATE_SQL_CONFIG':
      case 'TEST_SQL_CONNECTION':
      case 'TEST_SQL_QUERY':
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">SQL Gateway</span>;
      case 'LOGIN':
      case 'LOGOUT':
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200">{action}</span>;
      default:
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-600">{action}</span>;
    }
  };

  const handleExportCSV = () => {
    if (!filteredLogs.length) return;
    const headers = ['ID', 'Date_Heure', 'Utilisateur', 'Role', 'Action', 'Plaque', 'Resultat', 'Details', 'SQL', 'IP'];
    const csvRows = [
      headers.join(','),
      ...filteredLogs.map(l => [
        `"${l.id}"`,
        `"${l.timestamp}"`,
        `"${l.user}"`,
        `"${l.role}"`,
        `"${l.action}"`,
        `"${l.licensePlate || ''}"`,
        `"${l.result}"`,
        `"${(l.details || '').replace(/"/g, '""')}"`,
        `"${(l.sqlQueryExecuted || '').replace(/"/g, '""')}"`,
        `"${l.ipAddress || ''}"`
      ].join(','))
    ];

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `journal_audit_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-50/80 via-indigo-50/50 to-purple-50/40 border border-blue-100 p-6 rounded-2xl shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold text-slate-900 tracking-tight flex items-center space-x-2">
            <span>Journal d'Audit & Traçabilité Sécurité</span>
            <span className="text-xs font-bold text-blue-700 bg-blue-100/80 px-2.5 py-0.5 rounded-full border border-blue-200">
              {filteredLogs.length} événements
            </span>
          </h1>
          <p className="text-xs text-slate-600 mt-1 font-medium">
            Enregistrement immuable de toutes les actions, accès aux barrières et exécutions SQL.
          </p>
        </div>

        <div className="flex items-center space-x-2.5">
          <button
            onClick={loadLogs}
            disabled={loading}
            className="p-2 bg-white hover:bg-blue-50 text-slate-600 rounded-xl border border-blue-200 transition shadow-2xs"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-blue-600' : ''}`} />
          </button>
          <button
            onClick={handleExportCSV}
            id="btn-export-audit"
            className="px-4 py-2 bg-white hover:bg-blue-50 text-slate-700 font-bold text-xs rounded-xl border border-blue-200 flex items-center space-x-2 transition shadow-2xs"
          >
            <Download className="w-4 h-4 text-blue-600" />
            <span>Exporter CSV</span>
          </button>
        </div>
      </div>

      {/* Filter and Search */}
      <div className="bg-white border border-blue-100 p-4 rounded-2xl shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-blue-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Rechercher par utilisateur, plaque, détails..."
            className="w-full bg-blue-50/20 border border-blue-200 text-slate-900 placeholder-slate-400 rounded-xl pl-10 pr-4 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition"
          />
        </div>

        <div className="flex items-center space-x-2 w-full md:w-auto">
          <Filter className="w-4 h-4 text-blue-500" />
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="bg-blue-50/20 border border-blue-200 text-slate-900 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold"
          >
            <option value="ALL">Tous les types d'actions</option>
            <option value="ADD_PLATE">Ajout de Plaque</option>
            <option value="UPDATE_PLATE">Modification</option>
            <option value="DISABLE_PLATE">Désactivation</option>
            <option value="ENABLE_PLATE">Réactivation</option>
            <option value="DELETE_PLATE">Suppression</option>
            <option value="SIMULATE_BARRIER_EVENT">Passage Barrière</option>
            <option value="UPDATE_SQL_CONFIG">Configuration SQL</option>
          </select>
        </div>
      </div>

      {/* Logs Table */}
      <div className="bg-white border border-blue-100 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-gradient-to-r from-blue-50/70 via-indigo-50/40 to-purple-50/30 text-slate-700 uppercase tracking-wider text-[11px] border-b border-blue-100 font-extrabold">
                <th className="py-3.5 px-4">Date & Heure</th>
                <th className="py-3.5 px-4">Agent / Utilisateur</th>
                <th className="py-3.5 px-4">Type d'Action</th>
                <th className="py-3.5 px-4">Plaque Concerne</th>
                <th className="py-3.5 px-4">Détails & Modifications</th>
                <th className="py-3.5 px-4">Résultat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-50 text-slate-700 bg-white">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <FileText className="w-8 h-8 mx-auto mb-2 text-blue-300" />
                    <p className="font-bold text-slate-700">Aucun événement d'audit ne correspond aux filtres.</p>
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-blue-50/30 transition-colors">
                    {/* Timestamp */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-mono text-slate-800 font-semibold">
                        {new Date(log.timestamp).toLocaleDateString('fr-FR', {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric'
                        })}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        {new Date(log.timestamp).toLocaleTimeString('fr-FR')}
                      </div>
                    </td>

                    {/* User */}
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">@{log.user}</div>
                      <div className="text-[10px] text-slate-400 uppercase font-semibold">{log.role}</div>
                    </td>

                    {/* Action Type */}
                    <td className="py-3 px-4">
                      {getActionBadge(log.action)}
                    </td>

                    {/* Plate */}
                    <td className="py-3 px-4">
                      {log.licensePlate ? (
                        <span className="font-mono font-black text-xs bg-white text-blue-950 px-2.5 py-1 rounded-lg border-2 border-blue-400 shadow-2xs inline-block">
                          {log.licensePlate}
                        </span>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>

                    {/* Details */}
                    <td className="py-3 px-4 max-w-sm text-slate-600">
                      <div className="font-medium text-xs text-slate-800">{log.details}</div>
                      {log.sqlQueryExecuted && (
                        <div className="text-[10px] font-mono text-slate-500 truncate mt-0.5 bg-blue-50/30 px-2 py-0.5 rounded border border-blue-100">
                          {log.sqlQueryExecuted}
                        </div>
                      )}
                    </td>

                    {/* Result */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      {log.result === 'SUCCESS' ? (
                        <span className="inline-flex items-center space-x-1 text-emerald-700 text-xs font-bold">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>SUCCÈS</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center space-x-1 text-rose-700 text-xs font-bold">
                          <XCircle className="w-3.5 h-3.5 text-rose-600" />
                          <span>ÉCHEC</span>
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
