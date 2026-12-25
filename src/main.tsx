import React, { Component, type ErrorInfo, type ReactNode } from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

interface GlobalErrorState {
  hasError: boolean;
  error: Error | null;
}

class GlobalErrorBoundary extends Component<{ children: ReactNode }, GlobalErrorState> {
  public state: GlobalErrorState = { hasError: false, error: null };

  public static getDerivedStateFromError(error: Error): GlobalErrorState {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught application error:", error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '30px', margin: '20px', backgroundColor: '#fff1f2', border: '2px solid #fecdd3', borderRadius: '12px', fontFamily: 'sans-serif', textAlign: 'center' }}>
          <h2 style={{ color: '#9f1239', marginTop: 0 }}>⚠️ Възникна грешка в приложението</h2>
          <pre style={{ textAlign: 'left', backgroundColor: '#ffe4e6', padding: '12px', borderRadius: '6px', overflowX: 'auto', fontSize: '12px', color: '#881337' }}>
            {this.state.error?.toString()}
            {'\n'}
            {this.state.error?.stack}
          </pre>
          <button
            onClick={() => { localStorage.clear(); window.location.reload(); }}
            style={{ backgroundColor: '#881337', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', marginTop: '12px' }}
          >
            🧹 Изчисти кеша и Рестартирай
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <GlobalErrorBoundary>
      <App />
    </GlobalErrorBoundary>
  </React.StrictMode>
);

// Отваряне без мрежа: само в публикуваната версия
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`);
    const registration = await navigator.serviceWorker.ready;
    const files = performance.getEntriesByType('resource')
      .map(e => e.name)
      .filter(name => name.startsWith(window.location.origin + import.meta.env.BASE_URL + 'assets/'));
    registration.active?.postMessage({ files });
  });
}
