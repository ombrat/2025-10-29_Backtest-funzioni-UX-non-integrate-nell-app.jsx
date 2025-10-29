import React, { useState, useEffect } from 'react';

/**
 * WeightsControl component
 * Props:
 *  - initialAssets: [{ ticker, weightPercent }]
 *  - onApply(payload)  // payload = [{ ticker, weight (fraction 0..1) }]
 */
export default function WeightsControl({ initialAssets = [], onApply }) {
  const [assets, setAssets] = useState(() => initialAssets.length ? initialAssets.map(a => ({ ...a })) : [
    { ticker: 'AAPL', weight: 50 },
    { ticker: 'MSFT', weight: 25 },
    { ticker: 'GOOGL', weight: 25 }
  ]);

  useEffect(() => {
    if (initialAssets.length) setAssets(initialAssets.map(a => ({ ...a })));
  }, [initialAssets]);

  function updateWeight(idx, v) {
    const copy = assets.slice();
    copy[idx].weight = Math.max(0, Math.min(100, Number(v) || 0));
    setAssets(copy);
  }

  function normalize() {
    const total = assets.reduce((s, a) => s + Number(a.weight || 0), 0) || 1;
    setAssets(assets.map(a => ({ ...a, weight: Math.round((a.weight / total) * 10000) / 100 })));
  }

  function reset() {
    const n = assets.length || 1;
    setAssets(assets.map(a => ({ ...a, weight: Math.round((100 / n) * 100) / 100 })));
  }

  function apply() {
    const payload = assets.map(a => ({ ticker: a.ticker, weight: (Number(a.weight) || 0) / 100 }));
    if (onApply) onApply(payload);
    window.dispatchEvent(new CustomEvent('weights-applied', { detail: payload }));
  }

  const sum = assets.reduce((s, a) => s + Number(a.weight || 0), 0);

  return (
    <div className="card" id="weights-control" style={{ marginBottom: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <div>
          <div className="h2">Pesi Portafoglio</div>
          <div className="small">Inserisci pesi (numeri o percentuali). Usa "Normalizza" per farli sommare a 100%.</div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <button className="btn secondary" onClick={normalize}>Normalizza</button>
          <button className="btn" onClick={reset}>Reset</button>
        </div>
      </div>

      <div id="weights-list">
        {assets.map((a, idx) => (
          <div key={a.ticker || idx} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 0' }}>
            <div style={{ width: 120 }}><strong>{a.ticker}</strong></div>
            <input
              className="input"
              type="number"
              min="0"
              max="100"
              step="0.01"
              value={a.weight}
              onChange={(e) => updateWeight(idx, e.target.value)}
              style={{ width: 120 }}
            />
            <input
              type="range"
              min="0"
              max="100"
              step="0.01"
              value={a.weight}
              onChange={(e) => updateWeight(idx, e.target.value)}
              style={{ flex: 1 }}
            />
            <div style={{ width: 64, textAlign: 'right' }} className="small"><span>{Math.round(a.weight * 100) / 100}</span>%</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 }}>
        <div className="small">Somma: <span id="weights-sum" style={{ color: sum > 100.001 ? 'var(--color-danger)' : (sum < 99.999 ? 'var(--muted)' : 'var(--color-success)') }}>{Math.round(sum * 100) / 100}</span>%</div>
        <div><button className="btn" onClick={apply}>Applica Pesi</button></div>
      </div>
    </div>
  );
}