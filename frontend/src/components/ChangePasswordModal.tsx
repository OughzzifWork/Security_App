import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { KeyRound, AlertCircle, CheckCircle2, Loader2, Eye, EyeOff } from 'lucide-react';
import { api } from '../services/apiClient';

interface ChangePasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({ isOpen, onClose }) => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowPasswords(false);
      setError(null);
      setSuccess(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {    e.preventDefault();
    setError(null);

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError('Veuillez remplir tous les champs.');
      return;
    }
    if (newPassword.length < 8) {
      setError('Le nouveau mot de passe doit contenir au moins 8 caractères.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('La confirmation ne correspond pas au nouveau mot de passe.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.changePassword(currentPassword, newPassword);
      if (res.success) {
        setSuccess(res.message || 'Mot de passe modifié avec succès.');
        setTimeout(onClose, 1500);
      } else {
        setError(res.error || 'Erreur lors du changement de mot de passe.');
      }
    } catch (err: any) {
      setError(err.message || 'Erreur lors du changement de mot de passe.');
    } finally {
      setSubmitting(false);
    }
  };

  const passwordInputClass = (hasError: boolean) =>
    `w-full bg-blue-50/20 border ${hasError ? 'border-rose-300' : 'border-blue-200'} text-slate-900 placeholder-slate-400 rounded-xl pl-3.5 pr-10 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition disabled:opacity-60`;

  return createPortal(
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/30 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-blue-100 rounded-2xl shadow-xl w-full max-w-md overflow-hidden text-slate-900 animate-in fade-in zoom-in-95 duration-150">
        {/* Card header — gradient strip like all app modals */}
        <div className="p-6 bg-gradient-to-r from-blue-50/80 via-indigo-50/50 to-purple-50/40 border-b border-blue-100 flex items-center justify-between">
          <h3 className="font-bold text-base text-slate-900 flex items-center space-x-2">
            <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center">
              <KeyRound className="w-4 h-4" />
            </div>
            <span>Changer le Mot de Passe</span>
          </h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 text-lg leading-none"
            aria-label="Fermer"
          >
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="flex items-start space-x-3 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="flex items-start space-x-3 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{success}</span>
            </div>
          )}

          <div>
            <label htmlFor="cp-current" className="block text-xs font-bold text-slate-800 mb-1.5">
              Mot de passe actuel *
            </label>
            <div className="relative">
              <input
                id="cp-current"
                type={showPasswords ? 'text' : 'password'}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="••••••••••"
                disabled={submitting}
                autoComplete="current-password"
                className={passwordInputClass(false)}
                required
              />
              <button
                type="button"
                onClick={() => setShowPasswords(!showPasswords)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition min-h-[32px] min-w-[32px]"
                tabIndex={-1}
                aria-label={showPasswords ? 'Masquer les mots de passe' : 'Afficher les mots de passe'}
              >
                {showPasswords ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="cp-new" className="block text-xs font-bold text-slate-800 mb-1.5">
              Nouveau mot de passe *
            </label>
            <input
              id="cp-new"
              type={showPasswords ? 'text' : 'password'}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 8 caractères"
              disabled={submitting}
              autoComplete="new-password"
              className={passwordInputClass(!!newPassword && newPassword.length < 8)}
              required
            />
            {newPassword && newPassword.length < 8 && (
              <p className="text-[11px] text-amber-600 font-semibold mt-1.5">
                {newPassword.length}/8 caractères minimum
              </p>
            )}
          </div>

          <div>
            <label htmlFor="cp-confirm" className="block text-xs font-bold text-slate-800 mb-1.5">
              Confirmer le nouveau mot de passe *
            </label>
            <input
              id="cp-confirm"
              type={showPasswords ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Ressaisissez le nouveau mot de passe"
              disabled={submitting}
              autoComplete="new-password"
              className={passwordInputClass(!!confirmPassword && !!newPassword && confirmPassword !== newPassword)}
              required
            />
            {confirmPassword && newPassword !== confirmPassword && (
              <p className="text-[11px] text-rose-600 font-semibold mt-1.5">
                Les mots de passe ne correspondent pas.
              </p>
            )}
          </div>

          <div className="flex items-center space-x-3 pt-4 border-t border-blue-50">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition min-h-[44px]"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={submitting || !currentPassword || !newPassword || !confirmPassword}
              className="flex-1 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl shadow-xs transition flex items-center justify-center space-x-2 min-h-[44px]"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Modification...</span>
                </>
              ) : (
                <>
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Modifier</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};
