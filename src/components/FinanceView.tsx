import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

export interface ClientCompany {
  id: string;
  companyName: string;
  eik: string;
  vatNumber: string;
  mol: string;
  address: string;
  phone: string;
  email: string;
}

export interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface ProformaInvoice {
  id: string;
  number: string;
  date: string;
  dueDate: string;
  client: ClientCompany;
  items: InvoiceItem[];
  status: 'sent' | 'paid' | 'cancelled';
}

export interface PPPRecord {
  id: string;
  pppNumber: string;
  date: string;
  clientName: string;
  clientEik: string;
  billboardCode: string;
  billboardAddress: string;
  campaignTitle: string;
  condition: string;
  technicianName: string;
}

interface FinanceViewProps {
  clients?: ClientCompany[];
  onAddClient?: (client: ClientCompany) => void;
}

const DEFAULT_CLIENTS: ClientCompany[] = [
  {
    id: 'c-1',
    companyName: 'Телеком България АД',
    eik: '121345678',
    vatNumber: 'BG121345678',
    mol: 'Иван Георгиев',
    address: 'гр. София, бул. Цариградско шосе 115',
    phone: '0888 111 222',
    email: 'billing@telecom.bg'
  },
  {
    id: 'c-2',
    companyName: 'Фарма Груп ООД',
    eik: '204567890',
    vatNumber: 'BG204567890',
    mol: 'Мария Петрова',
    address: 'гр. Бургас, ул. Александровска 45',
    phone: '0888 333 444',
    email: 'invoices@pharmagroup.bg'
  }
];

export function FinanceView({ clients: propClients = [], onAddClient }: FinanceViewProps) {
  const [activeTab, setActiveTab] = useState<'proforma' | 'ppp' | 'payments' | 'clients'>('proforma');
  const [clientList, setClientList] = useState<ClientCompany[]>(propClients.length > 0 ? propClients : DEFAULT_CLIENTS);
  const [selectedClientId, setSelectedClientId] = useState<string>('');
  const [invoiceDate, setInvoiceDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [invoiceDueDate, setInvoiceDueDate] = useState<string>('2026-12-30');
  const [loading, setLoading] = useState<boolean>(true);

  const [items, setItems] = useState<InvoiceItem[]>([
    { id: 'item-1', description: 'Месечен наем на рекламно съоръжение BS-002 (Мегаборд)', quantity: 1, unitPrice: 1400 },
    { id: 'item-2', description: 'Широкоформатен печат на винил (8x3m)', quantity: 1, unitPrice: 350 }
  ]);

  const [newItemDesc, setNewItemDesc] = useState('');
  const [newItemQty, setNewItemQty] = useState(1);
  const [newItemPrice, setNewItemPrice] = useState(0);

  const [invoices, setInvoices] = useState<ProformaInvoice[]>([]);
  const [pppRecords, setPppRecords] = useState<PPPRecord[]>([]);

  // 1. Зареждане на данните в реално време от Supabase
  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const { data: dbClients } = await supabase
          .from('clients')
          .select('*')
          .order('created_at', { ascending: false });

        if (dbClients && dbClients.length > 0) {
          const mapped: ClientCompany[] = dbClients.map(c => ({
            id: c.id,
            companyName: c.company_name,
            eik: c.eik || '',
            vatNumber: c.vat_number || '',
            mol: c.mol || '',
            address: c.address || '',
            phone: c.phone || '',
            email: c.email || ''
          }));
          setClientList(mapped);
          setSelectedClientId(mapped[0].id);
        }

        const { data: dbPpps } = await supabase
          .from('ppp_records')
          .select('*')
          .order('created_at', { ascending: false });

        if (dbPpps) {
          setPppRecords(dbPpps.map(p => ({
            id: p.id,
            pppNumber: p.ppp_number,
            date: p.date,
            clientName: p.client_name || '',
            clientEik: p.client_eik || '',
            billboardCode: p.billboard_code || '',
            billboardAddress: p.billboard_address || '',
            campaignTitle: p.campaign_title || '',
            condition: p.condition || '',
            technicianName: p.technician_name || ''
          })));
        }

        const { data: dbInvoices } = await supabase
          .from('proforma_invoices')
          .select('*')
          .order('created_at', { ascending: false });

        if (dbInvoices) {
          setInvoices(dbInvoices.map(inv => ({
            id: inv.id,
            number: inv.number,
            date: inv.date,
            dueDate: inv.due_date,
            client: clientList.find(c => c.id === inv.client_id) || DEFAULT_CLIENTS[0],
            items: inv.items || [],
            status: inv.status || 'sent'
          })));
        }
      } catch (err) {
        console.error('Грешка при зареждане от Supabase:', err);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  const currentClient = clientList.find(c => c.id === selectedClientId) || clientList[0];

  const [isNewClientModalOpen, setIsNewClientModalOpen] = useState(false);
  const [newCompanyName, setNewCompanyName] = useState('');
  const [newEik, setNewEik] = useState('');
  const [newVat, setNewVat] = useState('');
  const [newMol, setNewMol] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newEmail, setNewEmail] = useState('');

  const handleCreateClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCompanyName) return;
    const newId = `client-${Date.now()}`;
    const c: ClientCompany = {
      id: newId,
      companyName: newCompanyName.trim(),
      eik: newEik.trim() || '200123456',
      vatNumber: newVat.trim() || `BG${newEik.trim() || '200123456'}`,
      mol: newMol.trim() || 'Управител',
      address: newAddress.trim() || 'гр. Бургас',
      phone: newPhone.trim() || '0888 000 000',
      email: newEmail.trim() || 'office@client.bg'
    };
    
    const { error } = await supabase.from('clients').insert([{
      id: c.id,
      company_name: c.companyName,
      eik: c.eik,
      vat_number: c.vatNumber,
      mol: c.mol,
      address: c.address,
      phone: c.phone,
      email: c.email
    }]);

    if (error) {
      console.error('Грешка при запис на клиент:', error);
      alert('Грешка при запис в Supabase: ' + error.message);
      return;
    }

    setClientList([c, ...clientList]);
    if (onAddClient) onAddClient(c);
    setSelectedClientId(c.id);
    setIsNewClientModalOpen(false);
    setNewCompanyName('');
    setNewEik('');
    setNewVat('');
    setNewMol('');
    setNewAddress('');
    setNewPhone('');
    setNewEmail('');
  };

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemDesc || newItemPrice <= 0) return;
    const it: InvoiceItem = {
      id: `item-${Date.now()}`,
      description: newItemDesc.trim(),
      quantity: newItemQty,
      unitPrice: newItemPrice
    };
    setItems([...items, it]);
    setNewItemDesc('');
    setNewItemQty(1);
    setNewItemPrice(0);
  };

  const handleSaveInvoice = async () => {
    if (!currentClient || items.length === 0) return;
    const newId = `prof-${Date.now()}`;
    const num = `2026-${Math.floor(Math.random() * 899999 + 100000)}`;
    const newProf: ProformaInvoice = {
      id: newId,
      number: num,
      date: invoiceDate,
      dueDate: invoiceDueDate,
      client: currentClient,
      items: [...items],
      status: 'sent'
    };

    const { error } = await supabase.from('proforma_invoices').insert([{
      id: newProf.id,
      number: newProf.number,
      date: newProf.date,
      due_date: newProf.dueDate,
      client_id: currentClient.id,
      items: newProf.items,
      status: newProf.status
    }]);

    if (error) {
      console.error('Грешка при запис на фактура:', error);
      alert('Грешка при запис в Supabase: ' + error.message);
      return;
    }

    setInvoices([newProf, ...invoices]);
    alert(`✅ Проформа фактура №${newProf.number} за "${currentClient.companyName}" е запазена в Supabase!`);
  };

  const subtotal = items.reduce((sum, i) => sum + (i.quantity * i.unitPrice), 0);
  const vat = subtotal * 0.20;
  const total = subtotal + vat;

  return (
    <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto', fontFamily: 'sans-serif' }}>
      
      <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '20px', marginBottom: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h2 style={{ margin: 0, color: '#881337', display: 'flex', alignItems: 'center', gap: '8px' }}>
              💳 Финанси & База Данни (Supabase Live)
            </h2>
            <div style={{ fontSize: '13px', color: '#64748b', marginTop: '4px' }}>
              {loading ? '⏳ Зареждане на данни от Supabase...' : '⚡ Синхронизирано в реално време с облачната база данни.'}
            </div>
          </div>
          <button
            onClick={() => setIsNewClientModalOpen(true)}
            style={{ backgroundColor: '#16a34a', color: 'white', border: 'none', padding: '10px 16px', borderRadius: '8px', fontWeight: 'bold', fontSize: '12px', cursor: 'pointer' }}
          >
            ➕ Регистрирай Нов Клиент
          </button>
        </div>

        <div style={{ display: 'flex', gap: '8px', marginTop: '16px', borderBottom: '1px solid #e2e8f0', paddingBottom: '10px', overflowX: 'auto' }}>
          <button onClick={() => setActiveTab('proforma')} style={{ padding: '8px 14px', borderRadius: '6px', border: 'none', backgroundColor: activeTab === 'proforma' ? '#881337' : '#f1f5f9', color: activeTab === 'proforma' ? 'white' : '#334155', fontWeight: 'bold', fontSize: '12px', cursor: 'pointer' }}>📄 Проформа Фактура</button>
          <button onClick={() => setActiveTab('ppp')} style={{ padding: '8px 14px', borderRadius: '6px', border: 'none', backgroundColor: activeTab === 'ppp' ? '#881337' : '#f1f5f9', color: activeTab === 'ppp' ? 'white' : '#334155', fontWeight: 'bold', fontSize: '12px', cursor: 'pointer' }}>📋 ППП Протоколи ({pppRecords.length})</button>
          <button onClick={() => setActiveTab('payments')} style={{ padding: '8px 14px', borderRadius: '6px', border: 'none', backgroundColor: activeTab === 'payments' ? '#881337' : '#f1f5f9', color: activeTab === 'payments' ? 'white' : '#334155', fontWeight: 'bold', fontSize: '12px', cursor: 'pointer' }}>📜 Фактури ({invoices.length})</button>
          <button onClick={() => setActiveTab('clients')} style={{ padding: '8px 14px', borderRadius: '6px', border: 'none', backgroundColor: activeTab === 'clients' ? '#881337' : '#f1f5f9', color: activeTab === 'clients' ? 'white' : '#334155', fontWeight: 'bold', fontSize: '12px', cursor: 'pointer' }}>🏢 База Клиенти ({clientList.length})</button>
        </div>
      </div>

      {activeTab === 'proforma' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '20px' }}>
          <div style={{ backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '20px' }}>
            <h3 style={{ marginTop: 0, color: '#0f172a', fontSize: '15px' }}>1. Избор на Клиент & Дати</h3>
            <select value={selectedClientId || currentClient?.id || ''} onChange={(e) => setSelectedClientId(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px', fontWeight: 'bold' }}>
              {clientList.map(c => <option key={c.id} value={c.id}>{c.companyName} (ЕИК: {c.eik})</option>)}
            </select>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '12px' }}>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 'bold', color: '#475569' }}>Дата на издаване</label>
                <input type="date" value={invoiceDate} onChange={e => setInvoiceDate(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px', marginTop: '4px', boxSizing: 'border-box' }} />
              </div>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 'bold', color: '#475569' }}>Падеж</label>
                <input type="date" value={invoiceDueDate} onChange={e => setInvoiceDueDate(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px', marginTop: '4px', boxSizing: 'border-box' }} />
              </div>
            </div>

            {currentClient && (
              <div style={{ backgroundColor: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '12px', marginTop: '14px', fontSize: '12px' }}>
                <div style={{ fontWeight: 'bold', color: '#881337', fontSize: '13px' }}>⚡ Автопопълнени Реквизити (Supabase):</div>
                <div><b>Фирма:</b> {currentClient.companyName}</div>
                <div><b>ЕИК:</b> {currentClient.eik} | <b>ДДС:</b> {currentClient.vatNumber}</div>
                <div><b>МОЛ:</b> {currentClient.mol}</div>
                <div><b>Адрес:</b> {currentClient.address}</div>
              </div>
            )}

            <h3 style={{ marginTop: '16px', color: '#0f172a', fontSize: '15px' }}>Добави Артикул / Услуга</h3>
            <form onSubmit={handleAddItem} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <input required placeholder="Описание (напр. Наем BS-001)" value={newItemDesc} onChange={e => setNewItemDesc(e.target.value)} style={{ padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <input type="number" min="1" placeholder="Количество" value={newItemQty} onChange={e => setNewItemQty(Number(e.target.value))} style={{ padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
                <input type="number" min="0" placeholder="Ед. цена (лв)" value={newItemPrice || ''} onChange={e => setNewItemPrice(Number(e.target.value))} style={{ padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
              </div>
              <button type="submit" style={{ backgroundColor: '#0f172a', color: 'white', border: 'none', padding: '8px', borderRadius: '6px', fontWeight: 'bold', fontSize: '12px', cursor: 'pointer' }}>➕ Добави</button>
            </form>
          </div>

          <div style={{ backgroundColor: 'white', border: '2px solid #881337', borderRadius: '12px', padding: '24px' }}>
            <h2 style={{ margin: 0, fontSize: '18px', color: '#0f172a' }}>ПРОФОРМА ФАКТУРА</h2>
            <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '16px' }}>Запазване директно в Supabase</div>
            
            <div style={{ marginBottom: '12px', fontSize: '12px' }}>
              {items.map((it, idx) => (
                <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid #f1f5f9' }}>
                  <span>{it.description} ({it.quantity} бр.)</span>
                  <b>{(it.quantity * it.unitPrice).toFixed(2)} лв.</b>
                </div>
              ))}
            </div>

            <div style={{ fontSize: '16px', fontWeight: 'bold', color: '#881337', marginBottom: '16px' }}>ОБЩО (с ДДС): {total.toFixed(2)} лв.</div>
            <button onClick={handleSaveInvoice} style={{ width: '100%', backgroundColor: '#881337', color: 'white', border: 'none', padding: '12px', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>💾 Запази в Supabase</button>
          </div>
        </div>
      )}

      {activeTab === 'clients' && (
        <div style={{ backgroundColor: 'white', borderRadius: '12px', padding: '20px' }}>
          <h3 style={{ marginTop: 0, color: '#0f172a' }}>🏢 Системни Клиенти в Supabase ({clientList.length})</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
            {clientList.map(c => (
              <div key={c.id} style={{ border: '1px solid #cbd5e1', padding: '14px', borderRadius: '8px', backgroundColor: '#f8fafc' }}>
                <div style={{ fontWeight: 'bold', color: '#881337' }}>{c.companyName}</div>
                <div style={{ fontSize: '12px', color: '#475569' }}>ЕИК: {c.eik} | МОЛ: {c.mol}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {isNewClientModalOpen && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.6)', zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <div style={{ backgroundColor: 'white', padding: '24px', borderRadius: '12px', width: '100%', maxWidth: '440px' }}>
            <h3 style={{ marginTop: 0, color: '#881337' }}>➕ Нов Клиент в Supabase</h3>
            <form onSubmit={handleCreateClient} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <input required placeholder="Име на фирмата" value={newCompanyName} onChange={e => setNewCompanyName(e.target.value)} style={{ padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
              <input placeholder="ЕИК / Булстат" value={newEik} onChange={e => setNewEik(e.target.value)} style={{ padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '10px' }}>
                <button type="button" onClick={() => setIsNewClientModalOpen(false)} style={{ padding: '8px 14px', borderRadius: '6px', border: '1px solid #cbd5e1', background: 'white' }}>Отказ</button>
                <button type="submit" style={{ padding: '8px 16px', borderRadius: '6px', border: 'none', background: '#16a34a', color: 'white', fontWeight: 'bold' }}>💾 Запис в Supabase</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
