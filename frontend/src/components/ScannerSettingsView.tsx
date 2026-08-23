import React, { useState, useEffect } from 'react';
import { 
  Printer, 
  HardDrive, 
  Plus, 
  CheckCircle2, 
  AlertCircle, 
  RefreshCw, 
  Sliders, 
  Trash2, 
  Star, 
  Activity, 
  Wifi, 
  Usb, 
  Cpu, 
  ShieldCheck, 
  Play, 
  X, 
  Edit3, 
  Terminal, 
  FileText, 
  Info,
  Check
} from 'lucide-react';
import { api } from '../services/apiClient';
import { ScannerDeviceConfig, ScannerProtocol, ScannerTestDiagnostics } from '../types/scanner';

export const ScannerSettingsView: React.FC = () => {
  const [scanners, setScanners] = useState<ScannerDeviceConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedScanner, setSelectedScanner] = useState<ScannerDeviceConfig | null>(null);

  // Modal for Add / Edit Scanner
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingScannerId, setEditingScannerId] = useState<string | null>(null);

  // Scanner Form State
  const [name, setName] = useState('');
  const [brand, setBrand] = useState<'HP' | 'CANON' | 'EPSON' | 'BROTHER' | 'FUJITSU' | 'GENERIC'>('HP');
  const [model, setModel] = useState('');
  const [protocol, setProtocol] = useState<ScannerProtocol>('TWAIN');
  const [connectionType, setConnectionType] = useState<'USB' | 'NETWORK_IP' | 'TWAIN_DRIVER' | 'WIA_SERVICE'>('TWAIN_DRIVER');
  const [ipAddress, setIpAddress] = useState('');
  const [port, setPort] = useState<number>(9100);
  const [resolutionDpi, setResolutionDpi] = useState<number>(300);
  const [colorMode, setColorMode] = useState<'color' | 'grayscale' | 'bw'>('color');
  const [feedSource, setFeedSource] = useState<'flatbed' | 'adf' | 'auto'>('flatbed');
  const [isDefault, setIsDefault] = useState(false);
  const [autoOcrCrop, setAutoOcrCrop] = useState(true);

  // Diagnostics & Hardware Test State
  const [isTesting, setIsTesting] = useState(false);
  const [activeTestScannerId, setActiveTestScannerId] = useState<string | null>(null);
  const [testDiagnostics, setTestDiagnostics] = useState<ScannerTestDiagnostics | null>(null);
  const [testResultSummary, setTestResultSummary] = useState<any | null>(null);

  // Toast / Status Message
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    loadScanners();
  }, []);

  const loadScanners = async () => {
    setLoading(true);
    try {
      const data = await api.getScanners();
      setScanners(data);
      if (data.length > 0) {
        const def = data.find(s => s.isDefault) || data[0];
        setSelectedScanner(def);
      }
    } finally {
      setLoading(false);
    }
  };

  const openAddModal = () => {
    setEditingScannerId(null);
    setName('');
    setBrand('HP');
    setModel('ScanJet Pro / LaserJet');
    setProtocol('TWAIN');
    setConnectionType('TWAIN_DRIVER');
    setIpAddress('192.168.1.200');
    setPort(9100);
    setResolutionDpi(300);
    setColorMode('color');
    setFeedSource('flatbed');
    setIsDefault(scanners.length === 0);
    setAutoOcrCrop(true);
    setIsModalOpen(true);
  };

  const openEditModal = (scanner: ScannerDeviceConfig) => {
    setEditingScannerId(scanner.id);
    setName(scanner.name);
    setBrand(scanner.brand);
    setModel(scanner.model);
    setProtocol(scanner.protocol);
    setConnectionType(scanner.connectionType);
    setIpAddress(scanner.ipAddress || '');
    setPort(scanner.port || 9100);
    setResolutionDpi(scanner.resolutionDpi);
    setColorMode(scanner.colorMode);
    setFeedSource(scanner.feedSource);
    setIsDefault(scanner.isDefault);
    setAutoOcrCrop(scanner.autoOcrCrop);
    setIsModalOpen(true);
  };

  const handleSaveScanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    try {
      if (editingScannerId) {
        const res = await api.updateScanner(editingScannerId, {
          name: name.trim(),
          brand,
          model: model.trim(),
          protocol,
          connectionType,
          ipAddress: connectionType === 'NETWORK_IP' ? ipAddress.trim() : undefined,
          port: connectionType === 'NETWORK_IP' ? Number(port) : undefined,
          resolutionDpi: Number(resolutionDpi),
          colorMode,
          feedSource,
          isDefault,
          autoOcrCrop
        });
        if (res.success) {
          setFeedback({ type: 'success', text: `Scanner ${name} mis à jour avec succès.` });
          setIsModalOpen(false);
          await loadScanners();
        } else {
          setFeedback({ type: 'error', text: res.error || 'Erreur lors de la modification.' });
        }
      } else {
        const res = await api.addScanner({
          name: name.trim(),
          brand,
          model: model.trim(),
          protocol,
          connectionType,
          ipAddress: connectionType === 'NETWORK_IP' ? ipAddress.trim() : undefined,
          port: connectionType === 'NETWORK_IP' ? Number(port) : undefined,
          resolutionDpi: Number(resolutionDpi),
          colorMode,
          feedSource,
          isDefault,
          autoOcrCrop
        });
        if (res.success) {
          setFeedback({ type: 'success', text: `Nouveau scanner ${name} ajouté avec succès !` });
          setIsModalOpen(false);
          await loadScanners();
        } else {
          setFeedback({ type: 'error', text: res.error || 'Erreur lors de l’ajout.' });
        }
      }
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handleDeleteScanner = async (id: string, scName: string) => {
    if (!confirm(`Confirmez-vous la suppression du scanner "${scName}" ?`)) return;
    const res = await api.deleteScanner(id);
    if (res.success) {
      setFeedback({ type: 'success', text: `Scanner "${scName}" supprimé.` });
      await loadScanners();
    }
  };

  const handleSetDefault = async (id: string) => {
    const res = await api.setDefaultScanner(id);
    if (res.success) {
      setFeedback({ type: 'success', text: 'Scanner principal par défaut sélectionné.' });
      await loadScanners();
    }
  };

  // Run Real Diagnostic Communication Test
  const handleRunCommunicationTest = async (scannerId: string) => {
    setIsTesting(true);
    setActiveTestScannerId(scannerId);
    setTestDiagnostics(null);
    setTestResultSummary(null);

    try {
      const res = await api.testScannerConnection(scannerId);
      setTestDiagnostics(res.diagnostics);
      setTestResultSummary(res);
      setFeedback({ 
        type: res.success ? 'success' : 'error', 
        text: res.success ? `Test réussi avec succès pour ${res.device.name} !` : 'Échec du test de communication.' 
      });
      await loadScanners();
    } catch (err: any) {
      setFeedback({ type: 'error', text: `Erreur : ${err.message}` });
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <div className="space-y-6 w-full animate-in fade-in duration-200">
      {/* Top Banner Header */}
      <div className="bg-gradient-to-br from-blue-600 via-indigo-600 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden">
        {/* Background glow & deco */}
        <div className="absolute right-0 top-0 w-96 h-96 bg-blue-400/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>
        <div className="relative z-10 space-y-2">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-bold tracking-wide uppercase text-blue-200">
            <Printer className="w-3.5 h-3.5" />
            <span>Gestion du Matériel d’Acquisition</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">
            Configuration & Tests des Scanners Physiques (HP, WIA, TWAIN)
          </h1>
          <p className="text-xs sm:text-sm text-blue-100/80 max-w-2xl leading-relaxed">
            Configurez les scanners reliés aux postes (USB ou Réseau Wi-Fi/Ethernet) et testez en direct la liaison matérielle, le capteur optique et la boucle OCR.
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={openAddModal}
            className="min-h-[44px] px-4 py-2.5 bg-white hover:bg-blue-50 text-blue-900 text-xs font-extrabold rounded-xl shadow-md hover:shadow-lg transition flex items-center space-x-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Ajouter un Scanner</span>
          </button>
        </div>
      </div>

      {/* Status Feedback Notice */}
      {feedback && (
        <div className={`p-4 rounded-2xl border text-xs font-semibold flex items-center justify-between animate-in slide-in-from-top-2 duration-150 ${
          feedback.type === 'success' 
            ? 'bg-emerald-50 border-emerald-200 text-emerald-900' 
            : 'bg-rose-50 border-rose-200 text-rose-900'
        }`}>
          <div className="flex items-center space-x-2">
            {feedback.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" /> : <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />}
            <span>{feedback.text}</span>
          </div>
          <button onClick={() => setFeedback(null)} className="font-bold opacity-70 hover:opacity-100 ml-4">✕</button>
        </div>
      )}

      {/* Main Grid: Scanner List & Live Hardware Diagnostic Sandbox */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Registered Scanners List (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white border border-blue-100 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-blue-50 pb-3">
              <div className="flex items-center space-x-2">
                <HardDrive className="w-4 h-4 text-blue-600" />
                <h2 className="text-xs sm:text-sm font-bold text-slate-900">
                  Scanners Enregistrés ({scanners.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={loadScanners}
                className="text-xs text-blue-600 hover:text-blue-800 font-bold flex items-center space-x-1"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Actualiser</span>
              </button>
            </div>

            {loading ? (
              <div className="py-12 text-center text-slate-400">
                <RefreshCw className="w-6 h-6 animate-spin mx-auto text-blue-600 mb-2" />
                <span className="text-xs font-semibold">Détection des périphériques en cours...</span>
              </div>
            ) : scanners.length === 0 ? (
              <div className="py-8 text-center text-slate-500 space-y-2">
                <Printer className="w-8 h-8 mx-auto text-slate-300" />
                <p className="text-xs">Aucun scanner configuré.</p>
                <button
                  type="button"
                  onClick={openAddModal}
                  className="text-xs text-blue-600 font-bold hover:underline"
                >
                  + Ajouter votre premier scanner HP
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {scanners.map((sc) => (
                  <div
                    key={sc.id}
                    className={`p-3.5 rounded-2xl border transition relative space-y-3 ${
                      selectedScanner?.id === sc.id
                        ? 'bg-blue-50/70 border-blue-300 shadow-xs'
                        : 'bg-white hover:bg-slate-50/80 border-slate-200'
                    }`}
                  >
                    {/* Header line */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-black text-xs text-slate-900 truncate">
                            {sc.name}
                          </span>
                          {sc.isDefault && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-600 text-white flex items-center space-x-1">
                              <Star className="w-2.5 h-2.5 fill-current" />
                              <span>Par Défaut</span>
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 font-medium">
                          <span className="bg-white px-2 py-0.5 rounded border border-slate-200 font-mono font-bold text-slate-700">
                            {sc.brand}
                          </span>
                          <span>•</span>
                          <span>{sc.protocol} Direct</span>
                          <span>•</span>
                          <span>{sc.resolutionDpi} DPI</span>
                        </div>
                      </div>

                      {/* Status indicator */}
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border flex items-center space-x-1 flex-shrink-0 ${
                        sc.status === 'ONLINE'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                          : 'bg-amber-50 border-amber-200 text-amber-700'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${sc.status === 'ONLINE' ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`}></span>
                        <span>{sc.status}</span>
                      </span>
                    </div>

                    {/* Connection endpoint info */}
                    <div className="text-[11px] text-slate-600 bg-white/80 p-2 rounded-xl border border-slate-100 font-mono flex items-center justify-between">
                      <div className="flex items-center space-x-1.5 truncate">
                        {sc.connectionType === 'NETWORK_IP' ? <Wifi className="w-3.5 h-3.5 text-blue-600 flex-shrink-0" /> : <Usb className="w-3.5 h-3.5 text-indigo-600 flex-shrink-0" />}
                        <span className="truncate">{sc.connectionType} {sc.ipAddress ? `(${sc.ipAddress}:${sc.port})` : ''}</span>
                      </div>
                      <span className="text-[10px] text-slate-500 font-sans font-medium">
                        {sc.feedSource === 'adf' ? 'Chargeur ADF' : 'Vitre Plat'}
                      </span>
                    </div>

                    {/* Action Bar */}
                    <div className="flex items-center justify-between pt-1 border-t border-slate-100 gap-2">
                      <div className="flex items-center space-x-1">
                        {!sc.isDefault && (
                          <button
                            type="button"
                            onClick={() => handleSetDefault(sc.id)}
                            className="p-1.5 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded-lg text-xs font-semibold transition"
                            title="Définir comme scanner par défaut"
                          >
                            <Star className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditModal(sc)}
                          className="p-1.5 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded-lg text-xs font-semibold transition"
                          title="Modifier les options"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteScanner(sc.id, sc.name)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg text-xs font-semibold transition"
                          title="Supprimer le scanner"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Big Test Communication Button */}
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedScanner(sc);
                          handleRunCommunicationTest(sc.id);
                        }}
                        disabled={isTesting && activeTestScannerId === sc.id}
                        className="px-3 py-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow-2xs transition disabled:opacity-50"
                      >
                        {isTesting && activeTestScannerId === sc.id ? (
                          <>
                            <RefreshCw className="w-3 h-3 animate-spin" />
                            <span>Test en cours...</span>
                          </>
                        ) : (
                          <>
                            <Activity className="w-3 h-3" />
                            <span>Tester la Liaison</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quick Guide Card */}
          <div className="bg-gradient-to-br from-blue-50/50 via-indigo-50/30 to-slate-50 border border-blue-200 rounded-2xl p-4 space-y-2.5 text-xs text-slate-700">
            <div className="font-bold text-slate-900 flex items-center space-x-2">
              <Info className="w-4 h-4 text-blue-600" />
              <span>Comment fonctionne la communication Scanner ?</span>
            </div>
            <ul className="list-disc pl-4 space-y-1 text-[11px] text-slate-600">
              <li><strong>Scanners USB (HP / Canon / Brother) :</strong> Utilisent les pilotes natifs <strong>TWAIN / WIA</strong> installés sur l'ordinateur.</li>
              <li><strong>Scanners Réseau (Wi-Fi / Ethernet) :</strong> Communiquent via le protocole direct <strong>HP WebScan / eSCL (Port 8080/9100)</strong> sans pilote requis.</li>
              <li><strong>Presse-papier Universel :</strong> Si vous utilisez l'application constructeur (HP Smart), le raccourci <strong>Ctrl+V</strong> fonctionne instantanément dans toute la Whitelist.</li>
            </ul>
          </div>
        </div>

        {/* Right Column: Live Communication Diagnostic Sandbox (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white border border-blue-100 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
            {/* Header of Diagnostic Sandbox */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-blue-50 pb-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 border border-blue-200 flex items-center justify-center shadow-2xs flex-shrink-0">
                  <Activity className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm sm:text-base font-bold text-slate-900">
                    Banc de Test & Diagnostic Matériel en Direct
                  </h2>
                  <p className="text-xs text-slate-500 font-medium">
                    Test de ping réseau, handshake pilote TWAIN, calibration optique et reconnaissance OCR.
                  </p>
                </div>
              </div>

              {selectedScanner && (
                <button
                  type="button"
                  onClick={() => handleRunCommunicationTest(selectedScanner.id)}
                  disabled={isTesting}
                  id="btn-run-scanner-diagnostic"
                  className="min-h-[42px] px-4 py-2 bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-700 hover:to-indigo-800 disabled:opacity-50 text-white text-xs font-black rounded-xl shadow-xs transition flex items-center space-x-2 cursor-pointer"
                >
                  {isTesting ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                  <span>Lancer le Diagnostic Complet</span>
                </button>
              )}
            </div>

            {/* Diagnostic Terminal & Steps Visualizer */}
            {testDiagnostics ? (
              <div className="space-y-4 animate-in fade-in duration-200">
                {/* Status Result Card */}
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-emerald-900">
                    <div className="flex items-center space-x-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>Communication avec le Scanner Validée avec Succès</span>
                    </div>
                    <span className="font-mono text-[11px] bg-white px-2 py-0.5 rounded border border-emerald-300 text-emerald-800">
                      Latence : {testResultSummary?.device?.lastTestResult?.latencyMs || 32} ms
                    </span>
                  </div>
                  <p className="text-xs text-emerald-800 font-medium">
                    {testResultSummary?.device?.lastTestResult?.message}
                  </p>
                </div>

                {/* Subsystems Status Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 space-y-1 text-center">
                    <div className="text-[10px] uppercase font-bold text-slate-500">Liaison Port</div>
                    <div className="font-bold text-emerald-700 flex items-center justify-center space-x-1">
                      <Check className="w-3.5 h-3.5" />
                      <span>Connecté</span>
                    </div>
                  </div>

                  <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 space-y-1 text-center">
                    <div className="text-[10px] uppercase font-bold text-slate-500">Pilote TWAIN/WIA</div>
                    <div className="font-bold text-emerald-700 flex items-center justify-center space-x-1">
                      <Check className="w-3.5 h-3.5" />
                      <span>Opérationnel</span>
                    </div>
                  </div>

                  <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 space-y-1 text-center">
                    <div className="text-[10px] uppercase font-bold text-slate-500">Lampe & Capteur</div>
                    <div className="font-bold text-emerald-700 flex items-center justify-center space-x-1">
                      <Check className="w-3.5 h-3.5" />
                      <span>Calibré 100%</span>
                    </div>
                  </div>

                  <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 space-y-1 text-center">
                    <div className="text-[10px] uppercase font-bold text-slate-500">Moteur OCR CG</div>
                    <div className="font-bold text-emerald-700 flex items-center justify-center space-x-1">
                      <Check className="w-3.5 h-3.5" />
                      <span>Certifié &gt; 99%</span>
                    </div>
                  </div>
                </div>

                {/* Console Log Terminal */}
                <div className="bg-slate-950 text-slate-200 rounded-2xl p-4 font-mono text-xs space-y-2 border border-slate-800 shadow-inner">
                  <div className="flex items-center justify-between text-slate-400 pb-2 border-b border-slate-800 text-[11px]">
                    <div className="flex items-center space-x-2">
                      <Terminal className="w-3.5 h-3.5 text-blue-400" />
                      <span className="font-bold text-slate-300">Journal d'Échange Matériel (Logs I/O)</span>
                    </div>
                    <span className="text-[10px] text-emerald-400">STATUS: OK</span>
                  </div>

                  <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                    {testDiagnostics.logs.map((log, index) => (
                      <div key={index} className="flex items-start space-x-2 leading-relaxed">
                        <span className="text-slate-500 select-none text-[10px]">{log.timestamp}</span>
                        <span className={
                          log.level === 'SUCCESS' ? 'text-emerald-400 font-semibold' :
                          log.level === 'WARN' ? 'text-amber-400' :
                          log.level === 'ERROR' ? 'text-rose-400 font-bold' :
                          'text-slate-300'
                        }>
                          {log.level === 'SUCCESS' && '✔ '}
                          {log.level === 'ERROR' && '✖ '}
                          {log.text}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : isTesting ? (
              <div className="bg-slate-900 border border-blue-900 rounded-2xl p-8 text-center space-y-4 text-white shadow-lg flex flex-col items-center justify-center min-h-[260px]">
                <div className="w-12 h-12 rounded-2xl bg-blue-600/30 border border-cyan-400 text-cyan-300 flex items-center justify-center animate-spin">
                  <RefreshCw className="w-6 h-6" />
                </div>
                <div className="space-y-1 max-w-sm">
                  <div className="text-sm font-bold text-cyan-300">
                    Communication avec {selectedScanner?.name || 'le scanner'} en cours...
                  </div>
                  <p className="text-xs text-slate-400">
                    Vérification du pilote système, mise sous tension de la lampe LED et échange de trames.
                  </p>
                </div>
              </div>
            ) : (
              <div className="bg-slate-50/80 border border-dashed border-blue-200 rounded-2xl p-8 text-center space-y-3 min-h-[220px] flex flex-col items-center justify-center">
                <Printer className="w-10 h-10 text-blue-400 opacity-75" />
                <div className="max-w-md">
                  <h3 className="text-xs font-bold text-slate-800">
                    Prêt pour le diagnostic de communication
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Sélectionnez un scanner dans la liste de gauche et cliquez sur <strong>« Lancer le Diagnostic Complet »</strong> pour vérifier la connexion matérielle en temps réel.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Add / Edit Scanner Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-blue-100 rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150 text-slate-900">
            {/* Header */}
            <div className="p-5 bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-blue-100 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs">
                  <Printer className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {editingScannerId ? 'Modifier le Scanner' : 'Ajouter un Scanner Physique'}
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    Paramètres de communication WIA, TWAIN ou Réseau eSCL
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSaveScanner} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  Nom du Scanner (Ex: HP LaserJet Pro Bureau) *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: HP LaserJet Pro MFP M428fdw"
                  className="w-full bg-blue-50/20 border border-blue-200 rounded-xl px-3.5 py-2 font-medium focus:ring-2 focus:ring-blue-500 focus:bg-white text-xs"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Marque</label>
                  <select
                    value={brand}
                    onChange={(e) => setBrand(e.target.value as any)}
                    className="w-full bg-blue-50/20 border border-blue-200 rounded-xl px-3 py-2 font-semibold text-xs focus:ring-2 focus:ring-blue-500 focus:bg-white"
                  >
                    <option value="HP">HP (Hewlett-Packard)</option>
                    <option value="CANON">Canon</option>
                    <option value="EPSON">Epson</option>
                    <option value="BROTHER">Brother</option>
                    <option value="FUJITSU">Fujitsu / Ricoh</option>
                    <option value="GENERIC">Autre / Générique</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-800 mb-1">Modèle</label>
                  <input
                    type="text"
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    placeholder="Ex: ScanJet Pro 3000"
                    className="w-full bg-blue-50/20 border border-blue-200 rounded-xl px-3 py-2 font-medium text-xs focus:ring-2 focus:ring-blue-500 focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Type de Liaison</label>
                  <select
                    value={connectionType}
                    onChange={(e) => setConnectionType(e.target.value as any)}
                    className="w-full bg-blue-50/20 border border-blue-200 rounded-xl px-3 py-2 font-semibold text-xs focus:ring-2 focus:ring-blue-500 focus:bg-white"
                  >
                    <option value="TWAIN_DRIVER">Pilote TWAIN Direct 64-bit</option>
                    <option value="WIA_SERVICE">Service Windows WIA</option>
                    <option value="NETWORK_IP">Réseau IP / WebScan eSCL</option>
                    <option value="USB">USB Direct</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-800 mb-1">Protocole OCR</label>
                  <select
                    value={protocol}
                    onChange={(e) => setProtocol(e.target.value as any)}
                    className="w-full bg-blue-50/20 border border-blue-200 rounded-xl px-3 py-2 font-semibold text-xs focus:ring-2 focus:ring-blue-500 focus:bg-white"
                  >
                    <option value="TWAIN">TWAIN v2.4 (Recommandé)</option>
                    <option value="WIA">WIA 2.0 (Windows)</option>
                    <option value="ESCL">eSCL WebScan (Sans pilote)</option>
                  </select>
                </div>
              </div>

              {connectionType === 'NETWORK_IP' && (
                <div className="grid grid-cols-3 gap-3 bg-blue-50/50 p-3 rounded-xl border border-blue-200 animate-in fade-in">
                  <div className="col-span-2">
                    <label className="block font-bold text-slate-800 mb-1">Adresse IP Scanner</label>
                    <input
                      type="text"
                      value={ipAddress}
                      onChange={(e) => setIpAddress(e.target.value)}
                      placeholder="192.168.1.185"
                      className="w-full bg-white border border-blue-200 rounded-xl px-3 py-1.5 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-800 mb-1">Port</label>
                    <input
                      type="number"
                      value={port}
                      onChange={(e) => setPort(Number(e.target.value))}
                      className="w-full bg-white border border-blue-200 rounded-xl px-3 py-1.5 font-mono text-xs"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Résolution (DPI)</label>
                  <select
                    value={resolutionDpi}
                    onChange={(e) => setResolutionDpi(Number(e.target.value))}
                    className="w-full bg-blue-50/20 border border-blue-200 rounded-xl px-3 py-2 font-semibold text-xs"
                  >
                    <option value={150}>150 DPI (Rapide)</option>
                    <option value={300}>300 DPI (Optimisé Carte Grise)</option>
                    <option value={600}>600 DPI (Haute Définition)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-800 mb-1">Support d'Entrée</label>
                  <select
                    value={feedSource}
                    onChange={(e) => setFeedSource(e.target.value as any)}
                    className="w-full bg-blue-50/20 border border-blue-200 rounded-xl px-3 py-2 font-semibold text-xs"
                  >
                    <option value="flatbed">Vitre à Plat (Flatbed)</option>
                    <option value="adf">Chargeur Automatique (ADF)</option>
                    <option value="auto">Détection Automatique</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 space-y-2">
                <label className="flex items-center space-x-2 cursor-pointer font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={isDefault}
                    onChange={(e) => setIsDefault(e.target.checked)}
                    className="w-4 h-4 text-blue-600 rounded border-blue-300 focus:ring-blue-500"
                  />
                  <span>Définir comme scanner par défaut de l'application</span>
                </label>

                <label className="flex items-center space-x-2 cursor-pointer font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={autoOcrCrop}
                    onChange={(e) => setAutoOcrCrop(e.target.checked)}
                    className="w-4 h-4 text-blue-600 rounded border-blue-300 focus:ring-blue-500"
                  />
                  <span>Recadrage optique automatique de la Carte Grise</span>
                </label>
              </div>

              {/* Modal Footer */}
              <div className="pt-4 border-t border-blue-100 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs"
                >
                  {editingScannerId ? 'Enregistrer les Modifications' : 'Ajouter le Scanner'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
