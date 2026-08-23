import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Plus, 
  Shield, 
  UserCheck, 
  Key, 
  KeyRound,
  Edit3, 
  Trash2, 
  CheckCircle2, 
  Lock, 
  RefreshCw,
  Mail,
  Power,
  AlertTriangle
} from 'lucide-react';
import { api } from '../services/apiClient';
import { User, UserRole } from '../types';

export const UserManagementView: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editFullName, setEditFullName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editBadgeNumber, setEditBadgeNumber] = useState('');
  const [editRole, setEditRole] = useState<UserRole>('SECURITY_AGENT');
  const [newUsername, setNewUsername] = useState('');
  const [newFullName, setNewFullName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newBadgeNumber, setNewBadgeNumber] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('SECURITY_AGENT');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [passwordResetUser, setPasswordResetUser] = useState<User | null>(null);
  const [resetPassword, setResetPassword] = useState('');
  const [resetConfirmPassword, setResetConfirmPassword] = useState('');
  const [showResetPasswords, setShowResetPasswords] = useState(false);

  useEffect(() => {
    loadUsers();
    api.getCurrentUser()
      .then((me) => setCurrentUserId(me.id))
      .catch(() => {});
  }, []);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const userList = await api.getUsers();
      setUsers(userList || []);
    } finally {
      setLoading(false);
    }
  };

  const openEditModal = (u: User) => {
    setEditingUser(u);
    setEditFullName(u.fullName);
    setEditEmail(u.email || '');
    setEditBadgeNumber(u.badgeNumber || '');
    setEditRole(u.role);
    setMessage(null);
  };

  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser || !editFullName.trim()) return;

    setSubmitting(true);
    setMessage(null);
    try {
      const res = await api.updateUser(editingUser.id, {
        fullName: editFullName.trim(),
        email: editEmail.trim(),
        badgeNumber: editBadgeNumber.trim(),
        role: editRole
      });

      if (res && res.success) {
        setMessage({ type: 'success', text: res.message || `Utilisateur @${editingUser.username} mis à jour.` });
        setEditingUser(null);
        await loadUsers();
      } else {
        setMessage({ type: 'error', text: res?.error || 'Erreur lors de la modification.' });
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (u: User) => {
    if (u.id === currentUserId) return;
    const verb = u.active ? 'désactiver' : 'réactiver';
    if (!window.confirm(`Confirmer : ${verb} le compte @${u.username} (${u.fullName}) ?`)) return;

    setMessage(null);
    try {
      const res = await api.toggleUserStatus(u.id);
      if (res && res.success) {
        setMessage({
          type: 'success',
          text: `Compte @${u.username} ${res.user?.active ? 'réactivé' : 'désactivé'} avec succès.`
        });
        await loadUsers();
      } else {
        setMessage({ type: 'error', text: res?.error || 'Erreur lors du changement de statut.' });
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    }
  };

  const handleDeleteUser = async (u: User) => {
    if (u.id === currentUserId) return;
    if (!window.confirm(
      `⚠️ Suppression définitive\n\nSupprimer le compte @${u.username} (${u.fullName}) ?\n\nCette action est irréversible et invalidera ses sessions. Préférez la désactivation pour un historique complet.`
    )) return;

    setMessage(null);
    try {
      const res = await api.deleteUser(u.id);
      if (res && res.success) {
        setMessage({ type: 'success', text: res.message || `Utilisateur @${u.username} supprimé.` });
        await loadUsers();
      } else {
        setMessage({ type: 'error', text: res?.error || 'Erreur lors de la suppression.' });
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordResetUser) return;
    setMessage(null);

    if (resetPassword.length < 8) {
      setMessage({ type: 'error', text: 'Le mot de passe doit contenir au moins 8 caractères.' });
      return;
    }
    if (resetPassword !== resetConfirmPassword) {
      setMessage({ type: 'error', text: 'La confirmation ne correspond pas au nouveau mot de passe.' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.adminResetPassword(passwordResetUser.id, resetPassword);
      if (res && res.success) {
        setMessage({ type: 'success', text: res.message || `Mot de passe de @${passwordResetUser.username} réinitialisé.` });
        setPasswordResetUser(null);
        setResetPassword('');
        setResetConfirmPassword('');
      } else {
        setMessage({ type: 'error', text: res?.error || 'Erreur lors de la réinitialisation.' });
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const openPasswordModal = (u: User) => {
    setPasswordResetUser(u);
    setResetPassword('');
    setResetConfirmPassword('');
    setShowResetPasswords(false);
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUsername.trim() || !newFullName.trim()) return;

    setSubmitting(true);
    setMessage(null);
    try {
      const res = await api.createUser({
        username: newUsername.trim().toLowerCase(),
        fullName: newFullName.trim(),
        email: newEmail.trim() || `${newUsername.trim().toLowerCase()}@system.local`,
        badgeNumber: newBadgeNumber.trim() || `SEC-${Math.floor(1000 + Math.random() * 9000)}`,
        role: newRole
      });

      if (res && res.success) {
        setMessage({ type: 'success', text: `Utilisateur @${newUsername} créé avec succès.` });
        setShowAddModal(false);
        setNewUsername('');
        setNewFullName('');
        setNewEmail('');
        setNewBadgeNumber('');
        loadUsers();
      } else {
        setMessage({ type: 'error', text: res?.error || 'Erreur lors de la création de l’utilisateur.' });
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const getRoleBadge = (role: UserRole) => {
    switch (role) {
      case 'SUPER_ADMIN':
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200">Super Admin</span>;
      case 'SECURITY_AGENT':
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">Agent Sécurité</span>;
      case 'VIEWER':
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200">Observateur</span>;
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-50/80 via-indigo-50/50 to-purple-50/40 border border-blue-100 p-6 rounded-2xl shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold text-slate-900 tracking-tight flex items-center space-x-2">
            <span>Gestion des Utilisateurs & Droits RBAC</span>
            <span className="text-xs font-bold text-blue-700 bg-blue-100/80 px-2.5 py-0.5 rounded-full border border-blue-200">
              {users.length} comptes
            </span>
          </h1>
          <p className="text-xs text-slate-600 mt-1 font-medium">
            Gérez les agents de sécurité, administrateurs et contrôlez les privilèges d'accès au système.
          </p>
        </div>

        <div className="flex items-center space-x-2.5">
          <button
            onClick={loadUsers}
            disabled={loading}
            className="p-2 bg-white hover:bg-blue-50 text-slate-600 rounded-xl border border-blue-200 transition shadow-2xs"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-blue-600' : ''}`} />
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            id="btn-add-user-modal"
            className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-xs rounded-xl flex items-center space-x-2 shadow-xs transition"
          >
            <Plus className="w-4 h-4" />
            <span>Nouvel Utilisateur</span>
          </button>
        </div>
      </div>

      {message && (
        <div className={`p-4 rounded-2xl text-xs flex items-center space-x-3 ${
          message.type === 'success' ? 'bg-emerald-50 border border-emerald-200 text-emerald-800' : 'bg-rose-50 border border-rose-200 text-rose-800'
        }`}>
          {message.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <Lock className="w-4 h-4 text-rose-600" />}
          <span className="font-semibold">{message.text}</span>
        </div>
      )}

      {/* Users Table */}
      <div className="bg-white border border-blue-100 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-gradient-to-r from-blue-50/70 via-indigo-50/40 to-purple-50/30 text-slate-700 uppercase tracking-wider text-[11px] border-b border-blue-100 font-extrabold">
                <th className="py-3.5 px-4">Utilisateur</th>
                <th className="py-3.5 px-4">Identifiant</th>
                <th className="py-3.5 px-4">Badge</th>
                <th className="py-3.5 px-4">Rôle & Privilèges</th>
                <th className="py-3.5 px-4">Statut Compte</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-50 text-slate-700 bg-white">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-blue-50/30 transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="font-bold text-slate-900">{u.fullName}</div>
                    <div className="text-[11px] text-slate-500 font-medium">{u.email}</div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="font-mono text-blue-900 font-bold bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-lg shadow-2xs">
                      @{u.username}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="font-mono text-[11px] text-slate-700 font-semibold">
                      {u.badgeNumber || '—'}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    {getRoleBadge(u.role)}
                  </td>
                  <td className="py-3.5 px-4">
                    {u.active ? (
                      <span className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                        <span>Actif</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
                        <Lock className="w-3 h-3" />
                        <span>Désactivé</span>
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center justify-end space-x-1.5">
                      <button
                        onClick={() => openEditModal(u)}
                        title={`Modifier @${u.username}`}
                        className="p-2 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 transition"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => openPasswordModal(u)}
                        title={`Réinitialiser le mot de passe de @${u.username}`}
                        className="p-2 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 transition"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleToggleActive(u)}
                        disabled={u.id === currentUserId}
                        title={u.id === currentUserId
                          ? 'Vous ne pouvez pas désactiver votre propre compte'
                          : u.active ? `Désactiver @${u.username}` : `Réactiver @${u.username}`}
                        className="p-2 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 transition disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <Power className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteUser(u)}
                        disabled={u.id === currentUserId}
                        title={u.id === currentUserId
                          ? 'Vous ne pouvez pas supprimer votre propre compte'
                          : `Supprimer définitivement @${u.username}`}
                        className="p-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Reset Password Modal (Super Admin) */}
      {passwordResetUser && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/30 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-blue-100 rounded-2xl shadow-xl w-full max-w-md overflow-hidden text-slate-900 animate-in fade-in zoom-in-95 duration-150">
            <div className="p-6 bg-gradient-to-r from-blue-50/80 via-indigo-50/50 to-purple-50/40 border-b border-blue-100 flex items-center justify-between">
              <h3 className="font-bold text-base text-slate-900 flex items-center space-x-2">
                <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
                  <KeyRound className="w-4 h-4" />
                </div>
                <span>Réinitialiser le Mot de Passe</span>
              </h3>
              <button
                onClick={() => setPasswordResetUser(null)}
                className="text-slate-400 hover:text-slate-600 text-lg leading-none"
                aria-label="Fermer"
              >
                &times;
              </button>
            </div>
            <form onSubmit={handleResetPassword} className="p-6 space-y-4">
              <div className="p-3 rounded-xl bg-blue-50/60 border border-blue-100 text-xs font-semibold text-slate-700">
                Compte cible : <span className="font-mono font-black text-blue-900">@{passwordResetUser.username}</span> — {passwordResetUser.fullName}
              </div>

              <div>
                <label htmlFor="rp-new" className="block text-xs font-bold text-slate-800 mb-1.5">
                  Nouveau mot de passe *
                </label>
                <input
                  id="rp-new"
                  type={showResetPasswords ? 'text' : 'password'}
                  value={resetPassword}
                  onChange={(e) => setResetPassword(e.target.value)}
                  placeholder="Minimum 8 caractères"
                  disabled={submitting}
                  autoComplete="new-password"
                  className={`w-full bg-blue-50/20 border ${resetPassword && resetPassword.length < 8 ? 'border-amber-300' : 'border-blue-200'} text-slate-900 placeholder-slate-400 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition disabled:opacity-60`}
                  required
                />
              </div>

              <div>
                <label htmlFor="rp-confirm" className="block text-xs font-bold text-slate-800 mb-1.5">
                  Confirmer le mot de passe *
                </label>
                <input
                  id="rp-confirm"
                  type={showResetPasswords ? 'text' : 'password'}
                  value={resetConfirmPassword}
                  onChange={(e) => setResetConfirmPassword(e.target.value)}
                  placeholder="Ressaisissez le mot de passe"
                  disabled={submitting}
                  autoComplete="new-password"
                  className={`w-full bg-blue-50/20 border ${resetConfirmPassword && resetPassword !== resetConfirmPassword ? 'border-rose-300' : 'border-blue-200'} text-slate-900 placeholder-slate-400 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition disabled:opacity-60`}
                  required
                />
                {resetConfirmPassword && resetPassword !== resetConfirmPassword && (
                  <p className="text-[11px] text-rose-600 font-semibold mt-1.5">
                    Les mots de passe ne correspondent pas.
                  </p>
                )}
              </div>

              <label className="flex items-center space-x-2 cursor-pointer text-xs text-slate-600 font-semibold min-h-[32px]">
                <input
                  type="checkbox"
                  checked={showResetPasswords}
                  onChange={(e) => setShowResetPasswords(e.target.checked)}
                  className="w-4 h-4 text-indigo-600 rounded border-blue-300 focus:ring-indigo-500"
                />
                <span>Afficher les mots de passe</span>
              </label>

              <div className="flex items-center space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setPasswordResetUser(null)}
                  disabled={submitting}
                  className="flex-1 min-h-[44px] py-2.5 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold rounded-xl transition"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={submitting || !resetPassword || !resetConfirmPassword || resetPassword !== resetConfirmPassword}
                  className="flex-1 min-h-[44px] py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-xs transition"
                >
                  {submitting ? 'Réinitialisation...' : 'Réinitialiser le mot de passe'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add User Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/30 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-blue-100 rounded-2xl shadow-xl w-full max-w-md overflow-hidden text-slate-900 animate-in fade-in zoom-in-95 duration-150">
            <div className="p-6 bg-gradient-to-r from-blue-50/80 via-indigo-50/50 to-purple-50/40 border-b border-blue-100 flex items-center justify-between">
              <h3 className="font-bold text-base text-slate-900 flex items-center space-x-2">
                <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center">
                  <Users className="w-4 h-4" />
                </div>
                <span>Créer un Compte Utilisateur</span>
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600 text-lg leading-none"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Nom Complet *
                </label>
                <input
                  type="text"
                  value={newFullName}
                  onChange={(e) => setNewFullName(e.target.value)}
                  placeholder="Ex: Karim Benjelloun"
                  className="w-full bg-blue-50/20 border border-blue-200 text-slate-900 rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Identifiant de Connexion (@username) *
                </label>
                <input
                  type="text"
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  placeholder="Ex: kbenjelloun"
                  className="w-full bg-blue-50/20 border border-blue-200 text-slate-900 rounded-xl px-3.5 py-2 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Numéro de Badge
                </label>
                <input
                  type="text"
                  value={newBadgeNumber}
                  onChange={(e) => setNewBadgeNumber(e.target.value)}
                  placeholder="Ex: SEC-8021"
                  className="w-full bg-blue-50/20 border border-blue-200 text-slate-900 rounded-xl px-3.5 py-2 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Adresse E-mail
                </label>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="Ex: kbenjelloun@security.local"
                  className="w-full bg-blue-50/20 border border-blue-200 text-slate-900 rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Rôle & Niveau de Privilège *
                </label>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as UserRole)}
                  className="w-full bg-blue-50/20 border border-blue-200 text-slate-900 rounded-xl px-3.5 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                >
                  <option value="SECURITY_AGENT">Agent Sécurité (Ajout, Édition, Suspension)</option>
                  <option value="SUPER_ADMIN">Super Admin (Accès Total, Config SQL, Audit)</option>
                  <option value="VIEWER">Observateur (Lecture Seule)</option>
                </select>
              </div>

              <div className="flex items-center space-x-3 pt-4 border-t border-blue-50">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs transition"
                >
                  {submitting ? 'Création...' : 'Créer l’Utilisateur'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Edit User Modal */}
      {editingUser && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/30 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-blue-100 rounded-2xl shadow-xl w-full max-w-md overflow-hidden text-slate-900 animate-in fade-in zoom-in-95 duration-150">
            <div className="p-6 bg-gradient-to-r from-blue-50/80 via-indigo-50/50 to-purple-50/40 border-b border-blue-100 flex items-center justify-between">
              <h3 className="font-bold text-base text-slate-900 flex items-center space-x-2">
                <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
                  <Edit3 className="w-4 h-4" />
                </div>
                <span>Modifier @{editingUser.username}</span>
              </h3>
              <button
                onClick={() => setEditingUser(null)}
                className="text-slate-400 hover:text-slate-600 text-lg leading-none"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleUpdateUser} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Nom Complet *
                </label>
                <input
                  type="text"
                  value={editFullName}
                  onChange={(e) => setEditFullName(e.target.value)}
                  className="w-full bg-blue-50/20 border border-blue-200 text-slate-900 rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Identifiant de Connexion
                </label>
                <input
                  type="text"
                  value={`@${editingUser.username} (non modifiable)`}
                  disabled
                  className="w-full bg-slate-100 border border-slate-200 text-slate-500 rounded-xl px-3.5 py-2 text-xs font-mono cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Numéro de Badge
                </label>
                <input
                  type="text"
                  value={editBadgeNumber}
                  onChange={(e) => setEditBadgeNumber(e.target.value)}
                  placeholder="Ex: SEC-8021"
                  className="w-full bg-blue-50/20 border border-blue-200 text-slate-900 rounded-xl px-3.5 py-2 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Adresse E-mail
                </label>
                <input
                  type="email"
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full bg-blue-50/20 border border-blue-200 text-slate-900 rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Rôle & Niveau de Privilège *
                </label>
                <select
                  value={editRole}
                  onChange={(e) => setEditRole(e.target.value as UserRole)}
                  className="w-full bg-blue-50/20 border border-blue-200 text-slate-900 rounded-xl px-3.5 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                >
                  <option value="SECURITY_AGENT">Agent Sécurité (Ajout, Édition, Suspension)</option>
                  <option value="SUPER_ADMIN">Super Admin (Accès Total, Config SQL, Audit)</option>
                  <option value="VIEWER">Observateur (Lecture Seule)</option>
                </select>
              </div>

              <div className="flex items-center space-x-3 pt-4 border-t border-blue-50">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs transition"
                >
                  {submitting ? 'Enregistrement...' : 'Enregistrer les Modifications'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
