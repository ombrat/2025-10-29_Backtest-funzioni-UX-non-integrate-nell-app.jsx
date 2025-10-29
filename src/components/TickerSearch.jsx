import React, { useState, useRef, useEffect } from 'react';

/**
 * TickerSearch component (React)
 * Props:
 *  - onSelect(tickerObject)  // callback invoked when user selects a ticker
 *  - placeholder (string)
 */
export default function TickerSearch({ onSelect, placeholder = 'Es. AAPL, MSFT, EURUSD...' }) {
  const [query, setQuery] = useState('');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const abortRef = useRef(null);
  const containerRef = useRef(null);
  const debounceRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (ev) => {
      if (containerRef.current && !containerRef.current.contains(ev.target)) {
        setOpen(false);
      }
    };
    window.addEventListener('click', handleClickOutside);
    return () => window.removeEventListener('click', handleClickOutside);
  }, []);

  function debounce(fn, ms = 300) {
    return (...args) => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => fn(...args), ms);
    };
  }

  async function doFetch(q) {
    if (!q || q.length < 2) {
      setItems([]);
      setOpen(false);
      setLoading(false);
      return;
    }
    if (abortRef.current) abortRef.current.abort();
    abortRef.current = new AbortController();
    const signal = abortRef.current.signal;
    setLoading(true);
    setOpen(true);

    const base = (window.BACKEND_URL && window.BACKEND_URL.trim()) ? window.BACKEND_URL.replace(/\/$/, '') : '';
    const urlsToTry = [];
    if (base) urlsToTry.push(`${base}/api/search_tickers?q=${encodeURIComponent(q)}`);
    urlsToTry.push(`/api/search_tickers?q=${encodeURIComponent(q)}`);
    urlsToTry.push(`/mock/tickers.json`);

    for (const u of urlsToTry) {
      try {
        const res = await fetch(u, { signal });
        if (!res.ok) throw new Error('http ' + res.status);
        const data = await res.json();
        const resItems = Array.isArray(data)
          ? (u.endsWith('tickers.json') ? data.filter(it => ((it.ticker||'').toLowerCase().includes(q.toLowerCase()) || (it.name||'').toLowerCase().includes(q.toLowerCase()))) : data)
          : [];
        setItems(resItems.slice(0, 10));
        setLoading(false);
        setActiveIdx(-1);
        return;
      } catch (e) {
        if (e.name === 'AbortError') return;
        continue;
      }
    }
    setItems([]);
    setLoading(false);
  }

  const debouncedFetch = useRef(debounce((v) => doFetch(v), 300)).current;

  function onInput(e) {
    const v = e.target.value;
    setQuery(v);
    debouncedFetch(v.trim());
  }

  function selectItem(i) {
    const it = items[i];
    if (!it) return;
    setQuery(it.ticker || it.symbol || '');
    setOpen(false);
    if (onSelect) onSelect(it);
    // legacy event for non-React parts
    window.dispatchEvent(new CustomEvent('ticker-selected', { detail: it }));
  }

  function onKeyDown(e) {
    if (!open) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((s) => Math.min(items.length - 1, s + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((s) => Math.max(0, s - 1));
    } else if (e.key === 'Enter') {
      if (activeIdx >= 0) {
        e.preventDefault();
        selectItem(activeIdx);
      }
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  }

  useEffect(() => {
    if (activeIdx >= 0 && open) {
      const list = containerRef.current?.querySelectorAll('[data-role="option"]');
      if (list && list[activeIdx]) list[activeIdx].scrollIntoView({ block: 'nearest' });
    }
  }, [activeIdx, open]);

  return (
    <div className="card" ref={containerRef} style={{ marginBottom: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <div>
          <div className="h2">Cerca Ticker</div>
          <div className="small">Digita almeno 2 lettere. Usa le frecce + Enter per selezionare.</div>
        </div>
        <button className="btn secondary" onClick={() => { setQuery(''); setItems([]); setOpen(false); }}>Pulisci</button>
      </div>

      <div style={{ position: 'relative' }}>
        <input
          value={query}
          onChange={onInput}
          onKeyDown={onKeyDown}
          className="input"
          placeholder={placeholder}
          aria-autocomplete="list"
          aria-controls="ticker-suggestions"
        />
        <div id="ticker-suggestions" role="listbox" style={{ position: 'absolute', left: 0, right: 0, top: 54, zIndex: 40 }}>
          {loading && (
            <div className="card" style={{ padding: 12 }}>
              <div className="skeleton title" />
              <div style={{ height: 8 }} />
              <div className="skeleton text" />
              <div style={{ height: 6 }} />
              <div className="skeleton text" />
            </div>
          )}
          {!loading && items.length > 0 && (
            <div className="card" style={{ padding: 6 }}>
              {items.map((it, i) => (
                <div
                  key={it.ticker || i}
                  data-role="option"
                  tabIndex={0}
                  data-index={i}
                  style={{
                    padding: 8,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    cursor: 'pointer',
                    borderRadius: 6,
                    background: i === activeIdx ? 'rgba(15,102,255,0.06)' : undefined
                  }}
                  onClick={() => selectItem(i)}
                  onKeyDown={(e) => { if (e.key === 'Enter') selectItem(i); }}
                >
                  <div><strong>{it.ticker}</strong> <span className="small" style={{ marginLeft: 8 }}>{it.longname || it.name || it.shortname || ''}</span></div>
                  <div className="small" style={{ opacity: .6 }}>{it.exchange || ''}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}