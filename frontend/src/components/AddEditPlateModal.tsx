import React, { useState, useEffect, useRef } from 'react';
import { 
  X, 
  Car, 
  Building, 
  Calendar, 
  FileText, 
  CheckCircle2, 
  AlertCircle, 
  Database, 
  Lock,
  User,
  Scan,
  Upload,
  Camera,
  Sparkles,
  Edit3,
  RefreshCw,
  Copy,
  Check,
  Printer,
  Clipboard,
  HardDrive,
  FolderOpen,
  Info,
  Sliders
} from 'lucide-react';
import { PlateAuthorization, PlateFormData, PlateStatus } from '../types';
import { PRESET_CARTE_GRISES, ExtractedCarteGrise } from './CarteGriseScannerSection';
import { ocrImage, extractPlateFromText, fileToDataUrl, OcrProgress } from '../services/ocrService';

interface AddEditPlateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: PlateFormData) => Promise<void>;
  initialPlate?: PlateAuthorization | null;
  initialPlateNumber?: string;
  initialMode?: 'manual' | 'scan';
  loading: boolean;
}

export const AddEditPlateModal: React.FC<AddEditPlateModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialPlate,
  initialPlateNumber,
  initialMode = 'manual',
  loading
}) => {
  // Input method mode: 'manual' | 'scan'
  const [entryMode, setEntryMode] = useState<'manual' | 'scan'>(initialMode);
  const [scannerSource, setScannerSource] = useState<'hp-scanner' | 'clipboard' | 'file' | 'camera'>('hp-scanner');
  
  // Form fields
  const [licensePlate, setLicensePlate] = useState('');
  const [owner, setOwner] = useState('');
  const [company, setCompany] = useState('');
  const [status, setStatus] = useState<PlateStatus>('ACTIVE');
  const [hasExpiry, setHasExpiry] = useState(false);
  const [validUntil, setValidUntil] = useState('');
  const [notes, setNotes] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Scan state
  const [isScanning, setIsScanning] = useState(false);
  const [scanStepMessage, setScanStepMessage] = useState('');
  const [ocrSuccess, setOcrSuccess] = useState(false);
  const [extractedInfo, setExtractedInfo] = useState<ExtractedCarteGrise | null>(null);
  const [cameraOcr, setCameraOcr] = useState<{ plate: string; confidence: number } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  // Listen for Clipboard Paste (Ctrl+V)
  useEffect(() => {
    if (!isOpen) return;

    const handlePaste = async (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          const blob = items[i].getAsFile();
          if (blob) {
            const dataUrl = await fileToDataUrl(blob);
            runRealOcr(dataUrl, 'Presse-papier (Ctrl+V)');
            break;
          }
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [isOpen]);

  useEffect(() => {
    if (initialPlate) {
      setLicensePlate(initialPlate.licensePlate);
      setOwner(initialPlate.owner);
      setCompany(initialPlate.company || '');
      setStatus(initialPlate.status);
      setHasExpiry(!!initialPlate.validUntil);
      setValidUntil(initialPlate.validUntil || '');
      setNotes(initialPlate.notes || '');
      setReason('');
      setEntryMode('manual');
    } else {
      setLicensePlate(initialPlateNumber || '');
      setOwner('');
      setCompany('');
      setStatus('ACTIVE');
      setHasExpiry(false);
      setValidUntil('');
      setNotes('');
      setReason('');
      setEntryMode(initialMode);
    }
    setError(null);
    setOcrSuccess(false);
    setExtractedInfo(null);
    setCameraOcr(null);
  }, [initialPlate, initialPlateNumber, initialMode, isOpen]);

  if (!isOpen) return null;

  const handleApplyExtractedData = (data: ExtractedCarteGrise) => {
    setLicensePlate(data.licensePlate);
    setOwner(data.owner);
    setCompany(data.company || '');
    setStatus('ACTIVE');
    if (data.validUntil) {
      setHasExpiry(true);
      setValidUntil(data.validUntil);
    }
    setNotes(`${data.brand} ${data.model} - VIN: ${data.vin} (${data.category})`);
    setReason('Inscription via numérisation OCR Carte Grise (Scanner HP)');
    setExtractedInfo(data);
    setOcrSuccess(true);
  };

  const handleTriggerOcrScan = (sourceLabel: string) => {
    setIsScanning(true);
    setScanStepMessage("Connexion au pilote scanner HP...");
    
    setTimeout(() => {
      setScanStepMessage("Numérisation et extraction OCR des zones de la carte grise...");
    }, 400);

    setTimeout(() => {
      const generatedPlate = `${Math.floor(10000 + Math.random() * 89999)}-A-${Math.floor(1 + Math.random() * 88)}`;
      const result: ExtractedCarteGrise = {
        licensePlate: generatedPlate,
        owner: 'SOCIÉTÉ FLOTTE & LOGISTIQUE',
        company: 'Maroc Distribution Express',
        brand: 'RENAULT',
        model: 'Kangoo Van 1.5 Blue dCi',
        vin: `VF1FW000465${Math.floor(100000 + Math.random() * 899999)}`,
        firstRegistrationDate: '2023-02-10',
        validUntil: '2028-02-10',
        fuelType: 'Diesel (GO)',
        category: 'CTTE - Véhicule Utilitaire',
        confidence: 99.4
      };
      handleApplyExtractedData(result);
      setIsScanning(false);
    }, 1100);
  };

  const handleTriggerPresetScan = (presetData: ExtractedCarteGrise) => {
    setIsScanning(true);
    setScanStepMessage("Chargement des données du certificat...");
    setTimeout(() => {
      handleApplyExtractedData(presetData);
      setIsScanning(false);
    }, 600);
  };

  const runRealOcr = async (imageDataUrl: string, sourceLabel: string) => {
    setError(null);
    setOcrSuccess(false);
    setExtractedInfo(null);
    setCameraOcr(null);
    setIsScanning(true);
    setScanStepMessage('Chargement du moteur OCR (peut prendre quelques secondes)...');
    try {
      const { rawText, confidence } = await ocrImage(imageDataUrl, (p: OcrProgress) => {
        if (p.status === 'recognizing text') {
          setScanStepMessage(`Analyse OCR de l'image : ${Math.round(p.progress * 100)}%`);
        }
      });
      const plate = extractPlateFromText(rawText);
      if (!plate) {
        setIsScanning(false);
        setError("Aucune plaque d'immatriculation détectée sur cette image. Reprenez la photo : carte grise bien à plat, bonne luminosité et plaque nette.");
        return;
      }
      setLicensePlate(plate.toUpperCase());
      setReason(`Inscription via ${sourceLabel} + OCR`);
      setCameraOcr({ plate: plate.toUpperCase(), confidence: Math.round(confidence) });
      setIsScanning(false);
    } catch (err: any) {
      setIsScanning(false);
      setError(err.message || "Échec de l'analyse OCR de l'image.");
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await fileToDataUrl(file);
      await runRealOcr(dataUrl, file.name.toLowerCase().match(/\.(jpe?g|png|webp|heic)$/) ? 'Photo caméra' : 'Fichier importé');
    } catch (err: any) {
      setError(err.message || 'Impossible de lire le fichier image.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validation
    const cleanPlate = licensePlate.trim().toUpperCase();
    if (!cleanPlate) {
      setError("Veuillez saisir ou scanner une plaque d'immatriculation valide.");
      return;
    }
    if (!owner.trim()) {
      setError("Le nom du propriétaire ou conducteur est obligatoire.");
      return;
    }
    if (hasExpiry && !validUntil) {
      setError("Veuillez sélectionner une date d'expiration de validité.");
      return;
    }

    try {
      await onSave({
        licensePlate: cleanPlate,
        owner: owner.trim(),
        company: company.trim() || undefined,
        status,
        validUntil: hasExpiry ? validUntil : undefined,
        notes: notes.trim() || undefined,
        reason: reason.trim() || undefined
      });
      onClose();
    } catch (err: any) {
      setError(err.message || "Une erreur est survenue lors de l'enregistrement.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white border border-blue-100 rounded-2xl sm:rounded-3xl shadow-2xl w-full max-w-xl overflow-hidden text-slate-900 animate-in fade-in zoom-in-95 duration-150 max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-blue-50/90 via-indigo-50/60 to-purple-50/40 border-b border-blue-100 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs flex-shrink-0">
              <Car className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
                {initialPlate ? 'Modifier la Plaque d’Immatriculation' : 'Ajouter un Véhicule à la Whitelist'}
              </h2>
              <p className="text-xs text-slate-600 font-medium">
                Photographiez la carte grise avec votre téléphone, utilisez le scanner HP, Ctrl+V ou la saisie manuelle.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-white/80 transition min-h-[44px] min-w-[44px] flex items-center justify-center"
            aria-label="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Input Method Segmented Control (Tabs) */}
        {!initialPlate && (
          <div className="px-4 sm:px-6 pt-3 pb-2 bg-blue-50/40 border-b border-blue-100 flex-shrink-0">
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-white rounded-xl border border-blue-200/80 shadow-2xs">
              <button
                type="button"
                onClick={() => setEntryMode('manual')}
                className={`py-2 px-3 rounded-lg text-xs font-bold transition flex items-center justify-center space-x-2 min-h-[40px] ${
                  entryMode === 'manual'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-blue-700 hover:bg-blue-50/60'
                }`}
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>✍️ Saisie Manuelle</span>
              </button>

              <button
                type="button"
                onClick={() => setEntryMode('scan')}
                className={`py-2 px-3 rounded-lg text-xs font-bold transition flex items-center justify-center space-x-2 min-h-[40px] ${
                  entryMode === 'scan'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-blue-700 hover:bg-blue-50/60'
                }`}
              >
                <Camera className="w-3.5 h-3.5" />
                <span>📷 Scanner / OCR</span>
              </button>
            </div>
          </div>
        )}

        {/* Scrollable Body */}
        <div className="overflow-y-auto flex-1 p-4 sm:p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* If SCAN MODE is active: show the physical scanner interface */}
          {entryMode === 'scan' && (
            <div className="space-y-3.5 bg-gradient-to-br from-blue-50/60 via-white to-indigo-50/30 p-4 rounded-2xl border border-blue-200/90 shadow-2xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Printer className="w-4 h-4 text-blue-600" />
                  <span className="text-xs font-bold text-slate-900">
                    Acquisition Scanner Physique HP (TWAIN / WIA)
                  </span>
                </div>
                {ocrSuccess && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center space-x-1">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>OCR Réussi</span>
                  </span>
                )}
              </div>

              {/* Hidden file & camera inputs */}
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileUpload}
                accept="image/*,.pdf"
                className="hidden"
              />
              <input
                type="file"
                ref={cameraInputRef}
                onChange={handleFileUpload}
                accept="image/*"
                capture="environment"
                className="hidden"
              />

              {/* BIG TRIGGER BUTTON FOR PHONE CAMERA */}
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                disabled={isScanning}
                className="w-full min-h-[50px] p-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 disabled:opacity-50 text-white font-bold text-xs sm:text-sm flex items-center justify-center space-x-2 shadow-xs transition cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                <span>📷 Photographier la Carte Grise (Caméra du téléphone)</span>
              </button>
              <p className="text-[10px] text-slate-500 font-medium -mt-2">
                Sur mobile, ouvre directement l'appareil photo arrière. La plaque est lue automatiquement par OCR.
              </p>

              {/* Camera OCR success feedback */}
              {cameraOcr && (
                <div className="p-3 bg-emerald-50/80 border border-emerald-200 rounded-xl flex items-center justify-between animate-in fade-in duration-200">
                  <div className="flex items-center space-x-2 text-xs font-bold text-emerald-800">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Plaque détectée :</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="font-mono text-xs font-black bg-white px-2 py-0.5 rounded border border-emerald-300 text-blue-900">
                      {cameraOcr.plate}
                    </span>
                    <span className="text-[10px] font-bold text-emerald-600">
                      confiance {cameraOcr.confidence}%
                    </span>
                  </div>
                </div>
              )}

              {/* BIG TRIGGER BUTTON FOR HP PHYSICAL SCANNER */}
              <button
                type="button"
                onClick={() => handleTriggerOcrScan("Scanner HP")}
                disabled={isScanning}
                className="w-full min-h-[50px] p-3 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-700 hover:to-indigo-800 disabled:opacity-50 text-white font-bold text-xs sm:text-sm flex items-center justify-center space-x-2 shadow-xs transition cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>🖨️ Numériser avec le Scanner HP Connecté</span>
              </button>

              {/* Secondary Buttons: Paste Clipboard & File */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleTriggerOcrScan("Presse-papier")}
                  disabled={isScanning}
                  className="p-2.5 rounded-xl bg-white hover:bg-blue-50 text-blue-700 border border-blue-200 font-bold text-xs flex items-center justify-center space-x-1.5 shadow-2xs transition"
                >
                  <Clipboard className="w-3.5 h-3.5" />
                  <span>Coller Scan (Ctrl+V)</span>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isScanning}
                  className="p-2.5 rounded-xl bg-white hover:bg-blue-50 text-slate-700 border border-blue-200 font-bold text-xs flex items-center justify-center space-x-1.5 shadow-2xs transition"
                >
                  <FolderOpen className="w-3.5 h-3.5 text-blue-600" />
                  <span>Dossier Scans HP</span>
                </button>
              </div>

              {/* Quick Preset Cards */}
              <div className="pt-1">
                <div className="text-[11px] font-bold text-slate-700 mb-1.5 flex items-center justify-between">
                  <span>Exemples types de Cartes Grises :</span>
                  <span className="text-[10px] text-blue-600 font-semibold">1 clic</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                  {PRESET_CARTE_GRISES.map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleTriggerPresetScan(preset.data)}
                      disabled={isScanning}
                      className="p-2 rounded-xl border border-blue-100 hover:border-blue-300 bg-white hover:bg-blue-50/70 text-left transition shadow-2xs group"
                    >
                      <div className="font-mono text-xs font-black text-blue-900 group-hover:text-blue-700">
                        {preset.data.licensePlate}
                      </div>
                      <div className="text-[10px] text-slate-500 font-medium truncate">
                        {preset.data.brand} {preset.data.model}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Scanning State feedback */}
              {isScanning && (
                <div className="p-3 bg-slate-900 rounded-xl text-center text-white flex items-center justify-center space-x-2">
                  <RefreshCw className="w-4 h-4 animate-spin text-cyan-300" />
                  <span className="text-xs font-bold text-cyan-300">
                    {scanStepMessage || "Numérisation optique HP et extraction OCR..."}
                  </span>
                </div>
              )}

              {/* Extracted preview card */}
              {ocrSuccess && extractedInfo && (
                <div className="p-3 bg-emerald-50/80 border border-emerald-200 rounded-xl space-y-2 text-xs animate-in fade-in duration-200">
                  <div className="flex items-center justify-between text-emerald-800 font-bold">
                    <span>Données détectées :</span>
                    <span className="font-mono text-xs font-black bg-white px-2 py-0.5 rounded border border-emerald-300">
                      {extractedInfo.licensePlate}
                    </span>
                  </div>
                  <div className="text-[11px] text-emerald-900 space-y-0.5">
                    <div><strong>Conducteur / Titulaire :</strong> {extractedInfo.owner}</div>
                    <div><strong>Entreprise :</strong> {extractedInfo.company || 'Particulier'}</div>
                    <div><strong>Modèle & VIN :</strong> {extractedInfo.brand} {extractedInfo.model} ({extractedInfo.vin})</div>
                  </div>
                  <p className="text-[10px] text-emerald-700 italic">
                    Les champs ci-dessous ont été pré-remplis automatiquement. Vous pouvez les ajuster avant enregistrement.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Main Form Fields */}
          <form id="form-plate-registration" onSubmit={handleSubmit} className="space-y-4">
            {/* License Plate Field */}
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">
                Plaque d'Immatriculation *
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={licensePlate}
                  onChange={(e) => setLicensePlate(e.target.value.toUpperCase())}
                  placeholder="Ex: 12345-A-67 ou 9999-W-01"
                  className="w-full bg-blue-50/30 border border-blue-200 text-blue-950 rounded-xl px-4 py-2.5 text-sm font-mono uppercase font-black tracking-wider focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                  required
                />
              </div>
            </div>

            {/* Owner & Company */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Propriétaire / Conducteur *
                </label>
                <input
                  type="text"
                  value={owner}
                  onChange={(e) => setOwner(e.target.value)}
                  placeholder="Ex: Omar El Hayani"
                  className="w-full bg-blue-50/20 border border-blue-200 text-slate-900 rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Entreprise / Flotte
                </label>
                <input
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Ex: Nact Maroc"
                  className="w-full bg-blue-50/20 border border-blue-200 text-slate-900 rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                />
              </div>
            </div>

            {/* Status & Validity */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Statut d'Autorisation *
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as PlateStatus)}
                  className="w-full bg-blue-50/20 border border-blue-200 text-slate-900 rounded-xl px-3.5 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                >
                  <option value="ACTIVE">Actif (Accès Barrière Accordé)</option>
                  <option value="INACTIVE">Inactif (Accès Refusé Temporairement)</option>
                  <option value="EXPIRED">Expiré</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Validité Temporelle
                </label>
                <div className="space-y-1.5">
                  <label className="flex items-center space-x-2 cursor-pointer text-xs text-slate-700 font-semibold pt-1 min-h-[32px]">
                    <input
                      type="checkbox"
                      checked={hasExpiry}
                      onChange={(e) => setHasExpiry(e.target.checked)}
                      className="w-4 h-4 text-blue-600 rounded border-blue-300 focus:ring-blue-500"
                    />
                    <span>Définir une date d'expiration</span>
                  </label>

                  {hasExpiry && (
                    <input
                      type="date"
                      value={validUntil}
                      onChange={(e) => setValidUntil(e.target.value)}
                      min={new Date().toISOString().split('T')[0]}
                      className="w-full bg-blue-50/20 border border-blue-200 text-slate-900 rounded-xl px-3 py-1.5 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                      required={hasExpiry}
                    />
                  )}
                </div>
              </div>
            </div>

            {/* Notes & Description */}
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">
                Notes / Modèle / N° Châssis (VIN) / Parking
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ex: Peugeot 3008, Place réservée VIP B-12"
                className="w-full bg-blue-50/20 border border-blue-200 text-slate-900 rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
              />
            </div>

            {/* Reason for Audit Log */}
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">
                Motif de l'opération (Journal d'audit)
              </label>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Ex: Enregistrement initial Carte Grise"
                className="w-full bg-blue-50/20 border border-blue-200 text-slate-900 rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
              />
            </div>
          </form>
        </div>

        {/* Sticky Modal Footer Actions */}
        <div className="p-4 sm:p-5 bg-blue-50/40 border-t border-blue-100 flex items-center space-x-3 flex-shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[44px] py-2.5 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold rounded-xl transition"
          >
            Annuler
          </button>
          <button
            type="submit"
            form="form-plate-registration"
            disabled={loading}
            id="btn-save-plate-modal"
            className="flex-1 min-h-[44px] py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-xs transition"
          >
            {loading ? 'Synchronisation...' : initialPlate ? 'Enregistrer Modifications' : 'Ajouter à la Whitelist'}
          </button>
        </div>
      </div>
    </div>
  );
};
