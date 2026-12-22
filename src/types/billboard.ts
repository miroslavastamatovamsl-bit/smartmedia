export type BillboardStatus = 'available' | 'occupied' | 'reserved' | 'maintenance' | 'pending_mounting' | 'in_negotiation' | (string & {});
export type BillboardCondition = 'excellent' | 'good' | 'needs_maintenance' | 'damaged' | 'urgent_repair' | (string & {});
export type BillboardType = 'pisa' | 'megaboard' | 'scrolling' | 'citylight' | 'wall' | (string & {});

export interface LandLeaseInfo {
  landlordName?: string;
  landlordPhone?: string;
  leaseStartDate?: string;
  leaseEndDate?: string;
  monthlyLeaseFee?: number;
  permitNumber?: string;
  permitEndDate?: string;
  permitFeeStatus?: 'paid' | 'pending' | 'overdue';
  notes?: string;
}

export interface BillboardActivity {
  id: string;
  billboardId: string;
  type: string;
  description: string;
  performedBy: string;
  createdAt: string;
  photos?: string[];
  imageBeforeUrl?: string;
  imageAfterUrl?: string;
  costBgn?: number;
  [key: string]: any;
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
  otsTraffic?: string;
  visibilityDirection?: string;
  counterparty?: string;
  contractEndDate?: string;
  hasLighting?: boolean;
  facesCount?: number;
  activities?: BillboardActivity[];
  landLease?: LandLeaseInfo;
  [key: string]: any;
}
