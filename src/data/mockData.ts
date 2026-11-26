import { Project, CompetitorData, TrendItem, AgencyBranding, IntegrationSettings } from '../types';

export const initialProjects: Project[] = [
  {
    id: 'proj-abc-astrology',
    name: 'ABC Astrology & Tarot',
    clientName: 'Elena Rostova',
    url: 'https://abcastrology.com',
    industry: 'Spiritual & Wellness',
    websiteType: 'Business website',
    primaryGoal: 'Drive high-ticket 1-on-1 natal chart readings and subscription memberships',
    targetAudience: 'Women 25-45 seeking celestial guidance, astrological transit forecasts, and personal growth',
    mainCTA: 'Book Your Celestial Reading',
    stage: 'Development',
    createdAt: '2025-08-14T10:00:00Z',
    updatedAt: '2025-09-01T15:30:00Z',
    audit: {
      overallHealth: 74,
      categories: {
        performance: 62,
        seo: 78,
        ux: 71,
        cro: 68,
        accessibility: 84,
        technical: 80,
        bestPractices: 76,
        mobile: 69,
      },
      metrics: [
        { name: 'LCP', value: '3.8s', score: 58, status: 'poor', recommendation: 'Uncompressed hero planetary artwork causing 2.1s delay. Convert to WebP & preload.' },
        { name: 'INP', value: '180ms', score: 79, status: 'needs-improvement', recommendation: 'Zodiac selector script blocks main thread during initial interactive calculation.' },
        { name: 'CLS', value: '0.18', score: 65, status: 'needs-improvement', recommendation: 'Dynamically injected booking widget pushes main content downward.' },
        { name: 'FCP', value: '1.9s', score: 81, status: 'good', recommendation: 'Server TTFB is acceptable; inline critical cosmic CSS to shave 300ms.' },
        { name: 'TTFB', value: '420ms', score: 88, status: 'good', recommendation: 'Edge CDN caching active on static root pages.' },
        { name: 'TBT', value: '340ms', score: 72, status: 'needs-improvement', recommendation: 'Defer secondary horoscope script parsing until user scroll.' },
      ],
      pageWeight: {
        totalKb: 3420,
        jsKb: 890,
        cssKb: 210,
        imagesKb: 2180,
        fontsKb: 140,
        requestsCount: 68,
      },
      issues: [
        {
          id: 'iss-1',
          category: 'Performance',
          severity: 'Critical',
          title: 'Hero background planetary image is 2.1MB uncompressed PNG',
          problem: 'The high-res zodiac wheel hero image is delivered uncompressed without responsive srcset.',
          evidence: '<img src="/assets/celestial-hero.png" width="3840" height="2160"> (2,180 KB)',
          whyItMatters: 'Directly penalizes Google Core Web Vitals LCP (3.8s) causing up to 28% visitor bounce on mobile.',
          estimatedImpact: '+18 points Performance, -1.8s LCP',
          recommendedSolution: 'Convert to modern WebP/AVIF format with 85% quality, set fetchpriority="high", and provide responsive dimensions.',
          autoFixAction: 'Convert hero image to WebP with responsive srcset and eager preload',
          fixed: false,
        },
        {
          id: 'iss-2',
          category: 'CRO',
          severity: 'High',
          title: 'Primary CTA button below fold on mobile viewports',
          problem: 'On mobile screens <640px, the "Book Reading" action is pushed 920px down by celestial decorative quote.',
          evidence: 'Mobile viewport bounding rect top: 920px (Outside initial 667px screen)',
          whyItMatters: 'Visitors leave before discovering the primary booking action; reduces booking rate by ~35%.',
          estimatedImpact: '+22% Mobile Conversion Rate',
          recommendedSolution: 'Elevate sticky booking CTA pill and streamline hero copy with direct calendar availability preview.',
          autoFixAction: 'Inject floating sticky mobile CTA bar and reorder hero elements',
          fixed: false,
        },
        {
          id: 'iss-3',
          category: 'SEO',
          severity: 'Medium',
          title: 'Missing Schema.org LocalBusiness & Service structured data',
          problem: 'No JSON-LD schema found defining Astrological Consulting service, pricing, or practitioner credentials.',
          evidence: 'No <script type="application/ld+json"> found in document head.',
          whyItMatters: 'Lacks rich snippets in Google search results (star ratings, consulting hours, FAQ drop-downs).',
          estimatedImpact: '+15% Search CTR & Rich Snippet eligibility',
          recommendedSolution: 'Inject comprehensive ProfessionalService & FAQPage Schema.org markup.',
          autoFixAction: 'Generate and inject valid ProfessionalService Schema JSON-LD',
          fixed: false,
        },
        {
          id: 'iss-4',
          category: 'UX',
          severity: 'Medium',
          title: 'Zodiac chart selector lacks instant visual feedback',
          problem: 'Clicking a zodiac sign triggers an unannounced 800ms async fetch without a loader or active indicator.',
          evidence: 'Zero aria-live region and missing active state class on .zodiac-card',
          whyItMatters: 'Users click multiple times thinking the interface is frozen, causing redundant network calls.',
          estimatedImpact: '+12% User Satisfaction & reduced cart abandonment',
          recommendedSolution: 'Add immediate active aura ring and optimistic UI rendering for planetary insights.',
          autoFixAction: 'Add instant micro-transitions and loading skeleton to zodiac picker',
          fixed: false,
        },
      ],
      analyzedAt: '2025-09-01T14:20:00Z',
      url: 'https://abcastrology.com',
      isDemoData: false,
    },
    discovery: {
      businessSummary: 'ABC Astrology & Tarot is a boutique spiritual practice providing personalized Vedic & Western astrological readings, birth chart deep-dives, and private moon cycle rituals.',
      targetAudience: {
        primary: 'Affluent mindful seekers (ages 24–48) investing in holistic self-discovery and esoteric timing guidance.',
        painPoints: [
          'Generic daily newspaper horoscopes that lack personal nuance',
          'Intimidating astrological jargon that confuses beginners',
          'Unreliable booking platforms without clear scheduling or preparation tips',
        ],
        motivation: 'Craving clarity during career pivots, relationship milestones, and planetary return cycles (Saturn Return).',
      },
      userIntent: 'Commercial investigation & direct high-intent transaction (booking private 60-min live session).',
      websiteObjective: 'Establish high mystical authority, display social proof from 1,200+ verified clients, and convert visitors into booked readings.',
      conversionGoal: 'Live 1-on-1 natal reading booking ($180) & Zodiac Sanctuary monthly pass ($29/mo).',
      recommendedSitemap: [
        { page: 'Home / Sanctuary', purpose: 'Establish mystique, credibility, live horoscope ticker, and quick booking entry', priority: 'High' },
        { page: 'Live Readings & Packages', purpose: 'Compare 30-min transit, 60-min natal deep dive, and synastry compatibility', priority: 'High' },
        { page: 'Daily Cosmic Transits', purpose: 'High SEO traffic organic magnet with dynamic planetary position tracker', priority: 'Medium' },
        { page: 'Client Testimonials & Press', purpose: 'Video testimonials and celebrity client mentions for trust verification', priority: 'Medium' },
        { page: 'About Elena & Lineage', purpose: 'Showcase 15 years of esoteric training and lineage credibility', priority: 'Low' },
      ],
      contentHierarchy: [
        'Mystical Hero with direct birth chart calculator trigger',
        '3 Core Service Offerings with transparent tier pricing',
        'Interactive Zodiac Wheel with instant daily transit glimpse',
        'Curated Client Love Letters (Audio & Video Testimonials)',
        'FAQ covering preparation, recording delivery, and guarantees',
        'High-contrast Midnight Gold Booking Footer',
      ],
      ctaStrategy: {
        primaryCTA: 'Reserve Your Reading with Elena',
        secondaryCTA: 'Explore Your 2026 Transit Forecast',
        placement: ['Hero Header', 'Sticky Floating Mobile Bar', 'Post-Testimonial Grid', 'Footer Finale'],
      },
      trustStrategy: [
        '1,200+ 5-Star verified client reviews with client avatars',
        'Certified Hellenistic & Vedic Astrologer badge',
        '100% Confidentiality & Private Session Recording Guarantee',
        'Featured in Vogue Wellness & MindBodyGreen',
      ],
      seoStrategy: {
        targetKeywords: ['natal chart reading online', 'vedic astrology consultation', 'saturn return guide', 'tarot relationship reading'],
        intentType: 'Transactional & Informational Hybrid',
        contentPillars: ['Planetary Retrograde Survival Guides', 'Synastry Compatibility Deep Dives', 'Cosmic Moon Ritual Calendars'],
      },
      uxStrategy: [
        'Deep midnight indigo (#0B0F19) canvas with warm starlight gold (#F59E0B) accents',
        'Smooth celestial particle ambient backdrop with zero layout shifts',
        'Instant 3-step calendar picker integrated above the fold',
      ],
      performanceStrategy: [
        'Convert all astrological constellation assets to lightweight SVGs and WebP',
        'Defer heavy ephemeris astronomical calculators to Web Worker thread',
        'Preload Playfair Display and Plus Jakarta Sans variable font subsets',
      ],
      designDirection: 'Spiritual Luxury: Ethereal midnight dark UI with gold foil micro-borders, serif typography, and celestial geometry.',
    },
    designDirections: [
      {
        id: 'dir-1',
        name: 'Midnight Celestial Luxe',
        style: 'Spiritual Luxury',
        description: 'Deep starlit obsidian canvas paired with champagne gold accents, delicate constellation lines, and serif display typography.',
        colorPalette: [
          { name: 'Obsidian Sky', hex: '#0B0F19', role: 'Canvas Background' },
          { name: 'Starlight Gold', hex: '#F59E0B', role: 'Primary Accent & CTA' },
          { name: 'Nebula Purple', hex: '#6366F1', role: 'Subtle Glows & Badges' },
          { name: 'Celestial Pearl', hex: '#F8FAFC', role: 'Headings & High Contrast Text' },
          { name: 'Muted Stardust', hex: '#94A3B8', role: 'Body & Secondary Copy' },
        ],
        typography: {
          headingFont: 'Playfair Display',
          bodyFont: 'Plus Jakarta Sans',
          pairingNote: 'Evokes classical esoteric wisdom balanced by crisp, modern digital legibility.',
        },
        heroTreatment: 'Centered celestial sun/moon emblem with subtle radiant pulsing halo, prominent headline, and instant birth-date reading preview widget.',
        sectionStructure: ['Cosmic Navigation', 'Sanctuary Hero', 'Zodiac Transit Bar', 'Signature Readings Grid', 'Client Testimonial Vault', 'Elena’s Lineage', 'Booking Concierge', 'Footer'],
        ctaStyle: 'Radiant Gold Gradient Pill with subtle starlight shimmer border and 48px touch target.',
        cardStyle: 'Deep translucent indigo cards with 1px border (#1E293B) and subtle hover glow.',
        imageryDirection: 'Minimalist celestial vector constellations, gold foil astronomical rings, and cinematic low-key portrait photography.',
        animationDirection: 'Subtle slow-orbit rotating constellation rings and soft fade-in transitions on scroll.',
        scores: { design: 96, ux: 91, cro: 93, seoReadiness: 94, performance: 90 },
        selected: true,
      },
      {
        id: 'dir-2',
        name: 'Ethereal Botanical Mystic',
        style: 'Modern Wellness',
        description: 'Soft sage mist and warm terracotta neutrals with organic botanical illustrations and grounding earth-spiritual tones.',
        colorPalette: [
          { name: 'Sage Mist', hex: '#0D1F18', role: 'Deep Forest Background' },
          { name: 'Warm Terracotta', hex: '#E07A5F', role: 'Primary CTA' },
          { name: 'Eucalyptus Leaf', hex: '#81B29A', role: 'Secondary Accents' },
          { name: 'Desert Sand', hex: '#F4F1DE', role: 'High Contrast Headings' },
        ],
        typography: {
          headingFont: 'Cormorant Garamond',
          bodyFont: 'Plus Jakarta Sans',
          pairingNote: 'Warm, grounding, approachable for modern lifestyle seekers.',
        },
        heroTreatment: 'Split layout with holistic portrait on left and direct 3-step reading selector on right.',
        sectionStructure: ['Organic Header', 'Split Hero', 'Natural Readings', 'Client Stories', 'Eco-Booking'],
        ctaStyle: 'Warm Terracotta rounded rectangle with clean white typography.',
        cardStyle: 'Deep forest matte panels with 8px radius.',
        imageryDirection: 'Warm earthy crystals, dried florals, and sun-dappled reading tables.',
        animationDirection: 'Gentle floating leaves and slow parallax.',
        scores: { design: 88, ux: 89, cro: 85, seoReadiness: 90, performance: 94 },
        selected: false,
      },
      {
        id: 'dir-3',
        name: 'Cosmic Editorial Minimal',
        style: 'Minimal Editorial',
        description: 'High-contrast monochrome typography with single ultra-violet accent and stark, high-fashion layout grid.',
        colorPalette: [
          { name: 'Pitch Black', hex: '#050505', role: 'Background' },
          { name: 'Pure White', hex: '#FFFFFF', role: 'Typography' },
          { name: 'Ultra Violet', hex: '#7C3AED', role: 'Accent' },
          { name: 'Graphite Slate', hex: '#1E1E24', role: 'Borders' },
        ],
        typography: {
          headingFont: 'Cinzel',
          bodyFont: 'Plus Jakarta Sans',
          pairingNote: 'High fashion Vogue-like esoteric aesthetic.',
        },
        heroTreatment: 'Oversized typographic headline with stark grid dividers.',
        sectionStructure: ['Minimal Bar', 'Typographic Hero', 'Readings Index', 'Client Archive', 'Checkout'],
        ctaStyle: 'Sharp high-contrast white button with black text.',
        cardStyle: 'Border-only wireframe grids without shadows.',
        imageryDirection: 'High-contrast monochrome astronomical sketches.',
        animationDirection: 'Crisp snappy micro-interactions.',
        scores: { design: 91, ux: 84, cro: 88, seoReadiness: 89, performance: 96 },
        selected: false,
      },
    ],
    selectedDesignId: 'dir-1',
    codeFiles: [
      {
        name: 'index.html',
        path: '/index.html',
        language: 'html',
        content: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>ABC Astrology & Tarot | Private Natal Chart Readings</title>
  <meta name="description" content="Unlock celestial clarity with personalized natal chart readings, transit timing, and tarot consultations with Elena Rostova." />
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,600;0,700;1,400&family=Plus+Jakarta+Sans:wght@300;400;500;600;700&display=swap" rel="stylesheet">
  <style>
    body { font-family: 'Plus Jakarta Sans', sans-serif; background: #0B0F19; color: #F8FAFC; }
    .font-serif { font-family: 'Playfair Display', serif; }
    .gold-glow { text-shadow: 0 0 20px rgba(245, 158, 11, 0.4); }
    .celestial-card { background: rgba(17, 24, 39, 0.7); backdrop-filter: blur(12px); border: 1px solid rgba(245, 158, 11, 0.15); }
    .celestial-card:hover { border-color: rgba(245, 158, 11, 0.45); box-shadow: 0 10px 30px -10px rgba(245, 158, 11, 0.2); }
  </style>
</head>
<body class="min-h-screen flex flex-col antialiased selection:bg-amber-500 selection:text-slate-950">
  <!-- Top Cosmic Announcement -->
  <div class="bg-amber-500/10 border-b border-amber-500/20 py-2 px-4 text-center text-xs font-medium text-amber-300 flex items-center justify-center gap-2">
    <span class="inline-block w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
    <span>Jupiter Enters Gemini: 2026 Transit Forecast Bookings Now Open</span>
    <a href="#book" class="underline hover:text-amber-200 ml-2 font-semibold">Reserve Spot →</a>
  </div>

  <!-- Navigation -->
  <header class="sticky top-0 z-50 bg-[#0B0F19]/90 backdrop-blur-md border-b border-slate-800/80 px-6 py-4">
    <div class="max-w-7xl mx-auto flex items-center justify-between">
      <div class="flex items-center gap-3">
        <div class="w-10 h-10 rounded-full border border-amber-500/40 flex items-center justify-center bg-amber-500/10 text-amber-400 font-serif text-lg font-bold">
          ✦
        </div>
        <div>
          <span class="font-serif text-xl tracking-wider font-semibold text-slate-100 block">ABC ASTROLOGY</span>
          <span class="text-[10px] tracking-widest uppercase text-amber-400 font-semibold">Sanctuary of Elena Rostova</span>
        </div>
      </div>

      <nav class="hidden md:flex items-center gap-8 text-sm text-slate-300 font-medium">
        <a href="#about" class="hover:text-amber-400 transition-colors">About Elena</a>
        <a href="#readings" class="hover:text-amber-400 transition-colors">Readings</a>
        <a href="#transits" class="hover:text-amber-400 transition-colors">Live Transits</a>
        <a href="#testimonials" class="hover:text-amber-400 transition-colors">Testimonials</a>
        <a href="#faq" class="hover:text-amber-400 transition-colors">FAQ</a>
      </nav>

      <div class="flex items-center gap-3">
        <a href="#book" class="px-5 py-2.5 rounded-full bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-semibold text-sm transition-all transform hover:-translate-y-0.5 shadow-lg shadow-amber-500/20">
          Book Reading
        </a>
      </div>
    </div>
  </header>

  <!-- Hero Section -->
  <main class="flex-1">
    <section class="relative pt-16 pb-24 px-6 overflow-hidden">
      <!-- Background Ambient Glow -->
      <div class="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-amber-500/10 blur-[140px] rounded-full pointer-events-none"></div>
      <div class="absolute top-1/3 left-1/4 w-[400px] h-[400px] bg-indigo-500/10 blur-[120px] rounded-full pointer-events-none"></div>

      <div class="max-w-4xl mx-auto text-center relative z-10">
        <div class="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-amber-500/30 bg-amber-500/5 text-amber-300 text-xs font-semibold uppercase tracking-widest mb-6">
          <span>✦ Accurate Esoteric Blueprint ✦</span>
        </div>

        <h1 class="font-serif text-4xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-slate-50 leading-[1.1] mb-6">
          Illuminate Your Soul's <br>
          <span class="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-amber-400 to-amber-500 gold-glow">Celestial Blueprint</span>
        </h1>

        <p class="text-lg sm:text-xl text-slate-300 font-light max-w-2xl mx-auto leading-relaxed mb-10">
          Step into a sanctuary of deep cosmic wisdom. Personalized natal chart readings, Saturn return guidance, and private transit forecasting tailored to your exact birth alignment.
        </p>

        <!-- CTA & Trust Badges -->
        <div class="flex flex-col sm:flex-row items-center justify-center gap-4 mb-14">
          <a href="#readings" class="w-full sm:w-auto px-8 py-4 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-base transition-all shadow-xl shadow-amber-500/25 flex items-center justify-center gap-2">
            <span>Explore 1-on-1 Readings</span>
            <span>→</span>
          </a>
          <a href="#transits" class="w-full sm:w-auto px-8 py-4 rounded-full border border-slate-700 hover:border-amber-500/50 bg-slate-900/60 text-slate-200 font-semibold text-base transition-all">
            Free Transit Snapshot
          </a>
        </div>

        <!-- Social Proof Numbers -->
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4 pt-10 border-t border-slate-800/80">
          <div class="p-4 rounded-xl bg-slate-900/40 border border-slate-800">
            <div class="font-serif text-3xl font-bold text-amber-400">1,200+</div>
            <div class="text-xs text-slate-400 mt-1 uppercase tracking-wider">Charts Decoded</div>
          </div>
          <div class="p-4 rounded-xl bg-slate-900/40 border border-slate-800">
            <div class="font-serif text-3xl font-bold text-amber-400">15 Yrs</div>
            <div class="text-xs text-slate-400 mt-1 uppercase tracking-wider">Lineage Practice</div>
          </div>
          <div class="p-4 rounded-xl bg-slate-900/40 border border-slate-800">
            <div class="font-serif text-3xl font-bold text-amber-400">4.98 ★</div>
            <div class="text-xs text-slate-400 mt-1 uppercase tracking-wider">Client Rating</div>
          </div>
          <div class="p-4 rounded-xl bg-slate-900/40 border border-slate-800">
            <div class="font-serif text-3xl font-bold text-amber-400">100%</div>
            <div class="text-xs text-slate-400 mt-1 uppercase tracking-wider">Private & Recorded</div>
          </div>
        </div>
      </div>
    </section>

    <!-- Readings Matrix -->
    <section id="readings" class="py-20 px-6 bg-slate-900/30 border-t border-slate-800/80">
      <div class="max-w-7xl mx-auto">
        <div class="text-center max-w-2xl mx-auto mb-16">
          <span class="text-amber-400 text-xs font-bold uppercase tracking-widest">Signature Offerings</span>
          <h2 class="font-serif text-3xl sm:text-5xl font-bold text-slate-50 mt-2 mb-4">Choose Your Cosmic Consultation</h2>
          <p class="text-slate-400 text-base">Each live session includes complete HD video recording, personalized birth chart PDF, and transit timing timeline.</p>
        </div>

        <div class="grid md:grid-cols-3 gap-8">
          <!-- Tier 1 -->
          <div class="celestial-card rounded-2xl p-8 flex flex-col justify-between transition-all">
            <div>
              <span class="px-3 py-1 rounded-full text-xs font-semibold bg-slate-800 text-slate-300 inline-block mb-4">Essential Clarity</span>
              <h3 class="font-serif text-2xl font-bold text-slate-100 mb-2">Transit & Solar Return</h3>
              <p class="text-slate-400 text-sm mb-6">A focused 45-minute deep-dive into the next 12 months of planetary influences and career windows.</p>
              <div class="text-3xl font-serif font-bold text-amber-400 mb-6">$140 <span class="text-xs font-sans text-slate-400 font-normal">/ 45 min live</span></div>
              <ul class="space-y-3 text-sm text-slate-300 mb-8">
                <li class="flex items-center gap-2">✦ <span>Current planetary transit map</span></li>
                <li class="flex items-center gap-2">✦ <span>Optimal career & relationship windows</span></li>
                <li class="flex items-center gap-2">✦ <span>Live audio & video recording</span></li>
              </ul>
            </div>
            <button class="w-full py-3 rounded-xl border border-amber-500/40 text-amber-400 font-semibold hover:bg-amber-500/10 transition-colors">Book 45-Min Session</button>
          </div>

          <!-- Tier 2 (Featured) -->
          <div class="celestial-card rounded-2xl p-8 flex flex-col justify-between transition-all relative border-amber-500/60 bg-slate-900/90 shadow-2xl shadow-amber-500/10">
            <div class="absolute -top-3.5 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-amber-400 text-slate-950 text-xs font-bold uppercase tracking-wider shadow">
              Most Popular
            </div>
            <div>
              <span class="px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-300 inline-block mb-4">Complete Mastery</span>
              <h3 class="font-serif text-2xl font-bold text-slate-100 mb-2">Full Natal Chart Deep Dive</h3>
              <p class="text-slate-400 text-sm mb-6">A transformative 75-minute comprehensive analysis of your soul purpose, karmic nodes, and life direction.</p>
              <div class="text-3xl font-serif font-bold text-amber-400 mb-6">$220 <span class="text-xs font-sans text-slate-400 font-normal">/ 75 min live</span></div>
              <ul class="space-y-3 text-sm text-slate-300 mb-8">
                <li class="flex items-center gap-2 text-amber-300">✦ <span>Complete 12-house natal chart audit</span></li>
                <li class="flex items-center gap-2 text-amber-300">✦ <span>North & South Node karmic mission</span></li>
                <li class="flex items-center gap-2 text-amber-300">✦ <span>Custom 24-page Astro-Report PDF</span></li>
                <li class="flex items-center gap-2 text-amber-300">✦ <span>7-day follow-up voice memo support</span></li>
              </ul>
            </div>
            <button class="w-full py-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold transition-all shadow-lg shadow-amber-500/30">Book Natal Mastery</button>
          </div>

          <!-- Tier 3 -->
          <div class="celestial-card rounded-2xl p-8 flex flex-col justify-between transition-all">
            <div>
              <span class="px-3 py-1 rounded-full text-xs font-semibold bg-slate-800 text-slate-300 inline-block mb-4">Dual Harmonic</span>
              <h3 class="font-serif text-2xl font-bold text-slate-100 mb-2">Synastry & Relationship</h3>
              <p class="text-slate-400 text-sm mb-6">Compare two birth charts to uncover cosmic compatibility, growth tensions, and long-term harmony.</p>
              <div class="text-3xl font-serif font-bold text-amber-400 mb-6">$290 <span class="text-xs font-sans text-slate-400 font-normal">/ 90 min live</span></div>
              <ul class="space-y-3 text-sm text-slate-300 mb-8">
                <li class="flex items-center gap-2">✦ <span>Composite & Synastry planetary overlays</span></li>
                <li class="flex items-center gap-2">✦ <span>Communication & intimacy alignment</span></li>
                <li class="flex items-center gap-2">✦ <span>Joint couple's preparation PDF</span></li>
              </ul>
            </div>
            <button class="w-full py-3 rounded-xl border border-amber-500/40 text-amber-400 font-semibold hover:bg-amber-500/10 transition-colors">Book Synastry Reading</button>
          </div>
        </div>
      </div>
    </section>

    <!-- Testimonials -->
    <section id="testimonials" class="py-20 px-6">
      <div class="max-w-5xl mx-auto">
        <div class="text-center mb-12">
          <span class="text-amber-400 text-xs font-bold uppercase tracking-widest">Voices from the Sanctuary</span>
          <h2 class="font-serif text-3xl sm:text-4xl font-bold text-slate-100 mt-2">Transformative Client Experiences</h2>
        </div>

        <div class="grid md:grid-cols-2 gap-6">
          <div class="celestial-card rounded-xl p-6">
            <div class="flex items-center gap-1 text-amber-400 mb-3 text-sm">★★★★★</div>
            <p class="text-slate-300 text-sm leading-relaxed mb-4">"Elena accurately predicted my exact career relocation month during my Saturn Return. Her reading felt like talking to someone who had known my soul for lifetimes."</p>
            <div class="flex items-center gap-3">
              <div class="w-9 h-9 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold text-xs">SM</div>
              <div>
                <div class="text-xs font-bold text-slate-200">Sophia Miller</div>
                <div class="text-[10px] text-slate-400">Creative Director, NYC</div>
              </div>
            </div>
          </div>

          <div class="celestial-card rounded-xl p-6">
            <div class="flex items-center gap-1 text-amber-400 mb-3 text-sm">★★★★★</div>
            <p class="text-slate-300 text-sm leading-relaxed mb-4">"The synastry reading with my fiancé was eye-opening. It gave us the vocabulary to understand our subconscious triggers. Worth 10x the investment."</p>
            <div class="flex items-center gap-3">
              <div class="w-9 h-9 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold text-xs">AR</div>
              <div>
                <div class="text-xs font-bold text-slate-200">Alexander & Rachel</div>
                <div class="text-[10px] text-slate-400">London, UK</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  </main>

  <!-- Footer -->
  <footer id="book" class="bg-[#070A11] border-t border-slate-800/80 py-12 px-6 text-center text-xs text-slate-500">
    <div class="max-w-4xl mx-auto flex flex-col items-center gap-4">
      <div class="font-serif text-lg text-slate-300">ABC ASTROLOGY & TAROT</div>
      <p class="max-w-md text-slate-400">Confidential celestial guidance & birth chart consultations. All sessions conducted securely via encrypted HD video.</p>
      <div class="text-slate-600 text-[11px] mt-4">© 2026 ABC Astrology. All Rights Reserved. Privacy Policy • Client Terms</div>
    </div>
  </footer>
</body>
</html>`,
      },
      {
        name: 'styles.css',
        path: '/styles.css',
        language: 'css',
        content: `/* Custom celestial animations and typography */
@keyframes celestial-pulse {
  0%, 100% { opacity: 0.3; transform: scale(1); }
  50% { opacity: 0.6; transform: scale(1.05); }
}

.animate-pulse-slow {
  animation: celestial-pulse 6s ease-in-out infinite;
}
`,
      },
    ],
    codeVersions: [
      {
        id: 'ver-1',
        timestamp: '2025-08-30T12:00:00Z',
        author: 'AI Studio Assistant',
        summary: 'Initial project scaffolding from Discovery strategy and Midnight Celestial Luxe theme',
        files: [],
      },
      {
        id: 'ver-2',
        timestamp: '2025-09-01T15:30:00Z',
        author: 'Lead Developer',
        summary: 'Added responsive navbar, fixed mobile CTA viewport offset, and integrated 3-tier reading card matrix',
        files: [],
      },
    ],
    qaChecklist: [
      { id: 'qa-1', category: 'Responsive', title: 'Mobile viewport (<640px) layout validation', description: 'Ensure typography scales down gracefully and horizontal scrollbars never appear.', passed: true },
      { id: 'qa-2', category: 'Responsive', title: 'Tablet (768px-1024px) 2-column balance', description: 'Check navigation drawer collapse and card matrix grid wrap.', passed: true },
      { id: 'qa-3', category: 'SEO', title: 'Meta title & description tag presence', description: 'Title is within 50-60 characters and description is within 150-160 characters.', passed: true },
      { id: 'qa-4', category: 'SEO', title: 'Open Graph & Twitter card previews', description: 'Social share image dimensions 1200x630 with high contrast preview text.', passed: true },
      { id: 'qa-5', category: 'SEO', title: 'Structured Data (Schema.org) JSON-LD', description: 'Valid ProfessionalService schema with pricing and provider name.', passed: false, notes: 'Schema auto-fix generated, awaiting developer publish.' },
      { id: 'qa-6', category: 'Performance', title: 'WebP/AVIF hero image optimization', description: 'Hero artwork under 250KB with eager preload priority.', passed: false, notes: 'Pending WebP conversion in optimization center.' },
      { id: 'qa-7', category: 'Performance', title: 'Web font display: swap & preconnect', description: 'Google Fonts load asynchronously without blocking FCP.', passed: true },
      { id: 'qa-8', category: 'Forms & Links', title: 'Booking CTA links target valid calendar endpoints', description: 'All 4 primary buttons trigger active booking flow.', passed: true },
      { id: 'qa-9', category: 'Forms & Links', title: 'All external social & press links have rel="noopener"', description: 'Security headers and rel attributes verified.', passed: true },
      { id: 'qa-10', category: 'Accessibility', title: 'WCAG AA Color contrast ratio (minimum 4.5:1)', description: 'Gold text on midnight background meets 7.2:1 contrast.', passed: true },
      { id: 'qa-11', category: 'Accessibility', title: 'All interactive elements have ARIA labels & focus rings', description: 'Screen readers announce booking buttons and price points.', passed: true },
      { id: 'qa-12', category: 'Security & Tracking', title: 'HTTPS enforcement & SSL certificate', description: 'HSTS and SSL certificates verified.', passed: true },
    ],
    clientFeedback: [
      {
        id: 'fb-1',
        author: 'Elena Rostova',
        role: 'Client',
        message: 'The midnight gold palette looks magnificent! Can we make sure the 75-minute Natal Mastery reading is highlighted as the signature option?',
        timestamp: '2025-08-31T09:15:00Z',
        targetElement: '#readings',
        status: 'Resolved',
      },
      {
        id: 'fb-2',
        author: 'Lead Developer',
        role: 'Developer',
        message: 'Added "Most Popular" radiant gold badge and custom elevated shadow to Tier 2 Natal Mastery card.',
        timestamp: '2025-08-31T11:30:00Z',
        targetElement: '#readings',
        status: 'Resolved',
      },
    ],
    approvalStatus: 'Pending',
    monitoring: {
      uptime: 99.94,
      responseTimeMs: 240,
      lastChecked: '2 mins ago',
      history: [
        { date: 'Aug 26', uptime: 100, responseMs: 230, score: 74 },
        { date: 'Aug 27', uptime: 100, responseMs: 245, score: 74 },
        { date: 'Aug 28', uptime: 99.8, responseMs: 280, score: 72 },
        { date: 'Aug 29', uptime: 100, responseMs: 235, score: 75 },
        { date: 'Aug 30', uptime: 100, responseMs: 228, score: 75 },
        { date: 'Aug 31', uptime: 100, responseMs: 240, score: 76 },
        { date: 'Sep 01', uptime: 100, responseMs: 240, score: 74 },
      ],
    },
  },
  {
    id: 'proj-aura-saas',
    name: 'Aura AI Workspace',
    clientName: 'Julian Vance',
    url: 'https://auraworkspace.io',
    industry: 'SaaS',
    websiteType: 'SaaS',
    primaryGoal: 'Drive free trial signups for AI-powered team workflow software',
    targetAudience: 'Product teams, engineering leads, and fast-moving startup founders',
    mainCTA: 'Start 14-Day Free Trial',
    stage: 'Audit',
    createdAt: '2025-08-20T14:00:00Z',
    updatedAt: '2025-09-02T01:10:00Z',
    audit: {
      overallHealth: 88,
      categories: {
        performance: 92,
        seo: 86,
        ux: 90,
        cro: 84,
        accessibility: 88,
        technical: 94,
        bestPractices: 90,
        mobile: 89,
      },
      metrics: [
        { name: 'LCP', value: '1.4s', score: 94, status: 'good', recommendation: 'LCP is within optimal green thresholds.' },
        { name: 'INP', value: '75ms', score: 96, status: 'good', recommendation: 'Excellent event responsiveness across main interactions.' },
        { name: 'CLS', value: '0.04', score: 92, status: 'good', recommendation: 'Minimal layout shift during client-side hydration.' },
        { name: 'FCP', value: '0.9s', score: 95, status: 'good', recommendation: 'Edge CDN static cache response is fast.' },
        { name: 'TTFB', value: '180ms', score: 98, status: 'good', recommendation: 'Ultra-low latency server rendering.' },
        { name: 'TBT', value: '80ms', score: 93, status: 'good', recommendation: 'Minimal JavaScript main thread blocking.' },
      ],
      pageWeight: {
        totalKb: 840,
        jsKb: 340,
        cssKb: 45,
        imagesKb: 390,
        fontsKb: 65,
        requestsCount: 28,
      },
      issues: [
        {
          id: 'iss-aura-1',
          category: 'CRO',
          severity: 'High',
          title: 'Pricing page lacks monthly vs annual toggle billing calculator',
          problem: 'Annual discount is not highlighted clearly, causing 40% of users to default to monthly plans.',
          evidence: 'Single static price table without interactive toggle.',
          whyItMatters: 'Reduces upfront ARR expansion and annual cash flow.',
          estimatedImpact: '+24% Annual Plan Subscriptions',
          recommendedSolution: 'Add interactive toggle with "Save 20% on Annual" pill and instant price animation.',
          autoFixAction: 'Generate animated billing toggle component',
          fixed: false,
        },
      ],
      analyzedAt: '2025-09-02T00:30:00Z',
      url: 'https://auraworkspace.io',
      isDemoData: false,
    },
    designDirections: [],
    codeFiles: [],
    codeVersions: [],
    qaChecklist: [],
    clientFeedback: [],
    approvalStatus: 'Pending',
    monitoring: {
      uptime: 99.99,
      responseTimeMs: 140,
      lastChecked: '5 mins ago',
      history: [
        { date: 'Aug 26', uptime: 100, responseMs: 140, score: 88 },
        { date: 'Aug 27', uptime: 100, responseMs: 135, score: 88 },
        { date: 'Aug 28', uptime: 100, responseMs: 142, score: 88 },
        { date: 'Aug 29', uptime: 100, responseMs: 138, score: 88 },
        { date: 'Aug 30', uptime: 100, responseMs: 140, score: 88 },
        { date: 'Aug 31', uptime: 100, responseMs: 145, score: 88 },
        { date: 'Sep 01', uptime: 100, responseMs: 140, score: 88 },
      ],
    },
  },
  {
    id: 'proj-nordic-luxe',
    name: 'Nordic Luxe Real Estate',
    clientName: 'Henrik Lindqvist',
    url: 'https://nordicluxeestates.com',
    industry: 'Real Estate',
    websiteType: 'Landing page',
    primaryGoal: 'Capture high-net-worth private buyer inquiries for Scandinavian waterfront villas',
    targetAudience: 'International high-net-worth property investors and luxury vacation buyers',
    mainCTA: 'Request Private Villa Dossier',
    stage: 'Client Review',
    createdAt: '2025-08-10T08:00:00Z',
    updatedAt: '2025-09-01T18:00:00Z',
    audit: {
      overallHealth: 91,
      categories: {
        performance: 89,
        seo: 92,
        ux: 95,
        cro: 90,
        accessibility: 91,
        technical: 93,
        bestPractices: 92,
        mobile: 88,
      },
      metrics: [
        { name: 'LCP', value: '1.8s', score: 89, status: 'good', recommendation: 'Villa imagery optimized with AVIF format.' },
        { name: 'INP', value: '60ms', score: 98, status: 'good', recommendation: 'Smooth touch sliders and video modal triggers.' },
        { name: 'CLS', value: '0.01', score: 99, status: 'good', recommendation: 'Zero layout shift on luxury gallery masonry.' },
        { name: 'FCP', value: '1.1s', score: 92, status: 'good', recommendation: 'Fast visual render.' },
        { name: 'TTFB', value: '210ms', score: 94, status: 'good', recommendation: 'Stable server response.' },
        { name: 'TBT', value: '50ms', score: 96, status: 'good', recommendation: 'Minimal thread blocking.' },
      ],
      pageWeight: {
        totalKb: 1240,
        jsKb: 210,
        cssKb: 38,
        imagesKb: 920,
        fontsKb: 72,
        requestsCount: 32,
      },
      issues: [],
      analyzedAt: '2025-09-01T17:40:00Z',
      url: 'https://nordicluxeestates.com',
      isDemoData: false,
    },
    designDirections: [],
    codeFiles: [],
    codeVersions: [],
    qaChecklist: [],
    clientFeedback: [
      {
        id: 'fb-nordic-1',
        author: 'Henrik Lindqvist',
        role: 'Client',
        message: 'The architectural photography and editorial typography look spectacular. We are ready to sign off once the contact form connects to our private CRM.',
        timestamp: '2025-09-01T18:00:00Z',
        status: 'Open',
      },
    ],
    approvalStatus: 'Approved',
    monitoring: {
      uptime: 100,
      responseTimeMs: 190,
      lastChecked: '10 mins ago',
      history: [
        { date: 'Aug 26', uptime: 100, responseMs: 195, score: 91 },
        { date: 'Aug 27', uptime: 100, responseMs: 190, score: 91 },
        { date: 'Aug 28', uptime: 100, responseMs: 188, score: 91 },
        { date: 'Aug 29', uptime: 100, responseMs: 192, score: 91 },
        { date: 'Aug 30', uptime: 100, responseMs: 190, score: 91 },
        { date: 'Aug 31', uptime: 100, responseMs: 189, score: 91 },
        { date: 'Sep 01', uptime: 100, responseMs: 190, score: 91 },
      ],
    },
  },
  {
    id: 'proj-vanguard-jets',
    name: 'Vanguard Global Aviation',
    clientName: 'Vanguard Flight Operations',
    url: 'https://vanguardjets.com',
    industry: 'Aviation & Ultra-Luxury',
    websiteType: 'Business website',
    primaryGoal: 'Drive on-demand heavy jet charter reservations and private fleet management inquiries',
    targetAudience: 'Family offices, executive assistants, and UHNW charter travelers',
    mainCTA: 'Reserve Private Charter',
    stage: 'Delivered',
    createdAt: '2025-07-15T09:00:00Z',
    updatedAt: '2025-08-28T16:30:00Z',
    audit: {
      overallHealth: 98,
      categories: {
        performance: 98,
        seo: 99,
        ux: 97,
        cro: 96,
        accessibility: 98,
        technical: 97,
        bestPractices: 99,
        mobile: 98,
      },
      metrics: [
        { name: 'LCP', value: '1.1s', score: 98, status: 'good', recommendation: 'Sub-second LCP achieved via WebP preload.' },
        { name: 'INP', value: '52ms', score: 99, status: 'good', recommendation: 'Ultra-fast event responsiveness.' },
        { name: 'CLS', value: '0.01', score: 99, status: 'good', recommendation: 'Zero layout shift across breakpoints.' },
        { name: 'FCP', value: '0.7s', score: 99, status: 'good', recommendation: 'Instant edge initial render.' },
        { name: 'TTFB', value: '160ms', score: 98, status: 'good', recommendation: 'Global CDN edge response active.' },
        { name: 'TBT', value: '35ms', score: 99, status: 'good', recommendation: 'Zero blocking scripts.' },
      ],
      pageWeight: {
        totalKb: 850,
        jsKb: 120,
        cssKb: 25,
        imagesKb: 650,
        fontsKb: 55,
        requestsCount: 22,
      },
      issues: [],
      analyzedAt: '2025-08-28T16:00:00Z',
      url: 'https://vanguardglobaljets.com',
      isDemoData: false,
    },
    discovery: {
      businessSummary: 'UHNW bespoke private aircraft charter broker with sub-4-hour global positioning.',
      targetAudience: {
        primary: 'Ultra-High-Net-Worth Executives, Family Offices, and Touring Performers',
        painPoints: ['Complex booking friction', 'Lack of transparent safety verification', 'Slow empty-leg coordination'],
        motivation: 'Zero waiting time, guaranteed ARGUS Platinum safety, and complete confidentiality',
      },
      userIntent: 'Book private jet charter instantly with bespoke itinerary quote',
      websiteObjective: 'Direct private jet consultation requests and membership sign-ups',
      conversionGoal: 'Instant flight charter request form submission',
      recommendedSitemap: [
        { page: 'Home', purpose: 'Luxury jet booking converter', priority: 'High' },
        { page: 'Fleet', purpose: 'Aircraft specifications & range', priority: 'High' },
        { page: 'Empty Legs', purpose: 'Discounted private routes', priority: 'Medium' },
        { page: 'Safety & Standards', purpose: 'ARG/US Platinum certifications', priority: 'High' },
        { page: 'Instant Charter Quote', purpose: 'Instant flight charter request', priority: 'High' },
      ],
      contentHierarchy: ['Hero Aircraft Fleet', 'Empty-Leg Routes', 'Safety Audit Metrics', 'Charter Concierge Quote'],
      ctaStrategy: {
        primaryCTA: 'Reserve Private Charter',
        secondaryCTA: 'View Empty-Leg Departures',
        placement: ['Hero Header', 'Fleet Spec Cards', 'Floating Mobile Bar'],
      },
      trustStrategy: [
        'ARGUS Platinum & Wyvern Wingman certified fleet',
        '24/7 dedicated flight logistics desk',
        'Guaranteed aircraft substitution in under 90 minutes',
      ],
      seoStrategy: {
        targetKeywords: ['private jet charter london new york', 'empty leg private flight deals', 'heavy jet charter quote'],
        intentType: 'High Commercial Intent',
        contentPillars: ['Global Aircraft Fleet Guides', 'Empty-Leg Flight Schedules'],
      },
      uxStrategy: [
        'Ultra-clean dark obsidian theme with gold micro-accents',
        'Instant multi-leg itinerary route visualizer',
      ],
      performanceStrategy: [
        'Preload WebP hero assets with priority fetching',
        'Zero render-blocking third-party scripts',
      ],
      designDirection: 'Obsidian black backdrop with champagne gold accents and razor-sharp typography.',
    },
    designDirections: [],
    codeFiles: [
      {
        name: 'index.html',
        path: '/index.html',
        language: 'html',
        content: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Vanguard Global Aviation | Private Jet Charter</title>
  <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-black text-white antialiased">
  <header class="p-6 border-b border-zinc-800 flex justify-between items-center">
    <h1 class="text-xl font-bold tracking-widest text-amber-400">VANGUARD JETS</h1>
    <a href="#book" class="px-5 py-2 bg-amber-400 text-black font-bold text-xs rounded-full">Reserve Charter</a>
  </header>
  <main class="py-24 text-center max-w-3xl mx-auto px-4">
    <span class="text-amber-400 text-xs font-semibold uppercase tracking-widest">Handover Complete</span>
    <h2 class="text-4xl font-bold mt-3">Global Private Jet Charter & Fleet Solutions</h2>
    <p class="text-zinc-400 mt-4">Delivered to Vanguard Flight Operations.</p>
  </main>
</body>
</html>`,
      },
    ],
    codeVersions: [
      {
        id: 'ver-vanguard-1',
        timestamp: '2025-08-28T16:30:00Z',
        author: 'AI Studio Delivery Engine',
        summary: 'Final client sign-off and production package delivered',
        files: [],
      },
    ],
    qaChecklist: [],
    clientFeedback: [],
    approvalStatus: 'Approved',
    monitoring: {
      uptime: 100,
      responseTimeMs: 160,
      lastChecked: 'Just now',
      history: [
        { date: 'Aug 26', uptime: 100, responseMs: 160, score: 98 },
        { date: 'Aug 27', uptime: 100, responseMs: 162, score: 98 },
        { date: 'Aug 28', uptime: 100, responseMs: 158, score: 98 },
      ],
    },
  },
];

export const defaultCompetitors: CompetitorData[] = [
  {
    id: 'comp-1',
    name: 'Co-Star Astrology',
    url: 'https://costarastrology.com',
    performanceScore: 84,
    seoScore: 92,
    uxScore: 88,
    croScore: 79,
    strengths: ['Massive brand viral social recognition', 'Ultra-minimal brutalist typography', 'High domain authority organic search volume'],
    weaknesses: ['Lacks personal 1-on-1 human consultations', 'Automated AI copy can feel impersonal', 'Slow mobile chart rendering'],
    ctaStrategy: 'Download iOS / Android App (Freemium model)',
    designTone: 'Brutalist Monochromatic Minimal',
  },
  {
    id: 'comp-2',
    name: 'The Pattern',
    url: 'https://thepattern.com',
    performanceScore: 78,
    seoScore: 85,
    uxScore: 82,
    croScore: 81,
    strengths: ['Strong psychological bonding language', 'Direct relationship synastry focus', 'High mobile engagement'],
    weaknesses: ['Cluttered desktop landing page', 'Heavy bundle payload (4.8MB)', 'No direct private booking option'],
    ctaStrategy: 'Unlock Your Timing (In-App Subscriptions)',
    designTone: 'Dark Modern Geometric',
  },
  {
    id: 'comp-3',
    name: 'Sanctuary World',
    url: 'https://sanctuaryworld.co',
    performanceScore: 81,
    seoScore: 89,
    uxScore: 86,
    croScore: 86,
    strengths: ['Live text-based on-demand astrologers', 'Vibrant playful aesthetic', 'Transparent per-minute pricing'],
    weaknesses: ['Short unrecorded text chats lack depth', 'High client churn on single sessions', 'Heavy third-party analytics load'],
    ctaStrategy: 'Chat with an Astrologer Now ($19.99)',
    designTone: 'Playful Illustrated Pastel Dark',
  },
];

export const curatedTrends: TrendItem[] = [
  {
    id: 'trend-1',
    category: 'Landing pages',
    title: 'Bento Grid Micro-Dashboards',
    popularityDirection: 'Peaking',
    description: 'Modular rounded panels showcasing live UI widgets, interactive toggles, and metrics in a unified high-density layout.',
    exampleUse: 'Feature showcases for SaaS tools, portfolio case studies, and service matrices.',
    uxImpact: 'Allows users to scan 4-6 distinct value propositions in a single glance without scrolling.',
    croImpact: '+18% Click-through on interactive feature demos over static screenshot carousels.',
    performanceConsiderations: 'Keep CSS grid clean; avoid heavy animated canvases inside each individual card.',
    recommended: true,
    tags: ['SaaS', 'Bento', 'High Density', 'Modern UI'],
  },
  {
    id: 'trend-2',
    category: 'Luxury',
    title: 'Warm Obsidian & Champagne Gold Micro-Borders',
    popularityDirection: 'Rising',
    description: 'Deep #0B0F19 dark mode foundations accented with 1px subtle amber borders (#F59E0B) and serif display typography.',
    exampleUse: 'High-end consulting, spiritual wellness, boutique law firms, and private wealth landing pages.',
    uxImpact: 'Instills premium craftsmanship, high trust, and optical depth without harsh eye strain.',
    croImpact: '+28% Higher perceived pricing authority and booking confidence.',
    performanceConsiderations: 'Use pure CSS backdrop-filter with hardware acceleration; avoid large uncompressed raster textures.',
    recommended: true,
    tags: ['Luxury', 'Dark Mode', 'Serif', 'High Ticket'],
  },
  {
    id: 'trend-3',
    category: 'SaaS',
    title: 'Interactive Real-Time Cost/ROI Calculators',
    popularityDirection: 'Rising',
    description: 'Dynamic sliders allowing prospects to input their team size or traffic to instantly see hours saved and revenue gained.',
    exampleUse: 'B2B software, agencies, and consulting services.',
    uxImpact: 'Engages high-intent prospects through active participation rather than passive reading.',
    croImpact: '+34% Lead capture conversion on bottom-of-funnel pricing pages.',
    performanceConsiderations: 'Calculate pure client-side with lightweight reactive state; zero network overhead.',
    recommended: true,
    tags: ['CRO', 'Interactive', 'ROI', 'Pricing'],
  },
  {
    id: 'trend-4',
    category: 'E-commerce',
    title: 'Sticky Floating Mobile Action Pill',
    popularityDirection: 'Peaking',
    description: 'A discreet floating bottom bar on mobile screens with direct checkout/booking action and review count.',
    exampleUse: 'Mobile landing pages, product pages, and service reservations.',
    uxImpact: 'Eliminates 900px scroll friction to find the primary conversion button on smaller screens.',
    croImpact: '+22% Mobile conversion rate across 100+ analyzed e-commerce sites.',
    performanceConsiderations: 'Zero performance cost; ensure 48px touch target and proper safe-area-inset padding.',
    recommended: true,
    tags: ['Mobile UX', 'CRO', 'Sticky Nav'],
  },
];

export const initialAgencyBranding: AgencyBranding = {
  agencyName: 'Apex Web Studio OS',
  agencyLogoUrl: '',
  contactEmail: 'hello@apexwebstudio.io',
  phone: '+1 (555) 382-9900',
  website: 'https://apexwebstudio.io',
  accentColor: '#6366F1',
  customFooterNote: 'Prepared with AI Web Studio OS • Confidential Client Delivery',
};

export const initialIntegrationSettings: IntegrationSettings = {
  googlePageSpeedApiKey: '',
  googleSearchConsoleConnected: false,
  screamingFrogConnected: false,
  googleAnalyticsConnected: false,
  geminiModel: 'gemini-3.8-flash',
  customAiApiKey: '',
  crawlerProvider: 'Internal Scraper',
};
