import React, { useEffect, useState } from 'react';
import { Shield, User as UserIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiClient, extractErrorMessage } from '../services/api';
import type { User, UserRole } from '../types';

export const SettingsPage: React.FC = () => {
  const { user, isAdmin, refreshProfile } = useAuth();
  const [form, setForm] = useState({
    first_name: user?.first_name || '',
    last_name: user?.last_name || '',
    department: user?.profile?.department || '',
    organization: user?.profile?.organization || '',
    job_title: user?.profile?.job_title || '',
    phone: user?.profile?.phone || '',
  });
  const [savedMsg, setSavedMsg] = useState('');
  const [error, setError] = useState('');
  const [users, setUsers] = useState<User[]>([]);

  useEffect(() => {
    if (user) {
      setForm({
        first_name: user.first_name,
        last_name: user.last_name,
        department: user.profile?.department || '',
        organization: user.profile?.organization || '',
        job_title: user.profile?.job_title || '',
        phone: user.profile?.phone || '',
      });
    }
  }, [user]);

  useEffect(() => {
    if (!isAdmin) return;
    apiClient
      .get<{ results: User[] }>('/auth/users/')
      .then((res) => setUsers(res.data.results))
      .catch(() => {});
  }, [isAdmin]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavedMsg('');
    setError('');
    try {
      await apiClient.patch('/auth/profile/', form);
      await refreshProfile();
      setSavedMsg('Operator profile updated.');
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to update profile.'));
    }
  };

  const handleRoleChange = async (targetUserId: number, role: UserRole) => {
    const res = await apiClient.patch<User>(`/auth/users/${targetUserId}/role/`, { role });
    setUsers((prev) => prev.map((u) => (u.id === targetUserId ? res.data : u)));
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-[#26342E] pb-5">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#89967A]">
          WORKSPACE GOVERNANCE & PROFILE
        </p>
        <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight">
          Operator Settings & Role Access Control
        </h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-6 border border-[#26342E] bg-[#19241F] p-6 space-y-4 text-xs"
        >
          <div className="flex items-center justify-between border-b border-[#26342E] pb-3">
            <div className="flex items-center gap-2">
              <UserIcon className="h-4 w-4 text-[#E6A34A]" />
              <h2 className="font-display text-sm font-bold uppercase tracking-[0.14em]">
                Operator Profile
              </h2>
            </div>
            <span className="border border-[#244A3B] bg-[#101916] px-2.5 py-1 text-[10px] font-bold uppercase text-[#89967A]">
              {user?.profile?.role_display}
            </span>
          </div>

          {savedMsg && <div className="border border-[#89967A]/40 bg-[#244A3B]/20 p-3 text-[#89967A]">{savedMsg}</div>}
          {error && <div className="border border-[#D65C54]/40 bg-[#D65C54]/10 p-3 text-[#D65C54]">{error}</div>}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="font-semibold uppercase text-[#8A928C]">First Name</label>
              <input
                type="text"
                value={form.first_name}
                onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                className="mt-1 w-full border border-[#26342E] bg-[#101916] px-3 py-2 text-[#F3F2EC]"
              />
            </div>
            <div>
              <label className="font-semibold uppercase text-[#8A928C]">Last Name</label>
              <input
                type="text"
                value={form.last_name}
                onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                className="mt-1 w-full border border-[#26342E] bg-[#101916] px-3 py-2 text-[#F3F2EC]"
              />
            </div>
            <div>
              <label className="font-semibold uppercase text-[#8A928C]">Department</label>
              <input
                type="text"
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="mt-1 w-full border border-[#26342E] bg-[#101916] px-3 py-2 text-[#F3F2EC]"
              />
            </div>
            <div>
              <label className="font-semibold uppercase text-[#8A928C]">Job Title</label>
              <input
                type="text"
                value={form.job_title}
                onChange={(e) => setForm({ ...form, job_title: e.target.value })}
                className="mt-1 w-full border border-[#26342E] bg-[#101916] px-3 py-2 text-[#F3F2EC]"
              />
            </div>
            <div>
              <label className="font-semibold uppercase text-[#8A928C]">Organization</label>
              <input
                type="text"
                value={form.organization}
                onChange={(e) => setForm({ ...form, organization: e.target.value })}
                className="mt-1 w-full border border-[#26342E] bg-[#101916] px-3 py-2 text-[#F3F2EC]"
              />
            </div>
            <div>
              <label className="font-semibold uppercase text-[#8A928C]">Phone</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="mt-1 w-full border border-[#26342E] bg-[#101916] px-3 py-2 text-[#F3F2EC]"
              />
            </div>
          </div>

          <button type="submit" className="bg-[#E6A34A] px-5 py-2.5 font-bold uppercase tracking-wider text-[#101916]">
            Save Profile
          </button>
        </form>

        {/* Admin Panel: Role-Based User Management */}
        <div className="lg:col-span-6 border border-[#26342E] bg-[#19241F] p-6 text-xs">
          <div className="flex items-center gap-2 border-b border-[#26342E] pb-3">
            <Shield className="h-4 w-4 text-[#E6A34A]" />
            <h2 className="font-display text-sm font-bold uppercase tracking-[0.14em]">
              Role-Based Access Control (Admin)
            </h2>
          </div>

          {!isAdmin ? (
            <p className="mt-4 text-[#8A928C]">
              Signed in as <strong>{user?.profile?.role_display}</strong>. Role assignment changes require Administrator privileges.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-[#26342E]">
              {users.map((u) => (
                <div key={u.id} className="flex items-center justify-between py-3 gap-3">
                  <div>
                    <p className="font-semibold text-[#F3F2EC]">{u.username}</p>
                    <p className="text-[11px] text-[#8A928C]">{u.email}</p>
                  </div>
                  <select
                    aria-label={`Role for ${u.username}`}
                    value={u.role}
                    onChange={(e) => handleRoleChange(u.id, e.target.value as UserRole)}
                    className="border border-[#26342E] bg-[#101916] px-2.5 py-1.5 text-xs text-[#F3F2EC]"
                  >
                    <option value="admin">Administrator</option>
                    <option value="procurement_manager">Procurement Manager</option>
                    <option value="supply_chain_analyst">Supply Chain Analyst</option>
                  </select>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
