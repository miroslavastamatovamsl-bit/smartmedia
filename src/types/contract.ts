export interface ClientContract {
  id: string;
  contractNumber: string;
  clientName: string;
  clientEik?: string;
  clientAddress?: string;
  clientMol?: string;
  startDate: string;
  endDate: string;
  monthlyAmountBgn: number;
  status: 'signed' | 'pending' | 'expired';
  billboardCodes: string[];
  artworkStatus: 'pending_file' | 'in_print' | 'ready_for_mount' | 'completed';
  notes?: string;
  createdAt: string;
}
