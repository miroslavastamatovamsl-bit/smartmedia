export const box = { maxWidth: 360, margin: '48px auto', padding: 20, background: 'white', color: '#0f172a', borderRadius: 12, fontFamily: 'sans-serif' } as const;
export const field = { display: 'block', width: '100%', boxSizing: 'border-box', padding: 12, marginBottom: 10, borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 16 } as const;
export const main = { ...field, background: '#881337', color: 'white', border: 'none', fontWeight: 'bold' } as const;
export const link = { background: 'none', border: 'none', padding: '6px 0', color: '#881337', textDecoration: 'underline', fontSize: 14, cursor: 'pointer' } as const;
