import { supabase } from './supabase';
import type { Billboard, BillboardActivity, BillboardCondition } from '../types/billboard';

export const billboardService = {
  async getBillboards(): Promise<Billboard[]> {
    const { data: rawBillboards, error: bError } = await supabase
      .from('billboards')
      .select('*')
      .order('created_at', { ascending: false });

    if (bError) {
      console.error('Грешка при зареждане на съоръженията:', bError);
      return [];
    }

    const { data: rawActivities, error: aError } = await supabase
      .from('activities')
      .select('*')
      .order('created_at', { ascending: false });

    if (aError) {
      console.error('Грешка при зареждане на инспекциите:', aError);
    }

    return (rawBillboards || []).map((b) => ({
      id: b.id,
      code: b.code,
      title: b.title,
      type: b.type,
      size: b.size,
      address: b.address,
      lat: b.lat,
      lng: b.lng,
      status: b.status,
      condition: b.condition,
      monthlyPrice: b.monthly_price,
      counterparty: b.counterparty,
      otsTraffic: b.ots_traffic,
      visibilityDirection: b.visibility_direction,
      hasLighting: b.has_lighting ?? true,
      availableFrom: b.available_from,
      imageUrl: b.image_url,
      activities: (rawActivities || [])
        .filter((a) => a.billboard_id === b.id)
        .map((a) => ({
          id: a.id,
          billboardId: a.billboard_id,
          type: a.type,
          description: a.description,
          performedBy: a.performed_by,
          createdAt: a.created_at,
          imageBeforeUrl: a.image_before_url,
          imageAfterUrl: a.image_after_url,
        })),
    }));
  },

  async addBillboard(b: Omit<Billboard, 'id'>): Promise<Billboard | null> {
    const { data, error } = await supabase
      .from('billboards')
      .insert([
        {
          code: b.code,
          title: b.title,
          type: b.type,
          size: b.size,
          address: b.address,
          lat: b.lat,
          lng: b.lng,
          status: b.status,
          condition: b.condition,
          monthly_price: b.monthlyPrice,
          counterparty: b.counterparty,
          ots_traffic: b.otsTraffic,
          visibility_direction: b.visibilityDirection,
          has_lighting: b.hasLighting,
          available_from: b.availableFrom,
          image_url: b.imageUrl,
        },
      ])
      .select()
      .single();

    if (error || !data) {
      console.error('Грешка при добавяне:', error);
      return null;
    }

    return {
      ...b,
      id: data.id,
      activities: [],
    };
  },

  async addActivity(
    act: Omit<BillboardActivity, 'id' | 'createdAt'>,
    newCondition: BillboardCondition
  ): Promise<boolean> {
    const { error: actErr } = await supabase.from('activities').insert([
      {
        billboard_id: act.billboardId,
        type: act.type,
        description: act.description,
        performed_by: act.performedBy,
        image_before_url: act.imageBeforeUrl,
        image_after_url: act.imageAfterUrl,
      },
    ]);

    if (actErr) {
      console.error('Грешка при запис на дейността:', actErr);
      return false;
    }

    const { error: bErr } = await supabase
      .from('billboards')
      .update({ condition: newCondition })
      .eq('id', act.billboardId);

    if (bErr) {
      console.error('Грешка при обновяване на състоянието:', bErr);
    }

    return true;
  },
};
