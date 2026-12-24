export type BillboardStatus = 'all' | 'available' | 'occupied' | 'reserved';

export interface Billboard {
  id: string;
  title: string;
  locationRegion: string;
  status: 'available' | 'occupied' | 'reserved';
  pricePerMonth: number;
  imageUrl: string;
}

export interface FilterState {
  location: string;
  status: BillboardStatus;
  searchQuery: string;
}
