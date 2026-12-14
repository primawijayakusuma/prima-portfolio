'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import Image from 'next/image';

// ─── HOOK ─────────────────────────────────────────────────────────────────────

function useReveal(threshold = 0.1) {
  const ref = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setVisible(true); obs.disconnect(); } },
      { threshold }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);
  return { ref, visible };
}

// ─── PRIMITIVES ───────────────────────────────────────────────────────────────

function Reveal({ children, delay = 0, className = '' }: { children: React.ReactNode; delay?: number; className?: string }) {
  const { ref, visible } = useReveal();
  return (
    <div ref={ref as React.RefObject<HTMLDivElement>}
      className={`reveal ${visible ? 'visible' : ''} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-[10px] font-semibold tracking-[0.18em] uppercase text-accent">
      {children}
    </span>
  );
}

function SectionHeader({
  num, eyebrow, title, sub, align = 'left',
}: {
  num: string; eyebrow: string; title: React.ReactNode; sub?: React.ReactNode; align?: 'left' | 'center';
}) {
  return (
    <Reveal className={`mb-14 ${align === 'center' ? 'text-center mx-auto max-w-2xl' : 'max-w-3xl'}`}>
      <div className={`flex items-center gap-3 mb-5 ${align === 'center' ? 'justify-center' : ''}`}>
        <span className="font-mono text-[11px] text-faint tabular-nums">{num}</span>
        <span className="h-px w-6 bg-line-strong" />
        <Eyebrow>{eyebrow}</Eyebrow>
      </div>
      <h2 className="font-display text-[2rem] md:text-[2.7rem] font-bold leading-[1.08] tracking-[-0.02em] text-bright">
        {title}
      </h2>
      {sub && <p className="mt-5 text-[1.02rem] leading-relaxed text-body max-w-2xl">{sub}</p>}
    </Reveal>
  );
}

function Tag({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-[11px] font-medium text-body border border-line rounded-full px-2.5 py-1 whitespace-nowrap">
      {children}
    </span>
  );
}

const ArrowUpRight = ({ cls = 'w-3.5 h-3.5' }: { cls?: string }) => (
  <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden>
    <path strokeLinecap="round" strokeLinejoin="round" d="M7 17L17 7M17 7H9m8 0v8" />
  </svg>
);

// ─── THEME TOGGLE ─────────────────────────────────────────────────────────────

// The <html data-theme> attribute (set before paint in layout.tsx) is the source of truth.
function subscribeTheme(cb: () => void) {
  const obs = new MutationObserver(cb);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => obs.disconnect();
}

function ThemeToggle() {
  const theme = useSyncExternalStore<'light' | 'dark' | null>(
    subscribeTheme,
    () => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'),
    () => null,
  );

  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    const root = document.documentElement;
    root.classList.add('theme-fade');
    root.dataset.theme = next;
    window.setTimeout(() => root.classList.remove('theme-fade'), 400);
    try { localStorage.setItem('theme', next); } catch { /* storage unavailable */ }
  };

  const dark = theme === 'dark';
  return (
    <button type="button" onClick={toggle}
      aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={dark ? 'Light theme' : 'Dark theme'}
      className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-line text-bright hover:bg-tint-2 transition-colors">
      {theme === null ? <span className="w-4 h-4" /> : dark ? (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} aria-hidden>
          <circle cx="12" cy="12" r="4" />
          <path strokeLinecap="round" d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" />
        </svg>
      ) : (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} aria-hidden>
          <path strokeLinecap="round" strokeLinejoin="round" d="M20.5 14.2A8.5 8.5 0 019.8 3.5 8.5 8.5 0 1020.5 14.2z" />
        </svg>
      )}
    </button>
  );
}

// ─── COUNT-UP ─────────────────────────────────────────────────────────────────

function CountUp({ to }: { to: number }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    const start = reduce ? -Infinity : performance.now() + 500;
    const tick = (t: number) => {
      const k = Math.min(Math.max((t - start) / 1100, 0), 1);
      setN(Math.round(to * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to]);
  return <>{n}</>;
}

// ─── NAV ──────────────────────────────────────────────────────────────────────

function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const fn = () => {
      setScrolled(window.scrollY > 40);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      barRef.current?.style.setProperty('--p', String(max > 0 ? Math.min(window.scrollY / max, 1) : 0));
    };
    fn();
    window.addEventListener('scroll', fn, { passive: true });
    window.addEventListener('resize', fn);
    return () => { window.removeEventListener('scroll', fn); window.removeEventListener('resize', fn); };
  }, []);

  const links = [
    { label: 'About', href: '#about' },
    { label: 'Experience', href: '#experience' },
    { label: 'Projects', href: '#work' },
    { label: 'Research', href: '#research' },
    { label: 'Recognition', href: '#recognition' },
  ];

  return (
    <header className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
      scrolled ? 'bg-void/85 backdrop-blur-md border-b border-line' : 'border-b border-transparent'
    }`}>
      <nav className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between" aria-label="Main">
        <a href="#top" className="font-display font-bold text-[0.95rem] tracking-[-0.01em] text-bright">
          Prima Wijayakusuma
        </a>

        <div className="hidden lg:flex items-center gap-8">
          {links.map(l => (
            <a key={l.label} href={l.href} className="text-sm text-body hover:text-bright transition-colors">
              {l.label}
            </a>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <ThemeToggle />
          <a href="#booking"
            className="hidden sm:inline-flex items-center gap-1.5 bg-bright text-void text-sm font-semibold px-4 py-2 rounded-full hover:opacity-90 transition-colors">
            Book a call
          </a>
          <button onClick={() => setOpen(!open)} className="lg:hidden p-2 -mr-2 text-bright"
            aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open}>
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              {open
                ? <path strokeLinecap="round" d="M6 18L18 6M6 6l12 12" />
                : <path strokeLinecap="round" d="M3.75 7h16.5M3.75 12h16.5m-16.5 5h16.5" />}
            </svg>
          </button>
        </div>
      </nav>

      <div ref={barRef} className="absolute bottom-0 inset-x-0 h-[2px] pointer-events-none" aria-hidden>
        <div className="scroll-progress h-full w-full" />
      </div>

      {open && (
        <div className="lg:hidden bg-panel border-t border-line px-6 py-5 flex flex-col gap-4">
          {links.map(l => (
            <a key={l.label} href={l.href} onClick={() => setOpen(false)} className="text-sm text-body">{l.label}</a>
          ))}
          <a href="#booking" onClick={() => setOpen(false)}
            className="bg-bright text-void text-sm font-semibold text-center py-3 rounded-full mt-1">Book a call</a>
        </div>
      )}
    </header>
  );
}

// ─── 01 HERO ──────────────────────────────────────────────────────────────────

function Hero() {
  const [shown, setShown] = useState(false);
  useEffect(() => { const t = setTimeout(() => setShown(true), 60); return () => clearTimeout(t); }, []);

  // Pointer-driven effects write CSS variables directly, so moving the mouse never re-renders React.
  const heroRef = useRef<HTMLElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  const onMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return;
    const hero = heroRef.current;
    if (!hero) return;
    const r = hero.getBoundingClientRect();
    hero.style.setProperty('--mx', `${e.clientX - r.left}px`);
    hero.style.setProperty('--my', `${e.clientY - r.top}px`);
    hero.style.setProperty('--glow-o', '1');
    const t = tiltRef.current;
    if (t) {
      const b = t.getBoundingClientRect();
      const dx = (e.clientX - (b.left + b.width / 2)) / (window.innerWidth / 2);
      const dy = (e.clientY - (b.top + b.height / 2)) / (window.innerHeight / 2);
      t.style.setProperty('--ry', `${Math.max(-1, Math.min(1, dx)) * 7}deg`);
      t.style.setProperty('--rx', `${Math.max(-1, Math.min(1, dy)) * -6}deg`);
    }
  };
  const onLeave = () => {
    heroRef.current?.style.setProperty('--glow-o', '0');
    tiltRef.current?.style.setProperty('--rx', '0deg');
    tiltRef.current?.style.setProperty('--ry', '0deg');
  };
  const step = (d: number) => ({
    className: `transition-all duration-700 ${shown ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5'}`,
    style: { transitionDelay: `${d}ms` },
  });

  return (
    <section id="top" ref={heroRef} onPointerMove={onMove} onPointerLeave={onLeave}
      className="relative overflow-hidden border-b border-line">
      <div className="absolute inset-0 grid-bg opacity-60" aria-hidden />
      <div className="absolute inset-0 grid-glow pointer-events-none" aria-hidden />
      <div className="absolute inset-0 pointer-events-none" aria-hidden>
        <div className="blob-a absolute -top-40 -left-32 w-[620px] h-[620px] rounded-full bg-accent/10 blur-[150px]" />
        <div className="blob-b absolute bottom-[-30%] right-[-10%] w-[520px] h-[520px] rounded-full bg-cyan/[0.07] blur-[130px]" />
      </div>

      <div className="relative max-w-[1200px] mx-auto px-6 pt-32 pb-20 md:pt-40 md:pb-28 grid lg:grid-cols-[1.35fr_0.65fr] gap-14 lg:gap-16 items-center">
        <div>
          <div {...step(0)}>
            <div className="flex items-center gap-3 mb-7">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full rounded-full bg-cyan opacity-70 animate-ping" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-cyan" />
              </span>
              <Eyebrow>Jakarta, ID · Beijing, CN</Eyebrow>
            </div>
          </div>

          <h1 {...step(80)} className={`${step(80).className} font-display text-[clamp(2.4rem,5.6vw,4.1rem)] font-bold leading-[1.02] tracking-[-0.03em] text-bright mb-5`}>
            Prima <span className="grad-shimmer">Wijayakusuma</span>
          </h1>

          <p {...step(160)} className={`${step(160).className} font-display text-[0.95rem] md:text-base font-medium tracking-[0.04em] text-accent mb-8`}>
            Product Engineer · Human-Centric Product Developer · Technology Builder
          </p>

          <p {...step(240)} className={`${step(240).className} text-[1.1rem] md:text-[1.28rem] leading-[1.5] text-bright/90 max-w-[42rem] mb-6`}>
            Turning scientific and engineering ideas into technologies that can be built, tested, validated, and developed toward real-world products.
          </p>

          <p {...step(320)} className={`${step(320).className} text-[0.96rem] leading-relaxed text-dim max-w-[38rem] mb-8`}>
            Building human-centered, intelligent, and sustainable technologies designed for meaningful real-world impact.
          </p>

          <div {...step(380)} className={`${step(380).className} flex flex-wrap items-center gap-x-2.5 gap-y-2 mb-10`}>
            {['AIoT', 'Smart Electronics', 'Intelligent Sensing', 'Deep Tech'].map((t, i) => (
              <span key={t} className="flex items-center gap-2.5">
                {i > 0 && <span className="text-faint text-xs">·</span>}
                <span className="font-mono text-[11px] tracking-wide text-body">{t}</span>
              </span>
            ))}
          </div>

          <div {...step(440)} className={`${step(440).className} flex flex-wrap gap-3`}>
            <a href="#terragrow"
              className="group inline-flex items-center gap-2 bg-bright text-void font-semibold text-sm px-6 py-3.5 rounded-full hover:opacity-90 transition-colors">
              Explore My Work
              <span className="group-hover:translate-x-0.5 transition-transform"><ArrowUpRight /></span>
            </a>
            <a href="#research"
              className="inline-flex items-center gap-2 border border-line-strong text-bright font-medium text-sm px-6 py-3.5 rounded-full hover:bg-tint-2 transition-colors">
              Research &amp; Publications
            </a>
            <a href="https://www.linkedin.com/in/primawijayakusuma/" target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-body font-medium text-sm px-4 py-3.5 hover:text-bright transition-colors">
              LinkedIn <ArrowUpRight cls="w-3 h-3" />
            </a>
          </div>
        </div>

        <div {...step(300)} className={`${step(300).className} flex lg:justify-end`}>
          <figure className="portrait-wrap relative w-full max-w-[300px]">
            <div ref={tiltRef} className="portrait-tilt float-slow relative">
              <div className="portrait-halo absolute -inset-3 rounded-[28px]" aria-hidden />
              <div className="relative aspect-[3/4] rounded-2xl overflow-hidden bg-panel-2 border border-line-strong">
                <Image src="/img/hero-portrait.jpg" alt="Portrait of Prima Wijayakusuma"
                  fill sizes="(max-width: 1024px) 60vw, 300px" className="object-cover" priority />
              </div>
            </div>
          </figure>
        </div>
      </div>

      {/* Secondary evidence strip — subordinate to the positioning above */}
      <div className="relative border-t border-line">
        <div className="max-w-[1200px] mx-auto px-6 py-6 flex flex-wrap gap-x-10 gap-y-4">
          {[
            ['Peer-reviewed publications', 7],
            ['International gold medals', 2],
            ['Registered intellectual property', 2],
          ].map(([label, n]) => (
            <div key={label} className="flex items-baseline gap-2.5">
              <span className="font-display text-sm font-bold text-bright tabular-nums"><CountUp to={n as number} /></span>
              <span className="text-[11px] uppercase tracking-[0.12em] text-faint">{label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── 02 ABOUT ─────────────────────────────────────────────────────────────────

function About() {
  return (
    <section id="about" className="py-24 border-b border-line">
      <div className="max-w-[1200px] mx-auto px-6">
        <SectionHeader num="02" eyebrow="About" title="Engineering ideas into real-world technology." />

        <div className="grid lg:grid-cols-[1.15fr_0.85fr] gap-12 lg:gap-16 items-start">
          <Reveal>
            <div className="space-y-6 max-w-2xl">
              <p className="text-[1.06rem] leading-[1.65] text-bright/85">
                I am an engineer and technology builder working at the intersection of human-centric product development, emerging technologies, and sustainable innovation.
              </p>
              <p className="text-[0.95rem] leading-[1.75] text-body">
                I work with scientific and technical ideas from early exploration through engineering design, prototyping, validation, and product development — particularly across AIoT, smart electronics, intelligent sensing, wireless systems, and deep tech. I am especially drawn to structured hardware development: taking a concept through EVT, DVT, and PVT toward a market-ready product. On the simulation side, I do computational electromagnetic design with Ansys HFSS, CST, and COMSOL.
              </p>
              <p className="text-[0.95rem] leading-[1.75] text-body">
                My focus is on building{' '}
                <strong className="font-semibold text-bright">human-centered, intelligent, and sustainable technologies designed for meaningful real-world impact.</strong>
              </p>
              <p className="text-[0.95rem] leading-[1.75] text-body">
                I am open to working alongside founders, research teams, and technology companies as a{' '}
                <strong className="font-semibold text-bright">consultant, technology advisor, CIO, product manager, or technical collaborator</strong>, helping transform promising ideas into technologies that can be built, validated, and taken closer to market.
              </p>
            </div>

            <div className="rule mt-10 mb-7" />
            <p className="font-display text-[1.15rem] md:text-[1.35rem] font-bold leading-snug tracking-[-0.02em] text-bright">
              From idea to engineering. <span className="grad">From engineering to impact.</span>
            </p>
          </Reveal>

          <Reveal delay={120}>
            <figure>
              <div className="relative aspect-[3/2] rounded-xl overflow-hidden border border-line bg-panel-2">
                <Image src="/img/about-research.jpg" alt="Prima demonstrating the TerraGrow prototype to a visitor at the ITEX international exhibition"
                  fill sizes="(max-width: 1024px) 100vw, 420px" className="object-cover" />
              </div>
              <figcaption className="mt-3 font-mono text-[11px] text-faint">
                Demonstrating the TerraGrow prototype at the ITEX international exhibition
              </figcaption>
            </figure>
            <figure className="mt-8">
              <div className="relative aspect-[3/2] rounded-xl overflow-hidden border border-line bg-panel-2">
                <Image src="/img/edu-bit.jpg" alt="Prima at the BIT Innovation Valley, Beijing Institute of Technology"
                  fill sizes="(max-width: 1024px) 100vw, 420px" className="object-cover object-[50%_58%]" />
              </div>
              <figcaption className="mt-3 font-mono text-[11px] text-faint">
                At BIT Innovation Valley, Beijing Institute of Technology
              </figcaption>
            </figure>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

// ─── 03 EXPERIENCE ────────────────────────────────────────────────────────────

function Experience() {
  const roles: { title: string; org: string; period: string; place: string; body: string[]; tags: string[]; img: string; imgAlt: string; contain?: boolean; link?: { label: string; href: string } }[] = [
    {
      title: 'Assistant Network Manager',
      org: 'UN Sustainable Development Solutions Network Indonesia',
      period: 'Mar 2026 — Present',
      place: 'Indonesia / Remote',
      body: [
        'I support network coordination, member engagement, strategic communications, and sustainability-driven collaboration across SDSN Indonesia. The role involves connecting universities, research institutions, and other stakeholders to strengthen initiatives supporting the Sustainable Development Goals in Indonesia.',
        'I also contribute to partnership development, institutional engagement, review processes, and the implementation of collaborative programs across the network.',
      ],
      tags: ['Sustainability', 'Network Development', 'Partnerships', 'Innovation', 'SDGs'],
      img: '/img/role-sdsn.jpg',
      imgAlt: 'Prima at an SDGs centre',
    },
    {
      title: 'Founder',
      org: 'SEHATIN',
      period: 'Oct 2020 — Present',
      place: '',
      body: [
        'SEHATIN — Science and Engineering for Health Innovation Network — is a science, engineering, and technology platform focused on healthcare innovation, biomedical systems, medical engineering, and artificial intelligence.',
        'Originally developed as a knowledge-sharing platform, SEHATIN is evolving toward an innovation ecosystem connecting research, engineering, and entrepreneurship. Its mission is to help translate scientific knowledge and engineering ideas into healthcare technologies with practical real-world applications.',
        'NOVA emerged as its first flagship venture, extending this mission from knowledge dissemination toward technology and venture development.',
      ],
      tags: ['Healthcare Innovation', 'Science Communication', 'Biomedical Engineering', 'Innovation Ecosystem'],
      img: '/img/sehatin-logo-v2.png',
      imgAlt: 'SEHATIN logo',
      contain: true,
      link: { label: 'SEHATIN on LinkedIn', href: 'https://www.linkedin.com/company/89914409' },
    },
  ];

  return (
    <section id="experience" className="py-24 bg-panel border-b border-line">
      <div className="max-w-[1200px] mx-auto px-6">
        <SectionHeader
          num="05"
          eyebrow="Experience"
          title="Beyond the Lab"
          sub="Engineering, innovation, entrepreneurship, and collaboration."
        />

        <div className="space-y-5">
          {roles.map((r, i) => (
            <Reveal key={r.title} delay={i * 90}>
              <article className="card card-lift rounded-2xl p-7 md:p-9 grid lg:grid-cols-[auto_1fr_auto] gap-7 lg:gap-10">
                <div className={`relative w-full lg:w-[132px] h-[132px] rounded-xl overflow-hidden border border-line flex-shrink-0 ${r.contain ? 'bg-tint-2' : 'bg-panel-2'}`}>
                  <Image src={r.img} alt={r.imgAlt} fill sizes="132px"
                    className={r.contain ? 'object-contain p-5' : 'object-cover'} />
                </div>

                <div className="min-w-0">
                  <h3 className="font-display text-xl font-bold text-bright tracking-[-0.01em]">{r.title}</h3>
                  <p className="text-[0.9rem] text-accent mt-1 mb-4">{r.org}</p>
                  <div className="space-y-3 mb-5">
                    {r.body.map(b => (
                      <p key={b.slice(0, 24)} className="text-[0.9rem] leading-[1.7] text-body">{b}</p>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {r.tags.map(t => <Tag key={t}>{t}</Tag>)}
                  </div>
                  {r.link && (
                    <a href={r.link.href} target="_blank" rel="noopener noreferrer"
                      className="group inline-flex items-center gap-2 mt-5 text-sm font-semibold text-bright hover:text-accent transition-colors">
                      {r.link.label}
                      <span className="group-hover:translate-x-0.5 transition-transform"><ArrowUpRight /></span>
                    </a>
                  )}
                </div>

                <div className="lg:text-right lg:min-w-[140px]">
                  <div className="font-mono text-[11px] text-bright/70 whitespace-nowrap">{r.period}</div>
                  {r.place && <div className="font-mono text-[11px] text-faint mt-1 whitespace-nowrap">{r.place}</div>}
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── 02 SELECTED RESEARCH & INNOVATION PROJECTS ───────────────────────────────

type Product = {
  name: string;
  role?: string;
  kind: string;
  tagline: string;
  body: string[];
  bullets?: string[];
  tags?: string[];
  figures?: { src: string; alt: string; cap: string; contain?: boolean }[];
  stackFigures?: boolean;
  meta?: string[];
  note?: string;
  investment?: string;
  link?: { label: string; href: string };
  recognition?: string;
};

function Work() {
  const journey = [
    ['Problem', 'Water efficiency and accessible precision agriculture'],
    ['Engineering', 'Multi-sensor IoT hardware + ESP32'],
    ['Intelligence', 'Sugeno fuzzy inference for irrigation decisions'],
    ['Prototype', 'Integrated modular physical device'],
    ['Validation', 'Bench and greenhouse testing'],
    ['Research', 'Peer-reviewed publication'],
    ['Recognition', 'International invention awards'],
  ];

  const highlights = [
    ['Multi-Sensor Sensing', 'Real-time soil moisture, pH, temperature, and humidity monitoring.'],
    ['Local Intelligence', 'Sugeno fuzzy control executes irrigation decisions locally on the ESP32.'],
    ['Connected Monitoring', 'IoT connectivity enables remote supervision while local control stays autonomous.'],
    ['Reproducible Hardware', 'Modular hardware, printable enclosure, and documented open design resources.'],
  ];

  const rest: Product[] = [
    {
      name: 'MEDIVUE', role: 'Co-Founder & CTO', kind: 'Healthcare technology · Human-centric innovation',
      tagline: 'Built for the moments between first contact and definitive care.',
      body: [
        'MEDIVUE is an early-stage, human-centric healthcare technology venture founded by three co-founders across business, hardware, and software. Its flagship product, ResQ, is a compact, connected multimodal first-assessment device for trained emergency responders, designed so that critical physiological context travels with the patient from the scene to the hospital.',
        'As Co-Founder & CTO, I lead the hardware and system architecture. ResQ V1.1 is a functional prototype built from off-the-shelf modules, with six sensing modalities, an ESP32 controller, and Bluetooth LE streaming to the MEDIVUE app. Bench tests have shown clean ECG beats with wet-gel electrodes, PPG waveforms, and a full 60-second session on an Android phone. This is engineering evidence, not clinical validation.',
      ],
      bullets: [
        'ResQ V1.1 prototype · 102 × 64 × 27.5 mm',
        'ECG · PPG · temperature · motion · acoustic · contact pressure',
        'ESP32 + Bluetooth LE to the MEDIVUE app',
        'Next: integrated MVP at a 15 mm design target',
        'Planned path: EVT → DVT → PVT',
        'Triage support, not a diagnosis',
      ],
      tags: ['Healthcare Technology', 'Emergency Care', 'Multimodal Sensing', 'Embedded Systems', 'Human-Centric Design'],
      figures: [
        { src: '/img/mv-resq-render.jpg', alt: 'ResQ V1.1 first-assessment device, CAD render of the skin face with ECG electrodes and sensors', cap: 'ResQ V1.1 · CAD render' },
        { src: '/img/mv-resq-build.jpg', alt: 'ResQ V1.1 as built: ESP32 and IMU board in the rear housing next to the printed front housing', cap: 'ResQ V1.1 · as built' },
        { src: '/img/mv-resq-exploded.jpg', alt: 'ResQ V1.1 exploded view showing housing, sensor boards, controller, and battery', cap: 'Exploded view · CAD render' },
      ],
      link: { label: 'Visit MEDIVUE', href: 'https://www.medivue.tech/' },
    },
    {
      name: 'NOVA', role: 'Founder & Hardware Developer', kind: 'Multimodal wearable sensing · Research traction',
      tagline: 'Intelligent multimodal wearable sensing, and a future product direction within MEDIVUE.',
      body: [
        'NOVA began as a vest-based wearable concept: a vest IMU node and a watch measuring heart rate and SpO₂, streaming over Bluetooth LE to a gateway and mobile app that classify a person’s state as Normal, At risk, or Fall.',
        'The research behind it, “Multimodal Deep Learning Architecture for Fall Detection Using Kinematics and Heart Rate Sensors”, was presented at IEEE BCWSP 2026. It compares ten deep learning architectures on three public datasets and shows that adding sensor modalities does not consistently improve fall detection.',
        'NOVA is now evolving beyond a single wearable form factor toward integrated multimodal sensing, as research traction and a future product direction within MEDIVUE.',
      ],
      bullets: ['Vest IMU node + watch HR/SpO₂ node', 'Gateway and mobile app over BLE', 'Ten architectures, three public datasets', 'Third author · IEEE BCWSP 2026'],
      tags: ['Wearable Sensing', 'Multimodal Data', 'Fall Detection', 'Deep Learning', 'Digital Health'],
      recognition: 'Grant & Most Potential Award — Venture Builders, Startup Alliance China 2026',
      figures: [
        { src: '/img/nova-paper.jpg', alt: 'First page of the paper Multimodal Deep Learning Architecture for Fall Detection Using Kinematics and Heart Rate Sensors', cap: 'Research paper · IEEE BCWSP 2026', contain: true },
        { src: '/img/nova-architecture.jpg', alt: 'NOVA prototype system architecture: smart vest module, smart watch module, and cloud and mobile app connection', cap: 'Original wearable concept · system architecture', contain: true },
        { src: '/img/nova-app-screens.jpg', alt: 'NOVA mobile app screens: alerts, dashboard with smart watch and vest connection status, profile, and fall risk forecast', cap: 'Mobile app · dashboard, alerts, fall risk forecast', contain: true },
      ],
      stackFigures: true,
      note: 'The vest and watch images are concept renders, not photographs of a built unit.',
    },
    {
      name: 'SEHATIN', role: 'Project Manager', kind: 'Wearable healthcare · Health census · 2024',
      tagline: 'A wrist-worn device designed to make health censuses faster and more accessible.',
      body: [
        'SEHATIN is a 2024 wearable healthcare innovation designed to facilitate health censuses. The wrist-worn device houses a temperature sensor and a heart-rate and oxygen-saturation sensor in a compact enclosure, paired with a companion mobile app.',
        'Through Indonesia’s official Most Outstanding Student programme, the concept received government recognition and innovation funding support. It was my first healthcare hardware project, and it shaped my interest in human-centric healthcare technology that later led to NOVA and MEDIVUE.',
      ],
      bullets: ['Body temperature sensing', 'Heart rate and SpO₂ sensing', 'Wrist-worn enclosure · 58 × 44.7 × 22 mm', 'Companion mobile app'],
      tags: ['Wearable Health', 'Health Census', 'IoT', 'SDG 3', 'SDG 9'],
      recognition: '3rd Best — The Most Outstanding Student, LLDIKTI Region III 2024',
      figures: [
        { src: '/img/sehatin-wearable.png', alt: 'SEHATIN wearable device worn on the wrist', cap: 'Wearable device', contain: true },
        { src: '/img/sehatin-exploded.png', alt: 'SEHATIN exploded view: lid, temperature sensor, heart-rate and oxygen-saturation sensor, battery, PCB, and strap', cap: 'Exploded view', contain: true },
      ],
    },
    {
      name: 'ReadCharge', kind: 'Solar literacy · Community technology',
      tagline: 'A reading spot that powers itself.',
      body: [
        'A combined charging and reading station powered by solar panels, built to encourage reading while making the underlying science and engineering visible to the people using it.',
      ],
      bullets: ['Solar-powered station', 'Deployed for public literacy', 'Community evaluation and follow-up study'],
      figures: [
        { src: '/img/readcharge-poster.jpg', alt: 'ReadCharge concept and engineering poster', cap: 'Concept and engineering', contain: true },
        { src: '/img/readcharge-render.png', alt: 'ReadCharge solar reading station', cap: 'Station render', contain: true },
      ],
      note: 'Developed under a research grant from the Ministry of Education and Research Indonesia, with results published in Jurnal Abdi Masyarakat.',
    },
  ];

  return (
    <section id="work" className="relative py-24 border-b border-line overflow-hidden">
      <div className="absolute inset-0 grid-bg opacity-40" aria-hidden />
      <div className="absolute top-0 left-1/4 w-[560px] h-[560px] rounded-full bg-accent/[0.07] blur-[150px] pointer-events-none" aria-hidden />

      <div className="relative max-w-[1200px] mx-auto px-6">
        <SectionHeader
          num="04"
          eyebrow="Projects"
          title="Selected Research &amp; Innovation Projects"
          sub="From open-source agricultural hardware to human-centric healthcare technology: five projects, each grounded in built prototypes, research, or published work."
        />

        {/* ── FLAGSHIP: TERRAGROW ── */}
        <div id="terragrow" className="mb-6 rounded-3xl border border-line-strong bg-surface overflow-hidden">
          <div className="p-7 md:p-10 lg:p-12">
            <div className="flex flex-wrap items-center gap-3 mb-6">
              <span className="text-[10px] font-semibold tracking-[0.16em] uppercase text-void bg-accent rounded-full px-2.5 py-1">Flagship</span>
              <Eyebrow>Featured Engineering Case Study</Eyebrow>
              <span className="text-[11px] font-medium text-dim border-l border-line pl-3">Inventor</span>
            </div>

            <h3 className="font-display text-[2.4rem] md:text-[3.4rem] font-bold leading-[1] tracking-[-0.035em] text-bright mb-5">
              TerraGrow
            </h3>
            <p className="text-[1.1rem] md:text-[1.3rem] leading-[1.4] text-bright/90 max-w-3xl mb-5">
              From an engineering prototype to an award-winning and peer-reviewed open-source precision agriculture platform.
            </p>
            <p className="font-mono text-[11px] md:text-xs tracking-wide text-dim mb-10">
              Open-Source Hardware · Agricultural IoT · Experimental Research · Scientific Publication
            </p>

            <div className="grid lg:grid-cols-[0.95fr_1.05fr] gap-10 lg:gap-14 items-start mb-12">
              <div className="space-y-4 text-[0.97rem] leading-[1.75] text-body">
                <p>
                  TerraGrow is an open-source precision agriculture platform developed to make intelligent irrigation and environmental monitoring more accessible, reproducible, and practical.
                </p>
                <p>
                  Built around an ESP32, the system integrates real-time soil moisture, pH, air temperature, and humidity sensing with a Sugeno fuzzy controller to enable autonomous irrigation decisions directly on the device.
                </p>
                <p>
                  Instead of relying entirely on cloud-based decision making, TerraGrow brings sensing, control, connectivity, and irrigation automation into a compact and modular hardware platform designed for practical deployment.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <figure className="col-span-2">
                  <div className="relative aspect-[16/9] rounded-xl overflow-hidden border border-line bg-white">
                    <Image src="/img/tg-product.jpg" alt="TerraGrow system: sensing device, application, and specifications"
                      fill sizes="(max-width: 1024px) 100vw, 560px" className="object-contain" />
                  </div>
                  <figcaption className="mt-2.5 font-mono text-[10px] uppercase tracking-[0.12em] text-faint">System &amp; Specifications</figcaption>
                </figure>
                {[
                  { src: '/img/tg-fig-sensing.jpg', alt: 'TerraGrow sensing unit: physical assembly and schematic, from the published paper', cap: 'Sensing Unit — Fig. 3' },
                  { src: '/img/tg-fig-actuation.jpg', alt: 'TerraGrow actuation unit: physical assembly and schematic, from the published paper', cap: 'Actuation Unit — Fig. 4' },
                ].map(f => (
                  <figure key={f.src}>
                    <div className="relative aspect-[4/5] rounded-xl overflow-hidden border border-line bg-white">
                      <Image src={f.src} alt={f.alt} fill sizes="(max-width: 1024px) 50vw, 270px" className="object-contain p-2" />
                    </div>
                    <figcaption className="mt-2.5 font-mono text-[10px] uppercase tracking-[0.12em] text-faint">{f.cap}</figcaption>
                  </figure>
                ))}
              </div>
            </div>

            {/* journey */}
            <div className="rounded-2xl border border-line bg-surface p-7 md:p-8 mb-6">
              <Eyebrow>Research to product</Eyebrow>
              <ol className="grid sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-7 mt-7">
                {journey.map(([stage, desc], i) => (
                  <li key={stage}>
                    <div className="flex items-center gap-2 mb-2">
                      <span className="font-mono text-[10px] text-accent tabular-nums">{String(i + 1).padStart(2, '0')}</span>
                      <span className="h-px flex-1 bg-line" />
                    </div>
                    <div className="font-display text-sm font-bold text-bright mb-1.5">{stage}</div>
                    <p className="text-[12.5px] leading-relaxed text-dim">{desc}</p>
                  </li>
                ))}
              </ol>
            </div>

            {/* highlights */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              {highlights.map(([t, d]) => (
                <div key={t} className="card plain rounded-xl p-6">
                  <h4 className="font-display text-sm font-bold text-bright mb-2.5">{t}</h4>
                  <p className="text-[12.5px] leading-relaxed text-body">{d}</p>
                </div>
              ))}
            </div>

            {/* publication */}
            <div className="rounded-2xl border border-accent/30 bg-accent/[0.06] p-7 md:p-9 mb-6">
              <div>
                <div className="min-w-0">
                  <Eyebrow>Published Research</Eyebrow>
                  <h4 className="font-display text-lg md:text-[1.35rem] font-bold leading-snug text-bright mt-4 mb-4">
                    TerraGrow: Integrated platform for real time plant monitoring and automated watering system with IoT and fuzzy Sugeno Algorithm
                  </h4>
                  <p className="text-[0.9rem] text-body mb-1.5">Prima Wijayakusuma · Galang Persada Nurani Hakim · Bin Li</p>
                  <p className="font-mono text-[11.5px] text-dim mb-5">HardwareX · Elsevier · Volume 24 · e00724 · 2025</p>
                  <div className="flex flex-wrap gap-2 mb-6">
                    {['First Author', 'Elsevier', 'HardwareX', 'Open Access', 'Open-Source Hardware'].map(b => (
                      <span key={b} className="text-[10px] font-semibold uppercase tracking-[0.1em] text-accent border border-accent/30 bg-accent/10 rounded px-2 py-1">{b}</span>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-5">
                    <a href="https://www.sciencedirect.com/science/article/pii/S2468067225001026"
                      target="_blank" rel="noopener noreferrer"
                      className="group inline-flex items-center gap-2 bg-bright text-void font-semibold text-sm px-5 py-3 rounded-full hover:opacity-90 transition-colors">
                      Read the Paper
                      <span className="group-hover:translate-x-0.5 transition-transform"><ArrowUpRight /></span>
                    </a>
                    <span className="font-mono text-[11px] text-faint">DOI: 10.1016/j.ohx.2025.e00724</span>
                  </div>
                </div>
              </div>
            </div>

            {/* poster + recognition */}
            <div className="rounded-2xl border border-line bg-surface p-7 md:p-9">
              <div>
                <Eyebrow>International Recognition</Eyebrow>
                <ul className="mt-5 space-y-2.5">
                  {[
                    'Gold Medal — The World Young Inventors Exhibition, Kuala Lumpur, Malaysia',
                    'Gold Medal — The World Invention Technology Expo (WINTEX) 2023',
                    'Special Award / The Best International Inventions — Korea Invention Promotion Association (KIPA)',
                  ].map(a => (
                    <li key={a} className="flex items-start gap-3 text-[0.9rem] text-body leading-relaxed">
                      <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-cyan flex-shrink-0" />
                      {a}
                    </li>
                  ))}
                </ul>
                <div className="flex flex-wrap gap-2 mt-6">
                  {['Intellectual Rights No : EC00202371089', 'EC002023127215'].map(m => (
                    <span key={m} className="font-mono text-[10.5px] text-body border border-line rounded-full px-3 py-1.5">{m}</span>
                  ))}
                </div>
                <p className="font-mono text-[11px] text-faint mt-6">
                  Prototype → Validation → International Recognition → Peer-Reviewed Publication
                </p>
              </div>
              <figure className="mt-9">
                <div className="relative aspect-[2400/1689] rounded-xl overflow-hidden border border-line bg-white">
                  <Image src="/img/tg-brochure.jpg" alt="TerraGrow product brochure: product services, about, monitoring dashboard, and contact details"
                    fill sizes="(max-width: 1024px) 100vw, 1100px" className="object-contain" />
                </div>
                <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-faint">Product brochure</span>
                  <a href="/TerraGrow-Brochure.pdf" target="_blank" rel="noopener noreferrer"
                    className="group inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.1em] text-accent hover:text-accent-deep transition-colors">
                    Open PDF
                    <span className="group-hover:translate-x-0.5 transition-transform"><ArrowUpRight cls="w-3 h-3" /></span>
                  </a>
                </figcaption>
              </figure>
            </div>
          </div>
        </div>

        {/* ── THE REST ── */}
        <div className="space-y-6">
          {rest.map((p, i) => <ProductCard key={p.name} product={p} delay={i * 60} />)}
        </div>
      </div>
    </section>
  );
}

function ProductCard({ product: p, delay }: { product: Product; delay: number }) {
  const figures = p.figures ?? [];
  const wide = !p.stackFigures && figures.length >= 3;
  return (
    <Reveal delay={delay}>
      <article className="card plain rounded-2xl overflow-hidden">
        <div className={`grid ${figures.length ? 'lg:grid-cols-[1fr_1fr]' : ''}`}>
          {/* text */}
          <div className={`p-7 md:p-9 ${figures.length ? '' : 'max-w-3xl'}`}>
            <div className="flex flex-wrap items-center gap-3 mb-3">
              <h3 className="font-display text-2xl font-bold text-bright tracking-[-0.02em]">{p.name}</h3>
              {p.role && <span className="text-[11px] font-medium text-dim border-l border-line pl-3">{p.role}</span>}
            </div>
            <p className="font-mono text-[10.5px] uppercase tracking-[0.13em] text-accent mb-5">{p.kind}</p>
            <p className="text-[1.02rem] leading-snug text-bright/90 mb-5">{p.tagline}</p>

            <div className="space-y-3.5 text-[0.9rem] leading-[1.7] text-body mb-6">
              {p.body.map(b => <p key={b.slice(0, 26)}>{b}</p>)}
            </div>

            {p.bullets && (
              <ul className="grid sm:grid-cols-2 gap-x-5 gap-y-1.5 mb-6">
                {p.bullets.map(b => (
                  <li key={b} className="flex items-start gap-2.5 text-[12.5px] text-dim">
                    <span className="mt-1.5 h-1 w-1 rounded-full bg-accent flex-shrink-0" />
                    {b}
                  </li>
                ))}
              </ul>
            )}

            {p.recognition && (
              <div className="rounded-xl border border-cyan/25 bg-cyan/[0.06] px-4 py-3 mb-6">
                <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-cyan mb-1">Recognition</div>
                <div className="text-[0.87rem] text-bright/90">{p.recognition}</div>
              </div>
            )}

            {p.investment && (
              <div className="rounded-xl border border-accent/30 bg-accent/[0.06] px-4 py-3.5 mb-6">
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-accent flex-shrink-0" />
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-accent">
                    Open for investment · Pre-seed
                  </span>
                </div>
                <div className="text-[0.87rem] leading-relaxed text-bright/90">{p.investment}</div>
              </div>
            )}

            {p.tags && (
              <div className="flex flex-wrap gap-2 mb-6">
                {p.tags.map(t => <Tag key={t}>{t}</Tag>)}
              </div>
            )}

            {p.note && <p className="text-[11.5px] leading-relaxed text-faint mb-6">{p.note}</p>}

            {p.link && (
              <a href={p.link.href} target="_blank" rel="noopener noreferrer"
                className="group inline-flex items-center gap-2 text-sm font-semibold text-bright hover:text-accent transition-colors">
                {p.link.label}
                <span className="group-hover:translate-x-0.5 transition-transform"><ArrowUpRight /></span>
              </a>
            )}
          </div>

          {/* figures */}
          {figures.length > 0 && (
          <div className={`grid gap-px bg-line border-t lg:border-t-0 lg:border-l border-line ${wide ? 'grid-cols-2 lg:grid-rows-[auto_1fr]' : 'grid-cols-1'}`}>
            {figures.map((f, idx) => (
              <figure key={f.src}
                className={`relative bg-white ${wide && idx === 0 ? 'col-span-2 aspect-[16/9]' : wide ? 'aspect-square lg:aspect-auto lg:min-h-[260px]' : 'aspect-[16/10]'}`}>
                <Image src={f.src} alt={f.alt} fill
                  sizes="(max-width: 1024px) 100vw, 600px"
                  className={f.contain ? 'object-contain p-4' : 'object-cover'} />
                <figcaption className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/75 to-transparent px-4 pt-8 pb-3 font-mono text-[9.5px] uppercase tracking-[0.1em] text-white/90">
                  {f.cap}
                </figcaption>
              </figure>
            ))}
          </div>
          )}
        </div>
      </article>
    </Reveal>
  );
}

// ─── 07 RESEARCH & PUBLICATIONS ───────────────────────────────────────────────

// A card that is a link when the work has a public URL, and a plain block otherwise.
function Wrapper({ href, className, children }: { href?: string; className: string; children: React.ReactNode }) {
  return href
    ? <a href={href} target="_blank" rel="noopener noreferrer" className={className}>{children}</a>
    : <div className={className}>{children}</div>;
}

function Research() {
  const featured = {
    year: '2025',
    title: 'TerraGrow: Integrated platform for real time plant monitoring and automated watering system with IoT and fuzzy Sugeno Algorithm',
    venue: 'HardwareX · Elsevier · Volume 24 · e00724',
    type: 'Journal article · Open access',
    authors: 'Prima Wijayakusuma · Galang Persada Nurani Hakim · Bin Li',
    href: 'https://www.sciencedirect.com/science/article/pii/S2468067225001026',
    doi: '10.1016/j.ohx.2025.e00724',
  };

  const pubs: { year: string; title: string; venue: string; type: string; href?: string }[] = [
    {
      year: '—',
      title: 'Can an Unlabelled Early-Drive Score Gate a Drowsiness Alarm for a New Driver? A Nested Leave-One-Person-Out Test with Classical EOG Models',
      venue: 'Journal of Electronics, Electromedical Engineering, and Medical Informatics',
      type: 'Journal article · Third author · Accepted',
    },
    {
      year: '2026',
      title: 'Multimodal Deep Learning Architecture for Fall Detection Using Kinematics and Heart Rate Sensors',
      venue: '2026 3rd IEEE International Conference on Broadband Communication, Wireless Sensors and Powering (BCWSP) — Jakarta, 4 November 2026',
      type: 'Conference paper · Third author · Accepted and presented',
    },
    {
      year: '2026',
      title: 'A Compact MLP Model with Robustness Analysis for Hydrometeor Classification in Polarimetric Electromagnetic Sensing',
      venue: '2026 3rd IEEE International Conference on Broadband Communication, Wireless Sensors and Powering (BCWSP) — Jakarta, 4 November 2026',
      type: 'Conference paper · First author · Accepted and presented',
    },
    {
      year: '2023',
      title: 'Kalman Filter for Tracking a Noisy Cosinousoidal Signal',
      venue: 'The 9th International Conference on Computer and Communication Engineering',
      type: 'Conference paper · First author · IEEE Xplore · Scopus-indexed · DOI 10.1109/ICCCE58854.2023.10246039',
      href: 'https://ieeexplore.ieee.org/document/10246039',
    },
    {
      year: '2024',
      title: 'Development of Cassava Chip Production in the Keranggan Eco-Tourism Village by Implementing Creative and Innovative Technology',
      venue: 'International Conference on Community Development (ICCD)',
      type: 'Conference paper',
      href: 'https://doi.org/10.33068/iccd.v6i1.805',
    },
    {
      year: '—',
      title: 'Improving the Green Economy Utilizing ReadCharge Solar Literacy Technology at SMP Arrihlah',
      venue: 'Jurnal Abdi Masyarakat (JAM)',
      type: 'Journal article · Community engagement',
      href: 'https://www.researchgate.net/profile/Sawarni-Hasibuan/publication/393999050_Improving_the_Green_Economy_Utilizing_ReadCharge_Solar_Literacy_Technology_at_SMP_Arrihlah/links/688369674eccfb3f29c4f32d/Improving-the-Green-Economy-Utilizing-ReadCharge-Solar-Literacy-Technology-at-SMP-Arrihlah.pdf',
    },
  ];

  const activity = [
    {
      year: '2023',
      title: 'International Research Collaboration',
      org: 'Amur State University, Russia',
      body: 'Invited to collaborate on aerospace research with funding support from AMSU, following work on inertial navigation systems and Kalman filter approaches.',
    },
    {
      year: '2023',
      title: 'Conference Committee',
      org: 'IEEE Indonesia Section',
      body: 'Committee member organising and coordinating events with the IEEE Antennas and Propagation Society and the IEEE Indonesia Section.',
    },
    {
      year: '2024',
      title: 'National Research Grant',
      org: 'Ministry of Education and Research Indonesia',
      body: 'Awarded for the development of ReadCharge, an energy harvesting and storage system aimed at power solutions for remote areas.',
    },
  ];

  const recent = pubs.slice(0, 3);
  const earlier = pubs.slice(3);

  const renderPubs = (list: typeof pubs, className: string) => (
    <div className={className}>
      {list.map((p, i) => (
        <Reveal key={p.title} delay={i * 60}>
          <Wrapper href={p.href}
            className="group card rounded-xl p-6 grid sm:grid-cols-[54px_1fr_auto] gap-4 sm:gap-6 items-start">
            <span className="font-mono text-[11px] text-accent tabular-nums pt-1">{p.year}</span>
            <div className="min-w-0">
              <h3 className="text-[0.95rem] font-semibold leading-snug text-bright group-hover:text-accent transition-colors mb-2">
                {p.title}
              </h3>
              <p className="font-mono text-[11px] text-dim leading-relaxed">{p.venue}</p>
              <p className="font-mono text-[10.5px] text-faint mt-1">{p.type}</p>
            </div>
            {p.href && (
              <span className="text-dim group-hover:text-accent transition-colors pt-1 hidden sm:block">
                <ArrowUpRight />
              </span>
            )}
          </Wrapper>
        </Reveal>
      ))}
    </div>
  );

  return (
    <section id="research" className="py-24 bg-panel border-b border-line">
      <div className="max-w-[1200px] mx-auto px-6">
        <SectionHeader
          num="06"
          eyebrow="Research &amp; Publications"
          title="Research &amp; Publications"
          sub="Peer-reviewed work across sensing, electronics, wireless systems, intelligent systems, and engineering applications."
        />

        {/* Most recent publications */}
        {renderPubs(recent, 'space-y-3 mb-5')}

        {/* Featured publication */}
        <Reveal className="mb-5">
          <a href={featured.href} target="_blank" rel="noopener noreferrer"
            className="group block rounded-2xl border border-accent/30 bg-accent/[0.06] p-7 md:p-8 hover:border-accent/50 transition-colors">
            <div className="flex flex-wrap items-center gap-3 mb-4">
              <span className="font-mono text-[11px] text-accent tabular-nums">{featured.year}</span>
              <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-accent border border-accent/30 rounded px-2 py-0.5">Featured</span>
            </div>
            <h3 className="font-display text-lg md:text-xl font-bold leading-snug text-bright group-hover:text-accent transition-colors mb-3">
              {featured.title}
            </h3>
            <p className="text-[0.86rem] text-body mb-1">{featured.authors}</p>
            <p className="font-mono text-[11.5px] text-dim">{featured.venue}</p>
            <div className="flex flex-wrap items-center justify-between gap-4 mt-5 pt-5 border-t border-accent/20">
              <span className="font-mono text-[11px] text-faint">{featured.type} · DOI {featured.doi}</span>
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-bright">
                View Publication
                <span className="group-hover:translate-x-0.5 transition-transform"><ArrowUpRight /></span>
              </span>
            </div>
          </a>
        </Reveal>

        {/* Earlier publications */}
        {renderPubs(earlier, 'space-y-3 mb-16')}

        {/* Research activity */}
        <Reveal>
          <div className="flex items-center gap-3 mb-7">
            <Eyebrow>Collaborations &amp; Grants</Eyebrow>
            <span className="h-px flex-1 bg-line" />
          </div>
          <div className="grid md:grid-cols-3 gap-4">
            {activity.map(a => (
              <div key={a.title} className="card rounded-xl p-6">
                <div className="font-mono text-[11px] text-accent tabular-nums mb-3">{a.year}</div>
                <h3 className="font-display text-sm font-bold text-bright mb-1">{a.title}</h3>
                <p className="text-[11.5px] text-dim mb-3">{a.org}</p>
                <p className="text-[12.5px] leading-relaxed text-body">{a.body}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

// ─── 08 RECOGNITION ───────────────────────────────────────────────────────────

function Recognition() {
  const dimensions = [
    ['Engineering & Invention', 'International invention awards including WYIE, WINTEX, and KIPA recognition.'],
    ['Research', 'Peer-reviewed publications including Elsevier / HardwareX and IEEE-related venues.'],
    ['Technology & Venture Building', 'Most Potential Award — Venture Builders, Startup Alliance China 2026.'],
  ];

  const awards = [
    {
      award: 'Most Potential Award', org: 'Venture Builders — Startup Alliance China', country: 'China', year: '2026',
      project: 'NOVA', img: '/img/rec-venture-builders.jpg',
      note: 'Received through Venture Builders at Startup Alliance China 2026 for NOVA and its technology direction.',
    },
    {
      award: 'Gold Medal', org: 'The World Young Inventors Exhibition (WYIE) — MINDS', country: 'Malaysia', year: '2024',
      project: 'TerraGrow', img: '/img/rec-itex-gold.jpg',
      note: 'Presented at the 35th ITEX in Kuala Lumpur under the WYIE category.',
    },
    {
      award: 'Gold Medal & Special Award', org: 'The World Invention Technology Expo (WINTEX) — KIPA', country: 'Korea', year: '2023',
      project: 'TerraGrow', img: '/img/rec-wintex-kipa.jpg',
      note: 'Special Award for Incubation Opportunity from the Korea Invention Promotion Association.',
    },
    {
      award: 'The Best International Inventions', org: 'Korea Invention Promotion Association (KIPA)', country: 'Korea', year: '2024',
      project: 'TerraGrow', img: '/img/rec-kipa.jpg',
      note: '',
    },
    {
      award: '3rd Best Champion — The Most Outstanding Student', org: 'LLDIKTI Region III', country: 'Indonesia', year: '2024',
      project: 'SEHATIN', img: '/img/rec-pilmapres.jpg',
      note: 'Official Indonesian Most Outstanding Student program, with entitlement to a government award and support for the invention and the SEHATIN health census concept, advancing SDG 3 and SDG 9.',
    },
    {
      award: 'Incubator Opportunity Award', org: 'INOTEK Foundation', country: 'Indonesia', year: '',
      project: 'TerraGrow', img: '/img/rec-inotek.jpg',
      note: '',
    },
  ];

  return (
    <section id="recognition" className="py-24 border-b border-line">
      <div className="max-w-[1200px] mx-auto px-6">
        <SectionHeader
          num="07"
          eyebrow="Recognition"
          title="Engineering and innovation recognized internationally."
          sub="Progression across three dimensions of the work — invention, research, and venture building."
        />

        <Reveal className="mb-14">
          <div className="grid md:grid-cols-3 gap-4">
            {dimensions.map(([t, d], i) => (
              <div key={t} className="card rounded-xl p-6">
                <div className="font-mono text-[10px] text-accent tabular-nums mb-3">{String(i + 1).padStart(2, '0')}</div>
                <h3 className="font-display text-sm font-bold text-bright mb-2">{t}</h3>
                <p className="text-[12.5px] leading-relaxed text-body">{d}</p>
              </div>
            ))}
          </div>
          <p className="font-mono text-[11px] text-faint mt-6 text-center">
            Engineering → Research → Technology Development → Venture Building
          </p>
        </Reveal>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {awards.map((a, i) => (
            <Reveal key={a.award + a.org} delay={i * 60}>
              <article className="card card-lift rounded-2xl overflow-hidden h-full flex flex-col">
                <div className="relative aspect-[4/3] bg-panel-2 border-b border-line">
                  <Image src={a.img} alt={`${a.award}, ${a.org}`} fill
                    sizes="(max-width: 1024px) 50vw, 380px" className="object-cover" />
                </div>
                <div className="p-6 flex flex-col flex-1">
                  <h3 className="font-display text-[0.95rem] font-bold leading-snug text-bright mb-2">{a.award}</h3>
                  <p className="text-[12.5px] leading-relaxed text-body mb-4">{a.org}</p>
                  {a.note && <p className="text-[11.5px] leading-relaxed text-dim mb-4">{a.note}</p>}
                  <dl className="mt-auto pt-4 border-t border-line flex flex-wrap gap-x-5 gap-y-1.5 font-mono text-[10.5px]">
                    {a.country && (
                      <div className="flex gap-1.5"><dt className="text-faint">Country</dt><dd className="text-body">{a.country}</dd></div>
                    )}
                    {a.year && (
                      <div className="flex gap-1.5"><dt className="text-faint">Year</dt><dd className="text-body">{a.year}</dd></div>
                    )}
                    {a.project && (
                      <div className="flex gap-1.5"><dt className="text-faint">Project</dt><dd className="text-accent">{a.project}</dd></div>
                    )}
                  </dl>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── 09 EDUCATION ─────────────────────────────────────────────────────────────

function Education() {
  const main: { school: string; degree: string; detail: string; period: string; img: string; thesis?: string }[] = [
    {
      school: 'Beijing Institute of Technology',
      degree: 'Master’s Degree',
      detail: 'School of Integrated Circuits and Electronics',
      period: '2025 — Present',
      img: '/img/edu-bit.jpg',
      thesis: 'Design and Surrogate-Assisted Optimization of a Compact AMC-Backed Antenna for 2.45-GHz Body-Area Applications',
    },
    {
      school: 'Universitas Mercu Buana',
      degree: 'Bachelor of Engineering — Electrical Engineering',
      detail: 'Summa Cum Laude · Best Graduate, Class of 2025',
      period: '2021 — 2025',
      img: '/img/edu-valedictorian.jpg',
    },
  ];
  return (
    <section id="education" className="py-24 bg-panel border-b border-line">
      <div className="max-w-[1200px] mx-auto px-6">
        <SectionHeader num="08" eyebrow="Education" title="Education" />

        <div className="grid md:grid-cols-2 gap-5 mb-6">
          {main.map((e, i) => (
            <Reveal key={e.school} delay={i * 80}>
              <article className="card rounded-2xl p-7 flex gap-6 h-full">
                <div className="relative w-[92px] h-[112px] rounded-lg overflow-hidden border border-line bg-panel-2 flex-shrink-0">
                  <Image src={e.img} alt={e.school} fill sizes="92px" className="object-cover" />
                </div>
                <div className="min-w-0">
                  <div className="font-mono text-[11px] text-accent mb-2">{e.period}</div>
                  <h3 className="font-display text-base font-bold text-bright leading-snug mb-1.5">{e.school}</h3>
                  <p className="text-[0.87rem] text-body leading-snug mb-1">{e.degree}</p>
                  <p className="text-[12px] text-dim leading-snug">{e.detail}</p>
                  {e.thesis && (
                    <p className="text-[12px] leading-snug text-body mt-3">
                      <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-accent mr-1.5">Thesis</span>
                      {e.thesis}
                    </p>
                  )}
                </div>
              </article>
            </Reveal>
          ))}
        </div>

        <Reveal delay={140}>
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 rounded-xl border border-line px-6 py-4">
            <span className="font-mono text-[11px] text-faint">2023</span>
            <span className="text-[0.87rem] text-body">
              Exchange Programme, Spring Semester — Electronics Science and Technology, Beijing Institute of Technology
            </span>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

// ─── 10 RECOMMENDATIONS ───────────────────────────────────────────────────────

function Recommendations() {
  const recs = [
    {
      name: 'Adnan Hasyim Wibowo',
      role: 'Project Manager @ SDGs Hub UI',
      quote: 'Prima consistently demonstrated technical expertise and the creativity to turn complex ideas into innovative solutions. His ability to bridge research, innovation, and real-world impact makes him stand out.',
    },
    {
      name: 'Dendy Mahendra',
      role: 'Collaborator — ReadCharge Project',
      quote: 'Prima contributed far beyond technical implementation, demonstrating strong leadership, collaboration, and the ability to communicate complex ideas clearly. His dedication helped the project create real community impact.',
    },
    {
      name: 'Jheskia Ardito Sawung',
      role: 'Electrical Engineering Student, Institut Teknologi Kalimantan · Laboratory Assistant',
      quote: 'I had the pleasure of working closely with Prima as the Project Manager for the SEHATIN project at MSIB 6 IoT Engineering, Indobot Academy. His extensive knowledge and expertise in IoT have been invaluable in ensuring the success of our project.',
    },
    {
      name: 'Tri Sunu Wulan Nuari',
      role: 'Universitas Pembangunan Nasional Veteran Jakarta',
      quote: 'Prima, Project Manager of the SEHATIN Project at MSIB 6 IoT Engineer Camp Indobot Academy, is an outstanding leader with extensive knowledge in IoT. He consistently supports team development, solves complex problems efficiently, and excels in communication.',
    },
    {
      name: 'Novia Sya\u2019baniyah',
      role: 'Software Development Enthusiast · Former business market research intern',
      quote: 'Prima has one project with me, namely Sigmades. He has good creative thinking and self-confidence. I am lucky to have the opportunity to work on a smart village development project with him.',
    },
  ];

  const initials = (n: string) => n.split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('');

  return (
    <section className="py-24 border-b border-line">
      <div className="max-w-[1200px] mx-auto px-6">
        <SectionHeader num="09" eyebrow="Selected Recommendations" title="What collaborators say." />

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {recs.map((r, i) => (
            <Reveal key={r.name} delay={i * 90}>
              <figure className="card rounded-2xl p-8 h-full flex flex-col">
                <blockquote className="text-[1rem] leading-[1.7] text-bright/85 flex-1">
                  &ldquo;{r.quote}&rdquo;
                </blockquote>
                <figcaption className="mt-7 pt-6 border-t border-line flex items-center gap-4">
                  <span aria-hidden className="w-11 h-11 rounded-full border border-line bg-tint-2 flex items-center justify-center font-display text-[13px] font-bold text-accent flex-shrink-0">
                    {initials(r.name)}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[0.9rem] font-semibold text-bright">{r.name}</span>
                    <span className="block text-[12px] text-dim leading-snug mt-0.5">{r.role}</span>
                    <span className="block font-mono text-[10px] uppercase tracking-[0.1em] text-faint mt-1.5">LinkedIn Recommendation</span>
                  </span>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── 11 BUILD WITH ME ─────────────────────────────────────────────────────────

function BuildWithMe() {
  const areas = [
    ['Invent & Prototype', 'Turning early technical concepts into architectures, proof-of-concepts, and functional prototypes.'],
    ['AIoT & Smart Electronics', 'Connected sensing systems combining embedded electronics, IoT, wireless connectivity, data, and intelligent algorithms.'],
    ['Research → Product', 'Helping translate research concepts into technologies that can be validated, iterated, and developed toward practical products.'],
    ['Deep-Tech Collaboration', 'Working alongside founders, researchers, and multidisciplinary teams on technically ambitious early-stage ideas.'],
  ];

  return (
    <section id="build" className="relative py-24 border-b border-line overflow-hidden">
      <div className="absolute inset-0 grid-bg opacity-50" aria-hidden />
      <div className="absolute bottom-0 left-1/3 w-[600px] h-[600px] rounded-full bg-cyan/[0.06] blur-[150px] pointer-events-none" aria-hidden />

      <div className="relative max-w-[1200px] mx-auto px-6">
        <Reveal className="max-w-3xl mb-14">
          <div className="flex items-center gap-3 mb-5">
            <span className="font-mono text-[11px] text-faint tabular-nums">03</span>
            <span className="h-px w-6 bg-line-strong" />
            <Eyebrow>Build with me</Eyebrow>
          </div>
          <h2 className="font-display text-[2.2rem] md:text-[3.2rem] font-bold leading-[1.02] tracking-[-0.03em] text-bright mb-7">
            From an idea to <span className="grad">something real.</span>
          </h2>
          <p className="text-[1.05rem] leading-[1.6] text-bright/85 mb-5">
            I build alongside deep-tech founders, researchers, and multidisciplinary teams — turning early ideas into technologies that can be designed, prototyped, tested, validated, and developed toward real-world applications.
          </p>
          <p className="text-[0.94rem] leading-[1.7] text-body">
            My strongest interests sit at the intersection of AIoT, smart electronics, intelligent sensing, connected systems, and human-centered technology. I am open to collaborations involving new inventions, technical product development, research-to-product translation, prototyping, early-stage technology exploration, and selected engineering consulting engagements.
          </p>
        </Reveal>

        <Reveal className="mb-16">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {areas.map(([t, d], i) => (
              <div key={t} className="card rounded-xl p-6 h-full">
                <div className="font-mono text-[10px] text-accent tabular-nums mb-4">{String(i + 1).padStart(2, '0')}</div>
                <h3 className="font-display text-sm font-bold text-bright mb-2.5 leading-snug">{t}</h3>
                <p className="text-[12.5px] leading-relaxed text-body">{d}</p>
              </div>
            ))}
          </div>
        </Reveal>

        <Reveal>
          <div className="rounded-2xl border border-line-strong bg-tint p-8 md:p-12 grid lg:grid-cols-[1fr_auto] gap-8 items-center">
            <div>
              <h3 className="font-display text-[1.6rem] md:text-[2rem] font-bold tracking-[-0.02em] text-bright mb-4">
                Have an idea worth building?
              </h3>
              <p className="text-[0.95rem] leading-relaxed text-body max-w-2xl">
                Whether it starts as a research question, an engineering challenge, or an early product idea, I am always interested in conversations around technologies that can create meaningful real-world impact.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 lg:flex-shrink-0">
              <a href="#booking"
                className="group inline-flex items-center gap-2 bg-bright text-void font-semibold text-sm px-6 py-3.5 rounded-full hover:opacity-90 transition-colors">
                Let&rsquo;s Build Something
                <span className="group-hover:translate-x-0.5 transition-transform"><ArrowUpRight /></span>
              </a>
              <a href="#booking"
                className="inline-flex items-center border border-line-strong text-bright font-medium text-sm px-6 py-3.5 rounded-full hover:bg-tint-2 transition-colors">
                Start a Conversation
              </a>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

// ─── 10 BOOK A CALL ───────────────────────────────────────────────────────────

function Booking() {
  const [form, setForm] = useState({ name: '', email: '', org: '', linkedin: '', purpose: '', message: '', trap: '' });
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'fallback' | 'error'>('idle');
  const [error, setError] = useState('');
  const MAX = 500;

  const set = (k: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setForm(f => ({ ...f, [k]: k === 'message' ? e.target.value.slice(0, MAX) : e.target.value }));

  const [copied, setCopied] = useState<'message' | 'email' | null>(null);

  // What the visitor sends by hand when no mail provider is wired up.
  const plainText = () => [
    `Name: ${form.name || '-'}`,
    `Email: ${form.email || '-'}`,
    `Organization: ${form.org || '-'}`,
    `LinkedIn: ${form.linkedin || '-'}`,
    `About: ${form.purpose || '-'}`,
    '',
    form.message || '',
  ].join('\n');

  const copy = async (text: string, what: 'message' | 'email') => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard can be blocked; fall back to a hidden textarea + execCommand.
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch { /* nothing else to try */ }
      document.body.removeChild(ta);
    }
    setCopied(what);
    setTimeout(() => setCopied(null), 2200);
  };

  // Used when no mail provider is configured, so a request is never lost.
  const mailto = () => {
    const body = [
      `Name: ${form.name || '-'}`,
      `Organization: ${form.org || '-'}`,
      `LinkedIn: ${form.linkedin || '-'}`,
      `About: ${form.purpose || '-'}`,
      '',
      form.message || '',
    ].join('\n');
    return `mailto:primawijayakusuma38@gmail.com?subject=${encodeURIComponent(
      `${form.purpose || 'Booking request'} - ${form.name || 'Portfolio'}`
    )}&body=${encodeURIComponent(body)}`;
  };

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setState('sending');
    setError('');
    try {
      const res = await fetch('/api/booking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) { setState('sent'); return; }
      if (res.status === 503) { setState('fallback'); return; }
      setError(data.error || 'Something went wrong on our side. Please email me directly.');
      setState('error');
    } catch {
      setError('Could not reach the server. Please check your connection or email me directly.');
      setState('error');
    }
  };

  const field = 'w-full bg-void border border-line rounded-xl px-4 py-3 text-[0.92rem] text-bright placeholder:text-faint outline-none focus:border-accent focus:ring-2 focus:ring-accent/15 transition-all';
  const label = 'block text-[0.85rem] font-medium text-bright mb-2';

  return (
    <section id="booking" className="relative py-24 border-b border-line overflow-hidden">
      <div className="absolute inset-0 grid-bg opacity-40" aria-hidden />
      <div className="absolute top-1/4 right-0 w-[520px] h-[520px] rounded-full bg-accent/[0.06] blur-[150px] pointer-events-none" aria-hidden />

      <div className="relative max-w-[1200px] mx-auto px-6">
        <SectionHeader
          num="10"
          eyebrow="Book a call"
          title="Keynotes &amp; collaboration."
          sub="For a talk, a technical collaboration, a research-to-product question, or an early-stage idea you want a second engineer on — start here."
          align="center"
        />

        <div className="max-w-2xl mx-auto">
          {state === 'sent' ? (
            <div className="rounded-2xl border border-accent/30 bg-accent/[0.05] p-9 text-center">
              <h3 className="font-display text-xl font-bold text-bright mb-3">Request received.</h3>
              <p className="text-[0.94rem] text-body">
                Thanks{form.name ? `, ${form.name.split(' ')[0]}` : ''} — I&rsquo;ll reply to <strong className="text-bright">{form.email}</strong>.
              </p>
            </div>
          ) : state === 'fallback' ? (
            <div className="rounded-2xl border border-line bg-surface p-7 md:p-9">
              <h3 className="font-display text-lg font-bold text-bright mb-3">One more step</h3>
              <p className="text-[0.92rem] leading-relaxed text-body mb-7">
                Nothing has been sent yet. Either open it in your mail app, or copy the message below and send it however you prefer — both reach the same inbox.
              </p>

              <div className="flex flex-wrap gap-3 mb-7">
                <a href={mailto()}
                  className="group inline-flex items-center gap-2 bg-bright text-void font-semibold text-sm px-6 py-3.5 rounded-full hover:opacity-90 transition-opacity">
                  Open in mail app
                  <span className="group-hover:translate-x-0.5 transition-transform"><ArrowUpRight /></span>
                </a>
                <button type="button" onClick={() => copy(plainText(), 'message')}
                  className="inline-flex items-center gap-2 border border-line-strong text-bright font-medium text-sm px-6 py-3.5 rounded-full hover:bg-tint-2 transition-colors">
                  {copied === 'message' ? 'Message copied' : 'Copy the message'}
                </button>
              </div>

              <div className="rounded-xl border border-line bg-tint p-5">
                <div className="flex items-center justify-between gap-3 mb-3">
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-faint">Send it to</span>
                  <button type="button" onClick={() => copy('primawijayakusuma38@gmail.com', 'email')}
                    className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-accent hover:text-accent-deep transition-colors">
                    {copied === 'email' ? 'Copied' : 'Copy address'}
                  </button>
                </div>
                <p className="text-[0.88rem] text-bright mb-5 break-all">primawijayakusuma38@gmail.com</p>
                <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-faint mb-2">Your message</div>
                <pre className="text-[12px] leading-relaxed text-body whitespace-pre-wrap font-sans max-h-56 overflow-y-auto">{plainText()}</pre>
              </div>
            </div>
          ) : (
            <form onSubmit={submit} className="relative rounded-2xl border border-line bg-surface p-7 md:p-9 shadow-[0_10px_40px_var(--shadow-card)]">
              <div className="grid sm:grid-cols-2 gap-5 mb-5">
                <div>
                  <label htmlFor="b-name" className={label}>Full Name *</label>
                  <input id="b-name" type="text" required value={form.name} onChange={set('name')}
                    placeholder="Your name" className={field} />
                </div>
                <div>
                  <label htmlFor="b-email" className={label}>Email Address *</label>
                  <input id="b-email" type="email" required value={form.email} onChange={set('email')}
                    placeholder="you@company.com" className={field} />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-5 mb-5">
                <div>
                  <label htmlFor="b-org" className={label}>Company / Organization</label>
                  <input id="b-org" type="text" value={form.org} onChange={set('org')}
                    placeholder="Your organization" className={field} />
                </div>
                <div>
                  <label htmlFor="b-purpose" className={label}>What is this about?</label>
                  <select id="b-purpose" value={form.purpose} onChange={set('purpose')} className={`${field} appearance-none`}>
                    <option value="">Select one</option>
                    <option value="Keynote or talk">Keynote or talk</option>
                    <option value="Technical collaboration">Technical collaboration</option>
                    <option value="Research to product">Research to product</option>
                    <option value="Engineering consulting">Engineering consulting</option>
                    <option value="Early-stage idea">Early-stage idea</option>
                    <option value="Something else">Something else</option>
                  </select>
                </div>
              </div>

              <div className="mb-5">
                <label htmlFor="b-linkedin" className={label}>LinkedIn Profile</label>
                <input id="b-linkedin" type="url" value={form.linkedin} onChange={set('linkedin')}
                  placeholder="https://linkedin.com/in/yourprofile" className={field} />
              </div>

              <div className="mb-6">
                <label htmlFor="b-message" className={label}>Brief Description / Reason to Meet</label>
                <textarea id="b-message" rows={5} value={form.message} onChange={set('message')}
                  placeholder="Tell me briefly why you would like to connect and what you are hoping to discuss..."
                  className={`${field} resize-y`} />
                <div className="mt-2 text-right font-mono text-[10.5px] text-faint" aria-live="polite">
                  {form.message.length} / {MAX} characters
                </div>
              </div>

              {/* Honeypot - hidden from people, tempting to bots */}
              <div aria-hidden className="absolute -left-[9999px] w-px h-px overflow-hidden">
                <label htmlFor="b-trap">Leave this field empty</label>
                <input id="b-trap" type="text" tabIndex={-1} autoComplete="off" value={form.trap} onChange={set('trap')} />
              </div>

              {state === 'error' && (
                <div role="alert" className="mb-5 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-[0.86rem] text-red-800">
                  {error}{' '}
                  <a href="mailto:primawijayakusuma38@gmail.com" className="font-semibold underline underline-offset-2">
                    primawijayakusuma38@gmail.com
                  </a>
                </div>
              )}

              <button type="submit" disabled={state === 'sending'}
                className="group w-full inline-flex items-center justify-center gap-2 bg-bright text-void font-semibold text-sm py-4 rounded-full hover:opacity-90 transition-opacity disabled:opacity-60 disabled:cursor-not-allowed">
                {state === 'sending' ? 'Sending...' : 'Send Message'}
                {state !== 'sending' && (
                  <span className="group-hover:translate-x-0.5 transition-transform"><ArrowUpRight /></span>
                )}
              </button>
              <p className="mt-4 text-center text-[11px] text-faint">
                Or email directly at{' '}
                <a href="mailto:primawijayakusuma38@gmail.com" className="text-accent hover:underline underline-offset-2">
                  primawijayakusuma38@gmail.com
                </a>
              </p>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

// ─── CONTACT / FOOTER ─────────────────────────────────────────────────────────

function Contact() {
  const links = [
    { label: 'Email', value: 'primawijayakusuma38@gmail.com', href: 'mailto:primawijayakusuma38@gmail.com' },
    { label: 'LinkedIn', value: 'in/primawijayakusuma', href: 'https://www.linkedin.com/in/primawijayakusuma/' },
    { label: 'GitHub', value: 'primawijayakusuma', href: 'https://github.com/primawijayakusuma' },
    { label: 'ResearchGate', value: 'Prima-Wijayakusuma', href: 'https://www.researchgate.net/profile/Prima-Wijayakusuma' },
  ];
  return (
    <footer id="contact" className="py-20">
      <div className="max-w-[1200px] mx-auto px-6">
        <Reveal>
          <div className="grid lg:grid-cols-[1fr_auto] gap-12 items-end">
            <div>
              <Eyebrow>Contact</Eyebrow>
              <h2 className="font-display text-[2rem] md:text-[2.6rem] font-bold tracking-[-0.025em] text-bright mt-5 mb-4">
                Prima Wijayakusuma
              </h2>
              <p className="text-[0.95rem] text-body max-w-lg">
                Product engineer, human-centric product developer, and technology builder — open to research collaborations, early-stage technology projects, and conversations about what could be built.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-1 gap-3 w-full lg:w-[340px]">
              {links.map(l => (
                <a key={l.label} href={l.href}
                  target={l.href.startsWith('http') ? '_blank' : undefined}
                  rel={l.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                  className="group card rounded-xl px-5 py-4">
                  <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-faint mb-1.5">{l.label}</div>
                  <div className="text-[12.5px] text-bright break-all flex items-center gap-1.5">
                    {l.value}
                    <span className="text-dim group-hover:text-accent transition-colors flex-shrink-0">
                      <ArrowUpRight cls="w-3 h-3" />
                    </span>
                  </div>
                </a>
              ))}
            </div>
          </div>

          <div className="rule mt-14 mb-6" />
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="font-mono text-[11px] text-faint">
              © {new Date().getFullYear()} Prima Wijayakusuma
            </p>
            <p className="font-mono text-[11px] text-faint">
              Product Engineer · Human-Centric Product Developer · Technology Builder
            </p>
          </div>
        </Reveal>
      </div>
    </footer>
  );
}

// ─── PAGE ─────────────────────────────────────────────────────────────────────

export default function Home() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <About />
        <BuildWithMe />
        <Work />
        <Experience />
        <Research />
        <Recognition />
        <Education />
        <Recommendations />
        <Booking />
      </main>
      <Contact />
    </>
  );
}
