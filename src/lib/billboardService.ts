import { supabase } from './supabase';
import type { Billboard, BillboardActivity, BillboardCondition } from '../types/billboard';

export const billboardService = {
  getBillboards: async (): Promise<Billboard[]> => {
    const { data, error } = await supabase.from('billboards').select('*');
    if (error || !data) return [];
    return data as Billboard[];
  },
  addBillboard: async (b: Omit<Billboard, 'id'>): Promise<Billboard | null> => {
    const { data, error } = await supabase.from('billboards').insert([b]).select().single();
    if (error || !data) return null;
    return data as Billboard;
  },
  updateBillboard: async (id: string, updates: Partial<Billboard>): Promise<boolean> => {
    const { error } = await supabase.from('billboards').update(updates).eq('id', id);
    return !error;
  },
  addActivity: async (act: Omit<BillboardActivity, 'id' | 'createdAt'>, newCondition: BillboardCondition): Promise<boolean> => {
    const { error: actErr } = await supabase.from('billboard_activities').insert([act]);
    if (actErr) return false;
    const { error: bErr } = await supabase.from('billboards').update({ condition: newCondition }).eq('id', act.billboardId);
    return !bErr;
  }
};
