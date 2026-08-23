import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { TopHeader } from './components/TopHeader';
import { WhitelistView } from './components/WhitelistView';
import { DashboardView } from './components/DashboardView';
import { FleetsView } from './components/FleetsView';
import { SettingsView, SettingsSubTab } from './components/SettingsView';
import { AddEditPlateModal } from './components/AddEditPlateModal';
import { PlateHistoryDrawer } from './components/PlateHistoryDrawer';
import { LoginPage } from './components/LoginPage';
import { api, getToken } from './services/apiClient';
import { 
  User, 
  PlateAuthorization, 
  SystemStats, 
  AuditLog, 
  PlateStatus,
  PlateFormData
} from './types';
import { 
  CheckCircle2, 
  AlertCircle, 
  ShieldCheck, 
  Car, 
  Building2,
  LayoutDashboard,
  Scan,
  Plus,
  Menu,
  Database
} from 'lucide-react';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [plates, setPlates] = useState<PlateAuthorization[]>([]);
  const [stats, setStats] = useState<SystemStats | null>(null);
  const [recentAuditLogs, setRecentAuditLogs] = useState<AuditLog[]>([]);
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [loading, setLoading] = useState(false);
  const [authState, setAuthState] = useState<'loading' | 'guest' | 'ready'>('loading');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Modals & Drawers
  const [addEditModalOpen, setAddEditModalOpen] = useState(false);
  const [addEditModalMode, setAddEditModalMode] = useState<'manual' | 'scan'>('manual');
  const [editingPlate, setEditingPlate] = useState<PlateAuthorization | null>(null);
  const [prefilledPlateNumber, setPrefilledPlateNumber] = useState<string | undefined>(undefined);
  const [modalSaving, setModalSaving] = useState(false);
  
  const [historyDrawerOpen, setHistoryDrawerOpen] = useState(false);
  const [selectedPlateForHistory, setSelectedPlateForHistory] = useState<PlateAuthorization | null>(null);

  // Toast Notification
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 4500);
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    setLoading(true);
    try {
      const [user, users, platesData, statsData, logs] = await Promise.all([
        api.getCurrentUser(),
        api.getUsers(),
        api.getPlates(),
        api.getStats(),
        api.getAuditLogs()
      ]);

      setCurrentUser(user);
      setAllUsers(users);
      setPlates(platesData);
      setStats(statsData);
      setRecentAuditLogs(logs);
      setAuthState('ready');
    } catch (err: any) {
      console.error('Failed to load initial data:', err);
      if (err?.unauthorized || !getToken()) {
        setAuthState('guest');
      } else {
        showToast('Impossible de contacter le serveur. Réessayez.', 'error');
        setAuthState('guest');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // token already invalid — ignore
    }
    setCurrentUser(null);
    setAllUsers([]);
    setPlates([]);
    setStats(null);
    setRecentAuditLogs([]);
    setActiveTab('dashboard');
    setAuthState('guest');
  };

  const refreshData = async () => {
    try {
      const [platesData, statsData, logs, users] = await Promise.all([
        api.getPlates(),
        api.getStats(),
        api.getAuditLogs(),
        api.getUsers()
      ]);
      setPlates(platesData);
      setStats(statsData);
      setRecentAuditLogs(logs);
      setAllUsers(users);
    } catch (err) {
      console.error('Failed to refresh data:', err);
    }
  };

  const handleSavePlate = async (data: PlateFormData) => {
    setModalSaving(true);
    try {
      if (editingPlate) {
        const res = await api.updatePlate(editingPlate.id, {
          owner: data.owner,
          company: data.company,
          notes: data.notes,
          validFrom: editingPlate.validFrom || new Date().toISOString().split('T')[0],
          validUntil: data.validUntil || null,
          status: data.status
        });
        if (res.success) {
          showToast(res.message || `Plaque ${editingPlate.licensePlate} mise à jour avec succès.`);
          await refreshData();
        } else {
          throw new Error(res.error || 'Erreur lors de la mise à jour');
        }
      } else {
        const res = await api.addPlate({
          licensePlate: data.licensePlate,
          owner: data.owner,
          company: data.company,
          notes: data.notes,
          validFrom: new Date().toISOString().split('T')[0],
          validUntil: data.validUntil || null,
          status: data.status
        });
        if (res.success) {
          showToast(res.message || `Plaque ${data.licensePlate} enregistrée dans la whitelist avec succès.`);
          await refreshData();
        } else {
          throw new Error(res.error || 'Erreur lors de l’ajout');
        }
      }
    } finally {
      setModalSaving(false);
    }
  };

  const handleSaveCarteGrisePlate = async (carteGriseData: {
    licensePlate: string;
    owner: string;
    company: string;
    description: string;
    validUntil?: string;
  }) => {
    try {
      const res = await api.addPlate({
        licensePlate: carteGriseData.licensePlate,
        owner: carteGriseData.owner,
        company: carteGriseData.company,
        notes: carteGriseData.description,
        validFrom: new Date().toISOString().split('T')[0],
        validUntil: carteGriseData.validUntil || null,
        status: 'ACTIVE'
      });
      if (res.success) {
        showToast(`Véhicule ${carteGriseData.licensePlate} (${carteGriseData.owner}) inscrit dans la Whitelist avec succès !`);
        await refreshData();
      } else {
        showToast(res.error || 'Erreur lors de l’inscription de la Carte Grise', 'error');
      }
    } catch (err: any) {
      showToast(err.message || 'Erreur lors de l’enregistrement', 'error');
    }
  };

  const handleToggleStatus = async (plateId: string, newStatus: 'ACTIVE' | 'INACTIVE', reason?: string) => {
    const res = await api.togglePlateStatus(plateId, newStatus, reason);
    if (res.success) {
      showToast(res.message || `Statut modifié en ${newStatus}.`);
      await refreshData();
    } else {
      showToast(res.error || 'Échec de modification du statut.', 'error');
    }
  };

  const handleDeletePlate = async (plateId: string, reason: string) => {
    const res = await api.deletePlatePermanent(plateId, reason);
    if (res.success) {
      showToast(res.message || 'Plaque supprimée définitivement.');
      await refreshData();
    } else {
      showToast(res.error || 'Échec de la suppression.', 'error');
    }
  };

  const handleOpenHistory = (plate: PlateAuthorization) => {
    setSelectedPlateForHistory(plate);
    setHistoryDrawerOpen(true);
  };

  const openAddModal = (mode: 'manual' | 'scan' = 'manual') => {
    setEditingPlate(null);
    setPrefilledPlateNumber(undefined);
    setAddEditModalMode(mode);
    setAddEditModalOpen(true);
  };

  const getPageTitle = (tab: string) => {
    switch (tab) {
      case 'dashboard':
        return 'Tableau de bord - Whitelist';
      case 'whitelist':
        return 'Whitelist des Plaques';
      case 'fleets':
        return 'Flottes & Entreprises';
      case 'settings':
      case 'scanners':
      case 'sql':
      case 'users':
      case 'audit':
        return 'Paramètres du Système';
      default:
        return 'SecuPlate';
    }
  };

  // Unauthenticated → login screen
  if (authState !== 'ready' || !currentUser) {
    if (authState === 'guest' || (!loading && !currentUser && !getToken())) {
      return (
        <LoginPage
          onLoginSuccess={() => {
            loadInitialData();
          }}
        />
      );
    }
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center text-slate-700 space-y-4">
        <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
        <div className="text-sm font-bold tracking-wide text-blue-900">
          Chargement de SecuPlate...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-slate-800 flex font-sans antialiased selection:bg-blue-600 selection:text-white">
      {/* Toast Notification Banner */}
      {toast && (
        <div className={`fixed top-4 right-4 left-4 sm:left-auto z-50 p-4 rounded-2xl shadow-xl border text-xs flex items-center space-x-3 max-w-md animate-in slide-in-from-top duration-200 ${
          toast.type === 'success'
            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
            : 'bg-rose-50 border-rose-200 text-rose-800'
        }`}>
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
          )}
          <div className="flex-1 font-semibold">{toast.message}</div>
        </div>
      )}

      {/* Left Sidebar Navigation (Desktop fixed + Mobile Slide-over Drawer) */}
      <Sidebar
        currentUser={currentUser}
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          setMobileMenuOpen(false);
        }}
        onLogout={handleLogout}
        stats={stats}
        collapsed={sidebarCollapsed}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Main App Canvas */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        {/* Top Header Bar */}
        <TopHeader
          title={getPageTitle(activeTab)}
          currentUser={currentUser}
          onLogout={handleLogout}
          onToggleSidebar={() => setSidebarCollapsed(!sidebarCollapsed)}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          sidebarCollapsed={sidebarCollapsed}
          onQuickAdd={openAddModal}
          stats={stats}
        />

        {/* View Router - Full Width with mobile bottom spacing */}
        <main className="flex-1 p-4 sm:p-6 md:p-8 w-full max-w-none pb-24 md:pb-12">
          {activeTab === 'dashboard' && (
            <DashboardView
              stats={stats}
              plates={plates}
              recentAuditLogs={recentAuditLogs}
              userRole={currentUser.role}
              onAddPlateClick={() => openAddModal('manual')}
              onViewAllPlates={() => setActiveTab('whitelist')}
              onViewHistory={handleOpenHistory}
              onEditPlate={(plate) => {
                setEditingPlate(plate);
                setAddEditModalOpen(true);
              }}
            />
          )}

          {activeTab === 'whitelist' && (
            <WhitelistView
              plates={plates}
              userRole={currentUser.role}
              currentUsername={currentUser.username}
              onAddPlateClick={(mode) => openAddModal(mode || 'manual')}
              onEditPlateClick={(plate) => {
                setEditingPlate(plate);
                setAddEditModalOpen(true);
              }}
              onViewHistoryClick={handleOpenHistory}
              onToggleStatus={handleToggleStatus}
              onDeletePlate={handleDeletePlate}
              onSaveCarteGrisePlate={handleSaveCarteGrisePlate}
              onRefresh={refreshData}
              loading={loading}
            />
          )}

          {activeTab === 'fleets' && (
            <FleetsView
              plates={plates}
              userRole={currentUser.role}
              onSelectPlate={(plate) => {
                setEditingPlate(plate);
                setAddEditModalOpen(true);
              }}
              onAddPlateForCompany={(companyName) => {
                setEditingPlate(null);
                setAddEditModalOpen(true);
              }}
            />
          )}

          {(activeTab === 'settings' || activeTab === 'scanners' || activeTab === 'sql' || activeTab === 'users' || activeTab === 'audit') && currentUser.role === 'SUPER_ADMIN' && (
            <SettingsView 
              initialSubTab={
                activeTab === 'scanners' || activeTab === 'sql' || activeTab === 'users' || activeTab === 'audit'
                  ? (activeTab as SettingsSubTab)
                  : 'scanners'
              }
              stats={stats} 
            />
          )}
        </main>
      </div>

      {/* MOBILE BOTTOM NAVIGATION BAR */}
      <nav 
        id="mobile-bottom-nav" 
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-blue-100 px-2 py-1.5 flex items-center justify-around shadow-lg select-none"
      >
        {/* Tab 1: Dashboard */}
        <button
          onClick={() => setActiveTab('dashboard')}
          className={`flex flex-col items-center justify-center p-1.5 rounded-xl text-[10px] font-bold min-h-[48px] min-w-[56px] transition ${
            activeTab === 'dashboard'
              ? 'text-blue-700 bg-blue-50'
              : 'text-slate-500 hover:text-blue-600'
          }`}
        >
          <LayoutDashboard className="w-5 h-5 mb-0.5" />
          <span>Accueil</span>
        </button>

        {/* Tab 2: Whitelist */}
        <button
          onClick={() => setActiveTab('whitelist')}
          className={`flex flex-col items-center justify-center p-1.5 rounded-xl text-[10px] font-bold min-h-[48px] min-w-[56px] transition ${
            activeTab === 'whitelist'
              ? 'text-blue-700 bg-blue-50'
              : 'text-slate-500 hover:text-blue-600'
          }`}
        >
          <Car className="w-5 h-5 mb-0.5" />
          <span>Whitelist</span>
        </button>

        {/* Tab 3: Center Highlight "+ Scan / Saisie" */}
        <button
          onClick={() => openAddModal('scan')}
          className="flex flex-col items-center justify-center -mt-4 p-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-2xl shadow-md min-h-[52px] min-w-[52px] transition active:scale-95"
          title="Scanner Carte Grise ou Saisie"
        >
          <Scan className="w-5 h-5" />
          <span className="text-[9px] font-extrabold mt-0.5">Scan/Ajout</span>
        </button>

        {/* Tab 4: Fleets */}
        <button
          onClick={() => setActiveTab('fleets')}
          className={`flex flex-col items-center justify-center p-1.5 rounded-xl text-[10px] font-bold min-h-[48px] min-w-[56px] transition ${
            activeTab === 'fleets'
              ? 'text-blue-700 bg-blue-50'
              : 'text-slate-500 hover:text-blue-600'
          }`}
        >
          <Building2 className="w-5 h-5 mb-0.5" />
          <span>Flottes</span>
        </button>

        {/* Tab 5: Menu / Admin Drawer */}
        <button
          onClick={() => setMobileMenuOpen(true)}
          className="flex flex-col items-center justify-center p-1.5 rounded-xl text-[10px] font-bold min-h-[48px] min-w-[56px] text-slate-500 hover:text-blue-600 transition"
        >
          <Menu className="w-5 h-5 mb-0.5" />
          <span>Menu</span>
        </button>
      </nav>

      {/* Add / Edit License Plate Modal with Dual Mode (Manual & Carte Grise Scan) */}
      <AddEditPlateModal
        isOpen={addEditModalOpen}
        onClose={() => {
          setAddEditModalOpen(false);
          setEditingPlate(null);
          setPrefilledPlateNumber(undefined);
        }}
        onSave={handleSavePlate}
        initialPlate={editingPlate}
        initialPlateNumber={prefilledPlateNumber}
        initialMode={addEditModalMode}
        loading={modalSaving}
      />

      {/* Plate History Drawer */}
      <PlateHistoryDrawer
        isOpen={historyDrawerOpen}
        onClose={() => {
          setHistoryDrawerOpen(false);
          setSelectedPlateForHistory(null);
        }}
        plate={selectedPlateForHistory}
        historyLogs={recentAuditLogs.filter(l => selectedPlateForHistory && l.licensePlate === selectedPlateForHistory.licensePlate)}
      />
    </div>
  );
}
