export interface CampaignItem {
  billboardId: string;
  billboardCode: string;
  billboardTitle: string;
  size: string;
  areaSqM: number;
  mountingStatus: 'pending' | 'printed' | 'mounted';
  mountedAt?: string;
  photoBeforeUrl?: string;
  photoAfterUrl?: string;
}

export interface Campaign {
  id: string;
  clientName: string;
  clientEmail?: string;
  title: string;
  startDate: string;
  endDate: string;
  items: CampaignItem[];
  status: 'draft' | 'printing' | 'mounting' | 'active' | 'completed';
  totalAreaSqM: number;
  notes?: string;
}
