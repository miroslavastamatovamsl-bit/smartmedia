import React, { useState, useEffect } from 'react';
import type { BillboardActivity, BillboardCondition } from '../types/billboard';
import { supabase } from '../lib/supabase';

interface ActivityLogProps {
  billboardId: string;
  activities: BillboardActivity[];
  onAddActivity: (
    activity: Omit<BillboardActivity, 'id' | 'createdAt'>,
    newCondition: BillboardCondition
  ) => void;
}

function PrivateImage({ path, alt, style }: { path: string; alt: string; style?: React.CSSProperties }) {
  const [signedUrl, setSignedUrl] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    async function loadSignedUrl() {
      if (!path) return;

      if (path.startsWith('blob:')) {
        setSignedUrl(path);
        return;
      }

      let cleanPath = path;
      if (path.includes('/activity-photos/')) {
        cleanPath = path.split('/activity-photos/')[1];
      }

      const { data, error } = await supabase.storage
        .from('activity-photos')
        .createSignedUrl(cleanPath, 3600);

      if (!error && data && isMounted) {
        setSignedUrl(data.signedUrl);
      }
    }
    loadSignedUrl();
    return () => { isMounted = false; };
  }, [path]);

  if (!signedUrl) {
    return <div style={{ width: '100%', height: '100%', backgroundColor: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px', color: '#94a3b8' }}>⏳ Зареждане...</div>;
  }

  return <img src={signedUrl} alt={alt} style={style} />;
}

export function ActivityLog({ billboardId, activities, onAddActivity }: ActivityLogProps) {
  const [type, setType] = useState<BillboardActivity['type']>('inspection');
  const [description, setDescription] = useState('');
  const [performedBy, setPerformedBy] = useState('');
  const [newCondition, setNewCondition] = useState<BillboardCondition>('excellent');

  const [fileBefore, setFileBefore] = useState<File | null>(null);
  const [fileAfter, setFileAfter] = useState<File | null>(null);
  const [previewBefore, setPreviewBefore] = useState<string | null>(null);
  const [previewAfter, setPreviewAfter] = useState<string | null>(null);

  const [uploading, setUploading] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, target: 'before' | 'after') => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const previewUrl = URL.createObjectURL(file);
      if (target === 'before') {
        setFileBefore(file);
        setPreviewBefore(previewUrl);
      } else {
        setFileAfter(file);
        setPreviewAfter(previewUrl);
      }
    }
  };

  const uploadPhotoToSupabase = async (file: File): Promise<string | null> => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const folderId = user?.id || 'general';
      const fileExt = file.name.split('.').pop() || 'jpg';
      const fileName = `${Date.now()}_${Math.random().toString(36).substring(2, 8)}.${fileExt}`;
      const filePath = `${folderId}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('activity-photos')
        .upload(filePath, file);

      if (uploadError) {
        console.error('Грешка при качване на файл:', uploadError);
        alert(`Грешка при качване на снимка: ${uploadError.message}`);
        return null;
      }

      return filePath;
    } catch (err) {
      console.error('Неочаквана грешка при качване:', err);
      return null;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim() || !performedBy.trim()) return;

    setUploading(true);

    let imageBeforeUrl: string | undefined = undefined;
    let imageAfterUrl: string | undefined = undefined;

    if (fileBefore) {
      const url = await uploadPhotoToSupabase(fileBefore);
      if (url) imageBeforeUrl = url;
    }

    if (fileAfter) {
      const url = await uploadPhotoToSupabase(fileAfter);
      if (url) imageAfterUrl = url;
    }

    onAddActivity(
      {
        billboardId,
        type,
        description,
        performedBy,
        imageBeforeUrl,
        imageAfterUrl,
      },
      newCondition
    );

    setDescription('');
    setPerformedBy('');
    setFileBefore(null);
    setFileAfter(null);
    setPreviewBefore(null);
    setPreviewAfter(null);
    setUploading(false);
    setIsFormOpen(false);
  };

  const formatDateOnly = (dateStr: string) => {
    if (!dateStr) return '';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr.split('T')[0];
      return d.toLocaleDateString('bg-BG', { day: '2-digit', month: '2-digit', year: 'numeric' });
    } catch {
      return dateStr.split('T')[0];
    }
  };

  const getActivityTypeLabel = (t: BillboardActivity['type']) => {
    switch (t) {
      case 'inspection': return '🔍 Инспекция';
      case 'repair': return '🛠️ Ремонт';
      case 'cleaning': return '🧹 Почистване';
      case 'mounting': return '🖼️ Монтаж';
      case 'unmounting': return '🗑️ Демонтаж';
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <h3 style={{ margin: 0, fontSize: '14px', color: '#0f172a' }}>📋 История на дейностите</h3>
        <button
          onClick={() => setIsFormOpen(!isFormOpen)}
          style={{
            backgroundColor: '#0284c7',
            color: 'white',
            border: 'none',
            padding: '4px 10px',
            borderRadius: '6px',
            fontSize: '11px',
            fontWeight: 'bold',
            cursor: 'pointer'
          }}
        >
          {isFormOpen ? '✕ Затвори' : '+ Нова дейност'}
        </button>
      </div>

      {isFormOpen && (
        <form onSubmit={handleSubmit} style={{ backgroundColor: '#f8fafc', padding: '12px', borderRadius: '10px', border: '1px solid #e2e8f0', marginBottom: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', gap: '8px' }}>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', fontSize: '10px', fontWeight: 'bold', color: '#64748b' }}>Тип дейност</label>
              <select value={type} onChange={(e) => setType(e.target.value as BillboardActivity['type'])} style={{ width: '100%', padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}>
                <option value="inspection">🔍 Инспекция</option>
                <option value="repair">🛠️ Ремонт</option>
                <option value="cleaning">🧹 Почистване</option>
                <option value="mounting">🖼️ Монтаж</option>
                <option value="unmounting">🗑️ Демонтаж</option>
              </select>
            </div>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', fontSize: '10px', fontWeight: 'bold', color: '#64748b' }}>Ново състояние</label>
              <select value={newCondition} onChange={(e) => setNewCondition(e.target.value as BillboardCondition)} style={{ width: '100%', padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}>
                <option value="excellent">🟢 Отлично</option>
                <option value="planned_maintenance">🟡 Планов ремонт</option>
                <option value="urgent_repair">🔴 Спешен ремонт</option>
              </select>
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '10px', fontWeight: 'bold', color: '#64748b' }}>Извършил (Техник)</label>
            <input type="text" required placeholder="Име на техника" value={performedBy} onChange={(e) => setPerformedBy(e.target.value)} style={{ width: '100%', padding: '6px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '10px', fontWeight: 'bold', color: '#64748b' }}>Описание на извършеното</label>
            <textarea required placeholder="Детайли за монтажа или ремонта..." value={description} onChange={(e) => setDescription(e.target.value)} style={{ width: '100%', padding: '6px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px', minHeight: '45px' }} />
          </div>

          <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', fontSize: '10px', fontWeight: 'bold', color: '#dc2626', marginBottom: '2px' }}>🔴 Снимка ПРЕДИ</label>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                id="camera-before"
                onChange={(e) => handleFileChange(e, 'before')}
                style={{ display: 'none' }}
              />
              <label
                htmlFor="camera-before"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '4px',
                  padding: '8px',
                  border: '1px dashed #fecaca',
                  borderRadius: '6px',
                  backgroundColor: '#fff5f5',
                  color: '#dc2626',
                  fontSize: '11px',
                  fontWeight: 'bold',
                  cursor: 'pointer'
                }}
              >
                📷 {fileBefore ? 'Промени' : 'Снимай ПРЕДИ'}
              </label>
              {previewBefore && (
                <div style={{ marginTop: '4px', height: '60px', borderRadius: '4px', overflow: 'hidden', border: '1px solid #fecaca' }}>
                  <img src={previewBefore} alt="Преди Преглед" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
              )}
            </div>

            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', fontSize: '10px', fontWeight: 'bold', color: '#16a34a', marginBottom: '2px' }}>🟢 Снимка СЛЕД</label>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                id="camera-after"
                onChange={(e) => handleFileChange(e, 'after')}
                style={{ display: 'none' }}
              />
              <label
                htmlFor="camera-after"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '4px',
                  padding: '8px',
                  border: '1px dashed #bbf7d0',
                  borderRadius: '6px',
                  backgroundColor: '#f0fdf4',
                  color: '#16a34a',
                  fontSize: '11px',
                  fontWeight: 'bold',
                  cursor: 'pointer'
                }}
              >
                📷 {fileAfter ? 'Промени' : 'Снимай СЛЕД'}
              </label>
              {previewAfter && (
                <div style={{ marginTop: '4px', height: '60px', borderRadius: '4px', overflow: 'hidden', border: '1px solid #bbf7d0' }}>
                  <img src={previewAfter} alt="След Преглед" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={uploading}
            style={{
              backgroundColor: uploading ? '#94a3b8' : '#16a34a',
              color: 'white',
              border: 'none',
              padding: '8px',
              borderRadius: '6px',
              fontWeight: 'bold',
              fontSize: '12px',
              cursor: uploading ? 'wait' : 'pointer',
              marginTop: '6px'
            }}
          >
            {uploading ? '⏳ Запис в Private Bucket...' : 'Запиши дейността'}
          </button>
        </form>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '260px', overflowY: 'auto' }}>
        {activities.length === 0 ? (
          <p style={{ fontSize: '12px', color: '#94a3b8', fontStyle: 'italic', margin: 0 }}>Няма записани дейности за този обект.</p>
        ) : (
          activities.map((act) => (
            <div key={act.id} style={{ backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                <span style={{ fontSize: '12px', fontWeight: 'bold', color: '#0f172a' }}>{getActivityTypeLabel(act.type)}</span>
                <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 'bold' }}>📅 {formatDateOnly(act.createdAt)}</span>
              </div>
              <p style={{ margin: '4px 0', fontSize: '12px', color: '#334155' }}>{act.description}</p>
              <div style={{ fontSize: '11px', color: '#64748b', marginTop: '4px' }}>
                👷 Техник: <span style={{ fontWeight: 'bold', color: '#0f172a' }}>{act.performedBy}</span>
              </div>

              {(act.imageBeforeUrl || act.imageAfterUrl) && (
                <div style={{ display: 'grid', gridTemplateColumns: act.imageBeforeUrl && act.imageAfterUrl ? '1fr 1fr' : '1fr', gap: '8px', marginTop: '8px' }}>
                  {act.imageBeforeUrl && (
                    <div>
                      <span style={{ fontSize: '10px', fontWeight: 'bold', color: '#dc2626', display: 'block', marginBottom: '2px' }}>🔴 ПРЕДИ</span>
                      <div style={{ borderRadius: '6px', overflow: 'hidden', height: '90px', border: '1px solid #fecaca' }}>
                        <PrivateImage path={act.imageBeforeUrl} alt="Преди" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      </div>
                    </div>
                  )}
                  {act.imageAfterUrl && (
                    <div>
                      <span style={{ fontSize: '10px', fontWeight: 'bold', color: '#16a34a', display: 'block', marginBottom: '2px' }}>🟢 СЛЕД</span>
                      <div style={{ borderRadius: '6px', overflow: 'hidden', height: '90px', border: '1px solid #bbf7d0' }}>
                        <PrivateImage path={act.imageAfterUrl} alt="След" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
