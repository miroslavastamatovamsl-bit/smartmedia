import { useState } from 'react';
import type { Billboard, LandLeaseInfo } from '../types/billboard';

interface LandLeaseManagerViewProps {
  billboards: Billboard[];
  onUpdateBillboard: (id: string, updates: Partial<Billboard>) => Promise<void> | void;
}

export function LandLeaseManagerView({ billboards, onUpdateBillboard }: LandLeaseManagerViewProps) {
  const [filterStatus, setFilterStatus] = useState<'all' | 'warning' | 'expired'>('all');
  const [selectedBillboardId, setSelectedBillboardId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [editingBillboard, setEditingBillboard] = useState<Billboard | null>(null);

  const getStatusInfo = (dateStr?: string) => {
    if (!dateStr) return { text: 'Няма въведена дата', status: 'none', days: Infinity };
    const today = new Date();
    const target = new Date(dateStr);
    const diffDays = Math.ceil((target.getTime() - today.getTime()) / (1000 * 3600 * 24));

    if (diffDays < 0) {
      return { text: `🔴 ИЗТЕКЪЛ (${dateStr})`, status: 'expired', days: diffDays };
    }
    if (diffDays <= 60) {
      return { text: `⚠️ Изтича след ${diffDays} дни (${dateStr})`, status: 'warning', days: diffDays };
    }
    return { text: `🟢 Валиден до ${dateStr}`, status: 'ok', days: diffDays };
  };

  const filteredBillboards = billboards.filter((b) => {
    const leaseStat = getStatusInfo(b.landLease?.leaseEndDate);
    const permitStat = getStatusInfo(b.landLease?.permitEndDate);

    let matchesStatus = true;
    if (filterStatus === 'expired') {
      matchesStatus = leaseStat.status === 'expired' || permitStat.status === 'expired';
    } else if (filterStatus === 'warning') {
      matchesStatus = leaseStat.status === 'warning' || permitStat.status === 'warning' || leaseStat.status === 'expired' || permitStat.status === 'expired';
    }

    const matchesBillboard = selectedBillboardId === 'all' || b.id === selectedBillboardId;

    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      b.code.toLowerCase().includes(q) ||
      b.title.toLowerCase().includes(q) ||
      b.address.toLowerCase().includes(q) ||
      (b.landLease?.landlordName && b.landLease.landlordName.toLowerCase().includes(q));

    return matchesStatus && matchesBillboard && matchesSearch;
  });

  const totalMonthlyLeaseCost = billboards.reduce((sum, b) => sum + (b.landLease?.monthlyLeaseFee || 0), 0);
  const expiringCount = billboards.filter((b) => {
    const l = getStatusInfo(b.landLease?.leaseEndDate);
    const p = getStatusInfo(b.landLease?.permitEndDate);
    return l.status === 'warning' || p.status === 'warning';
  }).length;
  const expiredCount = billboards.filter((b) => {
    const l = getStatusInfo(b.landLease?.leaseEndDate);
    const p = getStatusInfo(b.landLease?.permitEndDate);
    return l.status === 'expired' || p.status === 'expired';
  }).length;

  return (
    <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto', fontFamily: 'sans-serif' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2 style={{ margin: 0, color: '#881337', display: 'flex', alignItems: 'center', gap: '8px' }}>
            📜 Договори за Наем на Терени & Общински Разрешителни
          </h2>
          <div style={{ fontSize: '13px', color: '#64748b', marginTop: '4px' }}>
            Контрол на договорите с наемодатели, разрешителни за тротоарно право и общински такси.
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px', marginBottom: '24px' }}>
        <div style={{ backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '16px' }}>
          <div style={{ fontSize: '12px', color: '#64748b' }}>Общо Терени под Наем</div>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#0f172a', marginTop: '4px' }}>{billboards.length} обекта</div>
        </div>

        <div style={{ backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '16px' }}>
          <div style={{ fontSize: '12px', color: '#64748b' }}>Месечни Наеми към Наемодатели</div>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#881337', marginTop: '4px' }}>{totalMonthlyLeaseCost.toLocaleString()} лв./мес.</div>
        </div>

        <div style={{ backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '16px' }}>
          <div style={{ fontSize: '12px', color: '#64748b' }}>⚠️ Изтичащи до 60 дни</div>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#d97706', marginTop: '4px' }}>{expiringCount} договора</div>
        </div>

        <div style={{ backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '16px' }}>
          <div style={{ fontSize: '12px', color: '#64748b' }}>🔴 Изтекли Разрешителни / Договори</div>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#dc2626', marginTop: '4px' }}>{expiredCount} обекта</div>
        </div>
      </div>

      <div style={{ backgroundColor: 'white', padding: '14px', borderRadius: '10px', border: '1px solid #e2e8f0', marginBottom: '20px', display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ flex: '1', minWidth: '220px' }}>
          <label style={{ fontSize: '11px', fontWeight: 'bold', color: '#475569', display: 'block', marginBottom: '4px' }}>🔍 Търсене по съоръжение / наемодател:</label>
          <input
            type="text"
            placeholder="Търсене по код, адрес, наемодател..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px' }}
          />
        </div>

        <div style={{ flex: '1', minWidth: '240px' }}>
          <label style={{ fontSize: '11px', fontWeight: 'bold', color: '#475569', display: 'block', marginBottom: '4px' }}>🏢 Избор на конкретно съоръжение:</label>
          <select
            value={selectedBillboardId}
            onChange={(e) => setSelectedBillboardId(e.target.value)}
            style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px', backgroundColor: '#f8fafc' }}
          >
            <option value="all">🏢 Всички Съоръжения ({billboards.length})</option>
            {billboards.map((b) => (
              <option key={b.id} value={b.id}>
                {b.code} — {b.title}
              </option>
            ))}
          </select>
        </div>

        <div style={{ minWidth: '260px' }}>
          <label style={{ fontSize: '11px', fontWeight: 'bold', color: '#475569', display: 'block', marginBottom: '4px' }}>🏷️ Статус на Договора:</label>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button
              onClick={() => setFilterStatus('all')}
              style={{ padding: '8px 10px', borderRadius: '6px', border: 'none', background: filterStatus === 'all' ? '#0f172a' : '#f1f5f9', color: filterStatus === 'all' ? 'white' : '#334155', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}
            >
              Всички
            </button>
            <button
              onClick={() => setFilterStatus('warning')}
              style={{ padding: '8px 10px', borderRadius: '6px', border: 'none', background: filterStatus === 'warning' ? '#d97706' : '#f1f5f9', color: filterStatus === 'warning' ? 'white' : '#334155', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}
            >
              ⚠️ Изтичащи ({expiringCount + expiredCount})
            </button>
            <button
              onClick={() => setFilterStatus('expired')}
              style={{ padding: '8px 10px', borderRadius: '6px', border: 'none', background: filterStatus === 'expired' ? '#dc2626' : '#f1f5f9', color: filterStatus === 'expired' ? 'white' : '#334155', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}
            >
              🔴 Изтекли ({expiredCount})
            </button>
          </div>
        </div>
      </div>

      <div style={{ backgroundColor: 'white', borderRadius: '12px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
            <thead>
              <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569' }}>
                <th style={{ padding: '12px 16px' }}>Билборд / Локация</th>
                <th style={{ padding: '12px 16px' }}>Наемодател & Контакт</th>
                <th style={{ padding: '12px 16px' }}>Договор за Наем (Крайна дата)</th>
                <th style={{ padding: '12px 16px' }}>Общинско Разрешително</th>
                <th style={{ padding: '12px 16px' }}>Месечен Наем</th>
                <th style={{ padding: '12px 16px', textAlign: 'right' }}>Действие</th>
              </tr>
            </thead>
            <tbody>
              {filteredBillboards.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '30px', color: '#94a3b8' }}>
                    Няма намерени договори по зададените филтри.
                  </td>
                </tr>
              ) : (
                filteredBillboards.map((b) => {
                  const leaseStat = getStatusInfo(b.landLease?.leaseEndDate);
                  const permitStat = getStatusInfo(b.landLease?.permitEndDate);

                  return (
                    <tr key={b.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '12px 16px' }}>
                        <span style={{ fontWeight: 'bold', color: '#881337', display: 'block' }}>{b.code}</span>
                        <span style={{ fontWeight: '500', color: '#0f172a' }}>{b.title}</span>
                        <div style={{ fontSize: '11px', color: '#64748b' }}>📍 {b.address}</div>
                      </td>

                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ fontWeight: 'bold', color: '#0f172a' }}>{b.landLease?.landlordName || '—'}</div>
                        <div style={{ fontSize: '11px', color: '#64748b' }}>📞 {b.landLease?.landlordPhone || 'Няма телефон'}</div>
                      </td>

                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ fontSize: '12px', fontWeight: 'bold' }}>{leaseStat.text}</div>
                        {b.landLease?.leaseStartDate && (
                          <div style={{ fontSize: '11px', color: '#64748b' }}>Старт: {b.landLease.leaseStartDate}</div>
                        )}
                      </td>

                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ fontWeight: 'bold', color: '#0284c7' }}>
                          № {b.landLease?.permitNumber || 'Няма въведен №'}
                        </div>
                        <div style={{ fontSize: '11px' }}>{permitStat.text}</div>
                      </td>

                      <td style={{ padding: '12px 16px', fontWeight: 'bold', color: '#881337' }}>
                        {b.landLease?.monthlyLeaseFee ? `${b.landLease.monthlyLeaseFee} лв.` : '—'}
                      </td>

                      <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                        <button
                          onClick={() => setEditingBillboard(b)}
                          style={{ backgroundColor: '#0f172a', color: 'white', border: 'none', padding: '6px 12px', borderRadius: '6px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}
                        >
                          ✏️ Договор
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Модал за Редакция на Договор */}
      {editingBillboard && (
        <LandLeaseModal
          billboard={editingBillboard}
          onClose={() => setEditingBillboard(null)}
          onSave={(updates) => {
            onUpdateBillboard(editingBillboard.id, updates);
            setEditingBillboard(null);
          }}
        />
      )}
    </div>
  );
}

interface LandLeaseModalProps {
  billboard: Billboard;
  onClose: () => void;
  onSave: (updates: Partial<Billboard>) => void;
}

function LandLeaseModal({ billboard, onClose, onSave }: LandLeaseModalProps) {
  const current: LandLeaseInfo = billboard.landLease || {};

  const [landlordName, setLandlordName] = useState(current.landlordName || '');
  const [landlordPhone, setLandlordPhone] = useState(current.landlordPhone || '');
  const [leaseStartDate, setLeaseStartDate] = useState(current.leaseStartDate || '');
  const [leaseEndDate, setLeaseEndDate] = useState(current.leaseEndDate || '');
  const [monthlyLeaseFee, setMonthlyLeaseFee] = useState(current.monthlyLeaseFee || 0);
  const [permitNumber, setPermitNumber] = useState(current.permitNumber || '');
  const [permitEndDate, setPermitEndDate] = useState(current.permitEndDate || '');
  const [notes, setNotes] = useState(current.notes || '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const updatedLease: LandLeaseInfo = {
      landlordName: landlordName.trim() || undefined,
      landlordPhone: landlordPhone.trim() || undefined,
      leaseStartDate: leaseStartDate || undefined,
      leaseEndDate: leaseEndDate || undefined,
      monthlyLeaseFee: Number(monthlyLeaseFee) || 0,
      permitNumber: permitNumber.trim() || undefined,
      permitEndDate: permitEndDate || undefined,
      notes: notes.trim() || undefined
    };

    onSave({ landLease: updatedLease });
  };

  return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.6)', zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
      <div style={{ backgroundColor: 'white', padding: '24px', borderRadius: '12px', width: '100%', maxWidth: '600px', boxShadow: '0 10px 25px rgba(0,0,0,0.3)' }}>
        
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', borderBottom: '1px solid #e2e8f0', paddingBottom: '10px' }}>
          <div>
            <h3 style={{ margin: 0, color: '#881337' }}>📜 Договор за Наем & Разрешително</h3>
            <div style={{ fontSize: '12px', color: '#64748b' }}>{billboard.code} — {billboard.title}</div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer' }}>✕</button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          
          <div style={{ backgroundColor: '#f8fafc', padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}>
            <h4 style={{ margin: '0 0 10px 0', fontSize: '13px', color: '#0f172a' }}>👤 Наемодател (Собственик на Терена/Сградата)</h4>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 'bold' }}>Име / Организация / Община:</label>
                <input placeholder="напр. Община Бургас / Ивайло П." value={landlordName} onChange={(e) => setLandlordName(e.target.value)} style={{ width: '100%', padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
              </div>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 'bold' }}>Телефон за контакт:</label>
                <input placeholder="0888 123 456" value={landlordPhone} onChange={(e) => setLandlordPhone(e.target.value)} style={{ width: '100%', padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
              </div>
            </div>
          </div>

          <div style={{ backgroundColor: '#fff1f2', padding: '12px', borderRadius: '8px', border: '1px solid #fecdd3' }}>
            <h4 style={{ margin: '0 0 10px 0', fontSize: '13px', color: '#881337' }}>📅 Срок на Договора & Месечен Наем</h4>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 'bold' }}>Начало на Договора:</label>
                <input type="date" value={leaseStartDate} onChange={(e) => setLeaseStartDate(e.target.value)} style={{ width: '100%', padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
              </div>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 'bold' }}>Край на Договора *:</label>
                <input type="date" value={leaseEndDate} onChange={(e) => setLeaseEndDate(e.target.value)} style={{ width: '100%', padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
              </div>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 'bold' }}>Наем към Наемодател (лв.):</label>
                <input type="number" value={monthlyLeaseFee} onChange={(e) => setMonthlyLeaseFee(Number(e.target.value))} style={{ width: '100%', padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
              </div>
            </div>
          </div>

          <div style={{ backgroundColor: '#f0f9ff', padding: '12px', borderRadius: '8px', border: '1px solid #bae6fd' }}>
            <h4 style={{ margin: '0 0 10px 0', fontSize: '13px', color: '#0369a1' }}>🏛️ Общинско Разрешително & Тротоарно право</h4>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 'bold' }}>Номер на Разрешително:</label>
                <input placeholder="напр. РАЗ-2024-889" value={permitNumber} onChange={(e) => setPermitNumber(e.target.value)} style={{ width: '100%', padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
              </div>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 'bold' }}>Валидност на Разрешителното до:</label>
                <input type="date" value={permitEndDate} onChange={(e) => setPermitEndDate(e.target.value)} style={{ width: '100%', padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
              </div>
            </div>
          </div>

          <div>
            <label style={{ fontSize: '11px', fontWeight: 'bold' }}>Бележки & Специфични клаузи:</label>
            <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="напр. Включена клауза за автоматично продължаване с 12 месеца..." style={{ width: '100%', padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
            <button type="button" onClick={onClose} style={{ padding: '8px 16px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#f1f5f9', fontSize: '12px', cursor: 'pointer' }}>Отказ</button>
            <button type="submit" style={{ padding: '8px 18px', borderRadius: '6px', border: 'none', background: '#881337', color: 'white', fontWeight: 'bold', fontSize: '12px', cursor: 'pointer' }}>Запиши Промените</button>
          </div>

        </form>

      </div>
    </div>
  );
}
