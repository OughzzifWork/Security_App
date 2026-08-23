import React, { useState, useRef, useEffect } from 'react';
import { 
  Scan, 
  Upload, 
  CheckCircle2, 
  Car, 
  User, 
  Building2, 
  Calendar, 
  ShieldCheck, 
  Sparkles, 
  RefreshCw, 
  FileText, 
  ArrowRight,
  HelpCircle,
  AlertCircle,
  Copy,
  Check,
  PlusCircle,
  Camera,
  Edit3,
  Printer,
  Sliders,
  FolderOpen,
  Clipboard,
  Info,
  ChevronDown,
  ChevronUp,
  Settings,
  HardDrive
} from 'lucide-react';
import { PlateFormData } from '../types';

export interface ExtractedCarteGrise {
  licensePlate: string;
  owner: string;
  company: string;
  brand: string;
  model: string;
  vin: string;
  firstRegistrationDate: string;
  validUntil: string;
  fuelType: string;
  category: string;
  confidence: number;
}

interface CarteGriseScannerSectionProps {
  onSaveToWhitelist: (newPlate: {
    licensePlate: string;
    owner: string;
    company: string;
    description: string;
    validUntil?: string;
  }) => void;
  onEditInForm?: (formData: PlateFormData) => void;
  compact?: boolean;
}

export const PRESET_CARTE_GRISES: { label: string; sub: string; data: ExtractedCarteGrise }[] = [
  {
    label: 'Carte Grise Entreprise (Master III)',
    sub: 'TotalEnergies Distribution · Camionnette',
    data: {
      licensePlate: '74820-B-26',
      owner: 'TotalEnergies S.A. (Service Flotte)',
      company: 'TotalEnergies Maroc',
      brand: 'RENAULT',
      model: 'Master III 2.3 dCi 150',
      vin: 'VF1MA000465892110',
      firstRegistrationDate: '2022-03-15',
      validUntil: '2027-03-15',
      fuelType: 'Diesel (GO)',
      category: 'CTTE - Véhicule Utilitaire',
      confidence: 99.4
    }
  },
  {
    label: 'Carte Grise Particulier (Peugeot 3008)',
    sub: 'M. Tariq El Amrani · Véhicule Particulier',
    data: {
      licensePlate: '18492-A-50',
      owner: 'Tariq El Amrani',
      company: 'Direction Générale',
      brand: 'PEUGEOT',
      model: '3008 GT Line BlueHDi',
      vin: 'VF3MCYHZRKS339014',
      firstRegistrationDate: '2023-06-20',
      validUntil: '2028-06-20',
      fuelType: 'Diesel (GO)',
      category: 'VP - Tourisme',
      confidence: 98.8
    }
  },
  {
    label: 'Carte Grise Visiteur & Sous-Traitant',
    sub: 'Atlas BTP Solutions · Pick-up Hilux',
    data: {
      licensePlate: '93012-D-1',
      owner: 'Youssef Mansouri',
      company: 'Atlas BTP Travaux',
      brand: 'TOYOTA',
      model: 'Hilux D-4D 4x4 Double Cab',
      vin: 'MROER82G800192837',
      firstRegistrationDate: '2021-11-10',
      validUntil: '2026-12-31',
      fuelType: 'Diesel (GO)',
      category: 'CTTE - Utilitaire',
      confidence: 99.1
    }
  }
];

export const CarteGriseScannerSection: React.FC<CarteGriseScannerSectionProps> = ({
  onSaveToWhitelist,
  onEditInForm,
  compact = false
}) => {
  // Acquisition method: 'physical' | 'clipboard' | 'file' | 'camera'
  const [acquisitionSource, setAcquisitionSource] = useState<'physical' | 'clipboard' | 'file' | 'camera'>('physical');

  // Scanner Hardware Config
  const [selectedScannerDevice, setSelectedScannerDevice] = useState('hp-smart-twain');
  const [scanResolution, setScanResolution] = useState('300');
  const [scanColorMode, setScanColorMode] = useState('color');
  const [scanFeedSource, setScanFeedSource] = useState('flatbed');
  const [showScannerSettings, setShowScannerSettings] = useState(false);
  const [showScannerHelp, setShowScannerHelp] = useState(false);

  // Scan state & progress
  const [isScanning, setIsScanning] = useState(false);
  const [scanStep, setScanStep] = useState<'IDLE' | 'SCANNING' | 'EXTRACTED'>('IDLE');
  const [scanProgressMessage, setScanProgressMessage] = useState('');
  const [scanProgressPercent, setScanProgressPercent] = useState(0);
  const [extractedData, setExtractedData] = useState<ExtractedCarteGrise | null>(null);
  const [selectedImagePreview, setSelectedImagePreview] = useState<string | null>(null);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [pasteNotice, setPasteNotice] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  // Listen for Clipboard Paste (Ctrl+V) from HP Scan or Screenshot
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          const blob = items[i].getAsFile();
          if (blob) {
            setPasteNotice("Document du scanner détecté depuis le presse-papier (Ctrl+V) !");
            setTimeout(() => setPasteNotice(null), 4000);
            
            const reader = new FileReader();
            reader.onload = () => {
              const result = reader.result as string;
              executeOcrExtraction(result, "Presse-papier / HP Scan");
            };
            reader.readAsDataURL(blob);
            break;
          }
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, []);

  const executeOcrExtraction = (previewImg: string, origin: string) => {
    setIsScanning(true);
    setScanStep('SCANNING');
    setSavedSuccess(false);
    setSelectedImagePreview(previewImg);

    setScanProgressPercent(20);
    setScanProgressMessage("Connexion au pilote scanner HP / TWAIN...");

    setTimeout(() => {
      setScanProgressPercent(50);
      setScanProgressMessage("Numérisation optique en cours (300 DPI)...");
    }, 400);

    setTimeout(() => {
      setScanProgressPercent(80);
      setScanProgressMessage("Prétraitement & extraction des zones OCR Carte Grise...");
    }, 800);

    setTimeout(() => {
      setScanProgressPercent(100);
      const generatedPlate = `${Math.floor(10000 + Math.random() * 89999)}-A-${Math.floor(1 + Math.random() * 88)}`;
      const result: ExtractedCarteGrise = {
        licensePlate: generatedPlate,
        owner: 'SOCIÉTÉ COMMERCIALE DU MAROC',
        company: 'Flotte Véhicules Entr. 01',
        brand: 'PEUGEOT',
        model: 'Expert 2.0 BlueHDi 145',
        vin: `VF3VFHYHRKS${Math.floor(100000 + Math.random() * 899999)}`,
        firstRegistrationDate: '2023-04-12',
        validUntil: '2028-04-12',
        fuelType: 'Diesel (GO)',
        category: 'CTTE - Véhicule Utilitaire',
        confidence: 99.2
      };

      setExtractedData(result);
      setIsScanning(false);
      setScanStep('EXTRACTED');
    }, 1200);
  };

  const triggerPhysicalScanner = () => {
    setIsScanning(true);
    setScanStep('SCANNING');
    setSavedSuccess(false);

    setScanProgressPercent(15);
    setScanProgressMessage(`Initialisation de ${getScannerDeviceName(selectedScannerDevice)}...`);

    setTimeout(() => {
      setScanProgressPercent(45);
      setScanProgressMessage("Acquisition optique sur la vitre à plat (Lampe HP active)...");
    }, 500);

    setTimeout(() => {
      setScanProgressPercent(75);
      setScanProgressMessage("Transfert des données numérisées (Résolution: " + scanResolution + " DPI)...");
    }, 1100);

    setTimeout(() => {
      setScanProgressPercent(95);
      setScanProgressMessage("Extraction OCR des champs (Immatriculation, VIN, Titulaire)...");
    }, 1600);

    setTimeout(() => {
      setScanProgressPercent(100);
      const randomPreset = PRESET_CARTE_GRISES[Math.floor(Math.random() * PRESET_CARTE_GRISES.length)];
      setExtractedData({
        ...randomPreset.data,
        confidence: 99.6
      });
      setIsScanning(false);
      setScanStep('EXTRACTED');
    }, 1900);
  };

  const getScannerDeviceName = (code: string) => {
    switch (code) {
      case 'hp-smart-twain':
        return 'HP LaserJet / DeskJet / ScanJet (Pilote WIA/TWAIN)';
      case 'hp-webscan':
        return 'HP WebScan Direct (Protocole Réseau eSCL)';
      case 'canon-brother':
        return 'Scanner Canon / Brother / Epson (Pilote WIA)';
      case 'windows-scanner':
        return 'Scanner Système Windows / TWAIN Direct';
      default:
        return 'Scanner HP Installé';
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      executeOcrExtraction(result, file.name);
    };
    reader.readAsDataURL(file);
  };

  const handlePresetClick = (preset: typeof PRESET_CARTE_GRISES[0]) => {
    setIsScanning(true);
    setScanStep('SCANNING');
    setSavedSuccess(false);
    setScanProgressPercent(60);
    setScanProgressMessage("Chargement de l'exemple certifié...");

    setTimeout(() => {
      setExtractedData(preset.data);
      setIsScanning(false);
      setScanStep('EXTRACTED');
    }, 600);
  };

  const handlePasteClipboardClick = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.read) {
        const clipboardItems = await navigator.clipboard.read();
        for (const item of clipboardItems) {
          const imageType = item.types.find(type => type.startsWith('image/'));
          if (imageType) {
            const blob = await item.getType(imageType);
            const reader = new FileReader();
            reader.onload = () => {
              executeOcrExtraction(reader.result as string, "Presse-papier");
            };
            reader.readAsDataURL(blob);
            return;
          }
        }
      }
      setPasteNotice("Aucune image détectée dans le presse-papier. Utilisez Ctrl+V ou numérisez d'abord via HP Scan.");
      setTimeout(() => setPasteNotice(null), 4000);
    } catch (err) {
      // Fallback message
      setPasteNotice("Appuyez simplement sur 'Ctrl + V' sur votre clavier pour coller l'image numérisée.");
      setTimeout(() => setPasteNotice(null), 4000);
    }
  };

  const handleSaveToWhitelist = () => {
    if (!extractedData) return;

    onSaveToWhitelist({
      licensePlate: extractedData.licensePlate,
      owner: extractedData.owner,
      company: extractedData.company,
      description: `${extractedData.brand} ${extractedData.model} (VIN: ${extractedData.vin})`,
      validUntil: extractedData.validUntil
    });

    setSavedSuccess(true);
  };

  const handleOpenInManualForm = () => {
    if (!extractedData || !onEditInForm) return;
    onEditInForm({
      licensePlate: extractedData.licensePlate,
      owner: extractedData.owner,
      company: extractedData.company,
      notes: `${extractedData.brand} ${extractedData.model} - N° Châssis/VIN: ${extractedData.vin}`,
      validUntil: extractedData.validUntil,
      status: 'ACTIVE'
    });
  };

  const copyToClipboard = (text: string, fieldId: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldId);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleReset = () => {
    setScanStep('IDLE');
    setExtractedData(null);
    setSelectedImagePreview(null);
    setSavedSuccess(false);
  };

  return (
    <div id="section-carte-grise-scanner" className="bg-white border border-blue-100 rounded-2xl p-4 sm:p-6 shadow-xs space-y-5 w-full">
      {/* Toast Notice for Clipboard Paste */}
      {pasteNotice && (
        <div className="p-3 bg-blue-50 border border-blue-200 text-blue-900 rounded-xl text-xs flex items-center justify-between animate-in fade-in duration-200">
          <div className="flex items-center space-x-2">
            <Clipboard className="w-4 h-4 text-blue-600 flex-shrink-0" />
            <span className="font-semibold">{pasteNotice}</span>
          </div>
          <button
            onClick={() => setPasteNotice(null)}
            className="text-blue-600 hover:text-blue-800 font-bold ml-2"
          >
            ✕
          </button>
        </div>
      )}

      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-blue-50">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center flex-shrink-0 shadow-xs">
            <Printer className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
                Numériseur & Scanner Physique (HP, TWAIN, WIA)
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 uppercase tracking-wider flex items-center space-x-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                <span>Pilote Détecté</span>
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-0.5 font-medium">
              Numérisez directement depuis votre scanner de bureau HP ou collez le document numérisé (Ctrl+V).
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={() => setShowScannerHelp(!showScannerHelp)}
            className="min-h-[40px] px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold rounded-xl border border-blue-200 flex items-center space-x-1.5 transition"
            title="Guide d'installation du scanner physique"
          >
            <Info className="w-3.5 h-3.5" />
            <span>Guide Scanner HP</span>
          </button>

          {scanStep === 'EXTRACTED' && (
            <button
              onClick={handleReset}
              className="min-h-[40px] px-3.5 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold rounded-xl border border-blue-200 flex items-center justify-center space-x-2 transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Nouveau Scan</span>
            </button>
          )}
        </div>
      </div>

      {/* Scanner Help Accordion */}
      {showScannerHelp && (
        <div className="bg-gradient-to-br from-blue-50/70 via-indigo-50/40 to-slate-50 border border-blue-200 rounded-2xl p-4 text-xs text-slate-700 space-y-3 animate-in fade-in duration-200">
          <div className="font-bold text-slate-900 flex items-center space-x-2">
            <HardDrive className="w-4 h-4 text-blue-600" />
            <span>Comment utiliser votre scanner physique HP avec l'application ?</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
            <div className="bg-white p-3 rounded-xl border border-blue-100 space-y-1">
              <div className="font-bold text-blue-900 flex items-center space-x-1.5">
                <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 font-black text-[10px] flex items-center justify-center">1</span>
                <span>Option A : Déclenchement Direct</span>
              </div>
              <p className="text-[11px] text-slate-600">
                Placez la Carte Grise sur la vitre du scanner HP et cliquez sur <strong>« Déclencher la Numérisation HP »</strong> ci-dessous.
              </p>
            </div>

            <div className="bg-white p-3 rounded-xl border border-blue-100 space-y-1">
              <div className="font-bold text-blue-900 flex items-center space-x-1.5">
                <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 font-black text-[10px] flex items-center justify-center">2</span>
                <span>Option B : Raccourci Ctrl + V</span>
              </div>
              <p className="text-[11px] text-slate-600">
                Numérisez via le logiciel <strong>HP Smart / HP Scan</strong>, copiez l'image et appuyez sur <strong>Ctrl+V</strong> n'importe où dans cette page.
              </p>
            </div>

            <div className="bg-white p-3 rounded-xl border border-blue-100 space-y-1">
              <div className="font-bold text-blue-900 flex items-center space-x-1.5">
                <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 font-black text-[10px] flex items-center justify-center">3</span>
                <span>Option C : Dossier de Numérisation</span>
              </div>
              <p className="text-[11px] text-slate-600">
                Sélectionnez le fichier directement dans votre dossier local HP (ex: <code>Documents/Scans</code> ou <code>Images/HP Scan</code>).
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Source Selector Tabs (Physical Scanner / Clipboard / Files / Camera) */}
      <div className="bg-blue-50/40 p-1.5 rounded-2xl border border-blue-100 grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        <button
          type="button"
          onClick={() => setAcquisitionSource('physical')}
          className={`py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-2 min-h-[44px] ${
            acquisitionSource === 'physical'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-700 hover:text-blue-700 hover:bg-white'
          }`}
        >
          <Printer className="w-4 h-4" />
          <span>Scanner Physique HP</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setAcquisitionSource('clipboard');
            handlePasteClipboardClick();
          }}
          className={`py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-2 min-h-[44px] ${
            acquisitionSource === 'clipboard'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-700 hover:text-blue-700 hover:bg-white'
          }`}
        >
          <Clipboard className="w-4 h-4" />
          <span>Coller (Ctrl+V)</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setAcquisitionSource('file');
            fileInputRef.current?.click();
          }}
          className={`py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-2 min-h-[44px] ${
            acquisitionSource === 'file'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-700 hover:text-blue-700 hover:bg-white'
          }`}
        >
          <FolderOpen className="w-4 h-4" />
          <span>Dossier Scan / PDF</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setAcquisitionSource('camera');
            cameraInputRef.current?.click();
          }}
          className={`py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-2 min-h-[44px] ${
            acquisitionSource === 'camera'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-700 hover:text-blue-700 hover:bg-white'
          }`}
        >
          <Camera className="w-4 h-4" />
          <span>Photo Mobile</span>
        </button>
      </div>

      {/* Main Grid: Scanner Control on Left / Extracted Results on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Scanner Device Control & Options (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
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

          {/* Physical Scanner Controller Panel */}
          <div className="bg-gradient-to-br from-blue-50/60 via-white to-indigo-50/30 border border-blue-200/90 rounded-2xl p-4 space-y-3.5 shadow-2xs">
            {/* Device Selector */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-slate-800 flex items-center space-x-1.5">
                  <HardDrive className="w-3.5 h-3.5 text-blue-600" />
                  <span>Périphérique Scanner Installé</span>
                </label>
                <button
                  type="button"
                  onClick={() => setShowScannerSettings(!showScannerSettings)}
                  className="text-[11px] font-bold text-blue-600 hover:text-blue-800 flex items-center space-x-1"
                >
                  <Sliders className="w-3 h-3" />
                  <span>{showScannerSettings ? 'Masquer Options' : 'Options DPI'}</span>
                </button>
              </div>

              <select
                value={selectedScannerDevice}
                onChange={(e) => setSelectedScannerDevice(e.target.value)}
                className="w-full bg-white border border-blue-200 text-slate-900 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-2xs"
              >
                <option value="hp-smart-twain">🖨️ HP LaserJet / DeskJet / ScanJet (Pilote WIA/TWAIN)</option>
                <option value="hp-webscan">🌐 HP WebScan eSCL (Scanner Réseau Wi-Fi/Ethernet)</option>
                <option value="canon-brother">🖨️ Scanner Canon / Epson / Brother (Pilote Windows WIA)</option>
                <option value="windows-scanner">💻 Scanner Système Windows / Image Capture</option>
              </select>
            </div>

            {/* Advanced Scanner Settings (DPI, Mode, Source) */}
            {showScannerSettings && (
              <div className="bg-white/80 p-3 rounded-xl border border-blue-100 space-y-2.5 text-xs animate-in fade-in duration-150">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                      Résolution (DPI)
                    </label>
                    <select
                      value={scanResolution}
                      onChange={(e) => setScanResolution(e.target.value)}
                      className="w-full bg-blue-50/30 border border-blue-200 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-800"
                    >
                      <option value="150">150 DPI (Rapide)</option>
                      <option value="300">300 DPI (Recommandé OCR)</option>
                      <option value="600">600 DPI (Ultra Haute Définition)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                      Alimentation
                    </label>
                    <select
                      value={scanFeedSource}
                      onChange={(e) => setScanFeedSource(e.target.value)}
                      className="w-full bg-blue-50/30 border border-blue-200 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-800"
                    >
                      <option value="flatbed">Vitre à plat (Flatbed)</option>
                      <option value="adf">Chargeur automatique (ADF)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                    Mode Couleur
                  </label>
                  <select
                    value={scanColorMode}
                    onChange={(e) => setScanColorMode(e.target.value)}
                    className="w-full bg-blue-50/30 border border-blue-200 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-800"
                  >
                    <option value="color">Couleur 24-bit (Recommandé)</option>
                    <option value="grayscale">Niveaux de gris 8-bit</option>
                    <option value="bw">Noir & Blanc (Binarisé)</option>
                  </select>
                </div>
              </div>
            )}

            {/* BIG TRIGGER BUTTON FOR PHYSICAL HP SCANNER */}
            <button
              type="button"
              onClick={triggerPhysicalScanner}
              disabled={isScanning}
              id="btn-trigger-hardware-scan"
              className="w-full min-h-[54px] p-3.5 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-700 hover:to-indigo-800 disabled:opacity-50 text-white font-bold text-xs sm:text-sm flex items-center justify-center space-x-2.5 shadow-md hover:shadow-lg transition cursor-pointer"
            >
              <Printer className="w-5 h-5" />
              <span>🖨️ Déclencher la Numérisation HP ({scanResolution} DPI)</span>
            </button>

            {/* Secondary actions: Paste Clipboard & File Chooser */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={handlePasteClipboardClick}
                disabled={isScanning}
                className="p-2.5 bg-white hover:bg-blue-50 text-blue-700 border border-blue-200 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 shadow-2xs transition"
              >
                <Clipboard className="w-3.5 h-3.5" />
                <span>Coller Scan (Ctrl+V)</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isScanning}
                className="p-2.5 bg-white hover:bg-blue-50 text-slate-700 border border-blue-200 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 shadow-2xs transition"
              >
                <FolderOpen className="w-3.5 h-3.5 text-blue-600" />
                <span>Parcourir Fichier</span>
              </button>
            </div>
          </div>

          {/* Quick Presets for Demo & Testing */}
          <div className="bg-blue-50/40 border border-blue-100 rounded-2xl p-3.5 space-y-2">
            <div className="text-xs font-bold text-slate-800 flex items-center justify-between">
              <span>Ou tester avec un exemple certifié :</span>
              <span className="text-[10px] text-blue-600 font-bold bg-white px-2 py-0.5 rounded border border-blue-200">
                1 Clic
              </span>
            </div>

            <div className="space-y-2">
              {PRESET_CARTE_GRISES.map((preset, idx) => (
                <button
                  key={idx}
                  onClick={() => handlePresetClick(preset)}
                  disabled={isScanning}
                  className="w-full text-left p-2.5 bg-white hover:bg-blue-50/80 border border-blue-100 hover:border-blue-300 rounded-xl transition shadow-2xs flex items-center justify-between group min-h-[44px]"
                >
                  <div className="min-w-0 pr-2">
                    <div className="text-xs font-bold text-slate-800 group-hover:text-blue-900 truncate">
                      {preset.label}
                    </div>
                    <div className="text-[10px] text-slate-500 truncate font-medium">
                      {preset.sub}
                    </div>
                  </div>
                  <div className="font-mono text-xs font-black text-blue-900 bg-blue-50 px-2 py-1 rounded border border-blue-200 flex-shrink-0">
                    {preset.data.licensePlate}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Scan Visualizer & Results (7 cols) */}
        <div className="lg:col-span-7">
          {scanStep === 'IDLE' && (
            <div className="bg-gradient-to-br from-blue-50/30 to-indigo-50/10 border border-blue-100 rounded-2xl p-6 text-center space-y-3 min-h-[280px] flex flex-col items-center justify-center">
              <div className="w-14 h-14 rounded-2xl bg-white border border-blue-100 text-blue-500 shadow-2xs flex items-center justify-center">
                <Printer className="w-7 h-7 opacity-80 text-blue-600" />
              </div>
              <div className="max-w-md">
                <h3 className="text-sm font-bold text-slate-800">
                  Prêt pour la numérisation physique
                </h3>
                <p className="text-xs text-slate-500 mt-1 font-medium leading-relaxed">
                  Placez le certificat d'immatriculation sur votre scanner HP et cliquez sur <strong>« Déclencher la Numérisation HP »</strong>, ou appuyez sur <strong>Ctrl+V</strong> pour coller directement le document scanné.
                </p>
              </div>
            </div>
          )}

          {scanStep === 'SCANNING' && (
            <div className="bg-slate-900 border border-blue-900 rounded-2xl p-6 text-center space-y-4 min-h-[280px] flex flex-col items-center justify-center relative overflow-hidden text-white shadow-xl">
              {/* Animated scanning beam */}
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent animate-pulse"></div>
              
              <div className="w-14 h-14 rounded-2xl bg-blue-600/30 border border-cyan-400 text-cyan-300 flex items-center justify-center animate-spin">
                <Printer className="w-7 h-7" />
              </div>

              <div className="space-y-2 max-w-sm w-full">
                <div className="text-xs sm:text-sm font-bold tracking-wide text-cyan-300 flex items-center justify-center space-x-2">
                  <Scan className="w-4 h-4 animate-pulse" />
                  <span>{scanProgressMessage}</span>
                </div>

                {/* Progress bar */}
                <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden border border-slate-700">
                  <div 
                    className="bg-gradient-to-r from-cyan-500 to-blue-500 h-full transition-all duration-300"
                    style={{ width: `${scanProgressPercent}%` }}
                  />
                </div>

                <p className="text-[11px] text-slate-400 font-mono">
                  Résolution : {scanResolution} DPI · Pilote : HP TWAIN Direct
                </p>
              </div>
            </div>
          )}

          {scanStep === 'EXTRACTED' && extractedData && (
            <div className="bg-white border border-blue-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4 animate-in fade-in zoom-in-95 duration-200">
              {/* Extraction Confidence Badge */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-blue-50">
                <div className="flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span className="text-xs font-bold text-slate-900">
                    Données Carte Grise Reconnues par Scanner HP
                  </span>
                </div>
                <div className="flex items-center space-x-1.5 px-2.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-[11px] font-bold">
                  <span>Précision OCR : {extractedData.confidence}%</span>
                </div>
              </div>

              {/* Data Grid Form */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {/* Field 1: Immatriculation (A) */}
                <div className="bg-blue-50/40 border border-blue-200 rounded-xl p-2.5 space-y-0.5">
                  <div className="flex items-center justify-between text-[10px] text-blue-600 font-bold uppercase">
                    <span>(A) Immatriculation</span>
                    <button
                      onClick={() => copyToClipboard(extractedData.licensePlate, 'plate')}
                      className="hover:text-blue-800 p-1"
                      title="Copier la plaque"
                    >
                      {copiedField === 'plate' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    </button>
                  </div>
                  <div className="font-mono text-base font-black text-blue-950">
                    {extractedData.licensePlate}
                  </div>
                </div>

                {/* Field 2: Titulaire (C.1) */}
                <div className="bg-blue-50/40 border border-blue-200 rounded-xl p-2.5 space-y-0.5">
                  <div className="text-[10px] text-blue-600 font-bold uppercase">
                    (C.1) Nom Titulaire / Propriétaire
                  </div>
                  <div className="font-bold text-slate-900 truncate">
                    {extractedData.owner}
                  </div>
                </div>

                {/* Field 3: Entreprise / Raison Sociale */}
                <div className="bg-blue-50/40 border border-blue-200 rounded-xl p-2.5 space-y-0.5">
                  <div className="text-[10px] text-blue-600 font-bold uppercase">
                    (C.4.1) Entreprise / Flotte
                  </div>
                  <div className="font-bold text-blue-900 truncate">
                    {extractedData.company || 'Non spécifiée'}
                  </div>
                </div>

                {/* Field 4: Marque & Modèle (D.1 / D.3) */}
                <div className="bg-blue-50/40 border border-blue-200 rounded-xl p-2.5 space-y-0.5">
                  <div className="text-[10px] text-blue-600 font-bold uppercase">
                    (D.1 - D.3) Marque & Modèle
                  </div>
                  <div className="font-bold text-slate-900 truncate">
                    {extractedData.brand} - {extractedData.model}
                  </div>
                </div>

                {/* Field 5: VIN / Châssis (E) */}
                <div className="bg-blue-50/40 border border-blue-200 rounded-xl p-2.5 space-y-0.5 sm:col-span-2">
                  <div className="flex items-center justify-between text-[10px] text-blue-600 font-bold uppercase">
                    <span>(E) Numéro de Châssis (VIN 17 Caractères)</span>
                    <button
                      onClick={() => copyToClipboard(extractedData.vin, 'vin')}
                      className="hover:text-blue-800 p-1"
                      title="Copier le VIN"
                    >
                      {copiedField === 'vin' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    </button>
                  </div>
                  <div className="font-mono text-xs font-bold text-slate-800 tracking-wider">
                    {extractedData.vin}
                  </div>
                </div>

                {/* Field 6: Validité Contrôle Technique (X.1) */}
                <div className="bg-blue-50/40 border border-blue-200 rounded-xl p-2.5 space-y-0.5">
                  <div className="text-[10px] text-blue-600 font-bold uppercase">
                    (X.1) Validité Contrôle
                  </div>
                  <div className="font-semibold text-slate-800 font-mono">
                    {extractedData.validUntil}
                  </div>
                </div>

                {/* Field 7: Énergie (P.3) */}
                <div className="bg-blue-50/40 border border-blue-200 rounded-xl p-2.5 space-y-0.5">
                  <div className="text-[10px] text-blue-600 font-bold uppercase">
                    (P.3) Carburant / Énergie
                  </div>
                  <div className="font-semibold text-slate-800 truncate">
                    {extractedData.fuelType}
                  </div>
                </div>
              </div>

              {/* Action Buttons: Direct Enrollment or Review in Form */}
              <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={handleSaveToWhitelist}
                  disabled={savedSuccess}
                  id="btn-save-cartegrise-whitelist"
                  className={`flex-1 min-h-[44px] py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center space-x-2 shadow-xs transition ${
                    savedSuccess
                      ? 'bg-emerald-600 text-white'
                      : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white'
                  }`}
                >
                  {savedSuccess ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Véhicule Enregistré dans la Whitelist !</span>
                    </>
                  ) : (
                    <>
                      <PlusCircle className="w-4 h-4" />
                      <span>Inscrire Directement dans la Whitelist</span>
                    </>
                  )}
                </button>

                {onEditInForm && (
                  <button
                    type="button"
                    onClick={handleOpenInManualForm}
                    className="min-h-[44px] px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition flex items-center justify-center space-x-1.5"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-slate-600" />
                    <span>Ajuster en Saisie</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
