import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import type { Billboard } from '../types/billboard';

export interface CampaignItem {
  id: string;
  clientName: string;
  title: string;
  billboardCode: string;
  startDate: string;
  endDate: string;
  status: 'planned' | 'active' | 'completed' | 'cancelled';
  printHouse: string;
  vinylSpec: string;
}

interface CampaignsViewProps {
  billboards: Billboard[];
}

export function CampaignsView({ billboards }: CampaignsViewProps) {
  const [campaigns, setCampaigns] = useState<CampaignItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [clientName, setClientName] = useState('');
  const [title, setTitle] = useState('');
  const [billboardCode, setBillboardCode] = useState('BS-001');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState('2026-12-31');
  const [printHouse, setPrintHouse] = useState('Супер Принт ООД');
  const [vinylSpec, setVinylSpec] = useState('510g Frontlit Laminated');
  const [deductMaterial, setDeductMaterial] = useState(true);

  useEffect(() => {
    fetchCampaigns();
  }, []);

  const fetchCampaigns = async () => {
    setLoading(true);
    const { data, error } = await supabase.from('campaigns').select('*').order('created_at', { ascending: false });
    if (!error && data) {
      setCampaigns(data.map(c => ({
        id: c.id,
        clientName: c.client_name,
        title: c.title,
        billboardCode: c.billboard_code,
        startDate: c.start_date,
        endDate: c.end_date,
        status: c.status,
        printHouse: c.print_house || '',
        vinylSpec: c.vinyl_spec || ''
      })));
    }
    setLoading(false);
  };

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName || !title) return;

    const newCampaignId = `camp-${Date.now()}`;
    const newCamp: CampaignItem = {
      id: newCampaignId,
      clientName: clientName.trim(),
      title: title.trim(),
      billboardCode,
      startDate,
      endDate,
      status: 'active',
      printHouse,
      vinylSpec
    };

    // 1. Запис на кампанията в Supabase
    const { error: campError } = await supabase.from('campaigns').insert([{
      id: newCamp.id,
      client_name: newCamp.clientName,
      title: newCamp.title,
      billboard_code: newCamp.billboardCode,
      start_date: newCamp.startDate,
      end_date: newCamp.endDate,
      status: newCamp.status,
      print_house: newCamp.printHouse,
      vinyl_spec: newCamp.vinylSpec
    }]);

    if (campError) {
      alert('Грешка при запис на кампания: ' + campError.message);
      return;
    }

    // 2. Автоматично изписване на материали от склада
    if (deductMaterial) {
      const targetB = billboards.find(b => b.code === billboardCode);
      const isMega = targetB?.size === '8x3' || targetB?.type === 'megaboard';
      const itemCode = isMega ? 'MAT-83-N' : 'MAT-43-N';

      const { data: invItems } = await supabase.from('inventory').select('*').eq('code', itemCode);
      if (invItems && invItems.length > 0) {
        const inv = invItems[0];
        const newQty = Math.max(0, inv.quantity - 1);
        await supabase.from('inventory').update({ quantity: newQty, updated_at: new Date().toISOString() }).eq('id', inv.id);
        alert(`📦 Автоматично бе изписан 1 бр. "${inv.name}" от склада в Supabase! (Остават: ${newQty} бр.)`);
      }
    }

    setCampaigns([newCamp, ...campaigns]);
    setClientName('');
    setTitle('');
  };

  return (
    <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto', fontFamily: 'sans-serif' }}>
      <div style={{ backgroundColor: 'white', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '20px', marginBottom: '20px' }}>
        <h2 style={{ margin: 0, color: '#881337' }}>🎨 Управление на Кампании & Печат</h2>
        <div style={{ fontSize: '13px', color: '#64748b', marginTop: '4px' }}>
          {loading ? '⏳ Зареждане на кампании...' : '⚡ Синхронизирано в реално време с Supabase'}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '20px' }}>
        
        <div style={{ backgroundColor: 'white', borderRadius: '12px', border: '1px solid #cbd5e1', padding: '20px' }}>
          <h3 style={{ marginTop: 0, color: '#0f172a', fontSize: '16px' }}>🚀 Стартирай Нова Кампания</h3>
          <form onSubmit={handleCreateCampaign} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div>
              <label style={{ fontSize: '11px', fontWeight: 'bold', color: '#475569' }}>Клиент / Фирма *</label>
              <input required value={clientName} onChange={e => setClientName(e.target.value)} placeholder="напр. 'Фарма Груп ООД'" style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px', boxSizing: 'border-box' }} />
            </div>

            <div>
              <label style={{ fontSize: '11px', fontWeight: 'bold', color: '#475569' }}>Заглавие на Рекламната Визия *</label>
              <input required value={title} onChange={e => setTitle(e.target.value)} placeholder="напр. 'Лятна Промоция 2026'" style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px', boxSizing: 'border-box' }} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 'bold', color: '#475569' }}>Билборд / Локация</label>
                <select value={billboardCode} onChange={e => setBillboardCode(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}>
                  {billboards.map(b => (
                    <option key={b.id} value={b.code}>{b.code} ({b.size})</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 'bold', color: '#475569' }}>Печатница</label>
                <input value={printHouse} onChange={e => setPrintHouse(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px', boxSizing: 'border-box' }} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 'bold', color: '#475569' }}>Начало</label>
                <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px', boxSizing: 'border-box' }} />
              </div>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 'bold', color: '#475569' }}>Край</label>
                <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px', boxSizing: 'border-box' }} />
              </div>
            </div>

            <div>
              <label style={{ fontSize: '11px', fontWeight: 'bold', color: '#475569' }}>Спецификация на винила</label>
              <input value={vinylSpec} onChange={e => setVinylSpec(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px', boxSizing: 'border-box' }} />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px', backgroundColor: '#f8fafc', padding: '10px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
              <input type="checkbox" id="deduct" checked={deductMaterial} onChange={e => setDeductMaterial(e.target.checked)} />
              <label htmlFor="deduct" style={{ fontSize: '12px', fontWeight: 'bold', color: '#881337', cursor: 'pointer' }}>
                📦 Автоматично изпиши 1 бр. съответстващ винил от склада (Supabase)
              </label>
            </div>

            <button type="submit" style={{ backgroundColor: '#881337', color: 'white', border: 'none', padding: '12px', borderRadius: '8px', fontWeight: 'bold', fontSize: '12px', cursor: 'pointer', marginTop: '6px' }}>
              🚀 Активирай Кампания & Изпиши Консумативи
            </button>
          </form>
        </div>

        <div style={{ backgroundColor: 'white', borderRadius: '12px', border: '1px solid #cbd5e1', padding: '20px' }}>
          <h3 style={{ marginTop: 0, color: '#0f172a', fontSize: '16px' }}>📋 Активни & Планирани Кампании ({campaigns.length})</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {campaigns.map(c => (
              <div key={c.id} style={{ border: '1px solid #e2e8f0', borderRadius: '8px', padding: '12px', backgroundColor: '#f8fafc' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ fontWeight: 'bold', color: '#881337', fontSize: '14px' }}>{c.title}</div>
                  <span style={{ backgroundColor: c.status === 'active' ? '#dcfce7' : '#f1f5f9', color: c.status === 'active' ? '#15803d' : '#475569', padding: '2px 8px', borderRadius: '12px', fontSize: '10px', fontWeight: 'bold' }}>
                    {c.status.toUpperCase()}
                  </span>
                </div>
                <div style={{ fontSize: '12px', color: '#334155', marginTop: '4px' }}>
                  Клиент: <b>{c.clientName}</b> | Локация: <b>{c.billboardCode}</b>
                </div>
                <div style={{ fontSize: '11px', color: '#64748b', marginTop: '4px' }}>
                  Период: {c.startDate} — {c.endDate} | Печатница: {c.printHouse}
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
