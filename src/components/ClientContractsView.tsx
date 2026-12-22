import { useState } from 'react';
import type { Billboard } from '../types/billboard';
import type { ClientContract } from '../types/contract';

interface ClientContractsViewProps {
  billboards: Billboard[];
}

export function ClientContractsView({ billboards }: ClientContractsViewProps) {
  const [contracts, setContracts] = useState<ClientContract[]>([
    {
      id: 'ctr-1',
      contractNumber: 'ДОГ-2027-001',
      clientName: 'Телеком България АД',
      clientEik: '201988412',
      clientAddress: 'гр. София, бул. Цариградско шосе 115',
      clientMol: 'Иван Петров',
      startDate: '2027-01-01',
      endDate: '2027-03-31',
      monthlyAmountBgn: 2150,
      status: 'signed',
      billboardCodes: ['BS-001', 'BS-002'],
      artworkStatus: 'completed',
      notes: 'Включено 1 обслужване и безплатна смяна на винил при повреда',
      createdAt: '2026-12-20'
    },
    {
      id: 'ctr-2',
      contractNumber: 'ДОГ-2027-002',
      clientName: 'Булгара Авто ЕООД',
      clientEik: '102847119',
      clientAddress: 'гр. Бургас, ул. Транспортна 8',
      clientMol: 'Георги Стоянов',
      startDate: '2027-02-01',
      endDate: '2027-07-31',
      monthlyAmountBgn: 750,
      status: 'pending',
      billboardCodes: ['BS-001'],
      artworkStatus: 'pending_file',
      notes: 'Очаква се финален файл за печата до 25 януари',
      createdAt: '2026-12-21'
    }
  ]);

  const [activePrintContract, setActivePrintContract] = useState<ClientContract | null>(null);
  const [activePpp, setActivePpp] = useState<ClientContract | null>(null);
  const [isNewContractOpen, setIsNewContractOpen] = useState(false);

  const [contractNumber, setContractNumber] = useState(`ДОГ-2027-00${contracts.length + 1}`);
  const [clientName, setClientName] = useState('');
  const [clientEik, setClientEik] = useState('');
  const [clientAddress, setClientAddress] = useState('');
  const [clientMol, setClientMol] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [monthlyAmountBgn, setMonthlyAmountBgn] = useState(0);
  const [selectedBbs, setSelectedBbs] = useState<string[]>([]);
  const [notes, setNotes] = useState('');

  const handleCreateContract = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName || selectedBbs.length === 0) return;

    const newCtr: ClientContract = {
      id: `ctr-${Date.now()}`,
      contractNumber,
      clientName: clientName.trim(),
      clientEik: clientEik.trim() || undefined,
      clientAddress: clientAddress.trim() || undefined,
      clientMol: clientMol.trim() || undefined,
      startDate,
      endDate,
      monthlyAmountBgn: Number(monthlyAmountBgn) || 0,
      status: 'pending',
      billboardCodes: selectedBbs,
      artworkStatus: 'pending_file',
      notes: notes.trim() || undefined,
      createdAt: new Date().toISOString().split('T')[0]
    };

    setContracts([newCtr, ...contracts]);
    setIsNewContractOpen(false);
    setClientName('');
    setClientEik('');
    setSelectedBbs([]);
  };

  const getArtworkBadge = (status: ClientContract['artworkStatus']) => {
    switch (status) {
      case 'pending_file':
        return <span style={{ backgroundColor: '#fef3c7', color: '#b45309', padding: '3px 8px', borderRadius: '12px', fontSize: '11px', fontWeight: 'bold' }}>🟡 Очаква файл от клиента</span>;
      case 'in_print':
        return <span style={{ backgroundColor: '#e0f2fe', color: '#0369a1', padding: '3px 8px', borderRadius: '12px', fontSize: '11px', fontWeight: 'bold' }}>🔵 В печатница</span>;
      case 'ready_for_mount':
        return <span style={{ backgroundColor: '#ffedd5', color: '#c2410c', padding: '3px 8px', borderRadius: '12px', fontSize: '11px', fontWeight: 'bold' }}>🟠 В график за монтаж</span>;
      case 'completed':
        return <span style={{ backgroundColor: '#dcfce7', color: '#15803d', padding: '3px 8px', borderRadius: '12px', fontSize: '11px', fontWeight: 'bold' }}>🟢 Приет с ППП & Фотоотчет</span>;
    }
  };

  return (
    <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto', fontFamily: 'sans-serif' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2 style={{ margin: 0, color: '#881337', display: 'flex', alignItems: 'center', gap: '8px' }}>
            📄 Клиентски Договори & Приемо-Предавателни Протоколи (ППП)
          </h2>
          <div style={{ fontSize: '13px', color: '#64748b', marginTop: '4px' }}>
            Автоматичен генератор на Договори за наем на рекламни площи и ППП.
          </div>
        </div>

        <button
          onClick={() => setIsNewContractOpen(true)}
          style={{ backgroundColor: '#881337', color: 'white', border: 'none', padding: '10px 18px', borderRadius: '8px', fontWeight: 'bold', fontSize: '13px', cursor: 'pointer' }}
        >
          ➕ Нов Клиентски Договор
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {contracts.map((ctr) => (
          <div key={ctr.id} style={{ backgroundColor: 'white', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '18px', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontWeight: 'bold', color: '#881337', fontSize: '14px' }}>{ctr.contractNumber}</span>
                  <span style={{ backgroundColor: ctr.status === 'signed' ? '#dcfce7' : '#fef3c7', color: ctr.status === 'signed' ? '#15803d' : '#b45309', padding: '2px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 'bold' }}>
                    {ctr.status === 'signed' ? '🟢 ПОДПИСАН' : '✍️ ИЗПРАТЕН ЗА ПОДПИС'}
                  </span>
                </div>
                <h3 style={{ margin: '4px 0 2px 0', color: '#0f172a' }}>{ctr.clientName}</h3>
                <div style={{ fontSize: '12px', color: '#64748b' }}>
                  ЕИК: {ctr.clientEik || '—'} | МОЛ: {ctr.clientMol || '—'} | Период: <b>{ctr.startDate}</b> — <b>{ctr.endDate}</b>
                </div>
              </div>

              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '16px', fontWeight: 'bold', color: '#881337' }}>{ctr.monthlyAmountBgn.toLocaleString()} лв. / мес.</div>
                <div style={{ marginTop: '6px', display: 'flex', gap: '6px' }}>
                  <button
                    onClick={() => setActivePrintContract(ctr)}
                    style={{ backgroundColor: '#0f172a', color: 'white', border: 'none', padding: '6px 12px', borderRadius: '6px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}
                  >
                    🖨️ Договор PDF
                  </button>
                  <button
                    onClick={() => setActivePpp(ctr)}
                    style={{ backgroundColor: '#16a34a', color: 'white', border: 'none', padding: '6px 12px', borderRadius: '6px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}
                  >
                    📜 Генерирай ППП
                  </button>
                </div>
              </div>
            </div>

            <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <div style={{ fontSize: '12px' }}>
                <b>Включени съоръжения:</b> {ctr.billboardCodes.map(c => <span key={c} style={{ backgroundColor: '#f1f5f9', padding: '2px 6px', borderRadius: '4px', margin: '0 3px', fontWeight: 'bold', color: '#0f172a' }}>{c}</span>)}
              </div>
              <div>{getArtworkBadge(ctr.artworkStatus)}</div>
            </div>
          </div>
        ))}
      </div>

      {activePrintContract && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.6)', zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <div style={{ backgroundColor: 'white', padding: '30px', borderRadius: '12px', width: '100%', maxWidth: '750px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 10px 25px rgba(0,0,0,0.3)' }}>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid #881337', paddingBottom: '10px', marginBottom: '20px' }}>
              <div>
                <h2 style={{ margin: 0, color: '#881337' }}>МАРТ МЕДИЯ ЕООД</h2>
                <div style={{ fontSize: '12px', color: '#64748b' }}>Външна реклама & Медия планиране</div>
              </div>
              <button onClick={() => setActivePrintContract(null)} style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer' }}>✕</button>
            </div>

            <h3 style={{ textAlign: 'center', textTransform: 'uppercase', marginBottom: '20px' }}>
              ДОГОВОР ЗА НАЕМ НА РЕКЛАМНИ ПЛОЩИ № {activePrintContract.contractNumber}
            </h3>

            <p style={{ fontSize: '13px', lineHeight: '1.6' }}>
              Днес, <b>{activePrintContract.createdAt}</b> г., в гр. Бургас се сключи настоящият договор между:
            </p>

            <p style={{ fontSize: '13px', lineHeight: '1.6' }}>
              1. <b>"МАРТ МЕДИЯ" ЕООД</b>, ЕИК: 204512399, гр. Бургас (НАЕМОДАТЕЛ), и<br />
              2. <b>"{activePrintContract.clientName}"</b>, ЕИК: {activePrintContract.clientEik || '—'}, представлявано от {activePrintContract.clientMol || '—'} (НАЕМАТЕЛ).
            </p>

            <h4>I. ПРЕДМЕТ НА ДОГОВОРА</h4>
            <p style={{ fontSize: '13px', lineHeight: '1.6' }}>
              1.1. НАЕМОДАТЕЛЯТ предоставя за ползване рекламните съоръжения: <b>{activePrintContract.billboardCodes.join(', ')}</b>.<br />
              1.2. Срок на договора: от <b>{activePrintContract.startDate}</b> г. до <b>{activePrintContract.endDate}</b> г.
            </p>

            <h4>II. НАЕМНА ЦЕНА</h4>
            <p style={{ fontSize: '13px', lineHeight: '1.6' }}>
              2.1. Месечният наем възлиза на <b>{activePrintContract.monthlyAmountBgn.toLocaleString()} лв. (без ДДС)</b>.
            </p>

            <div style={{ marginTop: '40px', display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
              <div><b>НАЕМОДАТЕЛ:</b><br /><br />..........................................</div>
              <div><b>НАЕМАТЕЛ:</b><br /><br />..........................................</div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '30px' }}>
              <button onClick={() => window.print()} style={{ backgroundColor: '#0f172a', color: 'white', border: 'none', padding: '10px 18px', borderRadius: '6px', fontWeight: 'bold', fontSize: '12px', cursor: 'pointer' }}>
                🖨️ Принтирай / Запази като PDF
              </button>
            </div>
          </div>
        </div>
      )}

      {activePpp && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.6)', zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <div style={{ backgroundColor: 'white', padding: '30px', borderRadius: '12px', width: '100%', maxWidth: '700px', boxShadow: '0 10px 25px rgba(0,0,0,0.3)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid #16a34a', paddingBottom: '10px', marginBottom: '20px' }}>
              <h3 style={{ margin: 0, color: '#16a34a' }}>ПРИЕМО-ПРЕДАВАТЕЛЕН ПРОТОКОЛ (ППП)</h3>
              <button onClick={() => setActivePpp(null)} style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer' }}>✕</button>
            </div>

            <p style={{ fontSize: '13px' }}>
              Към Договор № <b>{activePpp.contractNumber}</b><br />
              Днес, <b>{new Date().toLocaleDateString('bg-BG')}</b> г., се подписа настоящият протокол за предаване на рекламните визии на съоръжения: <b>{activePpp.billboardCodes.join(', ')}</b> за клиента <b>"{activePpp.clientName}"</b>.
            </p>

            <div style={{ margin: '20px 0', fontSize: '12px', border: '1px solid #ccc', padding: '10px', borderRadius: '6px' }}>
              ✔️ Винилите са монтирани в пълно съответствие с изискванията.<br />
              ✔️ Осветлението и нощната видимост са проверени и изправни.<br />
              ✔️ Прикрепен е дигитален фотоотчет с висока резолюция.
            </div>

            <div style={{ marginTop: '40px', display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
              <div><b>ПРЕДАЛ (Екип):</b><br /><br />..........................................</div>
              <div><b>ПРИЕЛ (Клиент):</b><br /><br />..........................................</div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '30px' }}>
              <button onClick={() => window.print()} style={{ backgroundColor: '#16a34a', color: 'white', border: 'none', padding: '10px 18px', borderRadius: '6px', fontWeight: 'bold', fontSize: '12px', cursor: 'pointer' }}>
                🖨️ Принтирай ППП
              </button>
            </div>
          </div>
        </div>
      )}

      {isNewContractOpen && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.6)', zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <div style={{ backgroundColor: 'white', padding: '24px', borderRadius: '12px', width: '100%', maxWidth: '550px' }}>
            <h3 style={{ marginTop: 0, color: '#881337' }}>➕ Нов Договор с Клиент</h3>
            <form onSubmit={handleCreateContract} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <input required placeholder="Номер на Договор *" value={contractNumber} onChange={(e) => setContractNumber(e.target.value)} style={{ padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
              <input required placeholder="Име на Клиента / Фирмата *" value={clientName} onChange={(e) => setClientName(e.target.value)} style={{ padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <input placeholder="ЕИК / ДДС №" value={clientEik} onChange={(e) => setClientEik(e.target.value)} style={{ padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
                <input placeholder="МОЛ (Лице за контакт)" value={clientMol} onChange={(e) => setClientMol(e.target.value)} style={{ padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
              </div>

              <input placeholder="Адрес по регистрация" value={clientAddress} onChange={(e) => setClientAddress(e.target.value)} style={{ padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '11px', fontWeight: 'bold' }}>Начална дата:</label>
                  <input type="date" required value={startDate} onChange={(e) => setStartDate(e.target.value)} style={{ width: '100%', padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
                </div>
                <div>
                  <label style={{ fontSize: '11px', fontWeight: 'bold' }}>Крайна дата:</label>
                  <input type="date" required value={endDate} onChange={(e) => setEndDate(e.target.value)} style={{ width: '100%', padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
                </div>
                <div>
                  <label style={{ fontSize: '11px', fontWeight: 'bold' }}>Месечен наем (лв):</label>
                  <input type="number" required value={monthlyAmountBgn} onChange={(e) => setMonthlyAmountBgn(Number(e.target.value))} style={{ width: '100%', padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '11px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>Изберете Билбордове в Договора:</label>
                <div style={{ maxHeight: '120px', overflowY: 'auto', border: '1px solid #cbd5e1', borderRadius: '6px', padding: '8px' }}>
                  {billboards.map((b) => (
                    <label key={b.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', marginBottom: '4px' }}>
                      <input
                        type="checkbox"
                        checked={selectedBbs.includes(b.code)}
                        onChange={(e) => {
                          if (e.target.checked) setSelectedBbs([...selectedBbs, b.code]);
                          else setSelectedBbs(selectedBbs.filter((code) => code !== b.code));
                        }}
                      />
                      <b>{b.code}</b> — {b.title}
                    </label>
                  ))}
                </div>
              </div>

              <textarea placeholder="Бележки..." value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} style={{ padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button type="button" onClick={() => setIsNewContractOpen(false)} style={{ padding: '8px 16px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#f1f5f9', fontSize: '12px', cursor: 'pointer' }}>Отказ</button>
                <button type="submit" style={{ padding: '8px 16px', borderRadius: '6px', border: 'none', background: '#881337', color: 'white', fontWeight: 'bold', fontSize: '12px', cursor: 'pointer' }}>Запиши Договора</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
