import type { ChangeEvent } from 'react';

export interface Photo {
  blob: Blob;
  url: string;
}

const MAX_SIDE = 1600;

// Смалява снимката преди качване, за да не се харчат мобилни данни
function shrink(file: File): Promise<Photo> {
  return new Promise((resolve, reject) => {
    const source = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, MAX_SIDE / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(source);
      canvas.toBlob(
        blob => (blob ? resolve({ blob, url: URL.createObjectURL(blob) }) : reject(new Error('empty'))),
        'image/jpeg',
        0.8
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(source);
      reject(new Error('unsupported'));
    };
    img.src = source;
  });
}

interface Props {
  label: string;
  photo: Photo | null;
  onChange: (photo: Photo | null) => void;
}

const button = { flex: 1, textAlign: 'center', padding: 12, borderRadius: 8, background: '#0f172a', color: 'white', fontWeight: 'bold', cursor: 'pointer', border: 'none' } as const;

export function PhotoField({ label, photo, onChange }: Props) {
  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    input.value = ''; // позволява същият файл да се избере отново
    if (!file) return;
    const info = `${file.type || 'неизвестен вид'}, ${(file.size / 1048576).toFixed(1)} MB`;
    try {
      onChange(await shrink(file));
    } catch {
      // Неуспешно смаляване: пазим оригинала, ако телефонът изобщо дава да се прочете
      try {
        const data = await file.arrayBuffer();
        if (!data.byteLength) throw new Error('empty');
        const blob = new Blob([data], { type: file.type || 'image/jpeg' });
        onChange({ blob, url: URL.createObjectURL(blob) });
        alert(`Снимката е добавена в оригинален размер (${info}). Прегледът може да не се покаже.`);
      } catch {
        alert(`Телефонът не предостави снимката (${info}). Опитайте с другия бутон: Камера или Галерия.`);
      }
    }
  };

  return (
    <fieldset style={{ border: '1px solid #cbd5e1', borderRadius: 8, padding: 10, minWidth: 0 }}>
      <legend style={{ fontWeight: 'bold' }}>{label}</legend>
      <div style={{ display: 'flex', gap: 8 }}>
        <label style={button}>
          📷 Камера
          <input type="file" accept="image/*" capture="environment" onChange={pick} hidden />
        </label>
        <label style={button}>
          🖼️ Галерия
          <input type="file" accept="image/*" onChange={pick} hidden />
        </label>
      </div>
      {photo && (
        <>
          <img src={photo.url} alt={label} style={{ display: 'block', width: '100%', height: 200, objectFit: 'contain', background: '#f1f5f9', borderRadius: 8, marginTop: 8 }} />
          <button type="button" onClick={() => onChange(null)}>✕ Премахни</button>
        </>
      )}
    </fieldset>
  );
}
