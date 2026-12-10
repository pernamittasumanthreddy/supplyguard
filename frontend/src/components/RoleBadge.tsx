import React from 'react';
import type { UserRole } from '../types';

const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Administrator',
  procurement_manager: 'Procurement Manager',
  supply_chain_analyst: 'Supply Chain Analyst',
};

export const RoleBadge: React.FC<{ role: UserRole }> = ({ role }) => (
  <span className="inline-block border border-[#244A3B] bg-[#101916] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#89967A]">
    {ROLE_LABELS[role] || role}
  </span>
);
