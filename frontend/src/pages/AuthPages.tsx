import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { SupplyGuardLogo } from '../components/SupplyGuardLogo';
import { useAuth } from '../context/AuthContext';
import { apiClient, extractErrorMessage } from '../services/api';
import portCranesImg from '../assets/images/port-cranes.jpg';

const AuthShell: React.FC<{
  title: string;
  subtitle: string;
  children: React.ReactNode;
}> = ({ title, subtitle, children }) => (
  <div className="min-h-screen bg-[#101916] text-[#F3F2EC] grid lg:grid-cols-12">
    <div className="relative hidden lg:flex lg:col-span-6 flex-col justify-between overflow-hidden border-r border-[#26342E] p-12">
      <div
        className="absolute inset-0 bg-cover bg-center opacity-45"
        style={{ backgroundImage: `url(${portCranesImg})` }}
      />
      <div
        className="absolute inset-0"
        style={{ background: 'linear-gradient(180deg, rgba(16,25,22,0.82) 0%, rgba(16,25,22,0.94) 100%)' }}
      />
      <div className="relative z-10">
        <Link to="/">
          <SupplyGuardLogo theme="dark" />
        </Link>
      </div>
      <div className="relative z-10 max-w-lg">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#E6A34A]">
          INDUSTRIAL INTELLIGENCE WORKSPACE
        </p>
        <h2 className="mt-3 font-display text-4xl font-extrabold leading-tight">
          See the Risk Before the Disruption.
        </h2>
        <p className="mt-4 text-sm leading-relaxed text-[#8A928C]">
          Role-scoped operational access for Administrators, Procurement Managers, and Supply Chain Analysts.
        </p>
      </div>
      <div className="relative z-10 flex items-center gap-3 text-xs text-[#89967A]">
        <ShieldCheck className="h-4 w-4 text-[#E6A34A]" />
        <span>JWT Token Authentication · Local Scikit-learn & XGBoost Inference</span>
      </div>
    </div>

    <div className="lg:col-span-6 flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-16">
      <div className="mx-auto w-full max-w-md">
        <Link
          to="/"
          className="mb-8 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#8A928C] hover:text-[#E6A34A]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Overview
        </Link>
        <h1 className="font-display text-3xl font-extrabold tracking-tight">{title}</h1>
        <p className="mt-2 text-sm text-[#8A928C]">{subtitle}</p>
        <div className="mt-8">{children}</div>
      </div>
    </div>
  </div>
);

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(identifier, password);
      navigate('/app');
    } catch (err) {
      setError(extractErrorMessage(err, 'Invalid credentials. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const fillSeedAccount = (u: string, p: string) => {
    setIdentifier(u);
    setPassword(p);
  };

  return (
    <AuthShell
      title="Control Center Sign In"
      subtitle="Authenticate with your SupplyGuard username or work email."
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="border border-[#D65C54]/50 bg-[#D65C54]/10 px-4 py-3 text-xs text-[#D65C54]">
            {error}
          </div>
        )}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#8A928C]">
            Username or Email
          </label>
          <input
            type="text"
            required
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="manager@supplyguard.io"
            className="mt-2 w-full border border-[#26342E] bg-[#19241F] px-3.5 py-3 text-sm text-white outline-none focus:border-[#E6A34A]"
          />
        </div>
        <div>
          <div className="flex items-center justify-between">
            <label className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#8A928C]">
              Password
            </label>
            <Link to="/forgot-password" className="text-xs text-[#E6A34A] hover:underline">
              Forgot password?
            </Link>
          </div>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••••••"
            className="mt-2 w-full border border-[#26342E] bg-[#19241F] px-3.5 py-3 text-sm text-white outline-none focus:border-[#E6A34A]"
          />
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 bg-[#E6A34A] py-3.5 text-xs font-bold uppercase tracking-[0.14em] text-[#101916] transition-colors hover:bg-[#ebb161] disabled:opacity-60"
        >
          <Lock className="h-3.5 w-3.5" />
          {submitting ? 'Authenticating...' : 'Enter Control Center'}
        </button>
      </form>

      <div className="mt-6 border border-[#26342E] bg-[#19241F] p-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#89967A]">
          Seeded Workspace Roles (Local Evaluation)
        </p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => fillSeedAccount('admin', 'SupplyGuardAdmin!2026')}
            className="border border-[#26342E] px-2 py-2 text-[11px] font-semibold text-[#F3F2EC] hover:border-[#E6A34A]"
          >
            Admin
          </button>
          <button
            type="button"
            onClick={() => fillSeedAccount('manager', 'SupplyGuardManager!2026')}
            className="border border-[#26342E] px-2 py-2 text-[11px] font-semibold text-[#F3F2EC] hover:border-[#E6A34A]"
          >
            Manager
          </button>
          <button
            type="button"
            onClick={() => fillSeedAccount('analyst', 'SupplyGuardAnalyst!2026')}
            className="border border-[#26342E] px-2 py-2 text-[11px] font-semibold text-[#F3F2EC] hover:border-[#E6A34A]"
          >
            Analyst
          </button>
        </div>
      </div>

      <p className="mt-6 text-center text-xs text-[#8A928C]">
        Need an operator account?{' '}
        <Link to="/register" className="font-semibold text-[#E6A34A] hover:underline">
          Register
        </Link>
      </p>
    </AuthShell>
  );
};

export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    username: '',
    email: '',
    password: '',
    first_name: '',
    last_name: '',
    department: 'Global Supply Chain',
    job_title: 'Supply Chain Analyst',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await register(form);
      navigate('/app');
    } catch (err) {
      setError(extractErrorMessage(err, 'Registration failed. Check inputs and password strength.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Create Operator Account"
      subtitle="New self-registered accounts start with Supply Chain Analyst read & prediction access."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="border border-[#D65C54]/50 bg-[#D65C54]/10 px-4 py-3 text-xs text-[#D65C54]">
            {error}
          </div>
        )}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8A928C]">First Name</label>
            <input
              type="text"
              value={form.first_name}
              onChange={(e) => setForm({ ...form, first_name: e.target.value })}
              className="mt-1.5 w-full border border-[#26342E] bg-[#19241F] px-3 py-2.5 text-sm text-white outline-none focus:border-[#E6A34A]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8A928C]">Last Name</label>
            <input
              type="text"
              value={form.last_name}
              onChange={(e) => setForm({ ...form, last_name: e.target.value })}
              className="mt-1.5 w-full border border-[#26342E] bg-[#19241F] px-3 py-2.5 text-sm text-white outline-none focus:border-[#E6A34A]"
            />
          </div>
        </div>
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8A928C]">Username</label>
          <input
            type="text"
            required
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
            className="mt-1.5 w-full border border-[#26342E] bg-[#19241F] px-3 py-2.5 text-sm text-white outline-none focus:border-[#E6A34A]"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8A928C]">Work Email</label>
          <input
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="mt-1.5 w-full border border-[#26342E] bg-[#19241F] px-3 py-2.5 text-sm text-white outline-none focus:border-[#E6A34A]"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8A928C]">
            Password (min 8 chars)
          </label>
          <input
            type="password"
            required
            minLength={8}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="mt-1.5 w-full border border-[#26342E] bg-[#19241F] px-3 py-2.5 text-sm text-white outline-none focus:border-[#E6A34A]"
          />
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-[#E6A34A] py-3.5 text-xs font-bold uppercase tracking-[0.14em] text-[#101916] hover:bg-[#ebb161] disabled:opacity-60"
        >
          {submitting ? 'Creating Account...' : 'Create Account'}
        </button>
      </form>
      <p className="mt-6 text-center text-xs text-[#8A928C]">
        Already registered?{' '}
        <Link to="/login" className="font-semibold text-[#E6A34A] hover:underline">
          Sign In
        </Link>
      </p>
    </AuthShell>
  );
};

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [stage, setStage] = useState<'request' | 'reset' | 'done'>('request');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await apiClient.post<{ detail: string; reset_token?: string }>('/auth/forgot-password/', { email });
      setMessage(res.data.detail);
      if (res.data.reset_token) {
        setToken(res.data.reset_token);
      }
      setStage('reset');
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to initiate password reset.'));
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await apiClient.post<{ detail: string }>('/auth/reset-password/', {
        token,
        new_password: newPassword,
      });
      setMessage(res.data.detail);
      setStage('done');
    } catch (err) {
      setError(extractErrorMessage(err, 'Invalid or expired reset token.'));
    }
  };

  return (
    <AuthShell title="Password Recovery" subtitle="Reset your SupplyGuard operator credentials.">
      {error && (
        <div className="mb-4 border border-[#D65C54]/50 bg-[#D65C54]/10 px-4 py-3 text-xs text-[#D65C54]">
          {error}
        </div>
      )}
      {message && (
        <div className="mb-4 border border-[#244A3B] bg-[#244A3B]/20 px-4 py-3 text-xs text-[#89967A]">
          {message}
        </div>
      )}

      {stage === 'request' && (
        <form onSubmit={handleRequest} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#8A928C]">
              Account Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-2 w-full border border-[#26342E] bg-[#19241F] px-3.5 py-3 text-sm text-white outline-none focus:border-[#E6A34A]"
            />
          </div>
          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 bg-[#E6A34A] py-3.5 text-xs font-bold uppercase tracking-[0.14em] text-[#101916]"
          >
            <KeyRound className="h-3.5 w-3.5" /> Request Reset Token
          </button>
        </form>
      )}

      {stage === 'reset' && (
        <form onSubmit={handleReset} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#8A928C]">
              Reset Token
            </label>
            <input
              type="text"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
              className="mt-2 w-full border border-[#26342E] bg-[#19241F] px-3.5 py-3 text-sm font-mono text-white outline-none focus:border-[#E6A34A]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#8A928C]">
              New Password
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="mt-2 w-full border border-[#26342E] bg-[#19241F] px-3.5 py-3 text-sm text-white outline-none focus:border-[#E6A34A]"
            />
          </div>
          <button
            type="submit"
            className="w-full bg-[#E6A34A] py-3.5 text-xs font-bold uppercase tracking-[0.14em] text-[#101916]"
          >
            Set New Password
          </button>
        </form>
      )}

      {stage === 'done' && (
        <Link
          to="/login"
          className="inline-flex w-full items-center justify-center bg-[#E6A34A] py-3.5 text-xs font-bold uppercase tracking-[0.14em] text-[#101916]"
        >
          Proceed to Sign In
        </Link>
      )}
    </AuthShell>
  );
};
