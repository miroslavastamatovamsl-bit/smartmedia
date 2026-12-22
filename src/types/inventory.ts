export type ItemCategory = 'material' | 'tool' | 'chemical' | 'vehicle' | 'equipment';
export type ItemCondition = 'new' | 'used' | 'scrapped';

export interface InventoryItem {
  id: string;
  code: string;
  name: string;
  category: ItemCategory;
  size?: string;
  quantity: number;
  unit: string;
  condition: ItemCondition;
  assignedTo?: string;
  location?: string;
  notes?: string;
  updatedAt: string;
}
