import React from 'react';
import { FilterState, BillboardStatus } from '../types/billboard';

interface Props {
  filters: FilterState;
  onFilterChange: (newFilters: Partial<FilterState>) => void;
  locations: string[];
}

export const BillboardFilters: React.FC<Props> = ({ filters, onFilterChange, locations }) => {
  return (
    <div className="flex flex-wrap gap-4 p-4 bg-slate-800 rounded-lg text-white mb-6">
      {/* Филтър по Локация */}
      <div className="flex flex-col gap-1">
        <label className="text-sm font-semibold">Локация / Регион</label>
        <select
          value={filters.location}
          onChange={(e) => onFilterChange({ location: e.target.value })}
          className="bg-slate-700 border border-slate-600 rounded px-3 py-2 text-sm focus:outline-none"
        >
          <option value="all">Всички локации</option>
          {locations.map((loc) => (
            <option key={loc} value={loc}>{loc}</option>
          ))}
        </select>
      </div>

      {/* Филтър по Статус */}
      <div className="flex flex-col gap-1">
        <label className="text-sm font-semibold">Статус</label>
        <select
          value={filters.status}
          onChange={(e) => onFilterChange({ status: e.target.value as BillboardStatus })}
          className="bg-slate-700 border border-slate-600 rounded px-3 py-2 text-sm focus:outline-none"
        >
          <option value="all">Всички статуси</option>
          <option value="available">🟢 Свободен</option>
          <option value="reserved">🟡 В резервация</option>
          <option value="occupied">🔴 Зает</option>
        </select>
      </div>

      {/* Търсене по име/код */}
      <div className="flex flex-col gap-1 flex-1 min-w-[200px]">
        <label className="text-sm font-semibold">Търсене</label>
        <input
          type="text"
          placeholder="Търсене по име или номер..."
          value={filters.searchQuery}
          onChange={(e) => onFilterChange({ searchQuery: e.target.value })}
          className="bg-slate-700 border border-slate-600 rounded px-3 py-2 text-sm focus:outline-none"
        />
      </div>
    </div>
  );
};
