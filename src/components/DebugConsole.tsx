import { useState, useEffect } from 'react';

export function DebugConsole() {
  const [logs, setLogs] = useState<{ type: string; text: string; time: string }[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const originalLog = console.log;
    const originalWarn = console.warn;
    const originalError = console.error;

    const addLog = (type: string, args: any[]) => {
      const time = new Date().toLocaleTimeString();
      const text = args.map(a => (typeof a === 'object' ? JSON.stringify(a) : String(a))).join(' ');
      setLogs((prev) => [...prev.slice(-100), { type, text, time }]);
    };

    console.log = (...args) => {
      originalLog(...args);
      addLog('info', args);
    };

    console.warn = (...args) => {
      originalWarn(...args);
      addLog('warn', args);
    };

    console.error = (...args) => {
      originalError(...args);
      addLog('error', args);
    };

    const handleWindowError = (event: ErrorEvent) => {
      addLog('error', [`Uncaught Error: ${event.message} at ${event.filename}:${event.lineno}`]);
    };

    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      addLog('error', [`Unhandled Rejection: ${event.reason}`]);
    };

    window.addEventListener('error', handleWindowError);
    window.addEventListener('unhandledrejection', handleUnhandledRejection);

    return () => {
      console.log = originalLog;
      console.warn = originalWarn;
      console.error = originalError;
      window.removeEventListener('error', handleWindowError);
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
    };
  }, []);

  return (
    <>
      <button
        onClick={() => setIsOpen(!isOpen)}
        style={{
          position: 'fixed',
          bottom: '20px',
          right: '20px',
          zIndex: 99999,
          width: '52px',
          height: '52px',
          borderRadius: '50%',
          backgroundColor: '#881337',
          color: 'white',
          border: '2px solid #ffffff',
          boxShadow: '0 4px 14px rgba(0,0,0,0.5)',
          fontSize: '24px',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
        title="Отвори системните логове"
      >
        ⚙️
      </button>

      {isOpen && (
        <div style={{
          position: 'fixed',
          inset: 0,
          zIndex: 100000,
          backgroundColor: 'rgba(15, 23, 42, 0.96)',
          color: '#f8fafc',
          padding: '16px',
          display: 'flex',
          flexDirection: 'column',
          fontFamily: 'monospace',
          fontSize: '12px'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', borderBottom: '1px solid #334155', paddingBottom: '10px' }}>
            <h3 style={{ margin: 0, color: '#f43f5e', fontSize: '15px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              ⚙️ Системен Дебъг Лог ({logs.length})
            </h3>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button onClick={() => setLogs([])} style={{ background: '#334155', color: 'white', border: 'none', padding: '6px 10px', borderRadius: '4px', fontSize: '11px', cursor: 'pointer' }}>Изчисти</button>
              <button onClick={() => setIsOpen(false)} style={{ background: '#e11d48', color: 'white', border: 'none', padding: '6px 12px', borderRadius: '4px', fontWeight: 'bold', fontSize: '12px', cursor: 'pointer' }}>✕ Затвори</button>
            </div>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {logs.length === 0 ? (
              <div style={{ color: '#94a3b8', padding: '20px', textAlign: 'center' }}>Все още няма регистрирани грешки или логове.</div>
            ) : (
              logs.map((l, i) => (
                <div key={i} style={{
                  padding: '8px 10px',
                  borderRadius: '6px',
                  backgroundColor: l.type === 'error' ? 'rgba(225, 29, 72, 0.25)' : l.type === 'warn' ? 'rgba(217, 119, 6, 0.25)' : '#1e293b',
                  borderLeft: `4px solid ${l.type === 'error' ? '#e11d48' : l.type === 'warn' ? '#d97706' : '#38bdf8'}`,
                  wordBreak: 'break-all',
                  lineHeight: '1.4'
                }}>
                  <span style={{ color: '#94a3b8', marginRight: '8px' }}>[{l.time}]</span>
                  <span style={{ color: l.type === 'error' ? '#f43f5e' : l.type === 'warn' ? '#fbbf24' : '#38bdf8', fontWeight: l.type === 'error' ? 'bold' : 'normal' }}>{l.text}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </>
  );
}
