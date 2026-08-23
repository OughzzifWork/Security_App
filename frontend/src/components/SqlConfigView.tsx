import React, { useState, useEffect } from 'react';
import { 
  Database, 
  Server, 
  CheckCircle2, 
  AlertTriangle, 
  XCircle, 
  Save, 
  RotateCcw, 
  Play, 
  Terminal, 
  Layers, 
  ShieldCheck, 
  Lock, 
  Info,
  RefreshCw,
  Table
} from 'lucide-react';
import { api } from '../services/apiClient';
import { SqlConnectionConfig, SqlServerType, DesktopBarrierRecord } from '../types';

export const SqlConfigView: React.FC = () => {
  const [config, setConfig] = useState<SqlConnectionConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testingConn, setTestingConn] = useState(false);
  const [testConnResult, setTestConnResult] = useState<any | null>(null);

  // Query Testing Sandbox State
  const [selectedQueryKey, setSelectedQueryKey] = useState<string>('addPlateQuery');
  const [testPlateParam, setTestPlateParam] = useState('99999-Z-01');
  const [testOwnerParam, setTestOwnerParam] = useState('Test Logistics Inc');
  const [queryTestRunning, setQueryTestRunning] = useState(false);
  const [queryTestResult, setQueryTestResult] = useState<any | null>(null);

  // Desktop Barrier DB Live Table Viewer State
  const [desktopRecords, setDesktopRecords] = useState<DesktopBarrierRecord[]>([]);
  const [loadingDesktopRecords, setLoadingDesktopRecords] = useState(false);

  // Simulated SQL Failure Toggle
  const [simulatedFailure, setSimulatedFailure] = useState(false);

  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    loadConfig();
    loadDesktopRecords();
  }, []);

  const loadConfig = async () => {
    setLoading(true);
    try {
      const res = await api.getSqlConfig();
      if (res.success && res.config) {
        setConfig(res.config);
      }
    } finally {
      setLoading(false);
    }
  };

  const loadDesktopRecords = async () => {
    setLoadingDesktopRecords(true);
    try {
      const res = await api.getDesktopDbRecords();
      if (res.success && res.records) {
        setDesktopRecords(res.records);
      }
    } finally {
      setLoadingDesktopRecords(false);
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!config) return;

    setSaving(true);
    setMessage(null);
    try {
      const res = await api.updateSqlConfig(config);
      if (res.success) {
        setMessage({ type: 'success', text: 'Paramètres SQL et modèles de requêtes enregistrés avec succès.' });
      } else {
        setMessage({ type: 'error', text: res.error || 'Erreur lors de la mise à jour SQL.' });
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleTestConnection = async () => {
    setTestingConn(true);
    setTestConnResult(null);
    try {
      const res = await api.testSqlConnection();
      setTestConnResult(res);
    } catch (err: any) {
      setTestConnResult({ success: false, message: err.message, latencyMs: 0 });
    } finally {
      setTestingConn(false);
    }
  };

  const handleExecuteTestQuery = async () => {
    if (!config) return;
    setQueryTestRunning(true);
    setQueryTestResult(null);
    try {
      const queryTemplate = (config.queries as any)[selectedQueryKey] || '';
      const params = {
        LicensePlate: testPlateParam,
        Owner: testOwnerParam,
        Active: 1,
        StartDate: new Date().toISOString().split('T')[0],
        ExpirationDate: '2026-12-31',
        Description: 'Dry-run test query verification'
      };

      const res = await api.testSqlQuery(queryTemplate, params);
      setQueryTestResult(res);
    } catch (err: any) {
      setQueryTestResult({ success: false, message: err.message, executedSql: '-- Error' });
    } finally {
      setQueryTestRunning(false);
    }
  };

  const handleToggleFailure = async (enabled: boolean) => {
    setSimulatedFailure(enabled);
    await api.toggleSimulatedSqlFailure(enabled);
    handleTestConnection();
  };

  if (loading || !config) {
    return (
      <div className="p-12 text-center text-slate-400 flex flex-col items-center justify-center space-y-3">
        <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-xs font-semibold text-slate-600">Chargement de la configuration SQL...</p>
      </div>
    );
  }

  const queryDescriptions: Record<string, string> = {
    checkPlateQuery: 'Exécuté pour vérifier si une plaque existe déjà dans la base.',
    addPlateQuery: 'Exécuté lors de l’enregistrement d’une nouvelle autorisation de plaque.',
    updatePlateQuery: 'Exécuté lors de la modification des données ou dates de validité.',
    disablePlateQuery: 'Exécuté pour suspendre l’accès (IsActive = 0).',
    enablePlateQuery: 'Exécuté pour réactiver une plaque suspendue (IsActive = 1).',
    deletePlateQuery: 'Exécuté lors de la suppression administrative définitive.',
    verifyPlateQuery: 'Exécuté immédiatement après une écriture pour vérifier la persistance.'
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-50/80 via-indigo-50/50 to-purple-50/40 border border-blue-100 p-6 rounded-2xl shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs font-bold text-blue-700 uppercase tracking-wider mb-1">
            <Lock className="w-4 h-4" />
            <span>Panneau de Contrôle Administrateur</span>
          </div>
          <h1 className="text-lg font-bold text-slate-900 tracking-tight flex items-center space-x-2">
            <span>Intégration Passerelle SQL & Base Barrière</span>
          </h1>
          <p className="text-xs text-slate-600 mt-1 max-w-2xl font-medium">
            Configurez la communication entre l'application web et la base de données locale du système de barrière. Toutes les opérations utilisent des requêtes SQL paramétrées sécurisées.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            type="button"
            onClick={handleTestConnection}
            disabled={testingConn}
            id="btn-test-sql-conn"
            className="px-4 py-2 bg-white hover:bg-blue-50 text-slate-700 font-bold text-xs rounded-xl border border-blue-200 flex items-center space-x-2 transition shadow-2xs"
          >
            {testingConn ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                <span>Test en cours...</span>
              </>
            ) : (
              <>
                <Terminal className="w-4 h-4 text-emerald-600" />
                <span>Tester la Connexion</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Messages */}
      {message && (
        <div className={`p-4 rounded-2xl text-xs flex items-center space-x-3 ${
          message.type === 'success' ? 'bg-emerald-50 border border-emerald-200 text-emerald-800' : 'bg-rose-50 border border-rose-200 text-rose-800'
        }`}>
          {message.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <AlertTriangle className="w-4 h-4 text-rose-600" />}
          <span className="font-semibold">{message.text}</span>
        </div>
      )}

      {/* Connection Test Result Box */}
      {testConnResult && (
        <div className={`p-4 rounded-2xl border text-xs space-y-2 ${
          testConnResult.success
            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
            : 'bg-rose-50 border-rose-200 text-rose-900'
        }`}>
          <div className="flex items-center justify-between font-bold text-sm">
            <div className="flex items-center space-x-2">
              {testConnResult.success ? <CheckCircle2 className="w-5 h-5 text-emerald-600" /> : <XCircle className="w-5 h-5 text-rose-600" />}
              <span>{testConnResult.success ? 'Connexion SQL Réussie' : 'Échec de Connexion SQL'}</span>
            </div>
            <span className="font-mono text-xs opacity-80">Latence: {testConnResult.latencyMs} ms</span>
          </div>
          <p className="text-xs">{testConnResult.message}</p>
          {testConnResult.details && (
            <div className="pt-2 border-t border-emerald-200/60 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono">
              <div>Type: <strong className="text-slate-800">{testConnResult.details.serverType}</strong></div>
              <div>Hôte: <strong className="text-slate-800">{testConnResult.details.endpoint}</strong></div>
              <div>Base: <strong className="text-slate-800">{testConnResult.details.database}</strong></div>
              <div>Table: <strong className="text-emerald-700">BarrierWhitelist OK</strong></div>
            </div>
          )}
        </div>
      )}

      {/* Main Configuration Form */}
      <form onSubmit={handleSaveConfig} className="space-y-6">
        {/* Section 1: Server Connection Parameters */}
        <div className="bg-white border border-blue-100 rounded-2xl p-6 space-y-6 shadow-xs">
          <div className="flex items-center justify-between border-b border-blue-50 pb-4">
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs">
                <Server className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">1. Paramètres du Serveur SQL Cible</h2>
                <p className="text-xs text-slate-500 font-medium">Coordonnées de connexion du serveur de la barrière physique.</p>
              </div>
            </div>

            {/* Enable SQL sync toggle */}
            <label className="flex items-center space-x-2 cursor-pointer">
              <input
                type="checkbox"
                checked={config.enabled}
                onChange={(e) => setConfig({ ...config, enabled: e.target.checked })}
                className="w-4 h-4 text-blue-600 rounded border-blue-300 focus:ring-blue-500"
              />
              <span className="text-xs font-bold text-slate-800">Synchronisation SQL Active</span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {/* Server Type */}
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">
                Type de Moteur Base de Données
              </label>
              <select
                value={config.serverType}
                onChange={(e) => setConfig({ ...config, serverType: e.target.value as SqlServerType })}
                className="w-full bg-blue-50/20 border border-blue-200 text-slate-900 rounded-xl px-3.5 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
              >
                <option value="MSSQL">Microsoft SQL Server (MSSQL)</option>
                <option value="POSTGRES">PostgreSQL</option>
                <option value="MYSQL">MySQL / MariaDB</option>
                <option value="SQLITE_EMULATOR">SQLite / Embedded Engine</option>
              </select>
            </div>

            {/* Server Host */}
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">
                Adresse Hôte / IP
              </label>
              <input
                type="text"
                value={config.host}
                onChange={(e) => setConfig({ ...config, host: e.target.value })}
                placeholder="ex: 192.168.10.45"
                className="w-full bg-blue-50/20 border border-blue-200 text-slate-900 rounded-xl px-3.5 py-2 text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                required
              />
            </div>

            {/* Port */}
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">
                Port
              </label>
              <input
                type="number"
                value={config.port}
                onChange={(e) => setConfig({ ...config, port: parseInt(e.target.value) || 1433 })}
                className="w-full bg-blue-50/20 border border-blue-200 text-slate-900 rounded-xl px-3.5 py-2 text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                required
              />
            </div>

            {/* Database Name */}
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">
                Nom de la Base
              </label>
              <input
                type="text"
                value={config.database}
                onChange={(e) => setConfig({ ...config, database: e.target.value })}
                placeholder="ex: WhitelistPlatesDB"
                className="w-full bg-blue-50/20 border border-blue-200 text-slate-900 rounded-xl px-3.5 py-2 text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                required
              />
            </div>

            {/* Username */}
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">
                Nom d'utilisateur / Compte Service
              </label>
              <input
                type="text"
                value={config.username}
                onChange={(e) => setConfig({ ...config, username: e.target.value })}
                placeholder="ex: whitelist_service"
                className="w-full bg-blue-50/20 border border-blue-200 text-slate-900 rounded-xl px-3.5 py-2 text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                required
              />
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">
                Mot de Passe
              </label>
              <input
                type="password"
                value={config.password || ''}
                onChange={(e) => setConfig({ ...config, password: e.target.value })}
                placeholder="••••••••••••"
                className="w-full bg-blue-50/20 border border-blue-200 text-slate-900 rounded-xl px-3.5 py-2 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-3 border-t border-blue-50 text-xs">
            <label className="flex items-center space-x-2 cursor-pointer">
              <input
                type="checkbox"
                checked={config.verifyAfterOperation}
                onChange={(e) => setConfig({ ...config, verifyAfterOperation: e.target.checked })}
                className="w-4 h-4 text-blue-600 rounded border-blue-300 focus:ring-blue-500"
              />
              <span className="text-slate-700 font-semibold">
                Vérification automatique post-écriture (Lecture de contrôle immédiate)
              </span>
            </label>

            <label className="flex items-center space-x-2 cursor-pointer">
              <input
                type="checkbox"
                checked={config.useSsl}
                onChange={(e) => setConfig({ ...config, useSsl: e.target.checked })}
                className="w-4 h-4 text-blue-600 rounded border-blue-300 focus:ring-blue-500"
              />
              <span className="text-slate-700 font-semibold">Chiffrement TLS / SSL</span>
            </label>
          </div>
        </div>

        {/* Section 2: Configurable Parameterized SQL Queries */}
        <div className="bg-white border border-blue-100 rounded-2xl p-6 space-y-6 shadow-xs">
          <div className="flex items-center justify-between border-b border-blue-50 pb-4">
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-xl bg-purple-600 text-white flex items-center justify-center shadow-xs">
                <Database className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">2. Modèles de Requêtes SQL Paramétrées</h2>
                <p className="text-xs text-slate-500 font-medium">
                  Adaptez les instructions SQL pour correspondre exactement à la structure de votre base existante.
                </p>
              </div>
            </div>
          </div>

          {/* Parameter Helper Badges */}
          <div className="p-4 bg-blue-50/30 rounded-xl border border-blue-100 space-y-2">
            <div className="text-xs font-bold text-slate-800 flex items-center space-x-1.5">
              <Info className="w-4 h-4 text-blue-600" />
              <span>Variables paramétrées sécurisées disponibles :</span>
            </div>
            <div className="flex flex-wrap gap-2 text-xs font-mono">
              <span className="px-2.5 py-1 rounded-lg bg-white text-blue-700 border border-blue-200 font-bold shadow-2xs">@LicensePlate</span>
              <span className="px-2.5 py-1 rounded-lg bg-white text-purple-700 border border-purple-200 font-bold shadow-2xs">@Owner</span>
              <span className="px-2.5 py-1 rounded-lg bg-white text-emerald-700 border border-emerald-200 font-bold shadow-2xs">@Active (1 ou 0)</span>
              <span className="px-2.5 py-1 rounded-lg bg-white text-amber-700 border border-amber-200 font-bold shadow-2xs">@StartDate</span>
              <span className="px-2.5 py-1 rounded-lg bg-white text-rose-700 border border-rose-200 font-bold shadow-2xs">@ExpirationDate</span>
              <span className="px-2.5 py-1 rounded-lg bg-white text-slate-700 border border-slate-200 font-bold shadow-2xs">@Description</span>
            </div>
          </div>

          {/* Query Inputs */}
          <div className="space-y-4">
            {Object.entries(config.queries).map(([key, queryVal]) => (
              <div key={key} className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800 font-mono">
                    {key}
                  </label>
                  <span className="text-[11px] text-slate-500 font-medium">
                    {queryDescriptions[key] || ''}
                  </span>
                </div>
                <textarea
                  rows={2}
                  value={queryVal as string}
                  onChange={(e) => {
                    setConfig({
                      ...config,
                      queries: {
                        ...config.queries,
                        [key]: e.target.value
                      }
                    });
                  }}
                  className="w-full bg-slate-900 border border-blue-900/60 text-emerald-400 font-mono text-xs rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-inner"
                />
              </div>
            ))}
          </div>

          <div className="flex justify-end pt-4 border-t border-blue-50">
            <button
              type="submit"
              disabled={saving}
              id="btn-save-sql-config"
              className="px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-xs rounded-xl flex items-center space-x-2 shadow-xs transition"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Enregistrement...' : 'Enregistrer la Configuration SQL'}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Section 3: Interactive Query Tester Sandbox */}
      <div className="bg-white border border-blue-100 rounded-2xl p-6 space-y-5 shadow-xs">
        <div className="flex items-center justify-between border-b border-blue-50 pb-4">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-xs">
              <Terminal className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">3. Bac à Sable de Test de Requêtes</h2>
              <p className="text-xs text-slate-500 font-medium">
                Testez l'exécution de requêtes sans altérer les données de production.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1.5">
              Requête à tester
            </label>
            <select
              value={selectedQueryKey}
              onChange={(e) => setSelectedQueryKey(e.target.value)}
              className="w-full bg-blue-50/20 border border-blue-200 text-slate-900 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {Object.keys(config.queries).map(qKey => (
                <option key={qKey} value={qKey}>{qKey}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1.5">
              Plaque de test (@LicensePlate)
            </label>
            <input
              type="text"
              value={testPlateParam}
              onChange={(e) => setTestPlateParam(e.target.value.toUpperCase())}
              className="w-full bg-blue-50/20 border border-blue-200 text-slate-900 rounded-xl px-3 py-2 text-xs font-mono uppercase font-bold focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1.5">
              Propriétaire de test (@Owner)
            </label>
            <input
              type="text"
              value={testOwnerParam}
              onChange={(e) => setTestOwnerParam(e.target.value)}
              className="w-full bg-blue-50/20 border border-blue-200 text-slate-900 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleExecuteTestQuery}
            disabled={queryTestRunning}
            className="px-4 py-2 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-bold text-xs rounded-xl flex items-center space-x-2 shadow-xs transition"
          >
            {queryTestRunning ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                <span>Exécution...</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4" />
                <span>Exécuter le Test</span>
              </>
            )}
          </button>
        </div>

        {queryTestResult && (
          <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl space-y-3 font-mono text-xs text-white">
            <div className="flex items-center justify-between text-slate-400">
              <span className="font-bold text-amber-400">SQL Paramétré Généré :</span>
              <span>Latence: {queryTestResult.latencyMs}ms</span>
            </div>
            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 text-emerald-400 overflow-x-auto">
              {queryTestResult.executedSql}
            </div>
            <div className="text-slate-200">
              <strong>Résultat :</strong> {queryTestResult.message}
            </div>
          </div>
        )}
      </div>

      {/* Section 4: Live Desktop Barrier DB Table View */}
      <div className="bg-white border border-blue-100 rounded-2xl p-6 space-y-4 shadow-xs">
        <div className="flex items-center justify-between border-b border-blue-50 pb-4">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs">
              <Table className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">4. Table Live de la Base de Données Whitelist (dbo.WhitelistPlaques)</h2>
              <p className="text-xs text-slate-500 font-medium">
                Aperçu direct en temps réel des enregistrements résidant dans la base de données SQL synchronisée.
              </p>
            </div>
          </div>
          <button
            onClick={loadDesktopRecords}
            disabled={loadingDesktopRecords}
            className="p-2 bg-white hover:bg-blue-50 text-slate-600 rounded-xl border border-blue-200 transition shadow-2xs"
          >
            <RefreshCw className={`w-4 h-4 ${loadingDesktopRecords ? 'animate-spin text-blue-600' : ''}`} />
          </button>
        </div>

        <div className="overflow-x-auto rounded-xl border border-blue-100">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-gradient-to-r from-blue-50/70 via-indigo-50/40 to-purple-50/30 text-slate-700 text-[11px] border-b border-blue-100 font-extrabold">
              <tr>
                <th className="py-2.5 px-3">id</th>
                <th className="py-2.5 px-3">LicensePlate</th>
                <th className="py-2.5 px-3">OwnerName</th>
                <th className="py-2.5 px-3">IsActive</th>
                <th className="py-2.5 px-3">ValidUntil</th>
                <th className="py-2.5 px-3">LastUpdated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-50 text-slate-700 bg-white">
              {desktopRecords.map((r) => (
                <tr key={r.id} className="hover:bg-blue-50/30">
                  <td className="py-2.5 px-3 text-slate-400">{r.id}</td>
                  <td className="py-2.5 px-3 font-black text-blue-950">{r.LicensePlate}</td>
                  <td className="py-2.5 px-3 text-slate-800 font-sans font-medium">{r.OwnerName}</td>
                  <td className="py-2.5 px-3">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      r.IsActive === 1 ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'
                    }`}>
                      {r.IsActive === 1 ? '1 (Actif)' : '0 (Inactif)'}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-slate-600 font-semibold">{r.ValidUntil || 'Permanente'}</td>
                  <td className="py-2.5 px-3 text-slate-400 text-[10px]">{new Date(r.LastUpdated).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Section 5: Fail-Safe Simulation Tool for Testing Resiliency */}
      <div className="bg-white border border-blue-100 rounded-2xl p-5 shadow-xs flex items-center justify-between">
        <div>
          <h3 className="text-xs font-bold text-slate-900 flex items-center space-x-1.5">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            <span>Simuler une Panne Réseau ou Coupure SQL</span>
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5 font-medium">
            Permet de tester la détection de coupure et la résilience du système de traçabilité.
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleToggleFailure(!simulatedFailure)}
          className={`px-3.5 py-2 text-xs font-bold rounded-xl border transition shadow-xs ${
            simulatedFailure
              ? 'bg-rose-50 text-rose-700 border-rose-300'
              : 'bg-white text-slate-700 border-blue-200 hover:bg-blue-50'
          }`}
        >
          {simulatedFailure ? '⚠️ Coupure Active (Restaurer)' : 'Simuler Coupure'}
        </button>
      </div>
    </div>
  );
};
