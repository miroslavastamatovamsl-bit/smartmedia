import React, { useState, useMemo } from 'react';
import { Billboard, FilterState } from '../types/billboard';
import { BillboardFilters } from '../components/BillboardFilters';

// Примерни тестови данни за съоръженията
const initialBillboards: Billboard[] = [
  {
    id: 'bb-01',
    title: 'АМ Тракия - км 15 (Посока Пловдив)',
    locationRegion: 'АМ Тракия',
    status: 'available',
    pricePerMonth: 1200,
    imageUrl: '[suspicious link removed]',
  },
  {
    id: 'bb-02',
    title: 'София - Бул. Цариградско шосе (Окръжна болница)',
    locationRegion: 'София',
    status: 'occupied',
    pricePerMonth: 1800,
    imageUrl: '[suspicious link removed]',
  },
  {
    id: 'bb-03',
    title: 'Пловдив - Бул. България',
    locationRegion: 'Пловдив',
    status: 'reserved',
    pricePerMonth: 950,
    imageUrl: '[suspicious link removed]',
  },
  {
    id: 'bb-04',
    title: 'АМ Хемус - км 30 (Посока Варна)',
    locationRegion: 'АМ Хемус',
    status: 'available',
    pricePerMonth: 1100,
    imageUrl: '[suspicious link removed]',
  },
  {
    id: 'bb-05',
    title: 'Варна - Бул. Владислав Варненчик',
    locationRegion: 'Варна',
    status: 'available',
    pricePerMonth: 1400,
    imageUrl: '[suspicious link removed]',
  },
];

export const CatalogPage: React.FC = () => {
  const [billboards] = useState<Billboard[]>(initialBillboards);
  
  const [filters, setFilters] = useState<FilterState>({
    location: 'all',
    status: 'all',
    searchQuery: '',
  });

  // Извличане на уникалните локации за падащото меню
  const locations = useMemo(() => {
    return Array.from(new Set(billboards.map((b) => b.locationRegion)));
  }, [billboards]);

  // Филтриране на списъка спрямо избраните критерии
  const filteredBillboards = useMemo(() => {
    return billboards.filter((b) => {
      const matchLocation = filters.location === 'all' || b.locationRegion === filters.location;
      const matchStatus = filters.status === 'all' || b.status === filters.status;
      const matchSearch =
        b.title.toLowerCase().includes(filters.searchQuery.toLowerCase()) ||
        b.id.toLowerCase().includes(filters.searchQuery.toLowerCase());

      return matchLocation && matchStatus && matchSearch;
    });
  }, [billboards, filters]);

  const handleFilterChange = (newFilters: Partial<FilterState>) => {
    setFilters((prev) => ({ ...prev, ...newFilters }));
  };

  return (
    <div className="container mx-auto p-4">
      <h1 className="text-2xl font-bold mb-4 text-slate-800">
        Каталог Билборд Позиции
      </h1>

      <BillboardFilters
        filters={filters}
        onFilterChange={handleFilterChange}
        locations={locations}
      />

      {/* Индикатор за броя намерени позиции */}
      <div className="mb-4 text-sm text-gray-600">
        Намерени съоръжения: <strong>{filteredBillboards.length}</strong> от {billboards.length}
      </div>

      {filteredBillboards.length === 0 ? (
        <div className="p-8 text-center text-gray-500 bg-gray-50 rounded-lg">
          Няма намерени билбордове по избраните критерии.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredBillboards.map((b) => (
            <div
              key={b.id}
              className="border border-slate-200 rounded-lg shadow-sm bg-white overflow-hidden flex flex-col justify-between"
            >
              <div>
                <img
                  src={b.imageUrl}
                  alt={b.title}
                  className="w-full h-48 object-cover bg-slate-100"
                />
                <div className="p-4">
                  <h3 className="font-bold text-lg text-slate-900 mb-2">{b.title}</h3>
                  <p className="text-sm text-gray-600 mb-1">
                    📍 Локация: <span className="font-medium text-slate-800">{b.locationRegion}</span>
                  </p>
                  <p className="text-sm text-gray-600 mb-3">
                    💰 Наем/месец: <span className="font-bold text-slate-900">{b.pricePerMonth} лв.</span>
                  </p>
                </div>
              </div>

              <div className="p-4 pt-0 flex justify-between items-center">
                <span
                  className={`inline-block px-3 py-1 text-xs font-semibold rounded-full ${
                    b.status === 'available'
                      ? 'bg-green-100 text-green-800'
                      : b.status === 'reserved'
                      ? 'bg-yellow-100 text-yellow-800'
                      : 'bg-red-100 text-red-800'
                  }`}
                >
                  {b.status === 'available'
                    ? '🟢 Свободен'
                    : b.status === 'reserved'
                    ? '🟡 В резервация'
                    : '🔴 Зает'}
                </span>
                <button className="px-3 py-1 text-sm bg-slate-800 text-white rounded hover:bg-slate-700 transition">
                  Детайли
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
