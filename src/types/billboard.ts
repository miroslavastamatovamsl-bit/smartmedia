export type BillboardType = 'pisa' | 'scroller' | 'megaboard' | 'citylight' | 'led' | 'facade';
export type BillboardStatus = 'available' | 'occupied' | 'in_negotiation' | 'pending_mounting' | 'maintenance';
export type BillboardCondition = 'excellent' | 'planned_maintenance' | 'urgent_repair';

export interface BillboardActivity {
  id: string;
  billboardId: string;
  type: 'inspection' | 'repair' | 'cleaning' | 'mounting' | 'unmounting';
  description: string;
  performedBy: string;
  createdAt: string;
  imageBeforeUrl?: string; // Снимка ПРЕДИ
  imageAfterUrl?: string;  // Снимка СЛЕД
}

export interface Billboard {
  id: string;
  code: string;
  title: string;
  type: BillboardType;
  size: string;
  address: string;
  lat: number;
  lng: number;
  status: BillboardStatus;
  condition: BillboardCondition;
  monthlyPrice: number;
  counterparty?: string;
  otsTraffic?: string;
  visibilityDirection?: string;
  hasLighting?: boolean;
  availableFrom?: string;
  imageUrl?: string;
  activities?: BillboardActivity[];
}
