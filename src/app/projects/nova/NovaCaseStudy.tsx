'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import ThemeToggle from '@/components/ThemeToggle';

// All numbers on this page come from the manuscript
// "Multimodal Deep Learning Architecture for Fall Detection using Kinematics and Heart Rate Sensors"
// (Tables I–IV, Fig. 4 and the text). Results are mean ± standard deviation across five subject-wise folds.

type Stat = { m: number; sd: number };

// Table IV · CNN-BiLSTM · UMAFall
const SENSOR_UMAFALL: { cfg: string; desc: string; acc: Stat; sens: Stat; spec: Stat; f1: Stat; roc: Stat; pr: Stat }[] = [
  { cfg: '3-axis', desc: 'Accelerometer', acc: { m: 94.20, sd: 5.59 }, sens: { m: 95.89, sd: 4.06 }, spec: { m: 93.57, sd: 6.39 }, f1: { m: 90.30, sd: 8.87 }, roc: { m: 97.89, sd: 2.57 }, pr: { m: 95.84, sd: 5.46 } },
  { cfg: '6-axis', desc: 'Accelerometer + gyroscope', acc: { m: 97.77, sd: 0.93 }, sens: { m: 95.21, sd: 3.56 }, spec: { m: 98.29, sd: 1.67 }, f1: { m: 95.68, sd: 2.43 }, roc: { m: 98.83, sd: 0.90 }, pr: { m: 98.16, sd: 1.42 } },
  { cfg: '9-axis', desc: 'Accelerometer + gyroscope + magnetometer', acc: { m: 95.31, sd: 1.71 }, sens: { m: 91.93, sd: 3.93 }, spec: { m: 96.62, sd: 1.12 }, f1: { m: 91.60, sd: 3.04 }, roc: { m: 97.93, sd: 1.12 }, pr: { m: 96.45, sd: 2.43 } },
];

// Table IV · CNN-BiLSTM · F1-score, IMU only vs IMU + HR
const HR_ROWS: { ds: string; cfg: string; imu: Stat; hr: Stat }[] = [
  { ds: 'BITS-2', cfg: '3-axis', imu: { m: 76.06, sd: 4.87 }, hr: { m: 76.62, sd: 5.28 } },
  { ds: 'BITS-2', cfg: '6-axis', imu: { m: 78.67, sd: 3.46 }, hr: { m: 78.38, sd: 3.92 } },
  { ds: 'BITS-2', cfg: '9-axis', imu: { m: 77.95, sd: 5.90 }, hr: { m: 79.44, sd: 6.61 } },
  { ds: 'HIFD', cfg: '3-axis', imu: { m: 77.10, sd: 3.39 }, hr: { m: 67.90, sd: 22.31 } },
  { ds: 'HIFD', cfg: '6-axis', imu: { m: 76.05, sd: 3.55 }, hr: { m: 62.37, sd: 31.38 } },
];

// Fig. 4 · CPU inference latency per window · BITS-2 (9-axis + HR) · batch size 1
const LATENCY: [string, number][] = [
  ['CNN', 137.1], ['LSTM', 146.2], ['BiLSTM', 153.0], ['GRU', 145.8], ['BiGRU', 152.6],
  ['CNN-LSTM', 144.2], ['CNN-BiLSTM', 151.3], ['CNN-GRU', 143.4], ['CNN-BiGRU', 149.2], ['Transformer', 137.8],
];

const ARCHITECTURES = ['CNN', 'LSTM', 'GRU', 'BiLSTM', 'BiGRU', 'CNN-LSTM', 'CNN-BiLSTM', 'CNN-GRU', 'CNN-BiGRU', 'Transformer'];

const fmt = (s: Stat) => `${s.m.toFixed(2)} ± ${s.sd.toFixed(2)}`;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

// ─── primitives ───────────────────────────────────────────────────────────────

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="h-px w-6 bg-accent" />
      <span className="font-mono text-[10.5px] font-medium uppercase tracking-[0.16em] text-accent">{children}</span>
    </div>
  );
}

function Section({ id, num, eyebrow, title, children, intro }: {
  id: string; num: string; eyebrow: string; title: string; intro?: React.ReactNode; children: React.ReactNode;
}) {
  return (
    <section id={id} className="py-16 md:py-20 border-b border-line scroll-mt-16">
      <div className="max-w-[1100px] mx-auto px-6">
        <div className="flex items-center gap-3 mb-4">
          <span className="font-mono text-[11px] text-faint tabular-nums">{num}</span>
          <Eyebrow>{eyebrow}</Eyebrow>
        </div>
        <h2 className="font-display text-[1.75rem] md:text-[2.3rem] font-bold leading-[1.1] tracking-[-0.025em] text-bright max-w-3xl">{title}</h2>
        {intro && <div className="mt-5 max-w-3xl text-[0.98rem] leading-[1.75] text-body space-y-4">{intro}</div>}
        <div className="mt-10">{children}</div>
      </div>
    </section>
  );
}

function Figure({ src, alt, cap, ratio, contain = true, label }: { src: string; alt: string; cap: string; ratio: string; contain?: boolean; label?: string }) {
  return (
    <figure>
      <div className="relative rounded-xl overflow-hidden border border-line bg-white" style={{ aspectRatio: ratio }}>
        <Image src={src} alt={alt} fill sizes="(max-width: 1024px) 100vw, 1000px" className={contain ? 'object-contain p-3' : 'object-cover'} />
        {label && (
          <span className="absolute top-3 left-3 font-mono text-[9.5px] font-semibold uppercase tracking-[0.12em] text-white bg-black/70 rounded px-2 py-1">{label}</span>
        )}
      </div>
      <figcaption className="mt-2.5 font-mono text-[10px] uppercase tracking-[0.12em] text-faint leading-relaxed">{cap}</figcaption>
    </figure>
  );
}

function Note({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-start gap-2.5 text-[12.5px] leading-relaxed text-dim">
      <svg className="w-3.5 h-3.5 mt-[3px] flex-shrink-0 text-faint" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden>
        <circle cx="8" cy="8" r="6.5" /><path strokeLinecap="round" d="M8 7.2v4M8 4.9v.1" />
      </svg>
      <span>{children}</span>
    </p>
  );
}

function DataTable({ summary, head, rows }: { summary: string; head: string[]; rows: (string | number)[][] }) {
  return (
    <details className="group mt-6">
      <summary className="cursor-pointer select-none inline-flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.12em] text-dim hover:text-bright transition-colors">
        <span className="inline-block transition-transform group-open:rotate-90">›</span>{summary}
      </summary>
      <div className="mt-4 overflow-x-auto rounded-xl border border-line">
        <table className="w-full text-left text-[12.5px]">
          <thead className="bg-tint-2">
            <tr>{head.map(h => <th key={h} scope="col" className="px-3.5 py-2.5 font-semibold text-bright whitespace-nowrap">{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-t border-line">
                {r.map((c, j) => <td key={j} className={`px-3.5 py-2 whitespace-nowrap ${j === 0 ? 'text-bright' : 'text-body tabular-nums'}`}>{c}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

function Swatch({ color }: { color: string }) {
  return <span className="inline-block h-2.5 w-2.5 rounded-[3px] flex-shrink-0" style={{ background: color }} aria-hidden />;
}

// ─── chart 1 · sensor configuration (dot + SD whisker) ─────────────────────────

function SensorChart() {
  const [metric, setMetric] = useState<'acc' | 'f1'>('acc');
  const [active, setActive] = useState(1);
  const LO = 80, HI = 100;
  const x = (v: number) => `${((clamp(v, LO, HI) - LO) / (HI - LO)) * 100}%`;
  const ticks = [80, 85, 90, 95, 100];
  const sel = SENSOR_UMAFALL[active];

  return (
    <div className="neu rounded-2xl p-6 md:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4 mb-7">
        <div>
          <div className="font-display text-[1.05rem] font-bold text-bright">CNN-BiLSTM on UMAFall, by sensing configuration</div>
          <div className="text-[12.5px] text-dim mt-1">Mean across five subject-wise folds · whiskers show ± 1 standard deviation · axis starts at 80%</div>
        </div>
        <div role="group" aria-label="Metric" className="neu-inset inline-flex rounded-full p-1">
          {([['acc', 'Accuracy'], ['f1', 'F1-score']] as const).map(([k, label]) => (
            <button key={k} type="button" onClick={() => setMetric(k)} aria-pressed={metric === k}
              className={`px-3.5 py-1.5 rounded-full text-[12px] font-semibold transition-colors ${metric === k ? 'bg-bright text-void' : 'text-dim hover:text-bright'}`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-[50px_1fr_74px] sm:grid-cols-[84px_1fr_120px] gap-x-2 sm:gap-x-4">
        {SENSOR_UMAFALL.map((r, i) => {
          const s = r[metric];
          const on = i === active;
          return (
            <button key={r.cfg} type="button" onClick={() => setActive(i)} onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)}
              aria-label={`${r.cfg}: ${metric === 'acc' ? 'accuracy' : 'F1-score'} ${fmt(s)} percent`}
              className={`col-span-3 grid grid-cols-subgrid items-center h-14 rounded-lg text-left transition-colors ${on ? 'bg-tint-2' : 'hover:bg-tint'}`}>
              <span className={`pl-2 sm:pl-3 text-[12.5px] sm:text-[13px] font-semibold ${on ? 'text-bright' : 'text-body'}`}>{r.cfg}</span>
              <span className="relative h-full">
                {ticks.map(t => <span key={t} className="absolute top-0 bottom-0 w-px bg-line" style={{ left: x(t) }} aria-hidden />)}
                <span className="absolute top-1/2 h-[2px] -translate-y-1/2 rounded-full bg-bright/45" style={{ left: x(s.m - s.sd), right: `calc(100% - ${x(s.m + s.sd)})` }} aria-hidden />
                <span className="absolute top-1/2 h-3 w-[2px] -translate-y-1/2 bg-bright/45" style={{ left: x(s.m - s.sd) }} aria-hidden />
                <span className="absolute top-1/2 h-3 w-[2px] -translate-y-1/2 -translate-x-full bg-bright/45" style={{ left: x(s.m + s.sd) }} aria-hidden />
                <span className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-[var(--color-surface)] transition-all duration-500"
                  style={{ left: x(s.m), background: 'var(--chart-b)' }} aria-hidden />
              </span>
              <span className="pr-2 sm:pr-3 text-right">
                <span className={`block font-display text-[13.5px] sm:text-[15px] font-bold tabular-nums ${on ? 'text-bright' : 'text-body'}`}>{s.m.toFixed(2)}%</span>
                <span className="block font-mono text-[10px] text-faint tabular-nums">± {s.sd.toFixed(2)}</span>
              </span>
            </button>
          );
        })}
        <span />
        <span className="relative h-6 mt-1" aria-hidden>
          {ticks.map((t, i) => (
            <span key={t} className={`absolute top-0 -translate-x-1/2 font-mono text-[10px] text-faint tabular-nums ${i % 2 ? 'hidden sm:block' : ''}`} style={{ left: x(t) }}>{t}%</span>
          ))}
        </span>
        <span />
      </div>

      <div className="mt-6 rounded-xl border border-line bg-tint px-5 py-4" aria-live="polite">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 mb-3">
          <span className="font-display text-sm font-bold text-bright">{sel.cfg}</span>
          <span className="text-[12px] text-dim">{sel.desc}</span>
        </div>
        <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-x-5 gap-y-3">
          {([['Accuracy', sel.acc], ['Sensitivity', sel.sens], ['Specificity', sel.spec], ['F1-score', sel.f1], ['ROC-AUC', sel.roc], ['PR-AUC', sel.pr]] as const).map(([k, v]) => (
            <div key={k}>
              <dt className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-faint">{k}</dt>
              <dd className="text-[13px] font-semibold text-bright tabular-nums mt-0.5">{fmt(v)}</dd>
            </div>
          ))}
        </dl>
      </div>

      <DataTable summary="View data table"
        head={['Configuration', 'Accuracy (%)', 'Sensitivity (%)', 'Specificity (%)', 'F1-score (%)', 'ROC-AUC (%)', 'PR-AUC (%)']}
        rows={SENSOR_UMAFALL.map(r => [r.cfg, fmt(r.acc), fmt(r.sens), fmt(r.spec), fmt(r.f1), fmt(r.roc), fmt(r.pr)])} />
    </div>
  );
}

// ─── chart 2 · heart rate integration (grouped bars + SD whisker) ─────────────

function HeartRateChart() {
  const [active, setActive] = useState<number | null>(null);
  const x = (v: number) => `${clamp(v, 0, 100)}%`;
  const ticks = [0, 25, 50, 75, 100];
  const series = [
    { key: 'imu' as const, label: 'IMU only', color: 'var(--chart-a)' },
    { key: 'hr' as const, label: 'IMU + HR', color: 'var(--chart-b)' },
  ];

  return (
    <div className="neu rounded-2xl p-6 md:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <div className="font-display text-[1.05rem] font-bold text-bright">CNN-BiLSTM F1-score, with and without heart rate</div>
          <div className="text-[12.5px] text-dim mt-1">Mean across five subject-wise folds · whiskers show ± 1 standard deviation</div>
        </div>
        <div className="flex items-center gap-4" aria-label="Legend">
          {series.map(s => (
            <span key={s.key} className="inline-flex items-center gap-2 text-[12px] text-body"><Swatch color={s.color} />{s.label}</span>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-[66px_1fr_56px] sm:grid-cols-[120px_1fr_84px] gap-x-2 sm:gap-x-4">
        <span />
        <span />
        <span className="pr-2 sm:pr-3 pb-2 text-right font-mono text-[9.5px] uppercase tracking-[0.1em] text-faint">Δ F1</span>
        {HR_ROWS.map((r, i) => {
          const d = r.hr.m - r.imu.m;
          const on = active === i;
          return (
            <button key={`${r.ds}-${r.cfg}`} type="button"
              onClick={() => setActive(on ? null : i)} onMouseEnter={() => setActive(i)} onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(i)} onBlur={() => setActive(null)}
              aria-label={`${r.ds} ${r.cfg}: IMU only ${fmt(r.imu)}, IMU plus HR ${fmt(r.hr)} percent F1`}
              className={`col-span-3 grid grid-cols-subgrid items-center py-2.5 rounded-lg text-left transition-colors ${on ? 'bg-tint-2' : 'hover:bg-tint'} ${i === 3 ? 'mt-3' : ''}`}>
              <span className="pl-2 sm:pl-3">
                <span className={`block text-[12px] sm:text-[12.5px] font-semibold ${on ? 'text-bright' : 'text-body'}`}>{r.ds}</span>
                <span className="block font-mono text-[10px] text-faint">{r.cfg}</span>
              </span>
              <span className="relative flex flex-col gap-[2px] py-1">
                {ticks.map(t => <span key={t} className="absolute top-0 bottom-0 w-px bg-line" style={{ left: x(t) }} aria-hidden />)}
                {series.map(s => {
                  const v = r[s.key];
                  return (
                    <span key={s.key} className="relative h-3">
                      <span className="absolute left-0 top-0 bottom-0 rounded-r-[4px] transition-[width] duration-700" style={{ width: x(v.m), background: s.color }} aria-hidden />
                      <span className="absolute top-1/2 h-px -translate-y-1/2 bg-bright/55" style={{ left: x(v.m - v.sd), right: `calc(100% - ${x(v.m + v.sd)})` }} aria-hidden />
                      <span className="absolute top-1/2 h-2 w-px -translate-y-1/2 bg-bright/55" style={{ left: x(v.m - v.sd) }} aria-hidden />
                      <span className="absolute top-1/2 h-2 w-px -translate-y-1/2 bg-bright/55" style={{ left: x(v.m + v.sd) }} aria-hidden />
                    </span>
                  );
                })}
              </span>
              <span className={`pr-2 sm:pr-3 text-right text-[12px] sm:text-[12.5px] font-semibold tabular-nums ${on ? 'text-bright' : 'text-body'}`}>
                {d >= 0 ? '+' : '−'}{Math.abs(d).toFixed(2)}
              </span>
            </button>
          );
        })}
        <span />
        <span className="relative h-6 mt-1" aria-hidden>
          {ticks.map((t, i) => (
            <span key={t} className={`absolute top-0 -translate-x-1/2 font-mono text-[10px] text-faint tabular-nums ${i % 2 ? 'hidden sm:block' : ''}`} style={{ left: x(t) }}>{t}%</span>
          ))}
        </span>
        <span />
      </div>

      <div className="mt-5 min-h-[64px] rounded-xl border border-line bg-tint px-5 py-3.5 text-[12.5px]" aria-live="polite">
        {active === null ? (
          <span className="text-dim">Hover or tap a row to compare the two configurations. Δ F1 is the difference in mean F1-score, in percentage points.</span>
        ) : (() => {
          const r = HR_ROWS[active];
          return (
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <span className="font-display text-sm font-bold text-bright">{r.ds} · {r.cfg}</span>
              <span className="inline-flex items-center gap-2 text-body"><Swatch color="var(--chart-a)" />IMU only <b className="text-bright tabular-nums">{fmt(r.imu)}%</b></span>
              <span className="inline-flex items-center gap-2 text-body"><Swatch color="var(--chart-b)" />IMU + HR <b className="text-bright tabular-nums">{fmt(r.hr)}%</b></span>
            </div>
          );
        })()}
      </div>

      <DataTable summary="View data table"
        head={['Dataset', 'Configuration', 'IMU only · F1 (%)', 'IMU + HR · F1 (%)', 'Δ mean (pp)']}
        rows={HR_ROWS.map(r => [r.ds, r.cfg, fmt(r.imu), fmt(r.hr), (r.hr.m - r.imu.m >= 0 ? '+' : '−') + Math.abs(r.hr.m - r.imu.m).toFixed(2)])} />
    </div>
  );
}

// ─── chart 3 · CPU latency (bars from zero) ───────────────────────────────────

function LatencyChart() {
  const [active, setActive] = useState<string | null>(null);
  const MAX = 160;
  const ticks = [0, 40, 80, 120, 160];
  const x = (v: number) => `${(v / MAX) * 100}%`;
  return (
    <div className="neu rounded-2xl p-6 md:p-8">
      <div className="font-display text-[1.05rem] font-bold text-bright">CPU inference latency per window</div>
      <div className="text-[12.5px] text-dim mt-1 mb-6">BITS-2, 9-axis + HR · batch size 1 · model forward pass only, on a server CPU</div>
      <div className="grid grid-cols-[86px_1fr_44px] sm:grid-cols-[96px_1fr_56px] gap-x-2 sm:gap-x-3">
        {LATENCY.map(([name, v]) => {
          const best = name === 'CNN';
          const on = active === name;
          return (
            <div key={name} onMouseEnter={() => setActive(name)} onMouseLeave={() => setActive(null)}
              className={`col-span-3 grid grid-cols-subgrid items-center h-7 rounded-md transition-colors ${on ? 'bg-tint-2' : ''}`}>
              <span className={`pl-2 whitespace-nowrap text-[11.5px] sm:text-[12px] ${best ? 'font-semibold text-bright' : 'text-body'}`}>{name}</span>
              <span className="relative h-full">
                {ticks.map(t => <span key={t} className="absolute top-0 bottom-0 w-px bg-line" style={{ left: x(t) }} aria-hidden />)}
                <span className="absolute left-0 top-1/2 h-3 -translate-y-1/2 rounded-r-[4px]" style={{ width: x(v), background: best ? 'var(--chart-b)' : 'var(--chart-muted)' }} aria-hidden />
              </span>
              <span className={`pr-2 text-right text-[11.5px] sm:text-[12px] tabular-nums ${best ? 'font-semibold text-bright' : 'text-dim'}`}>{v.toFixed(1)}</span>
            </div>
          );
        })}
        <span />
        <span className="relative h-6 mt-1" aria-hidden>
          {ticks.map((t, i) => (
            <span key={t} className={`absolute top-0 -translate-x-1/2 font-mono text-[10px] text-faint tabular-nums ${i % 2 ? 'hidden sm:block' : ''}`} style={{ left: x(t) }}>{t}</span>
          ))}
        </span>
        <span className="text-right font-mono text-[10px] text-faint mt-1 pr-2">ms</span>
      </div>
      <DataTable summary="View data table" head={['Architecture', 'CPU latency (ms)']} rows={LATENCY.map(([n, v]) => [n, v.toFixed(1)])} />
    </div>
  );
}

// ─── page ─────────────────────────────────────────────────────────────────────

export default function NovaCaseStudy() {
  const authors = [
    { n: 'Angeline Mary Marchella', a: 'School of Computer Science and Technology, Beijing Institute of Technology', field: 'Computer science' },
    { n: 'Yi Sunju', a: 'School of Computer Science and Technology, Beijing Institute of Technology', field: 'Computer science' },
    { n: 'Prima Wijayakusuma', a: 'School of Integrated Circuits and Electronics, Beijing Institute of Technology', field: 'Electronics', me: true },
    { n: 'Galang P. N. Hakim', a: 'Department of Electrical Engineering, Universitas Mercu Buana · corresponding author', field: 'Electrical engineering' },
  ];

  const toc = [
    ['overview', 'Overview'], ['research', 'Research'], ['methodology', 'Methodology'], ['findings', 'Findings'],
    ['deployment', 'Deployment'], ['architecture', 'Product'], ['traction', 'Traction'],
  ];

  return (
    <div className="min-h-screen bg-void">
      {/* header */}
      <header className="sticky top-0 z-50 bg-void/85 backdrop-blur-md border-b border-line">
        <nav className="max-w-[1100px] mx-auto px-6 h-16 flex items-center justify-between gap-4" aria-label="Case study">
          <Link href="/#nova" className="group inline-flex items-center gap-2 text-sm text-body hover:text-bright transition-colors">
            <span className="group-hover:-translate-x-0.5 transition-transform" aria-hidden>←</span>
            <span>All projects</span>
          </Link>
          <div className="hidden md:flex items-center gap-6">
            {toc.map(([id, label]) => (
              <a key={id} href={`#${id}`} className="text-[13px] text-dim hover:text-bright transition-colors">{label}</a>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <Link href="/" className="hidden sm:inline font-display font-bold text-[0.9rem] tracking-[-0.01em] text-bright">Prima Wijayakusuma</Link>
            <ThemeToggle />
          </div>
        </nav>
      </header>

      <main>
        {/* hero */}
        <section className="relative border-b border-line overflow-hidden">
          <div className="absolute inset-0 grid-bg opacity-40" aria-hidden />
          <div className="absolute -top-40 right-0 w-[520px] h-[520px] rounded-full bg-accent/[0.08] blur-[140px] pointer-events-none" aria-hidden />
          <div className="relative max-w-[1100px] mx-auto px-6 pt-16 pb-16 md:pt-24 md:pb-20">
            <div className="flex flex-wrap items-center gap-3 mb-6">
              <Eyebrow>Research &amp; Innovation Case Study</Eyebrow>
              <span className="text-[11px] font-medium text-dim border-l border-line pl-3">Hardware Developer &amp; Research Contributor · Third author</span>
            </div>
            <h1 className="font-display text-[3rem] md:text-[4.6rem] font-bold leading-[0.95] tracking-[-0.04em] text-bright">NOVA</h1>
            <p className="font-display text-[1.35rem] md:text-[1.8rem] font-semibold leading-[1.2] tracking-[-0.02em] text-bright/90 mt-4">
              Intelligent Multimodal Wearable Sensing
            </p>
            <p className="text-[1rem] md:text-[1.08rem] leading-[1.7] text-body max-w-2xl mt-6">
              A MEDIVUE research and product initiative exploring physiological sensing, human motion and deep learning for remote health and safety monitoring.
            </p>
            <p className="font-mono text-[11px] md:text-xs tracking-wide text-dim mt-6">
              Wearable Sensing · Multimodal Data · Deep Learning · Subject-Independent Evaluation · Digital Health
            </p>

            <blockquote className="neu rounded-2xl mt-12 p-6 md:p-8 max-w-3xl">
              <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-accent mb-3">Central takeaway</div>
              <p className="font-display text-[1.15rem] md:text-[1.35rem] font-semibold leading-[1.4] tracking-[-0.01em] text-bright">
                Effective wearable intelligence depends on the thoughtful selection and integration of sensing technologies, rather than simply increasing the number of sensors or model complexity.
              </p>
            </blockquote>
          </div>
        </section>

        {/* 01 overview */}
        <Section id="overview" num="01" eyebrow="Project overview" title="From a vest-based concept to a flexible sensing architecture"
          intro={<>
            <p>NOVA began as a vest-based wearable concept: a vest module carrying the motion-sensing electronics and a smartwatch module measuring heart rate, SpO₂ and temperature, connected over Bluetooth LE to a smartphone gateway and a monitoring app.</p>
            <p>NOVA is now evolving towards a more flexible architecture that integrates existing sensing technologies with complementary sensors and intelligent data processing, as one of MEDIVUE&rsquo;s two product initiatives alongside ResQ.</p>
          </>}>
          <div className="grid lg:grid-cols-2 gap-6">
            <Figure src="/img/nova-architecture.jpg" ratio="16/9" label="Historical concept"
              alt="Original NOVA wearable concept: smart vest module, smartwatch module, and connection to the mobile app"
              cap="Original vest + smartwatch concept · concept renders, not the current product design" />
            <Figure src="/img/nova-app-screens.jpg" ratio="16/9"
              alt="NOVA mobile app screens: alerts, dashboard with smartwatch and vest status, profile, and fall risk forecast"
              cap="Software & monitoring interface · app design screens" />
          </div>
          <div className="mt-6">
            <Note>The vest and watch images are concept renders of the original wearable direction, not photographs of a built unit and not the current product design.</Note>
          </div>
        </Section>

        {/* 02 research */}
        <Section id="research" num="02" eyebrow="Scientific research" title="The research foundation behind NOVA">
          <div className="neu rounded-2xl overflow-hidden">
            <div className="grid lg:grid-cols-[1.1fr_0.9fr]">
              <div className="p-7 md:p-9">
                <div className="flex flex-wrap gap-2 mb-5">
                  {['Conference paper', 'Third author', 'Accepted and presented'].map(b => (
                    <span key={b} className="text-[10px] font-semibold uppercase tracking-[0.1em] text-accent border border-accent/30 bg-accent/10 rounded px-2 py-1">{b}</span>
                  ))}
                </div>
                <h3 className="font-display text-[1.25rem] md:text-[1.5rem] font-bold leading-snug text-bright">
                  Multimodal Deep Learning Architecture for Fall Detection using Kinematics and Heart Rate Sensors
                </h3>
                <p className="font-mono text-[11.5px] leading-relaxed text-dim mt-4">
                  2026 3rd IEEE International Conference on Broadband Communication, Wireless Sensors and Powering (BCWSP) · Jakarta, 4 November 2026
                </p>

                <ol className="mt-7 space-y-3.5">
                  {authors.map((a, i) => (
                    <li key={a.n} className="flex items-start gap-3.5">
                      <span className="font-mono text-[11px] text-faint tabular-nums mt-0.5 w-4">{i + 1}</span>
                      <div className="min-w-0">
                        <div className={`text-[0.92rem] ${a.me ? 'font-semibold text-bright' : 'text-bright/90'}`}>{a.n}</div>
                        <div className="text-[12px] leading-snug text-dim">{a.a}</div>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
              <div className="border-t lg:border-t-0 lg:border-l border-line p-7 md:p-9 bg-tint flex flex-col gap-6">
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-cyan mb-3">Interdisciplinary collaboration</div>
                  <p className="text-[0.9rem] leading-[1.7] text-body">
                    The author team spans computer science and electronics and electrical engineering, combining deep learning methodology with the sensing and hardware perspective of wearable systems.
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {[['Computer science', 'BIT · 2 authors'], ['Electronics & EE', 'BIT · UMB · 2 authors']].map(([t, d]) => (
                    <div key={t} className="rounded-xl border border-line bg-surface px-4 py-3">
                      <div className="text-[12.5px] font-semibold text-bright">{t}</div>
                      <div className="font-mono text-[10px] text-faint mt-0.5">{d}</div>
                    </div>
                  ))}
                </div>
                <figure className="mt-auto">
                  <div className="relative aspect-[1400/506] rounded-lg overflow-hidden border border-line bg-white">
                    <Image src="/img/nova-paper.jpg" alt="Title and author block of the manuscript" fill sizes="(max-width: 1024px) 100vw, 440px" className="object-contain p-2" />
                  </div>
                  <figcaption className="mt-2 font-mono text-[10px] uppercase tracking-[0.12em] text-faint">Manuscript · title and authors</figcaption>
                </figure>
              </div>
            </div>
          </div>
        </Section>

        {/* 03 motivation */}
        <Section id="motivation" num="03" eyebrow="Research motivation" title="Do more sensors, or bigger models, always help?">
          <div className="grid lg:grid-cols-[1.05fr_0.95fr] gap-10 items-start">
            <div className="space-y-4 text-[0.98rem] leading-[1.75] text-body">
              <p className="font-display text-[1.2rem] md:text-[1.4rem] font-semibold leading-[1.4] text-bright">
                Does adding more sensing modalities or increasing model complexity consistently improve wearable fall detection performance?
              </p>
              <p>
                Wearable fall detection usually relies on inertial sensors, and heart rate has been proposed as a physiological signal that could help separate real falls from high-impact daily activities. Many studies evaluate one sensor set or one model.
              </p>
              <p>
                This study instead examines sensor composition, model architecture, statistical reliability and deployment efficiency together, under one subject-independent evaluation protocol, so the result is guidance for designing wearables rather than a single detector.
              </p>
            </div>
            <ul className="grid gap-3">
              {[
                ['Sensor configuration', '3-, 6- and 9-axis IMU, with and without heart rate'],
                ['Deep learning architecture', 'Ten convolutional, recurrent, hybrid and attention models'],
                ['Subject-independent generalisation', 'No person appears in both training and test folds'],
                ['Statistical reliability', 'Paired tests on fold-level F1, Holm-corrected'],
                ['Deployment efficiency', 'Model storage and CPU inference latency'],
              ].map(([t, d], i) => (
                <li key={t} className="card plain rounded-xl px-5 py-4 flex items-start gap-4">
                  <span className="font-mono text-[11px] text-accent tabular-nums mt-0.5">{String(i + 1).padStart(2, '0')}</span>
                  <div>
                    <div className="font-display text-[0.92rem] font-bold text-bright">{t}</div>
                    <div className="text-[12.5px] leading-relaxed text-dim mt-0.5">{d}</div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </Section>

        {/* 04 methodology */}
        <Section id="methodology" num="04" eyebrow="Research methodology" title="One framework, ten architectures, three datasets">
          <div className="neu rounded-2xl p-6 md:p-8">
            <div className="grid md:grid-cols-[1fr_auto_1.5fr_auto_1fr] gap-4 md:gap-3 items-stretch">
              <div className="rounded-xl border border-line bg-surface p-5">
                <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-faint mb-3">Sensor inputs</div>
                <ul className="space-y-2">
                  {['Accelerometer', 'Gyroscope', 'Magnetometer', 'Heart rate'].map((s, i) => (
                    <li key={s} className="flex items-center gap-2.5 text-[13px] text-bright">
                      <span className="h-1.5 w-1.5 rounded-full flex-shrink-0" style={{ background: i === 3 ? 'var(--chart-b)' : 'var(--chart-a)' }} />{s}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex items-center justify-center text-faint" aria-hidden><span className="md:hidden">↓</span><span className="hidden md:inline">→</span></div>
              <div className="rounded-xl border border-line bg-surface p-5">
                <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-faint mb-3">Processing</div>
                <ol className="space-y-2">
                  {[
                    'Sliding windows · 128 samples, 50% overlap',
                    'Signal normalisation',
                    'Deep learning feature extraction (IMU)',
                    'Heart rate feature representation',
                    'Multimodal feature concatenation',
                    'Binary classification',
                  ].map((s, i) => (
                    <li key={s} className="flex items-start gap-2.5 text-[13px] text-bright">
                      <span className="font-mono text-[10px] text-accent tabular-nums mt-[3px]">{i + 1}</span>{s}
                    </li>
                  ))}
                </ol>
              </div>
              <div className="flex items-center justify-center text-faint" aria-hidden><span className="md:hidden">↓</span><span className="hidden md:inline">→</span></div>
              <div className="rounded-xl border border-accent/30 bg-accent/[0.06] p-5 flex flex-col justify-center">
                <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-accent mb-3">Research output</div>
                <div className="font-display text-[1.1rem] font-bold text-bright leading-snug">Fall vs Non-Fall</div>
                <div className="text-[12.5px] text-dim mt-1">Activities of daily living</div>
              </div>
            </div>

            <div className="mt-8 grid lg:grid-cols-2 gap-8">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-faint mb-3">Ten architectures evaluated</div>
                <div className="flex flex-wrap gap-2">
                  {ARCHITECTURES.map(a => (
                    <span key={a} className="neu-inset rounded-full px-3 py-1.5 text-[12px] text-bright">{a}</span>
                  ))}
                </div>
              </div>
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-faint mb-3">Evaluation</div>
                <ul className="space-y-1.5">
                  {[
                    'Three public datasets: BITS-2, HIFD and UMAFall',
                    'Subject-wise five-fold cross-validation',
                    'Paired statistical tests with Holm correction',
                    'Accuracy, sensitivity, specificity, F1-score, ROC-AUC, PR-AUC',
                    'Model size and CPU inference latency',
                  ].map(s => (
                    <li key={s} className="flex items-start gap-2.5 text-[13px] text-body">
                      <span className="mt-[7px] h-1 w-1 rounded-full bg-accent flex-shrink-0" />{s}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <details className="group mt-6 neu rounded-2xl">
            <summary className="cursor-pointer select-none list-none flex items-center justify-between gap-4 p-6 md:px-8">
              <span className="font-display text-[1rem] font-bold text-bright">Detailed methodology</span>
              <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-dim group-open:hidden">Expand</span>
              <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-dim hidden group-open:inline">Collapse</span>
            </summary>
            <div className="px-6 md:px-8 pb-8 grid lg:grid-cols-[1fr_0.9fr] gap-10">
              <div className="space-y-6 text-[13.5px] leading-[1.75] text-body">
                <div>
                  <h3 className="font-display text-[0.95rem] font-bold text-bright mb-2">Datasets</h3>
                  <div className="overflow-x-auto rounded-xl border border-line">
                    <table className="w-full text-left text-[12.5px]">
                      <thead className="bg-tint-2">
                        <tr>{['Dataset', 'Modalities', 'Freq. (Hz)', 'Subjects', 'Activities'].map(h => <th key={h} scope="col" className="px-3 py-2 font-semibold text-bright whitespace-nowrap">{h}</th>)}</tr>
                      </thead>
                      <tbody>
                        {[['BITS-2', 'IMU + HR', '20 / 1', '41', '16 ADL, 8 fall'], ['HIFD', 'Acc + Gyro + HR', '50', '21', '9 ADL, 6 fall, 4 near-fall'], ['UMAFall', 'IMU', '20 / 200', '17', '8 ADL, 3 fall']].map(r => (
                          <tr key={r[0]} className="border-t border-line">{r.map((c, j) => <td key={j} className={`px-3 py-2 whitespace-nowrap ${j === 0 ? 'text-bright' : ''}`}>{c}</td>)}</tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className="mt-2 text-[12px] text-dim">HIFD has no magnetometer and UMAFall has no heart rate. HIFD near-fall samples were excluded, because the task is binary: falls versus non-fall daily activities.</p>
                </div>
                <div>
                  <h3 className="font-display text-[0.95rem] font-bold text-bright mb-2">Preprocessing and fusion</h3>
                  <p>Signals are segmented into windows of 128 samples with 50% overlap. Because heart rate changes more slowly than motion, the heart rate values in each window are averaged. IMU channels are Z-score normalised; heart rate is normalised separately to preserve its physiological characteristics.</p>
                  <p className="mt-3">Each architecture extracts IMU features; heart rate passes through a dense layer of 16 ReLU units. The two are concatenated and classified by a dense layer of 96 units, dropout of 0.4 and a sigmoid output.</p>
                </div>
                <div>
                  <h3 className="font-display text-[0.95rem] font-bold text-bright mb-2">Evaluation protocol</h3>
                  <p>Subject-wise five-fold cross-validation (GroupKFold) keeps every person&apos;s data in a single fold. Within each fold, 10% of the training samples are held out for validation and early stopping, and feature scaling is fitted on the training portion only. Fold-level F1-scores are compared with paired t-tests (α = 0.05) and Holm correction for multiple comparisons.</p>
                </div>
                <div>
                  <h3 className="font-display text-[0.95rem] font-bold text-bright mb-2">Experimental setup</h3>
                  <p>Models were trained on GPU (2 × RTX 4090) with TensorFlow 2.21.0. Inference latency was measured on an Intel Xeon Gold 6148 CPU with batch size 1, covering the model forward pass only (no preprocessing), with 10 warm-up runs followed by 100 measured runs.</p>
                </div>
              </div>
              <Figure src="/img/nova-fig1-framework.jpg" ratio="1300/1484"
                alt="Fig. 1 of the manuscript: feature preprocessing of IMU and heart rate, deep learning feature extraction, concatenation, dense, dropout and sigmoid output for fall versus ADL"
                cap="Fig. 1 · Proposed model architecture (from the manuscript)" />
            </div>
          </details>
        </Section>

        {/* 05 highlights */}
        <section id="findings" className="py-16 md:py-20 border-b border-line scroll-mt-16">
          <div className="max-w-[1100px] mx-auto px-6">
            <div className="flex items-center gap-3 mb-4">
              <span className="font-mono text-[11px] text-faint tabular-nums">05</span>
              <Eyebrow>Research highlights</Eyebrow>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-8">
              {[
                ['10', 'Deep learning architectures'],
                ['3', 'Public datasets'],
                ['5-fold', 'Subject-independent cross-validation'],
                ['97.77%', 'Highest reported mean benchmark accuracy'],
              ].map(([v, l]) => (
                <div key={l} className="card plain rounded-2xl p-6 md:p-7">
                  <div className="font-display text-[2.2rem] md:text-[2.8rem] font-bold leading-none tracking-[-0.03em] text-bright tabular-nums">{v}</div>
                  <div className="text-[12.5px] leading-snug text-dim mt-3">{l}</div>
                </div>
              ))}
            </div>
            <div className="mt-5">
              <Note>97.77% is the mean accuracy on the UMAFall dataset with 6-axis sensing, reached by both CNN-LSTM and CNN-BiLSTM. It is a benchmark result on a public dataset, not the accuracy of a physical NOVA device.</Note>
            </div>
          </div>
        </section>

        {/* 06 sensors */}
        <Section id="sensors" num="06" eyebrow="Key finding · Sensor configuration" title="More Sensors Do Not Always Mean Better Performance"
          intro={<p>
            With CNN-BiLSTM on UMAFall, the six-axis accelerometer and gyroscope configuration achieved better mean performance than both the three-axis and nine-axis configurations. Adding magnetometer data did not improve the reported mean performance, and the six-axis configuration also varied less from fold to fold.
          </p>}>
          <SensorChart />
          <div className="mt-5">
            <Note>None of the CNN-BiLSTM sensor comparisons reached statistical significance after Holm correction, so these are differences in mean performance, not established effects.</Note>
          </div>
        </Section>

        {/* 07 heart rate */}
        <Section id="heart-rate" num="07" eyebrow="Key finding · Heart rate integration" title="Physiological Sensing as Complementary Information"
          intro={<p>
            Heart rate can add physiological context that motion alone does not capture, but its contribution varied across datasets and sensing configurations. On BITS-2 it gave small changes in either direction; on HIFD the mean F1-score was lower with heart rate and fold-to-fold variation grew substantially.
          </p>}>
          <HeartRateChart />
          <div className="mt-5 space-y-2.5">
            <Note>No CNN-BiLSTM heart rate comparison reached statistical significance after Holm correction. The results do not show that multimodal fusion consistently outperforms IMU-only sensing.</Note>
            <Note>UMAFall has no heart rate data, and the study did not evaluate a heart-rate-only model.</Note>
          </div>
        </Section>

        {/* 08 deployment */}
        <Section id="deployment" num="08" eyebrow="Key finding · Deployment efficiency" title="From Predictive Performance to Wearable Deployment"
          intro={<>
            <p>A wearable model has to fit the hardware it runs on, so the study also measured model storage and inference latency. CNN required less than 1 MB of model storage and achieved the lowest measured CPU inference latency on the representative BITS-2 configuration, while remaining competitive in accuracy.</p>
            <p>Larger models did not consistently perform better: CNN-BiLSTM needed roughly twice the storage and gave a clear F1-score gain only on UMAFall.</p>
          </>}>
          <div className="grid lg:grid-cols-[0.8fr_1.2fr] gap-6 items-start">
            <div className="grid gap-4">
              {[
                ['< 1 MB', 'CNN model storage'],
                ['≈ 1.9 MB', 'CNN-BiLSTM model storage'],
                ['137.1 ms', 'Lowest measured CPU latency per window (CNN)'],
              ].map(([v, l]) => (
                <div key={l} className="card plain rounded-2xl p-6">
                  <div className="font-display text-[1.9rem] font-bold leading-none tracking-[-0.03em] text-bright tabular-nums">{v}</div>
                  <div className="text-[12.5px] text-dim mt-2.5">{l}</div>
                </div>
              ))}
            </div>
            <LatencyChart />
          </div>
          <div className="mt-6 space-y-2.5">
            <Note>Latency was measured on a server CPU for the model forward pass only. It is not a measured end-to-end inference latency on NOVA&apos;s embedded hardware.</Note>
          </div>
          <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              ['Sensor selection', 'Choose the modalities that add information, not the most modalities.'],
              ['Computational efficiency', 'Compact models leave room in the power and memory budget of a wearable.'],
              ['Hardware design', 'Next: evaluate the models on embedded wearable hardware, with model compression.'],
              ['Product development', 'Explore heart rate variability, SpO₂ and body temperature as complementary signals.'],
            ].map(([t, d]) => (
              <div key={t} className="rounded-xl border border-line bg-tint p-5">
                <div className="font-display text-[0.9rem] font-bold text-bright mb-1.5">{t}</div>
                <p className="text-[12.5px] leading-relaxed text-dim">{d}</p>
              </div>
            ))}
          </div>
        </Section>

        {/* 09 product architecture */}
        <Section id="architecture" num="09" eyebrow="NOVA product architecture" title="Intended Product Architecture"
          intro={<p>A conceptual architecture for the intended NOVA product, informed by the research findings. It is separate from the experimental setup of the study.</p>}>
          <div className="neu rounded-2xl p-6 md:p-10">
            <div className="flex items-center gap-2 mb-8">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-void bg-bright rounded px-2 py-1">Intended Product Architecture</span>
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-faint">Concept · not validated</span>
            </div>
            <ol className="max-w-xl mx-auto flex flex-col items-stretch">
              {[
                { t: 'Heart rate + IMU + potential complementary sensors', s: 'Sensing layer' },
                { t: 'Multimodal sensor fusion and embedded intelligence', s: 'Processing layer' },
                { t: 'Remote healthcare monitoring', s: 'Monitoring layer' },
              ].map((n, i) => (
                <li key={n.t} className="flex flex-col items-center">
                  <div className="w-full rounded-xl border border-line bg-surface px-5 py-4 text-center">
                    <div className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-faint mb-1">{n.s}</div>
                    <div className="font-display text-[0.98rem] font-bold text-bright">{n.t}</div>
                  </div>
                  <span className="h-7 w-px bg-line-strong my-1" aria-hidden />
                  {i === 2 && <span className="sr-only">leads to</span>}
                </li>
              ))}
              <li className="grid grid-cols-3 gap-2.5">
                {['Normal', 'At Risk', 'Fall Alert'].map(s => (
                  <div key={s} className="rounded-xl border border-line bg-tint px-3 py-3.5 text-center">
                    <div className="font-display text-[0.9rem] font-bold text-bright">{s}</div>
                  </div>
                ))}
              </li>
            </ol>
          </div>
          <div className="mt-5 space-y-2.5">
            <Note>Normal, At Risk and Fall Alert are operational states in NOVA&apos;s product vision. They are not the classification labels used in the BCWSP study, which classified fall versus non-fall activities.</Note>
            <Note>Prospective fall-risk prediction and clinical monitoring performance have not been validated.</Note>
          </div>
        </Section>

        {/* 10 traction */}
        <Section id="traction" num="10" eyebrow="Research & innovation traction" title="Scientific and engineering traction, carried into MEDIVUE"
          intro={<p>NOVA is a research and product initiative within MEDIVUE, the pre-seed healthcare technology startup I co-founded and where I lead hardware and product development. This page covers its scientific and engineering traction so far.</p>}>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { src: '/img/nova-architecture.jpg', r: '16/9', t: 'Original wearable research concept', d: 'Vest and smartwatch concept with BLE gateway', cover: false },
              { src: '/img/nova-app-screens.jpg', r: '16/9', t: 'Software and monitoring interface', d: 'Alerts, dashboard, profile and forecast screens', cover: false },
              { src: '/img/nova-paper.jpg', r: '16/9', t: 'Scientific manuscript', d: 'BCWSP 2026 · accepted and presented', cover: false },
              { src: '/img/rec-venture-builders.jpg', r: '16/9', t: 'Most Potential Award', d: 'Venture Builders 2026 · Startup Alliance China', cover: true },
            ].map(c => (
              <figure key={c.t} className="card plain rounded-2xl overflow-hidden">
                <div className="relative bg-white" style={{ aspectRatio: c.r }}>
                  <Image src={c.src} alt={c.t} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 270px"
                    className={c.cover ? 'object-cover object-[50%_45%]' : 'object-contain p-2'} />
                </div>
                <figcaption className="p-5">
                  <div className="font-display text-[0.92rem] font-bold text-bright">{c.t}</div>
                  <div className="text-[12px] leading-snug text-dim mt-1">{c.d}</div>
                </figcaption>
              </figure>
            ))}
          </div>
        </Section>

        {/* closing */}
        <section className="py-16 md:py-20">
          <div className="max-w-[1100px] mx-auto px-6 flex flex-col md:flex-row md:items-end md:justify-between gap-8">
            <p className="font-display text-[1.25rem] md:text-[1.6rem] font-semibold leading-[1.35] tracking-[-0.015em] text-bright max-w-2xl">
              Effective wearable intelligence depends on the thoughtful selection and integration of sensing technologies.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/#nova" className="inline-flex items-center gap-2 bg-bright text-void font-semibold text-sm px-5 py-3 rounded-full hover:opacity-90 transition-opacity">
                ← Back to projects
              </Link>
              <Link href="/#research" className="inline-flex items-center gap-2 border border-line-strong text-bright font-semibold text-sm px-5 py-3 rounded-full hover:bg-tint-2 transition-colors">
                All publications
              </Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
