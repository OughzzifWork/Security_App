import React, { useState } from 'react';
import { ShieldCheck, LogIn, AlertCircle, Loader2, KeyRound, User as UserIcon, Eye, EyeOff } from 'lucide-react';
import { api } from '../services/apiClient';
import { User } from '../types';

interface LoginPageProps {
  onLoginSuccess: (user: User) => void;
}

const DEMO_ACCOUNTS = [
  { username: 'admin', password: 'Admin@2026!', label: 'Super Admin' },
  { username: 'security01', password: 'Secu@2026!', label: 'Agent Sécurité' },
  { username: 'viewer01', password: 'View@2026!', label: 'Observateur' },
];

export const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) return;

    setSubmitting(true);
    setError(null);
    try {
      const res = await api.login(username.trim(), password);
      if (res.success && res.user) {
        onLoginSuccess(res.user);
      } else {
        setError(res.error || 'Échec de la connexion.');
      }
    } catch (err: any) {
      setError(err.message || 'Erreur de connexion au serveur.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (u: string, p: string) => {
    setUsername(u);
    setPassword(p);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 text-slate-900 flex items-center justify-center p-4 relative overflow-hidden font-sans antialiased">
      {/* Decorative soft glows matching app gradients */}
      <div className="absolute -top-24 -left-24 w-80 h-80 bg-blue-200/40 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute -bottom-24 -right-24 w-80 h-80 bg-indigo-200/40 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute top-1/3 right-1/4 w-56 h-56 bg-purple-200/30 rounded-full blur-3xl pointer-events-none"></div>

      <div className="w-full max-w-md relative z-10">
        {/* Brand — same identity block as the Sidebar */}
        <div className="flex items-center justify-center space-x-3 mb-6">
          <div className="w-12 h-12 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-xs">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <div className="leading-tight">
            <div className="font-extrabold text-xl tracking-tight text-slate-900">
              SecuPlate
            </div>
            <span className="text-[11px] font-semibold text-blue-600">
              Whitelist & Immatriculations
            </span>
          </div>
        </div>

        {/* Login Card — same card anatomy as app modals */}
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-blue-100 rounded-2xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        >
          {/* Card header — gradient strip like SettingsView / modals */}
          <div className="p-6 bg-gradient-to-r from-blue-50/80 via-indigo-50/50 to-purple-50/40 border-b border-blue-100">
            <h2 className="font-bold text-base text-slate-900">Connexion Sécurisée</h2>
            <p className="text-xs text-slate-600 mt-0.5 font-medium">
              Authentification requise pour accéder au poste de contrôle.
            </p>
          </div>

          <div className="p-6 space-y-5">
            {error && (
              <div className="flex items-start space-x-3 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label htmlFor="login-username" className="block text-xs font-bold text-slate-800 mb-1.5">
                Identifiant
              </label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-blue-300 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Ex: security01"
                  disabled={submitting}
                  className="w-full bg-blue-50/20 border border-blue-200 text-slate-900 placeholder-slate-400 rounded-xl pl-10 pr-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition disabled:opacity-60"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-bold text-slate-800 mb-1.5">
                Mot de passe
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-blue-300 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••"
                  disabled={submitting}
                  className="w-full bg-blue-50/20 border border-blue-200 text-slate-900 placeholder-slate-400 rounded-xl pl-10 pr-10 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition disabled:opacity-60"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition min-h-[32px] min-w-[32px]"
                  tabIndex={-1}
                  aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || !username.trim() || !password}
              className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-bold rounded-xl shadow-xs transition flex items-center justify-center space-x-2 min-h-[48px]"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Authentification...</span>
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>Se Connecter</span>
                </>
              )}
            </button>

            {/* Demo credentials — mini-profile-card styling */}
            <div className="pt-4 border-t border-blue-50">
              <p className="text-[11px] font-bold text-blue-600 uppercase tracking-wider mb-2.5">
                Comptes de démonstration
              </p>
              <div className="grid grid-cols-1 gap-1.5">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.username}
                    type="button"
                    onClick={() => fillDemo(acc.username, acc.password)}
                    className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-blue-50/60 hover:bg-blue-100/70 border border-blue-200/70 hover:border-blue-300 transition group text-left min-h-[44px]"
                  >
                    <span className="font-mono text-[11px] text-slate-700">
                      <span className="text-blue-700 font-bold">{acc.username}</span>
                      <span className="text-blue-300 mx-1.5">/</span>
                      {acc.password}
                    </span>
                    <span className="text-[10px] font-bold text-slate-500 group-hover:text-blue-700 uppercase tracking-wider">
                      {acc.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </form>

        <p className="text-center text-[11px] text-slate-500 mt-5 font-medium">
          Accès réservé aux agents autorisés · Toutes les actions sont journalisées.
        </p>
      </div>
    </div>
  );
};
