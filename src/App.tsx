import React, { useMemo, useState } from 'react';

type Refrigerant = {
  name: string;
  gwp: number;
};

const REFRIGERANTS: Record<string, Refrigerant> = {
  'R-12': { name: 'R-12 (CFC)', gwp: 10900 },
  'R-22': { name: 'R-22 (HCFC)', gwp: 1810 },
  'R-502': { name: 'R-502', gwp: 4657 },
  'R-404A': { name: 'R-404A', gwp: 3922 },
  'R-410A': { name: 'R-410A', gwp: 2088 },
  'R-407C': { name: 'R-407C', gwp: 1774 },
  'R-134a': { name: 'R-134a', gwp: 1430 },
};

type Unit = {
  id: string;
  asset: string;
  site: string;
  region: string;
  refrigerant: keyof typeof REFRIGERANTS;
  chargeKg: number;
  recovery: number; // recovery efficiency 0-1
  decommission: string;
  status: 'Awaiting' | 'Scheduled' | 'Recovered';
};

const UNITS: Unit[] = [
  { id: 'U-4821', asset: 'Supermarket rack (Metro Foods #12)', site: 'Rotterdam DC', region: 'EU-West', refrigerant: 'R-404A', chargeKg: 96, recovery: 0.94, decommission: '2024-11-18', status: 'Awaiting' },
  { id: 'U-4822', asset: 'Centrifugal chiller (Tower A)', site: 'Frankfurt Plaza', region: 'EU-West', refrigerant: 'R-134a', chargeKg: 340, recovery: 0.9, decommission: '2024-12-02', status: 'Awaiting' },
  { id: 'U-4823', asset: 'Cold-store condensing set', site: 'Lyon Logistics', region: 'EU-West', refrigerant: 'R-22', chargeKg: 58, recovery: 0.88, decommission: '2024-11-25', status: 'Awaiting' },
  { id: 'U-4824', asset: 'Legacy walk-in freezer', site: 'Naples Depot', region: 'EU-South', refrigerant: 'R-12', chargeKg: 14, recovery: 0.82, decommission: '2024-11-10', status: 'Awaiting' },
  { id: 'U-4825', asset: 'Rooftop packaged unit x3', site: 'Madrid Retail Park', region: 'EU-South', refrigerant: 'R-410A', chargeKg: 42, recovery: 0.91, decommission: '2024-12-09', status: 'Awaiting' },
  { id: 'U-4826', asset: 'Process chiller (Line 4)', site: 'Antwerp Plant', region: 'EU-West', refrigerant: 'R-404A', chargeKg: 210, recovery: 0.93, decommission: '2024-11-30', status: 'Awaiting' },
  { id: 'U-4827', asset: 'Split AC bank', site: 'Warsaw Office', region: 'EU-East', refrigerant: 'R-407C', chargeKg: 28, recovery: 0.87, decommission: '2024-12-14', status: 'Awaiting' },
  { id: 'U-4828', asset: 'Ammonia-retrofit reject unit', site: 'Hamburg Cold Store', region: 'EU-West', refrigerant: 'R-502', chargeKg: 33, recovery: 0.85, decommission: '2024-11-21', status: 'Awaiting' },
];

function gwpTons(u: Unit): number {
  // recoverable GWP-weighted emissions avoided, in tonnes CO2e
  return (u.chargeKg * REFRIGERANTS[u.refrigerant].gwp * u.recovery) / 1000;
}

const COLORS = {
  bg: '#0d1b2a',
  panel: '#ffffff',
  ink: '#122031',
  sub: '#4a5b6e',
  accent: '#0e9f6e',
  accentDark: '#087a52',
  brand: '#1668b8',
  line: '#e2e8ef',
  warn: '#c2410c',
};

function fmt(n: number, d = 0): string {
  return n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
}

export default function App() {
  const [selected, setSelected] = useState<Set<string>>(new Set(['U-4821', 'U-4826']));
  const [minRecovery, setMinRecovery] = useState(0.8);
  const [reportOpen, setReportOpen] = useState(false);

  const ranked = useMemo(() => {
    return [...UNITS]
      .filter((u) => u.recovery >= minRecovery)
      .sort((a, b) => gwpTons(b) - gwpTons(a));
  }, [minRecovery]);

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const routeUnits = UNITS.filter((u) => selected.has(u.id));
  const routeAvoided = routeUnits.reduce((s, u) => s + gwpTons(u), 0);
  const routeCharge = routeUnits.reduce((s, u) => s + u.chargeKg * u.recovery, 0);
  const fleetTotal = UNITS.reduce((s, u) => s + gwpTons(u), 0);
  const carsEquiv = Math.round((routeAvoided * 1000) / 4600); // ~4.6 t CO2/car/yr

  const maxTons = Math.max(...ranked.map(gwpTons), 1);

  return (
    <div style={{ background: COLORS.bg, minHeight: '100vh', color: COLORS.ink, fontFamily: "'Segoe UI', system-ui, -apple-system, sans-serif" }}>
      <style>{`
        * { box-sizing: border-box; }
        body { margin: 0; }
        button { font-family: inherit; cursor: pointer; }
        .wrap { max-width: 1120px; margin: 0 auto; padding: 0 20px; }
        .card { background: ${COLORS.panel}; border-radius: 16px; border: 1px solid ${COLORS.line}; }
        input[type=range] { accent-color: ${COLORS.accent}; }
        @media (max-width: 720px){ .hidesm { display:none !important; } }
      `}</style>

      {/* Header */}
      <header style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
        <div className="wrap" style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '18px 20px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Logo />
            <div>
              <div style={{ color: '#fff', fontWeight: 800, fontSize: 20, letterSpacing: -0.3 }}>ReclaimIQ</div>
              <div style={{ color: '#8fb3d6', fontSize: 13 }}>End-of-life refrigerant recovery targeting</div>
            </div>
          </div>
          <nav className="hidesm" style={{ marginLeft: 'auto', display: 'flex', gap: 22, color: '#b9cbe0', fontSize: 15 }}>
            <span>Targeting</span>
            <span>Routing</span>
            <span>ESG reporting</span>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="wrap" style={{ padding: '52px 20px 34px', textAlign: 'center' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(14,159,110,0.15)', color: '#5be6ac', padding: '6px 14px', borderRadius: 999, fontSize: 13, fontWeight: 600, marginBottom: 20 }}>
          <Dot /> Up to 45% lower cumulative GWP-weighted emissions vs. business-as-usual
        </div>
        <h1 style={{ color: '#fff', fontSize: 40, lineHeight: 1.1, margin: '0 auto 16px', maxWidth: 760, letterSpacing: -1 }}>
          Recover the refrigerant that matters most, first.
        </h1>
        <p style={{ color: '#b9cbe0', fontSize: 18, maxWidth: 640, margin: '0 auto 28px', lineHeight: 1.5 }}>
          ReclaimIQ ranks your decommissioning fleet by GWP-weighted recoverable charge and routes technicians
          to the highest-impact jobs — with destruction docs and audit-ready ESG numbers built in.
        </p>
        <button
          data-cta="hero-prioritize"
          onClick={() => {
            const el = document.getElementById('targeting');
            el?.scrollIntoView({ behavior: 'smooth' });
          }}
          style={{ background: COLORS.accent, color: '#fff', border: 'none', padding: '15px 30px', borderRadius: 12, fontSize: 17, fontWeight: 700, boxShadow: '0 8px 24px rgba(14,159,110,0.35)' }}
        >
          Prioritize my recovery jobs
        </button>
        <div style={{ marginTop: 16, color: '#7f9bb8', fontSize: 13 }}>Trusted-fleet demo data — no signup required</div>
      </section>

      {/* Stats */}
      <section className="wrap" style={{ paddingBottom: 12 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: 14 }}>
          <Stat label="Units awaiting recovery" value={fmt(UNITS.length)} />
          <Stat label="Recoverable CO₂e in fleet" value={fmt(fleetTotal) + ' t'} />
          <Stat label="HFC emissions through 2060" value="14.8 Gt" sub="CO₂e projected industry-wide" />
          <Stat label="Time-lagged loss at disposal" value="Largest" sub="single abatement wedge" />
        </div>
      </section>

      {/* Targeting + Route */}
      <section id="targeting" className="wrap" style={{ padding: '28px 20px 8px', display: 'grid', gridTemplateColumns: 'minmax(0,1fr)', gap: 22 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,2fr) minmax(260px,1fr)', gap: 22 }}>
          <div style={{ minWidth: 0 }}>
            <div className="card" style={{ padding: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 6 }}>
                <h2 style={{ margin: 0, fontSize: 20 }}>Impact-ranked recovery queue</h2>
                <span style={{ marginLeft: 'auto', fontSize: 13, color: COLORS.sub }}>Ranked by tonnes CO₂e recoverable</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '10px 0 18px', flexWrap: 'wrap' }}>
                <label htmlFor="rec" style={{ fontSize: 14, color: COLORS.sub }}>
                  Min. recovery efficiency: <strong style={{ color: COLORS.ink }}>{Math.round(minRecovery * 100)}%</strong>
                </label>
                <input id="rec" type="range" min={0.8} max={0.94} step={0.01} value={minRecovery} onChange={(e) => setMinRecovery(parseFloat(e.target.value))} style={{ flex: 1, minWidth: 140 }} />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {ranked.map((u, i) => {
                  const tons = gwpTons(u);
                  const isSel = selected.has(u.id);
                  return (
                    <div key={u.id} style={{ border: `1px solid ${isSel ? COLORS.accent : COLORS.line}`, background: isSel ? 'rgba(14,159,110,0.06)' : '#fff', borderRadius: 12, padding: 14 }}>
                      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                        <div style={{ width: 30, height: 30, flexShrink: 0, borderRadius: 8, background: i === 0 ? COLORS.warn : '#e8eef5', color: i === 0 ? '#fff' : COLORS.sub, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>{i + 1}</div>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ fontWeight: 700, fontSize: 15 }}>{u.asset}</div>
                          <div style={{ fontSize: 13, color: COLORS.sub, marginTop: 2 }}>
                            {u.site} · {u.region} · {u.id} · Decommission {u.decommission}
                          </div>
                          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
                            <Tag>{REFRIGERANTS[u.refrigerant].name}</Tag>
                            <Tag>GWP {fmt(REFRIGERANTS[u.refrigerant].gwp)}</Tag>
                            <Tag>{u.chargeKg} kg charge</Tag>
                            <Tag>{Math.round(u.recovery * 100)}% recovery</Tag>
                          </div>
                          <div style={{ marginTop: 10, height: 6, background: '#eef2f6', borderRadius: 4, overflow: 'hidden' }}>
                            <div style={{ width: `${(tons / maxTons) * 100}%`, height: '100%', background: COLORS.accent }} />
                          </div>
                        </div>
                        <div style={{ textAlign: 'right', flexShrink: 0 }}>
                          <div style={{ fontSize: 20, fontWeight: 800, color: COLORS.accentDark }}>{fmt(tons)}</div>
                          <div style={{ fontSize: 11, color: COLORS.sub }}>t CO₂e</div>
                          <button
                            onClick={() => toggle(u.id)}
                            style={{ marginTop: 8, border: `1px solid ${isSel ? COLORS.accent : COLORS.line}`, background: isSel ? COLORS.accent : '#fff', color: isSel ? '#fff' : COLORS.ink, borderRadius: 8, padding: '6px 12px', fontSize: 13, fontWeight: 600 }}
                          >
                            {isSel ? 'In route' : 'Add'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Route panel */}
          <div style={{ minWidth: 0 }}>
            <div className="card" style={{ padding: 20, position: 'sticky', top: 16 }}>
              <h2 style={{ margin: '0 0 4px', fontSize: 20 }}>Dispatch route</h2>
              <p style={{ margin: '0 0 16px', color: COLORS.sub, fontSize: 14 }}>Selected high-impact jobs bundled for a technician run.</p>

              <div style={{ background: COLORS.bg, borderRadius: 12, padding: 18, color: '#fff', marginBottom: 16 }}>
                <div style={{ fontSize: 13, color: '#8fb3d6' }}>Avoided emissions this route</div>
                <div style={{ fontSize: 34, fontWeight: 800, color: '#5be6ac', letterSpacing: -1 }}>{fmt(routeAvoided)} t</div>
                <div style={{ fontSize: 13, color: '#b9cbe0', marginTop: 4 }}>CO₂e — equivalent to {fmt(carsEquiv)} cars off the road for a year</div>
              </div>

              <RouteRow label="Jobs in route" value={fmt(routeUnits.length)} />
              <RouteRow label="Refrigerant reclaimed" value={fmt(routeCharge, 1) + ' kg'} />
              <RouteRow label="Share of fleet impact" value={fleetTotal ? Math.round((routeAvoided / fleetTotal) * 100) + '%' : '0%'} />

              <div style={{ marginTop: 14, borderTop: `1px solid ${COLORS.line}`, paddingTop: 14 }}>
                {routeUnits.length === 0 ? (
                  <div style={{ color: COLORS.sub, fontSize: 14 }}>No jobs selected yet. Add units from the queue.</div>
                ) : (
                  routeUnits
                    .sort((a, b) => gwpTons(b) - gwpTons(a))
                    .map((u) => (
                      <div key={u.id} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, padding: '5px 0' }}>
                        <CheckIcon />
                        <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{u.site}</span>
                        <strong>{fmt(gwpTons(u))} t</strong>
                      </div>
                    ))
                )}
              </div>

              <button
                onClick={() => setReportOpen(true)}
                disabled={routeUnits.length === 0}
                style={{ marginTop: 18, width: '100%', background: routeUnits.length ? COLORS.brand : '#c7d3df', color: '#fff', border: 'none', padding: '13px', borderRadius: 10, fontSize: 15, fontWeight: 700 }}
              >
                Generate ESG &amp; destruction report
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="wrap" style={{ padding: '34px 20px' }}>
        <h2 style={{ color: '#fff', fontSize: 26, textAlign: 'center', margin: '0 0 26px' }}>How the wedge works</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(230px,1fr))', gap: 16 }}>
          <Step n="1" title="Ingest fleet data" body="Connect asset registers and decommission schedules from Veolia, Daikin, Carrier or Johnson Controls systems." />
          <Step n="2" title="Model life-cycle GWP" body="Weight recoverable charge by refrigerant GWP and realistic recovery efficiency to surface the biggest wins." />
          <Step n="3" title="Route & recover" body="Bundle top-impact jobs into technician runs and capture destruction documentation on-site." />
          <Step n="4" title="Report & verify" body="Quantify avoided CO₂e for audit-ready ESG disclosures and regulatory reclaim proof." />
        </div>
      </section>

      <footer style={{ borderTop: '1px solid rgba(255,255,255,0.08)', padding: '24px 20px', color: '#7f9bb8', fontSize: 13, textAlign: 'center' }}>
        ReclaimIQ · Operational targeting for disposal-stage refrigerant recovery. Demo figures are illustrative.
      </footer>

      {reportOpen && (
        <ReportModal
          onClose={() => setReportOpen(false)}
          units={routeUnits}
          avoided={routeAvoided}
          charge={routeCharge}
        />
      )}
    </div>
  );
}

function ReportModal({ onClose, units, avoided, charge }: { onClose: () => void; units: Unit[]; avoided: number; charge: number }) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      style={{ position: 'fixed', inset: 0, background: 'rgba(6,14,24,0.66)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, zIndex: 50 }}
    >
      <div onClick={(e) => e.stopPropagation()} className="card" style={{ maxWidth: 560, width: '100%', padding: 26, maxHeight: '90vh', overflow: 'auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
          <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(14,159,110,0.14)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <CheckIcon big />
          </div>
          <div>
            <h2 style={{ margin: 0, fontSize: 20 }}>Recovery report ready</h2>
            <div style={{ fontSize: 13, color: COLORS.sub }}>Ref: ESG-{new Date().getFullYear()}-{units.length}{units.length ? units[0].id.slice(-2) : '00'}</div>
          </div>
        </div>
        <div style={{ background: COLORS.bg, color: '#fff', borderRadius: 12, padding: 18, margin: '16px 0' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, marginBottom: 6 }}>
            <span style={{ color: '#8fb3d6' }}>Verified avoided emissions</span>
            <strong style={{ color: '#5be6ac' }}>{fmt(avoided)} t CO₂e</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, marginBottom: 6 }}>
            <span style={{ color: '#8fb3d6' }}>Refrigerant reclaimed</span>
            <strong>{fmt(charge, 1)} kg</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
            <span style={{ color: '#8fb3d6' }}>Units documented</span>
            <strong>{units.length}</strong>
          </div>
        </div>
        <p style={{ fontSize: 14, color: COLORS.sub, margin: '0 0 8px', lineHeight: 1.5 }}>
          Includes per-unit destruction certificates, chain-of-custody logs, and a CSRD/ESG-aligned emissions ledger export.
        </p>
        <ul style={{ margin: '0 0 18px', paddingLeft: 18, fontSize: 14, color: COLORS.ink, lineHeight: 1.7 }}>
          {units.map((u) => (
            <li key={u.id}>{u.id} — {u.site}: {fmt(gwpTons(u))} t CO₂e ({REFRIGERANTS[u.refrigerant].name})</li>
          ))}
        </ul>
        <button onClick={onClose} style={{ width: '100%', background: COLORS.accent, color: '#fff', border: 'none', padding: '13px', borderRadius: 10, fontSize: 15, fontWeight: 700 }}>
          Close
        </button>
      </div>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="card" style={{ padding: 18 }}>
      <div style={{ fontSize: 13, color: COLORS.sub }}>{label}</div>
      <div style={{ fontSize: 26, fontWeight: 800, color: COLORS.ink, marginTop: 4, letterSpacing: -0.5 }}>{value}</div>
      {sub && <div style={{ fontSize: 12, color: COLORS.sub, marginTop: 2 }}>{sub}</div>}
    </div>
  );
}

function Tag({ children }: { children: React.ReactNode }) {
  return <span style={{ fontSize: 12, background: '#eef2f6', color: COLORS.sub, padding: '3px 9px', borderRadius: 6, fontWeight: 600 }}>{children}</span>;
}

function RouteRow({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: 14 }}>
      <span style={{ color: COLORS.sub }}>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function Step({ n, title, body }: { n: string; title: string; body: string }) {
  return (
    <div className="card" style={{ padding: 20 }}>
      <div style={{ width: 34, height: 34, borderRadius: 9, background: COLORS.brand, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, marginBottom: 12 }}>{n}</div>
      <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 6 }}>{title}</div>
      <div style={{ fontSize: 14, color: COLORS.sub, lineHeight: 1.5 }}>{body}</div>
    </div>
  );
}

function Logo() {
  return (
    <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <rect width="40" height="40" rx="10" fill="#0e9f6e" />
      <path d="M20 8a12 12 0 1 0 8.49 3.51" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" fill="none" />
      <path d="M28 8v6h-6" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <circle cx="20" cy="20" r="3.4" fill="#fff" />
    </svg>
  );
}

function Dot() {
  return (
    <svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true"><circle cx="4" cy="4" r="4" fill="#5be6ac" /></svg>
  );
}

function CheckIcon({ big }: { big?: boolean }) {
  const s = big ? 22 : 15;
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="#0e9f6e" />
      <path d="M7 12.5l3 3 7-7" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
