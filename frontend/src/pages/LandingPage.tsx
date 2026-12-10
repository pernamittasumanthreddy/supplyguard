import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Compass,
  Layers,
  ShieldAlert,
  Truck,
} from 'lucide-react';
import { SupplyGuardLogo } from '../components/SupplyGuardLogo';
import { Modal } from '../components/Modal';
import { useAuth } from '../context/AuthContext';
import { industrialEase, lineRevealVariant } from '../animations/variants';

import heroPortImg from '../assets/images/hero-port.jpg';
import portCranesImg from '../assets/images/port-cranes.jpg';
import containerShipImg from '../assets/images/container-ship.jpg';
import loadingDockImg from '../assets/images/loading-dock.jpg';
import warehouseRacksImg from '../assets/images/warehouse-racks.jpg';
import freightTruckImg from '../assets/images/freight-truck.jpg';

gsap.registerPlugin(ScrollTrigger);

const DEMO_PREVIEW_ROWS = {
  suppliers: [
    { id: 'DEMO-SUP-02', name: 'Shenzhen MicroFab (Demo)', lane: 'CN -> US East', prob: 74, delay: '+5.4d', risk: 'high' },
    { id: 'DEMO-SUP-08', name: 'Jurong Valve Works (Demo)', lane: 'SG -> US West', prob: 69, delay: '+4.8d', risk: 'high' },
    { id: 'DEMO-SUP-04', name: 'Busan Precision (Demo)', lane: 'KR -> US West', prob: 38, delay: '+1.9d', risk: 'medium' },
    { id: 'DEMO-SUP-01', name: 'Nordic Maritime Metals (Demo)', lane: 'DE -> NL Rail', prob: 14, delay: '+0.3d', risk: 'low' },
  ],
  shipments: [
    { id: 'DEMO-SHP-410', mode: 'Ocean Freight', route: 'Shenzhen -> Savannah', eta: '2026-12-22', forecast: '2026-12-28', status: 'Delayed' },
    { id: 'DEMO-SHP-411', mode: 'Air Cargo', route: 'Kobe -> Savannah', eta: '2026-12-16', forecast: '2026-12-16', status: 'On Track' },
    { id: 'DEMO-SHP-412', mode: 'Rail Freight', route: 'Hamburg -> Rotterdam', eta: '2026-12-15', forecast: '2026-12-16', status: 'In Transit' },
    { id: 'DEMO-SHP-413', mode: 'Road Freight', route: 'Monterrey -> Houston', eta: '2026-12-14', forecast: '2026-12-18', status: 'At Risk' },
  ],
};

export const LandingPage: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const reducedMotion = useReducedMotion();
  const processLineRef = useRef<HTMLDivElement | null>(null);
  const processSectionRef = useRef<HTMLElement | null>(null);

  const [previewTab, setPreviewTab] = useState<'suppliers' | 'shipments'>('suppliers');
  const [infoModal, setInfoModal] = useState<'contact' | 'privacy' | 'terms' | null>(null);

  useEffect(() => {
    if (reducedMotion || !processLineRef.current || !processSectionRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        processLineRef.current,
        { scaleX: 0, transformOrigin: 'left center' },
        {
          scaleX: 1,
          duration: 1.1,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: processSectionRef.current,
            start: 'top 72%',
            once: true,
          },
        }
      );
    }, processSectionRef);
    return () => ctx.revert();
  }, [reducedMotion]);

  const controlCenterPath = isAuthenticated ? '/app' : '/login';

  return (
    <div className="min-h-screen bg-[#101916] text-[#F3F2EC]">
      {/* Top Navigation */}
      <motion.header
        initial={reducedMotion ? false : { opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: industrialEase }}
        className="fixed inset-x-0 top-0 z-40 border-b border-white/10 bg-[#101916]/85 backdrop-blur-sm"
      >
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between px-6 lg:px-10">
          <Link to="/" aria-label="SupplyGuard Home">
            <SupplyGuardLogo theme="dark" />
          </Link>

          <nav className="hidden items-center gap-8 text-xs font-medium uppercase tracking-[0.14em] text-[#F3F2EC]/80 lg:flex">
            <a href="#platform" className="transition-colors hover:text-[#E6A34A]">Platform</a>
            <a href="#intelligence" className="transition-colors hover:text-[#E6A34A]">Intelligence</a>
            <a href="#solutions" className="transition-colors hover:text-[#E6A34A]">Solutions</a>
            <a href="#insights" className="transition-colors hover:text-[#E6A34A]">Insights</a>
            <a href="#about" className="transition-colors hover:text-[#E6A34A]">About</a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#F3F2EC]/85 transition-colors hover:text-white"
            >
              {isAuthenticated ? 'Workspace' : 'Login'}
            </Link>
            <Link
              to={isAuthenticated ? '/app' : '/register'}
              className="border border-[#E6A34A] bg-[#E6A34A] px-4 py-2 text-xs font-bold uppercase tracking-[0.12em] text-[#101916] transition-transform hover:-translate-y-0.5 hover:bg-[#ebb161]"
            >
              {isAuthenticated ? 'Control Center' : 'Get Started'}
            </Link>
          </div>
        </div>
      </motion.header>

      {/* HERO SECTION */}
      <section className="relative flex min-h-screen flex-col justify-between overflow-hidden pt-20">
        <motion.div
          initial={reducedMotion ? false : { scale: 1.0 }}
          animate={reducedMotion ? {} : { scale: 1.07 }}
          transition={{ duration: 18, ease: 'linear' }}
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${heroPortImg})` }}
          aria-hidden="true"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(105deg, rgba(16,25,22,0.92) 0%, rgba(16,25,22,0.72) 52%, rgba(16,25,22,0.52) 100%)',
          }}
          aria-hidden="true"
        />

        <div className="relative z-10 mx-auto flex w-full max-w-[1400px] flex-1 flex-col justify-center px-6 py-20 lg:px-10">
          <motion.div
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
            className="mb-6 inline-flex w-fit items-center gap-2.5 border border-[#89967A]/40 bg-[#101916]/70 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#89967A]"
          >
            <span className="h-1.5 w-1.5 bg-[#E6A34A]" />
            See the Risk Before the Disruption
          </motion.div>

          <h1 className="max-w-4xl font-display text-4xl font-extrabold leading-[1.03] tracking-tight text-[#F3F2EC] sm:text-6xl lg:text-7xl">
            <motion.span
              custom={0}
              initial={reducedMotion ? false : 'hidden'}
              animate="visible"
              variants={lineRevealVariant}
              className="block"
            >
              THE WORLD MOVES.
            </motion.span>
            <motion.span
              custom={1}
              initial={reducedMotion ? false : 'hidden'}
              animate="visible"
              variants={lineRevealVariant}
              className="mt-1 block text-[#E6A34A]"
            >
              WE PREDICT WHAT STOPS IT.
            </motion.span>
          </h1>

          <motion.p
            initial={reducedMotion ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.3, ease: industrialEase }}
            className="mt-7 max-w-2xl text-base leading-relaxed text-[#F3F2EC]/80 sm:text-lg"
          >
            Anticipate supply chain disruption, understand supplier reliability and make confident decisions before delays affect your business.
          </motion.p>

          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.45, ease: industrialEase }}
            className="mt-10 flex flex-wrap items-center gap-4"
          >
            <Link
              to={controlCenterPath}
              className="group inline-flex items-center gap-3 bg-[#E6A34A] px-7 py-4 text-xs font-bold uppercase tracking-[0.14em] text-[#101916] transition-all hover:bg-[#ebb161]"
            >
              Enter Control Center
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <a
              href="#intelligence"
              className="inline-flex items-center gap-3 border border-white/25 bg-[#19241F]/70 px-7 py-4 text-xs font-semibold uppercase tracking-[0.14em] text-[#F3F2EC] transition-colors hover:border-[#89967A] hover:bg-[#19241F]"
            >
              Explore Intelligence
              <ArrowUpRight className="h-4 w-4 text-[#E6A34A]" />
            </a>
          </motion.div>
        </div>

        {/* Bottom Information Strip + Scroll Indicator */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.55, ease: industrialEase }}
          className="relative z-10 border-t border-white/15 bg-[#101916]/90"
        >
          <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-4 px-6 py-4 lg:px-10">
            <div className="flex flex-wrap items-center gap-4 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#89967A]">
              <span>SUPPLIER INTELLIGENCE</span>
              <span className="text-[#E6A34A]">/</span>
              <span>DELIVERY FORECASTING</span>
              <span className="text-[#E6A34A]">/</span>
              <span>DISRUPTION MONITORING</span>
            </div>
            <a
              href="#about"
              className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#F3F2EC]/70 transition-colors hover:text-[#E6A34A]"
            >
              Scroll
              <ArrowDown className="h-3.5 w-3.5 animate-bounce" />
            </a>
          </div>
        </motion.div>
      </section>

      {/* SECTION A: THE SUPPLY CHAIN PROBLEM */}
      <section id="about" className="border-t border-[#26342E] bg-[#F3F2EC] py-24 text-[#252B27]">
        <div className="mx-auto grid max-w-[1400px] gap-12 px-6 lg:grid-cols-12 lg:px-10">
          <div className="lg:col-span-5 flex flex-col justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#244A3B]">
                00 / THE OPERATIONAL REALITY
              </p>
              <h2 className="mt-4 font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-[#252B27] sm:text-5xl">
                One delayed shipment can change everything.
              </h2>
              <p className="mt-6 text-base leading-relaxed text-[#252B27]/80">
                Modern supply networks fail quietly at first—an unannounced lead-time drift, a congested transshipment berth, a single-source component shortage—until production lines halt.
              </p>
            </div>

            <div className="mt-10 divide-y divide-[#DCDAD0] border-y border-[#DCDAD0]">
              {[
                {
                  title: 'Supplier Delays',
                  desc: 'Gradual fulfillment slippage compounds across multi-tier procurement schedules before ERP systems raise flags.',
                },
                {
                  title: 'Transportation Disruption',
                  desc: 'Port berth bottlenecks, customs holds, and corridor congestion turn routine ocean and road lanes into critical bottlenecks.',
                },
                {
                  title: 'Inventory Shortages',
                  desc: 'Static reorder thresholds ignore incoming shipment risk, leaving safety buffers exposed right before peak demand.',
                },
                {
                  title: 'Unreliable Lead Times',
                  desc: 'High lead-time variance forces costly emergency air freight or idle assembly capacity.',
                },
              ].map((item) => (
                <div key={item.title} className="py-4">
                  <h3 className="font-display text-sm font-bold uppercase tracking-[0.08em] text-[#244A3B]">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-[#252B27]/75">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-12 gap-4">
            <div className="col-span-12 sm:col-span-7 overflow-hidden border border-[#DCDAD0]">
              <img
                src={loadingDockImg}
                alt="Freight loading dock cargo operations"
                className="h-80 w-full object-cover sm:h-full"
              />
            </div>
            <div className="col-span-12 sm:col-span-5 flex flex-col gap-4">
              <div className="overflow-hidden border border-[#DCDAD0]">
                <img
                  src={freightTruckImg}
                  alt="Highway freight transport truck"
                  className="h-52 w-full object-cover"
                />
              </div>
              <div className="overflow-hidden border border-[#DCDAD0] flex-1">
                <img
                  src={warehouseRacksImg}
                  alt="Industrial warehouse pallet rack storage"
                  className="h-52 w-full object-cover sm:h-full"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION B: THE INTELLIGENCE PROCESS */}
      <section
        id="intelligence"
        ref={processSectionRef}
        className="border-t border-[#26342E] bg-[#101916] py-24"
      >
        <div className="mx-auto max-w-[1400px] px-6 lg:px-10">
          <div className="flex flex-col justify-between gap-6 border-b border-[#26342E] pb-10 lg:flex-row lg:items-end">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#E6A34A]">
                PREDICTIVE ARCHITECTURE
              </p>
              <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight sm:text-5xl">
                From Raw Manifests to Prescriptive Action
              </h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-[#8A928C]">
              Every prediction runs locally through calibrated scikit-learn, XGBoost, and Isolation Forest pipelines trained with chronological validation.
            </p>
          </div>

          <div className="relative mt-14">
            {/* Animated horizontal connection line on desktop */}
            <div
              ref={processLineRef}
              className="hidden lg:block absolute top-8 left-[8%] right-[8%] h-[2px] bg-[#E6A34A]/65"
              aria-hidden="true"
            />
            <div className="grid gap-8 lg:grid-cols-3">
              {[
                {
                  step: '01',
                  title: 'COLLECT',
                  desc: 'Analyze supplier reliability history, purchase order lead times, transport lanes, and warehouse stock exposure.',
                },
                {
                  step: '02',
                  title: 'PREDICT',
                  desc: 'Machine learning classifiers, delay regressors, and Isolation Forest models quantify disruption probability and arrival drift.',
                },
                {
                  step: '03',
                  title: 'RESPOND',
                  desc: 'Deliver explainable risk contributors, safety-stock warnings, and alternative supplier recommendations.',
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="relative border border-[#26342E] bg-[#19241F] p-8"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-10 w-16 items-center justify-center border border-[#E6A34A]/50 bg-[#101916] font-display text-sm font-extrabold tracking-[0.16em] text-[#E6A34A] tabular-nums">
                      {item.step}
                    </span>
                    <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#89967A]">
                      STAGE {item.step}
                    </span>
                  </div>
                  <h3 className="mt-6 font-display text-2xl font-bold tracking-tight text-[#F3F2EC]">
                    {item.step} — {item.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#8A928C]">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION C: PLATFORM CAPABILITIES (Asymmetric Layouts) */}
      <section id="platform" className="border-t border-[#26342E] bg-[#19241F] py-24">
        <div id="solutions" className="mx-auto max-w-[1400px] px-6 lg:px-10">
          <div className="mb-14">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#89967A]">
              CORE CAPABILITIES
            </p>
            <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight sm:text-5xl">
              Engineered for Industrial Procurement Teams
            </h2>
          </div>

          {/* Row 1: Wide feature + photographic anchor */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7 border border-[#26342E] bg-[#101916] grid sm:grid-cols-2">
              <div className="p-8 flex flex-col justify-between">
                <div>
                  <ShieldAlert className="h-5 w-5 text-[#E6A34A]" />
                  <h3 className="mt-5 font-display text-2xl font-bold">Supplier Risk Intelligence</h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#8A928C]">
                    Multi-factor reliability scoring combines on-time rate, fulfillment integrity, cancellation frequency, and Isolation Forest anomaly detection.
                  </p>
                </div>
                <span className="mt-6 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#89967A]">
                  01 / CONTINUOUS SCORING
                </span>
              </div>
              <div className="h-64 sm:h-auto overflow-hidden border-t sm:border-t-0 sm:border-l border-[#26342E]">
                <img src={portCranesImg} alt="Bremerhaven port container cranes" className="h-full w-full object-cover" />
              </div>
            </div>

            <div className="lg:col-span-5 border border-[#26342E] bg-[#101916] p-8 flex flex-col justify-between">
              <div>
                <Compass className="h-5 w-5 text-[#E6A34A]" />
                <h3 className="mt-5 font-display text-2xl font-bold">Delivery Delay Forecasting</h3>
                <p className="mt-3 text-sm leading-relaxed text-[#8A928C]">
                  Gradient-boosted regression models estimate expected delay days and calibrated confidence intervals before cargo leaves origin ports.
                </p>
              </div>
              <div className="mt-8 border-t border-[#26342E] pt-5 grid grid-cols-2 gap-4 tabular-nums">
                <div>
                  <span className="text-[11px] uppercase tracking-wider text-[#8A928C]">Prediction Window</span>
                  <p className="font-display text-2xl font-bold text-[#F3F2EC]">80% CI</p>
                </div>
                <div>
                  <span className="text-[11px] uppercase tracking-wider text-[#8A928C]">Validation Mode</span>
                  <p className="font-display text-2xl font-bold text-[#89967A]">Time-Split</p>
                </div>
              </div>
            </div>
          </div>

          {/* Row 2: 4 asymmetrical capability blocks */}
          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-4 border border-[#26342E] bg-[#101916] p-8">
              <Layers className="h-5 w-5 text-[#89967A]" />
              <h3 className="mt-4 font-display text-xl font-bold">Procurement Monitoring</h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#8A928C]">
                Enforce validated purchase order lifecycle transitions from draft through confirmed, shipped, delayed, and delivered states.
              </p>
            </div>

            <div className="lg:col-span-4 border border-[#26342E] bg-[#101916] p-8">
              <Truck className="h-5 w-5 text-[#89967A]" />
              <h3 className="mt-4 font-display text-xl font-bold">Shipment Performance Analysis</h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#8A928C]">
                Monitor multi-modal ocean, rail, road, and air corridors with milestone event timelines and verified coordinate route maps.
              </p>
            </div>

            <div className="lg:col-span-4 border border-[#26342E] bg-[#101916] p-8">
              <CheckCircle2 className="h-5 w-5 text-[#E6A34A]" />
              <h3 className="mt-4 font-display text-xl font-bold">Decision Support</h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#8A928C]">
                Receive transparent recommendations pairing ML risk probabilities with qualified backup suppliers and expedite triggers.
              </p>
            </div>
          </div>

          {/* Row 3: Wide Inventory Shortage strip with container ship image */}
          <div className="mt-6 grid border border-[#26342E] bg-[#101916] lg:grid-cols-12">
            <div className="lg:col-span-5 h-64 lg:h-auto overflow-hidden border-b lg:border-b-0 lg:border-r border-[#26342E]">
              <img src={containerShipImg} alt="Container ship cargo unloading operations" className="h-full w-full object-cover" />
            </div>
            <div className="lg:col-span-7 p-8 lg:p-10 flex flex-col justify-center">
              <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#E6A34A]">
                INVENTORY EXPOSURE ENGINE
              </span>
              <h3 className="mt-3 font-display text-2xl font-bold sm:text-3xl">
                Inventory Shortage Prediction
              </h3>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#8A928C]">
                Calculates real-time days-of-supply by reconciling current warehouse stock, reserved allocations, and incoming purchase orders adjusted for ML-predicted transit delays.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION D: OPERATIONS PREVIEW (Clearly Labelled Demonstration Data) */}
      <section id="insights" className="border-t border-[#26342E] bg-[#101916] py-24">
        <div className="mx-auto max-w-[1400px] px-6 lg:px-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 border border-[#E6A34A]/50 bg-[#E6A34A]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[#E6A34A]">
                DEMONSTRATION DATA PREVIEW
              </div>
              <h2 className="mt-4 font-display text-3xl font-extrabold tracking-tight sm:text-5xl">
                Inside the Operations Control Center
              </h2>
            </div>

            <div className="flex border border-[#26342E] bg-[#19241F]">
              <button
                type="button"
                onClick={() => setPreviewTab('suppliers')}
                className={`px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] transition-colors ${
                  previewTab === 'suppliers' ? 'bg-[#244A3B] text-white' : 'text-[#8A928C] hover:text-white'
                }`}
              >
                Supplier Risk Matrix
              </button>
              <button
                type="button"
                onClick={() => setPreviewTab('shipments')}
                className={`px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] transition-colors ${
                  previewTab === 'shipments' ? 'bg-[#244A3B] text-white' : 'text-[#8A928C] hover:text-white'
                }`}
              >
                Delivery Forecast
              </button>
            </div>
          </div>

          {/* Sample Control Room Frame */}
          <div className="mt-10 border border-[#26342E] bg-[#19241F]">
            {/* Horizontal Metric Strip */}
            <div className="grid grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#26342E] border-b border-[#26342E] lg:grid-cols-5">
              {[
                { label: 'Demo Health Index', value: '78.4 / 100', tone: 'text-[#89967A]' },
                { label: 'High-Risk Suppliers', value: '2 / 8', tone: 'text-[#D65C54]' },
                { label: 'Active Orders Monitored', value: '8', tone: 'text-[#F3F2EC]' },
                { label: 'Mean Forecast Delay', value: '+2.9d', tone: 'text-[#E6A34A]' },
                { label: 'Environment Label', value: 'DEMO SAMPLE', tone: 'text-[#E6A34A]' },
              ].map((stat) => (
                <div key={stat.label} className="p-5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8A928C]">
                    {stat.label}
                  </p>
                  <p className={`mt-2 font-display text-2xl font-bold tabular-nums ${stat.tone}`}>
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="overflow-x-auto p-6">
              {previewTab === 'suppliers' ? (
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#26342E] text-[11px] uppercase tracking-[0.14em] text-[#8A928C]">
                      <th className="pb-3 pr-4">Demo ID</th>
                      <th className="pb-3 pr-4">Supplier (Demonstration)</th>
                      <th className="pb-3 pr-4">Corridor</th>
                      <th className="pb-3 pr-4">Disruption Prob</th>
                      <th className="pb-3 pr-4">Forecast Delay</th>
                      <th className="pb-3">Risk Tier</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#26342E]/70 tabular-nums">
                    {DEMO_PREVIEW_ROWS.suppliers.map((row) => (
                      <tr key={row.id}>
                        <td className="py-3.5 pr-4 font-mono text-xs text-[#89967A]">{row.id}</td>
                        <td className="py-3.5 pr-4 font-medium text-[#F3F2EC]">{row.name}</td>
                        <td className="py-3.5 pr-4 text-[#8A928C]">{row.lane}</td>
                        <td className="py-3.5 pr-4 font-semibold">{row.prob}%</td>
                        <td className="py-3.5 pr-4 text-[#E6A34A]">{row.delay}</td>
                        <td className="py-3.5">
                          <span
                            className={`inline-block border px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider ${
                              row.risk === 'high'
                                ? 'border-[#D65C54]/50 text-[#D65C54]'
                                : row.risk === 'medium'
                                ? 'border-[#E6A34A]/50 text-[#E6A34A]'
                                : 'border-[#89967A]/50 text-[#89967A]'
                            }`}
                          >
                            {row.risk}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#26342E] text-[11px] uppercase tracking-[0.14em] text-[#8A928C]">
                      <th className="pb-3 pr-4">Demo Shipment</th>
                      <th className="pb-3 pr-4">Mode</th>
                      <th className="pb-3 pr-4">Lane</th>
                      <th className="pb-3 pr-4">Scheduled ETA</th>
                      <th className="pb-3 pr-4">ML Forecast ETA</th>
                      <th className="pb-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#26342E]/70 tabular-nums">
                    {DEMO_PREVIEW_ROWS.shipments.map((row) => (
                      <tr key={row.id}>
                        <td className="py-3.5 pr-4 font-mono text-xs text-[#89967A]">{row.id}</td>
                        <td className="py-3.5 pr-4">{row.mode}</td>
                        <td className="py-3.5 pr-4 text-[#8A928C]">{row.route}</td>
                        <td className="py-3.5 pr-4">{row.eta}</td>
                        <td className="py-3.5 pr-4 font-semibold text-[#E6A34A]">{row.forecast}</td>
                        <td className="py-3.5 text-xs font-semibold uppercase tracking-wider">{row.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION E: CALL TO ACTION */}
      <section className="border-t border-[#26342E] bg-[#244A3B] py-24 text-[#F3F2EC]">
        <div className="mx-auto flex max-w-[1400px] flex-col items-start justify-between gap-10 px-6 lg:flex-row lg:items-center lg:px-10">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#E6A34A]">
              OPERATIONAL READINESS
            </p>
            <h2 className="mt-3 font-display text-4xl font-extrabold leading-tight tracking-tight sm:text-6xl">
              Don't Wait for the Delay.
              <br />
              Predict It.
            </h2>
          </div>
          <Link
            to={controlCenterPath}
            className="inline-flex items-center gap-3 bg-[#E6A34A] px-8 py-4 text-xs font-bold uppercase tracking-[0.16em] text-[#101916] transition-colors hover:bg-[#ebb161]"
          >
            Start Monitoring
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* SECTION F: FOOTER */}
      <footer className="border-t border-[#26342E] bg-[#101916] py-16 text-xs text-[#8A928C]">
        <div className="mx-auto grid max-w-[1400px] gap-10 px-6 sm:grid-cols-2 lg:grid-cols-4 lg:px-10">
          <div>
            <SupplyGuardLogo theme="dark" />
            <p className="mt-4 leading-relaxed">
              SupplyGuard is an Industrial Intelligence platform combining procurement operations with locally trained machine learning risk forecasting.
            </p>
          </div>
          <div>
            <h4 className="font-display text-[11px] font-bold uppercase tracking-[0.16em] text-[#F3F2EC]">Product</h4>
            <ul className="mt-3 space-y-2">
              <li><a href="#platform" className="hover:text-[#E6A34A]">Supplier Risk Intelligence</a></li>
              <li><a href="#platform" className="hover:text-[#E6A34A]">Delay Forecasting</a></li>
              <li><a href="#intelligence" className="hover:text-[#E6A34A]">ML Prediction Engine</a></li>
              <li><a href="#insights" className="hover:text-[#E6A34A]">Operations Preview</a></li>
            </ul>
          </div>
          <div>
            <h4 className="font-display text-[11px] font-bold uppercase tracking-[0.16em] text-[#F3F2EC]">Company</h4>
            <ul className="mt-3 space-y-2">
              <li><a href="#about" className="hover:text-[#E6A34A]">About SupplyGuard</a></li>
              <li>
                <button type="button" onClick={() => setInfoModal('contact')} className="hover:text-[#E6A34A]">
                  Contact Operations
                </button>
              </li>
              <li><Link to="/login" className="hover:text-[#E6A34A]">Control Center Login</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-display text-[11px] font-bold uppercase tracking-[0.16em] text-[#F3F2EC]">Governance</h4>
            <ul className="mt-3 space-y-2">
              <li>
                <button type="button" onClick={() => setInfoModal('privacy')} className="hover:text-[#E6A34A]">
                  Privacy Policy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setInfoModal('terms')} className="hover:text-[#E6A34A]">
                  Terms of Service
                </button>
              </li>
            </ul>
          </div>
        </div>
        <div className="mx-auto mt-12 flex max-w-[1400px] flex-wrap items-center justify-between gap-4 border-t border-[#26342E] px-6 pt-6 lg:px-10">
          <p>© {new Date().getFullYear()} SupplyGuard Logistics Intelligence. All rights reserved.</p>
          <p>See the Risk Before the Disruption.</p>
        </div>
      </footer>

      <Modal
        open={infoModal !== null}
        onClose={() => setInfoModal(null)}
        theme="dark"
        title={
          infoModal === 'contact'
            ? 'Contact SupplyGuard Operations'
            : infoModal === 'privacy'
            ? 'Privacy & Telemetry Governance'
            : 'Terms of Operational Use'
        }
      >
        {infoModal === 'contact' && (
          <div className="space-y-3 text-sm text-[#F3F2EC]/85">
            <p>SupplyGuard Enterprise Risk Engineering</p>
            <p className="text-[#8A928C]">Operations Desk: ops-intelligence@supplyguard.io</p>
            <p className="text-[#8A928C]">All machine learning models execute locally inside your isolated backend environment with zero external paid AI calls.</p>
          </div>
        )}
        {infoModal === 'privacy' && (
          <p className="text-sm leading-relaxed text-[#F3F2EC]/85">
            Procurement, supplier, and shipment telemetry remains strictly within your configured PostgreSQL database. Predictions are computed locally via persisted Joblib models and recorded with full audit logging.
          </p>
        )}
        {infoModal === 'terms' && (
          <p className="text-sm leading-relaxed text-[#F3F2EC]/85">
            SupplyGuard predictive indicators and anomaly warnings support human procurement judgment. Anomaly alerts denote statistical deviations and should be reviewed alongside carrier confirmations.
          </p>
        )}
      </Modal>
    </div>
  );
};
