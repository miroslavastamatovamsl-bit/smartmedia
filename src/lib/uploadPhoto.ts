import { supabase } from './supabase';

// ref: ключ на чакащ запис; повторното качване със същия ключ се приема за успешно
export async function uploadPhoto(billboardId: string, name: 'before' | 'after', blob: Blob, ref?: string) {
  const type = blob.type || 'image/jpeg';
  const extension = type.split('/')[1]?.replace('jpeg', 'jpg') || 'jpg';
  const path = `${billboardId}/${ref ?? Date.now()}-${name}.${extension}`;
  const { error } = await supabase.storage.from('maintenance-photos').upload(path, blob, { contentType: type });
  if (error && !(ref && /already exists|duplicate/i.test(error.message))) throw error;
  return path;
}
