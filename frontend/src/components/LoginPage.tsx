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
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4 relative overflow-hidden font-sans">
      {/* Decorative background glows */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute top-1/2 left-1/2 w-[40rem] h-[40rem] -translate-x-1/2 -translate-y-1/2 bg-blue-500/5 rounded-full blur-3xl pointer-events-none"></div>

      <div className="w-full max-w-md relative z-10">
        {/* Brand */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 shadow-lg shadow-blue-900/50 mb-4">
            <ShieldCheck className="w-9 h-9 text-white" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight">SecuPlate</h1>
          <p className="text-xs text-slate-400 mt-1.5 font-medium tracking-wide uppercase">
            Contrôle des Barrières · Whitelist & Immatriculations
          </p>
        </div>

        {/* Login Card */}
        <form
          onSubmit={handleSubmit}
          className="bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-7 space-y-5"
        >
          <div>
            <h2 className="text-base font-bold">Connexion Sécurisée</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Authentification requise pour accéder au poste de contrôle.
            </p>
          </div>

          {error && (
            <div className="flex items-start space-x-2.5 p-3.5 rounded-xl bg-rose-950/60 border border-rose-900 text-rose-300 text-xs font-semibold">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label htmlFor="login-username" className="block text-xs font-bold text-slate-300 mb-1.5">
              Identifiant
            </label>
            <div className="relative">
              <UserIcon className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="login-username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Ex: security01"
                disabled={submitting}
                className="w-full bg-slate-800/70 border border-slate-700 rounded-xl pl-10 pr-3.5 py-2.5 text-sm placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition disabled:opacity-60"
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="login-password" className="block text-xs font-bold text-slate-300 mb-1.5">
              Mot de passe
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••"
                disabled={submitting}
                className="w-full bg-slate-800/70 border border-slate-700 rounded-xl pl-10 pr-10 py-2.5 text-sm placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition disabled:opacity-60"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition"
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
            className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-bold rounded-xl shadow-lg shadow-blue-950/50 transition flex items-center justify-center space-x-2 min-h-[48px]"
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

          {/* Demo credentials */}
          <div className="pt-4 border-t border-slate-800">
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2.5">
              Comptes de démonstration
            </p>
            <div className="grid grid-cols-1 gap-1.5">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.username}
                  type="button"
                  onClick={() => fillDemo(acc.username, acc.password)}
                  className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-800/50 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 transition group text-left"
                >
                  <div className="font-mono text-[11px] text-slate-300">
                    <span className="text-blue-400 font-bold">{acc.username}</span>
                    <span className="text-slate-600 mx-1.5">/</span>
                    {acc.password}
                  </div>
                  <span className="text-[10px] font-bold text-slate-500 group-hover:text-slate-400">
                    {acc.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </form>

        <p className="text-center text-[11px] text-slate-600 mt-5 font-medium">
          Accès réservé aux agents autorisés · Toutes les actions sont journalisées.
        </p>
      </div>
    </div>
  );
};
