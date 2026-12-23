import { supabase } from './supabase';

export async function uploadPhoto(billboardId: string, name: 'before' | 'after', blob: Blob) {
  const type = blob.type || 'image/jpeg';
  const extension = type.split('/')[1]?.replace('jpeg', 'jpg') || 'jpg';
  const path = `${billboardId}/${Date.now()}-${name}.${extension}`;
  const { error } = await supabase.storage.from('maintenance-photos').upload(path, blob, { contentType: type });
  if (error) throw error;
  return path;
}
