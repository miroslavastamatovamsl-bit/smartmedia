import { useState } from 'react';
import type { Billboard } from '../types/billboard';
import { OfficeReports } from './OfficeReports';

export interface Task {
  id: string;
  title: string;
  assignedTo: string;
  role: 'technician' | 'sales' | 'designer';
  priority: 'high' | 'medium' | 'low';
  dueDate: string;
  status: 'pending' | 'in_progress' | 'completed';
  locationCode?: string;
}

export interface Lead {
  id: string;
  clientName: string;
  phone: string;
  email: string;
  requestedLocations: string;
  budgetBgn: number;
  status: 'new' | 'contacted' | 'quoted' | 'won' | 'lost';
  assignedSales: string;
  createdAt: string;
}

export interface DesignProof {
  id: string;
  clientName: string;
  billboardCode: string;
  campaignName: string;
  dimensions: string;
  fileName: string;
  fileSize: string;
  resolutionStatus: string;
  printDeadline: string;
  status: 'pending' | 'approved' | 'rejected';
  notes?: string;
}

export interface Shipment {
  id: string;
  recipient: string;
  documentType: string;
  courier: 'Спиди' | 'Еконт';
  trackingNumber: string;
  sentDate: string;
  status: 'in_transit' | 'delivered' | 'pending';
}

export interface SupplyItem {
  id: string;
  item: string;
  category: 'Канцелария' | 'Монтажни консумативи' | 'Офис консумативи';
  quantity: string;
  priority: 'high' | 'medium' | 'low';
  status: 'needed' | 'ordered' | 'in_stock';
}

interface OfficeManagerViewProps {
  billboards: Billboard[];
  leads: Lead[];
  onAddLead: (lead: Lead) => void;
  loggedIn: boolean;
}

export function OfficeManagerView({ billboards, leads, onAddLead, loggedIn }: OfficeManagerViewProps) {
  const [activeTab, setActiveTab] = useState<'reports' | 'tasks' | 'proofs' | 'logistics' | 'catalog' | 'crm' | 'settings'>('reports');

  const [tasks, setTasks] = useState<Task[]>([
    {
      id: 'task-1',
      title: 'Проверка на осветлението и почистване на храсти',
      assignedTo: 'Сервизен Екип Бургас',
      role: 'technician',
      priority: 'high',
      dueDate: '2026-12-23',
      status: 'pending',
      locationCode: 'BS-001'
    }
  ]);

  const [proofs, setProofs] = useState<DesignProof[]>([
    {
      id: 'proof-1',
      clientName: 'Телеком България АД',
      billboardCode: 'BS-002',
      campaignName: 'Новогодишна кампания 5G Unlimited',
      dimensions: '8x3 m (Мегаборд)',
      fileName: 'megaboard_telecom_v3_print.pdf',
      fileSize: '184 MB',
      resolutionStatus: '300 DPI - CMYK (ОК)',
      printDeadline: '2026-12-24',
      status: 'pending'
    }
  ]);

  const [shipments, setShipments] = useState<Shipment[]>([
    {
      id: 'ship-1',
      recipient: 'Телеком България АД',
      documentType: 'Оригинал Договор & ППП №1042',
      courier: 'Спиди',
      trackingNumber: 'SP-982341203',
      sentDate: '2026-12-20',
      status: 'in_transit'
    }
  ]);

  const [supplies, setSupplies] = useState<SupplyItem[]>([
    {
      id: 'sup-1',
      item: 'Стяжки и свински опашки за винили (500 бр.)',
      category: 'Монтажни консумативи',
      quantity: '2 пакета',
      priority: 'high',
      status: 'needed'
    }
  ]);

  const [catalogClient, setCatalogClient] = useState('Клиент');
  const [catalogDiscount, setCatalogDiscount] = useState(0);

  const [isNewTaskOpen, setIsNewTaskOpen] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskAssigned, setNewTaskAssigned] = useState('Сервизен Екип Бургас');
  const [newTaskRole, setNewTaskRole] = useState<'technician' | 'sales' | 'designer'>('technician');
  const [newTaskPriority, setNewTaskPriority] = useState<'high' | 'medium' | 'low'>('medium');
  const [newTaskDueDate, setNewTaskDueDate] = useState('');

  const [isNewProofOpen, setIsNewProofOpen] = useState(false);
  const [newProofClient, setNewProofClient] = useState('');
  const [newProofCode, setNewProofCode] = useState('BS-001');
  const [newProofCampaign, setNewProofCampaign] = useState('');
  const [newProofFile, setNewProofFile] = useState('');
  const [newProofDeadline, setNewProofDeadline] = useState('');

  const [isNewShipmentOpen, setIsNewShipmentOpen] = useState(false);
  const [newShipmentRecipient, setNewShipmentRecipient] = useState('');
  const [newShipmentDoc, setNewShipmentDoc] = useState('');
  const [newShipmentCourier, setNewShipmentCourier] = useState<'Спиди' | 'Еконт'>('Спиди');
  const [newShipmentTracking, setNewShipmentTracking] = useState('');

  const [isNewSupplyOpen, setIsNewSupplyOpen] = useState(false);
  const [newSupplyItem, setNewSupplyItem] = useState('');
  const [newSupplyCat, setNewSupplyCat] = useState<'Канцелария' | 'Монтажни консумативи' | 'Офис консумативи'>('Канцелария');
  const [newSupplyQty, setNewSupplyQty] = useState('');
  const [newSupplyPriority, setNewSupplyPriority] = useState<'high' | 'medium' | 'low'>('medium');

  const [isNewLeadOpen, setIsNewLeadOpen] = useState(false);
  const [newLeadClient, setNewLeadClient] = useState('');
  const [newLeadPhone, setNewLeadPhone] = useState('');
  const [newLeadReq, setNewLeadReq] = useState('');
  const [newLeadBudget, setNewLeadBudget] = useState(0);

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle) return;
    const t: Task = {
      id: `task-${Date.now()}`,
      title: newTaskTitle.trim(),
      assignedTo: newTaskAssigned,
      role: newTaskRole,
      priority: newTaskPriority,
      dueDate: newTaskDueDate || '2026-12-30',
      status: 'pending'
    };
    setTasks([t, ...tasks]);
    setIsNewTaskOpen(false);
    setNewTaskTitle('');
  };

  const handleCreateProof = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProofClient || !newProofFile) return;
    const p: DesignProof = {
      id: `proof-${Date.now()}`,
      clientName: newProofClient.trim(),
      billboardCode: newProofCode,
      campaignName: newProofCampaign || 'Рекламна визия',
      dimensions: newProofCode.includes('002') ? '8x3 m (Мегаборд)' : '4x3 m (Пиза)',
      fileName: newProofFile,
      fileSize: '120 MB',
      resolutionStatus: '300 DPI - CMYK',
      printDeadline: newProofDeadline || '2026-12-28',
      status: 'pending'
    };
    setProofs([p, ...proofs]);
    setIsNewProofOpen(false);
    setNewProofClient('');
    setNewProofFile('');
    setNewProofCampaign('');
  };

  const handleCreateShipment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newShipmentRecipient) return;
    const s: Shipment = {
      id: `ship-${Date.now()}`,
      recipient: newShipmentRecipient.trim(),
      documentType: newShipmentDoc || 'Документи',
      courier: newShipmentCourier,
      trackingNumber: newShipmentTracking || `TRK-${Math.floor(Math.random() * 899999 + 100000)}`,
      sentDate: new Date().toISOString().split('T')[0],
      status: 'in_transit'
    };
    setShipments([s, ...shipments]);
    setIsNewShipmentOpen(false);
    setNewShipmentRecipient('');
    setNewShipmentDoc('');
    setNewShipmentTracking('');
  };

  const handleCreateSupply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSupplyItem) return;
    const sup: SupplyItem = {
      id: `sup-${Date.now()}`,
      item: newSupplyItem.trim(),
      category: newSupplyCat,
      quantity: newSupplyQty || '1 бр.',
      priority: newSupplyPriority,
      status: 'needed'
    };
    setSupplies([sup, ...supplies]);
    setIsNewSupplyOpen(false);
    setNewSupplyItem('');
    setNewSupplyQty('');
  };

  const handleCreateLead = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLeadClient) return;
    const l: Lead = {
      id: `lead-${Date.now()}`,
      clientName: newLeadClient.trim(),
      phone: newLeadPhone,
      email: '',
      requestedLocations: newLeadReq,
      budgetBgn: newLeadBudget,
      status: 'new',
      assignedSales: 'Георги Димитров',
      createdAt: new Date().toISOString().split('T')[0]
    };
    onAddLead(l);
    setIsNewLeadOpen(false);
    setNewLeadClient('');
    setNewLeadPhone('');
    setNewLeadReq('');
    setNewLeadBudget(0);
  };

  const totalCatalogPrice = billboards.reduce((sum, b) => sum + b.monthlyPrice, 0);
  const discountedCatalogPrice = Math.round(totalCatalogPrice * (1 - catalogDiscount / 100));

  return (
    <div style={{ padding: 0, maxWidth: '1200px', margin: '0 auto', fontFamily: 'sans-serif' }}>
      
      <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '20px', marginBottom: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h2 style={{ margin: 0, color: '#881337', display: 'flex', alignItems: 'center', gap: '8px' }}>
              🏢 Офис Мениджър & Координация
            </h2>
            <div style={{ fontSize: '13px', color: '#64748b', marginTop: '4px' }}>
              Контрол на визии, логистика на пратки, каталог за клиенти, задачи и CRM.
            </div>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {activeTab === 'crm' && (
              <button onClick={() => setIsNewLeadOpen(true)} style={{ backgroundColor: '#16a34a', color: 'white', border: 'none', padding: '9px 14px', borderRadius: '8px', fontWeight: 'bold', fontSize: '12px', cursor: 'pointer' }}>➕ Нов CRM Запитване</button>
            )}
            {activeTab === 'tasks' && (
              <button onClick={() => setIsNewTaskOpen(true)} style={{ backgroundColor: '#881337', color: 'white', border: 'none', padding: '9px 14px', borderRadius: '8px', fontWeight: 'bold', fontSize: '12px', cursor: 'pointer' }}>➕ Нова Задача</button>
            )}
            {activeTab === 'proofs' && (
              <button onClick={() => setIsNewProofOpen(true)} style={{ backgroundColor: '#881337', color: 'white', border: 'none', padding: '9px 14px', borderRadius: '8px', fontWeight: 'bold', fontSize: '12px', cursor: 'pointer' }}>🎨 Приеми Визия</button>
            )}
            {activeTab === 'logistics' && (
              <>
                <button onClick={() => setIsNewShipmentOpen(true)} style={{ backgroundColor: '#0f172a', color: 'white', border: 'none', padding: '9px 14px', borderRadius: '8px', fontWeight: 'bold', fontSize: '12px', cursor: 'pointer' }}>🚚 Нова Пратка</button>
                <button onClick={() => setIsNewSupplyOpen(true)} style={{ backgroundColor: '#334155', color: 'white', border: 'none', padding: '9px 14px', borderRadius: '8px', fontWeight: 'bold', fontSize: '12px', cursor: 'pointer' }}>🛒 Поръчай Консумативи</button>
              </>
            )}
            {activeTab === 'catalog' && (
              <button onClick={() => window.print()} style={{ backgroundColor: '#881337', color: 'white', border: 'none', padding: '9px 16px', borderRadius: '8px', fontWeight: 'bold', fontSize: '12px', cursor: 'pointer' }}>🖨️ Отпечатай / PDF Каталог</button>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '6px', marginTop: '16px', borderBottom: '1px solid #e2e8f0', paddingBottom: '10px', overflowX: 'auto' }}>
          {[
            { id: 'reports', label: '📷 Фотоотчети' },
            { id: 'crm', label: `📞 CRM Запитвания (${leads.length})` },
            { id: 'tasks', label: `📋 Задачи (${tasks.filter(t => t.status !== 'completed').length})` },
            { id: 'proofs', label: `🎨 Визии & Печат` },
            { id: 'logistics', label: `🚚 Пратки & Снабдяване` },
            { id: 'catalog', label: `📄 PDF Каталог` },
            { id: 'settings', label: `⚙️ Ценоразписи` }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              style={{
                padding: '8px 14px',
                borderRadius: '6px',
                border: 'none',
                background: activeTab === tab.id ? '#881337' : '#f1f5f9',
                color: activeTab === tab.id ? 'white' : '#334155',
                fontWeight: 'bold',
                fontSize: '12px',
                cursor: 'pointer',
                whiteSpace: 'nowrap'
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'reports' && <OfficeReports billboards={billboards} loggedIn={loggedIn} />}

      {activeTab === 'crm' && (
        <div style={{ backgroundColor: 'white', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '16px' }}>
          <h3 style={{ marginTop: 0, color: '#16a34a', fontSize: '15px' }}>📞 CRM Входящи Запитвания ({leads.length})</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {leads.map(l => (
              <div key={l.id} style={{ border: '1px solid #e2e8f0', padding: '14px', borderRadius: '8px', backgroundColor: '#f8fafc', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                <div>
                  <div style={{ fontWeight: 'bold', fontSize: '14px', color: '#0f172a' }}>{l.clientName}</div>
                  <div style={{ fontSize: '12px', color: '#475569', marginTop: '2px' }}>📞 {l.phone} {l.email ? `| ✉️ ${l.email}` : ''}</div>
                  <div style={{ fontSize: '12px', color: '#881337', marginTop: '4px', fontWeight: 'bold' }}>📍 {l.requestedLocations}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '14px', fontWeight: 'bold', color: '#16a34a' }}>{l.budgetBgn} €</div>
                  <div style={{ fontSize: '11px', color: '#64748b' }}>Постъпило на: {l.createdAt}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'tasks' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(320px, 100%), 1fr))', gap: '16px' }}>
          {tasks.map((t) => (
            <div key={t.id} style={{ backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontSize: '11px', fontWeight: 'bold', padding: '3px 8px', borderRadius: '4px', backgroundColor: '#f1f5f9', color: t.priority === 'high' ? '#dc2626' : '#d97706' }}>
                  Приоритет: {t.priority === 'high' ? '🔴 Висок' : '🟡 Среден'}
                </span>
                <span style={{ fontSize: '11px', color: '#64748b' }}>Падеж: <b>{t.dueDate}</b></span>
              </div>
              <h4 style={{ margin: '0 0 8px 0', fontSize: '14px', color: '#0f172a' }}>{t.title}</h4>
              <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '12px' }}>
                <div><b>Отговорник:</b> {t.assignedTo}</div>
              </div>
              {t.status !== 'completed' && (
                <button onClick={() => setTasks(tasks.map(item => item.id === t.id ? { ...item, status: 'completed' } : item))} style={{ backgroundColor: '#16a34a', color: 'white', border: 'none', padding: '5px 10px', borderRadius: '6px', fontSize: '11px', fontWeight: 'bold', cursor: 'pointer' }}>
                  Маркирай Завършена
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {activeTab === 'proofs' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(320px, 100%), 1fr))', gap: '16px' }}>
          {proofs.map((p) => (
            <div key={p.id} style={{ backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontSize: '12px', fontWeight: 'bold', color: '#881337', backgroundColor: '#fff1f2', padding: '2px 8px', borderRadius: '4px' }}>📍 {p.billboardCode} ({p.dimensions})</span>
                <span style={{ fontSize: '11px', fontWeight: 'bold', padding: '2px 8px', borderRadius: '4px', backgroundColor: p.status === 'approved' ? '#dcfce7' : '#fef3c7', color: p.status === 'approved' ? '#15803d' : '#b45309' }}>
                  {p.status === 'approved' ? '🟢 Одобрен' : '⏳ Чака Одобрение'}
                </span>
              </div>
              <h4 style={{ margin: '0 0 4px 0', fontSize: '14px', color: '#0f172a' }}>{p.clientName}</h4>
              <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '6px' }}>{p.campaignName}</div>
              <div style={{ fontSize: '11px', color: '#64748b', marginBottom: '10px' }}>📁 Файл: <code>{p.fileName}</code> | Краен срок: <b>{p.printDeadline}</b></div>
              {p.status === 'pending' && (
                <button onClick={() => setProofs(proofs.map(item => item.id === p.id ? { ...item, status: 'approved' } : item))} style={{ width: '100%', backgroundColor: '#16a34a', color: 'white', border: 'none', padding: '8px', borderRadius: '6px', fontSize: '11px', fontWeight: 'bold', cursor: 'pointer' }}>
                  🟢 Одобри за Печат
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {activeTab === 'logistics' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(360px, 100%), 1fr))', gap: '20px' }}>
          <div style={{ backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '16px' }}>
            <h3 style={{ marginTop: 0, color: '#0f172a', fontSize: '15px' }}>🚚 Куриерски Пратки (Спиди/Еконт)</h3>
            {shipments.map((s) => (
              <div key={s.id} style={{ border: '1px solid #f1f5f9', padding: '10px', borderRadius: '8px', marginBottom: '8px' }}>
                <div style={{ fontWeight: 'bold', fontSize: '13px' }}>{s.recipient}</div>
                <div style={{ fontSize: '12px', color: '#64748b' }}>📦 {s.courier}: {s.trackingNumber} ({s.documentType})</div>
              </div>
            ))}
          </div>

          <div style={{ backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '16px' }}>
            <h3 style={{ marginTop: 0, color: '#0f172a', fontSize: '15px' }}>🛒 Офис & Монтажно Снабдяване</h3>
            {supplies.map((sup) => (
              <div key={sup.id} style={{ border: '1px solid #f1f5f9', padding: '10px', borderRadius: '8px', marginBottom: '8px' }}>
                <div style={{ fontWeight: 'bold', fontSize: '13px' }}>{sup.item}</div>
                <div style={{ fontSize: '12px', color: '#64748b' }}>Количество: {sup.quantity} | Категория: {sup.category}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'catalog' && (
        <div style={{ backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
            <h3 style={{ margin: 0, color: '#881337', fontSize: '16px' }}>📄 Генератор на Офертен Каталог</h3>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 'bold', marginRight: '6px' }}>Клиент:</label>
                <input value={catalogClient} onChange={(e) => setCatalogClient(e.target.value)} style={{ padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
              </div>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 'bold', marginRight: '6px' }}>Отстъпка (%):</label>
                <input type="number" value={catalogDiscount} onChange={(e) => setCatalogDiscount(Number(e.target.value))} style={{ width: '60px', padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
              </div>
            </div>
          </div>

          <div style={{ border: '2px dashed #cbd5e1', borderRadius: '12px', padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid #881337', paddingBottom: '10px', marginBottom: '16px' }}>
              <div>
                <span style={{ backgroundColor: '#881337', color: 'white', fontWeight: 'bold', padding: '4px 8px', borderRadius: '4px', fontSize: '12px' }}>MART MEDIA</span>
                <h3 style={{ margin: '6px 0 0 0' }}>ОФЕРТЕН КАТАЛОГ — ВЪНШНА РЕКЛАМА</h3>
                <div style={{ fontSize: '12px', color: '#64748b' }}>За: <b>{catalogClient}</b></div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '12px', color: '#64748b' }}>Обща месечна сума:</div>
                <div style={{ fontSize: '18px', fontWeight: 'bold', color: '#881337' }}>{discountedCatalogPrice.toLocaleString()} € (без ДДС)</div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))', gap: '14px' }}>
              {billboards.map(b => (
                <div key={b.id} style={{ border: '1px solid #cbd5e1', padding: '12px', borderRadius: '8px', backgroundColor: '#f8fafc' }}>
                  <div style={{ fontWeight: 'bold', color: '#881337' }}>{b.code} — {b.monthlyPrice} €/мес.</div>
                  <div style={{ fontSize: '12px', color: '#0f172a' }}>{b.title}</div>
                  <div style={{ fontSize: '11px', color: '#64748b' }}>📍 {b.address} ({b.size}m)</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'settings' && (
        <div style={{ backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '20px' }}>
          <h3 style={{ marginTop: 0, color: '#0f172a', fontSize: '15px' }}>⚙️ Базови Месечни Цени</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div style={{ padding: '12px', border: '1px solid #cbd5e1', borderRadius: '8px' }}>
              <b>Пиза (Pisa) 4x3 m:</b> 750 € / мес.
            </div>
            <div style={{ padding: '12px', border: '1px solid #cbd5e1', borderRadius: '8px' }}>
              <b>Мегаборд (Megaboard) 8x3 m:</b> 1 400 € / мес.
            </div>
          </div>
        </div>
      )}

      {isNewTaskOpen && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.6)', zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '12px', width: 'min(380px, 92vw)', maxHeight: '90vh', overflowY: 'auto', boxSizing: 'border-box' }}>
            <h3>📋 Възложи Задача</h3>
            <form onSubmit={handleCreateTask} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <input required placeholder="Заглавие *" value={newTaskTitle} onChange={e => setNewTaskTitle(e.target.value)} style={{ padding: '8px' }} />
              <input required placeholder="Отговорник *" value={newTaskAssigned} onChange={e => setNewTaskAssigned(e.target.value)} style={{ padding: '8px' }} />
              <select value={newTaskRole} onChange={e => setNewTaskRole(e.target.value as any)} style={{ padding: '8px' }}>
                <option value="technician">👷 Монтажник</option>
                <option value="designer">🎨 Дизайнер</option>
                <option value="sales">💼 Търговец</option>
              </select>
              <select value={newTaskPriority} onChange={e => setNewTaskPriority(e.target.value as any)} style={{ padding: '8px' }}>
                <option value="high">🔴 Висок</option>
                <option value="medium">🟡 Среден</option>
                <option value="low">🟢 Нисък</option>
              </select>
              <input type="date" value={newTaskDueDate} onChange={e => setNewTaskDueDate(e.target.value)} style={{ padding: '8px' }} />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '10px' }}>
                <button type="button" onClick={() => setIsNewTaskOpen(false)}>Отказ</button>
                <button type="submit" style={{ background: '#881337', color: 'white', padding: '6px 12px', border: 'none', borderRadius: '4px' }}>Запиши</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isNewProofOpen && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.6)', zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '12px', width: 'min(380px, 92vw)', maxHeight: '90vh', overflowY: 'auto', boxSizing: 'border-box' }}>
            <h3>🎨 Нова Визия за Печат</h3>
            <form onSubmit={handleCreateProof} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <input required placeholder="Клиент *" value={newProofClient} onChange={e => setNewProofClient(e.target.value)} style={{ padding: '8px' }} />
              <input placeholder="Име на кампания" value={newProofCampaign} onChange={e => setNewProofCampaign(e.target.value)} style={{ padding: '8px' }} />
              <select value={newProofCode} onChange={e => setNewProofCode(e.target.value)} style={{ padding: '8px' }}>
                {billboards.map(b => <option key={b.id} value={b.code}>{b.code}</option>)}
              </select>
              <input required placeholder="Име на файл *" value={newProofFile} onChange={e => setNewProofFile(e.target.value)} style={{ padding: '8px' }} />
              <input type="date" value={newProofDeadline} onChange={e => setNewProofDeadline(e.target.value)} style={{ padding: '8px' }} />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '10px' }}>
                <button type="button" onClick={() => setIsNewProofOpen(false)}>Отказ</button>
                <button type="submit" style={{ background: '#881337', color: 'white', padding: '6px 12px', border: 'none', borderRadius: '4px' }}>Запиши</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isNewShipmentOpen && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.6)', zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '12px', width: 'min(380px, 92vw)', maxHeight: '90vh', overflowY: 'auto', boxSizing: 'border-box' }}>
            <h3>🚚 Нова Пратка</h3>
            <form onSubmit={handleCreateShipment} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <input required placeholder="Получател *" value={newShipmentRecipient} onChange={e => setNewShipmentRecipient(e.target.value)} style={{ padding: '8px' }} />
              <input placeholder="Документ" value={newShipmentDoc} onChange={e => setNewShipmentDoc(e.target.value)} style={{ padding: '8px' }} />
              <select value={newShipmentCourier} onChange={e => setNewShipmentCourier(e.target.value as any)} style={{ padding: '8px' }}>
                <option value="Спиди">Спиди</option>
                <option value="Еконт">Еконт</option>
              </select>
              <input placeholder="Товарителница №" value={newShipmentTracking} onChange={e => setNewShipmentTracking(e.target.value)} style={{ padding: '8px' }} />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '10px' }}>
                <button type="button" onClick={() => setIsNewShipmentOpen(false)}>Отказ</button>
                <button type="submit" style={{ background: '#0f172a', color: 'white', padding: '6px 12px', border: 'none', borderRadius: '4px' }}>Запиши</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isNewSupplyOpen && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.6)', zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '12px', width: 'min(380px, 92vw)', maxHeight: '90vh', overflowY: 'auto', boxSizing: 'border-box' }}>
            <h3>🛒 Заявка за Консумативи</h3>
            <form onSubmit={handleCreateSupply} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <input required placeholder="Артикул *" value={newSupplyItem} onChange={e => setNewSupplyItem(e.target.value)} style={{ padding: '8px' }} />
              <select value={newSupplyCat} onChange={e => setNewSupplyCat(e.target.value as any)} style={{ padding: '8px' }}>
                <option value="Канцелария">Канцелария</option>
                <option value="Монтажни консумативи">Монтажни консумативи</option>
                <option value="Офис консумативи">Офис консумативи</option>
              </select>
              <input placeholder="Количество" value={newSupplyQty} onChange={e => setNewSupplyQty(e.target.value)} style={{ padding: '8px' }} />
              <select value={newSupplyPriority} onChange={e => setNewSupplyPriority(e.target.value as any)} style={{ padding: '8px' }}>
                <option value="high">🔴 Висок</option>
                <option value="medium">🟡 Среден</option>
                <option value="low">🟢 Нисък</option>
              </select>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '10px' }}>
                <button type="button" onClick={() => setIsNewSupplyOpen(false)}>Отказ</button>
                <button type="submit" style={{ background: '#334155', color: 'white', padding: '6px 12px', border: 'none', borderRadius: '4px' }}>Запиши</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isNewLeadOpen && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.6)', zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '12px', width: 'min(380px, 92vw)', maxHeight: '90vh', overflowY: 'auto', boxSizing: 'border-box' }}>
            <h3>📞 Нов CRM Лид</h3>
            <form onSubmit={handleCreateLead} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <input required placeholder="Клиент *" value={newLeadClient} onChange={e => setNewLeadClient(e.target.value)} style={{ padding: '8px' }} />
              <input placeholder="Телефон" value={newLeadPhone} onChange={e => setNewLeadPhone(e.target.value)} style={{ padding: '8px' }} />
              <input placeholder="Заявено търсене" value={newLeadReq} onChange={e => setNewLeadReq(e.target.value)} style={{ padding: '8px' }} />
              <input type="number" placeholder="Бюджет (€)" value={newLeadBudget} onChange={e => setNewLeadBudget(Number(e.target.value))} style={{ padding: '8px' }} />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '10px' }}>
                <button type="button" onClick={() => setIsNewLeadOpen(false)}>Отказ</button>
                <button type="submit" style={{ background: '#16a34a', color: 'white', padding: '6px 12px', border: 'none', borderRadius: '4px' }}>Запиши</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
