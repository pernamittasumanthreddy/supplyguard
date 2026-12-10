import React from 'react';
import { Search } from 'lucide-react';

interface SearchFilterBarProps {
  search: string;
  onSearchChange: (val: string) => void;
  placeholder?: string;
  children?: React.ReactNode;
}

export const SearchFilterBar: React.FC<SearchFilterBarProps> = ({
  search,
  onSearchChange,
  placeholder = 'Search records...',
  children,
}) => (
  <div className="grid gap-3 border border-[#DCDAD0] bg-white p-4 sm:grid-cols-12">
    <div className="relative sm:col-span-6">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8A928C]" />
      <input
        type="text"
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
        placeholder={placeholder}
        className="w-full border border-[#DCDAD0] bg-[#F3F2EC] py-2 pl-9 pr-3 text-xs outline-none focus:border-[#244A3B]"
      />
    </div>
    {children}
  </div>
);
