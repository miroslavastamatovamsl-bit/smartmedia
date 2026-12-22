export interface Invoice {
  id: string;
  invoiceNumber: string;
  contractNumber?: string;
  clientName: string;
  clientEik?: string;
  issueDate: string;
  dueDate: string;
  totalAmountBgn: number;
  paidAmountBgn: number;
  depositAmountBgn?: number;
  status: 'unpaid' | 'partially_paid' | 'paid' | 'overdue';
  paymentType: 'advance' | 'full' | 'final';
  notes?: string;
}
