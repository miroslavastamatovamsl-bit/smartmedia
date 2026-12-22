import { useState, type ChangeEvent } from 'react';
import type { Billboard } from '../types/billboard';

interface Proof {
  name: string;
  url: string;
  width: number;
  height: number;
}

export function DesignerView({ billboards }: { billboards: Billboard[] }) {
  const [code, setCode] = useState(billboards[0]?.code ?? '');
  const [proof, setProof] = useState<Proof | null>(null);
  const [decision, setDecision] = useState('');

  const handleFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setProof({ name: file.name, url, width: img.naturalWidth, height: img.naturalHeight });
      setDecision('');
    };
    img.src = url;
  };

  const size = billboards.find(b => b.code === code)?.size ?? '';
  const [w, h] = size.split(/[x×]/).map(Number);
  const dpi = proof && w ? Math.round(proof.width / (w / 0.0254)) : 0;
  const ratioOk = proof && w && h ? Math.abs(proof.width / proof.height - w / h) < 0.02 : false;

  return (
    <div style={{ background: 'white', padding: 20, borderRadius: 12, border: '1px solid #cbd5e1' }}>
      <h2 style={{ color: '#881337', marginTop: 0 }}>🎨 Предпечат и визии</h2>
      <select value={code} onChange={e => setCode(e.target.value)}>
        {billboards.map(b => <option key={b.id} value={b.code}>{b.code} ({b.size} м)</option>)}
      </select>
      <p><input type="file" accept="image/png,image/jpeg" onChange={handleFile} /></p>
      {proof && (
        <>
          <img src={proof.url} alt={proof.name} style={{ maxWidth: '100%', borderRadius: 8 }} />
          <p>{proof.width} × {proof.height} px · {dpi} DPI в реален размер · {ratioOk ? '✅ пропорцията съвпада' : '⚠️ пропорцията не съвпада'}</p>
          <button onClick={() => setDecision('Одобрена за печат')}>Одобри</button>{' '}
          <button onClick={() => setDecision('Върната за корекция')}>Корекция</button>
          {decision && <p><b>{decision}</b></p>}
        </>
      )}
    </div>
  );
}
