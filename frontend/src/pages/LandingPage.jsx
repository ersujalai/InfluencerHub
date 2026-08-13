import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import Logo from '../components/Logo';
import { 
  FiArrowRight, FiShield, FiCpu, FiMessageSquare, FiTrendingUp, 
  FiSun, FiMoon, FiCheck, FiUsers, FiStar, FiChevronDown, 
  FiBriefcase, FiLock, FiActivity, FiCompass, FiAward, FiGrid,
  FiMapPin, FiMail, FiCheckCircle, FiPlay, FiTwitter, FiInstagram, FiYoutube,
  FiFileText
} from 'react-icons/fi';

const LandingPage = () => {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  // Redirect handler if user is already logged in
  useEffect(() => {
    if (user) {
      const role = user.role?.toUpperCase();
      if (role === 'ADMIN') navigate('/admin/dashboard', { replace: true });
      else if (role === 'BUSINESS') navigate('/business/dashboard', { replace: true });
      else if (role === 'CREATOR') navigate('/creator/dashboard', { replace: true });
    }
  }, [user, navigate]);

  // Scroll reveal viewport trigger
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('revealed');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 }
    );

    document.querySelectorAll('.reveal-fade-up').forEach((el) => {
      observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  // Magnetic button hover effect
  const handleMagneticMove = (e) => {
    const btn = e.currentTarget;
    const rect = btn.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    btn.style.transform = `translate(${x * 0.22}px, ${y * 0.22}px) scale(1.04) translateY(-4px)`;
    btn.style.boxShadow = `0 12px 24px -6px rgba(99, 102, 241, 0.35), 0 0 12px 1px rgba(99, 102, 241, 0.2)`;
  };

  const handleMagneticLeave = (e) => {
    const btn = e.currentTarget;
    btn.style.transform = '';
    btn.style.boxShadow = '';
  };

  // Scroll handler for fixed sticky navbar
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 20) {
        setScrolled(true);
      } else {
        setScrolled(false);
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Interactive States
  const [activeFaq, setActiveFaq] = useState(null);
  const [billingPeriod, setBillingPeriod] = useState('monthly');
  const [selectedPlaygroundCategory, setSelectedPlaygroundCategory] = useState('Tech');
  const [matchingProgress, setMatchingProgress] = useState(100);
  const [isSimulatingMatch, setIsSimulatingMatch] = useState(false);
  const [hoveredPricingCard, setHoveredPricingCard] = useState(null);
  const [cardTilts, setCardTilts] = useState([{}, {}, {}]);

  const handlePricingMouseMove = (e, i, isRecommended) => {
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    
    const rotateX = ((centerY - y) / centerY) * 5; // max 5 deg tilt
    const rotateY = ((x - centerX) / centerX) * 5; // max 5 deg tilt

    const glowX = (x / rect.width) * 100;
    const glowY = (y / rect.height) * 100;

    setCardTilts(prev => {
      const next = [...prev];
      next[i] = {
        transform: `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.03, 1.03, 1.03) translateY(-10px)`,
        borderColor: isRecommended ? '#6366f1' : 'rgba(99, 102, 241, 0.45)',
        boxShadow: isRecommended 
          ? `0 25px 50px -12px rgba(99, 102, 241, 0.35), 0 0 20px 0px rgba(99, 102, 241, 0.2)`
          : `0 25px 50px -12px rgba(99, 102, 241, 0.2), 0 0 15px 0px rgba(99, 102, 241, 0.1)`,
        background: `radial-gradient(circle at ${glowX}% ${glowY}%, rgba(99, 102, 241, 0.08), transparent 80%), var(--glass-bg, rgba(17, 24, 39, 0.35))`
      };
      return next;
    });
  };

  const handlePricingMouseLeave = (i) => {
    setHoveredPricingCard(null);
    setCardTilts(prev => {
      const next = [...prev];
      next[i] = {};
      return next;
    });
  };

  // Simulation for AI Matching Playground
  useEffect(() => {
    if (isSimulatingMatch) {
      setMatchingProgress(10);
      const interval = setInterval(() => {
        setMatchingProgress(prev => {
          if (prev >= 100) {
            clearInterval(interval);
            setIsSimulatingMatch(false);
            return 100;
          }
          return prev + 15;
        });
      }, 150);
      return () => clearInterval(interval);
    }
  }, [isSimulatingMatch]);

  const handleCategorySelect = (category) => {
    setSelectedPlaygroundCategory(category);
    setIsSimulatingMatch(true);
  };

  // Mock data for AI Matching Playground
  const playgroundCreators = {
    Tech: {
      name: 'Alex Rivera',
      handle: '@alex_tech',
      followers: '450K',
      engagement: '4.8%',
      match: '98% Match Score',
      tags: ['SaaS', 'Coding', 'Web3'],
      payout: '₹1,200 base rate',
      avatarColor: 'from-blue-500 to-indigo-600'
    },
    Lifestyle: {
      name: 'Sarah Chen',
      handle: '@sarah_lifestyle',
      followers: '1.2M',
      engagement: '5.6%',
      match: '95% Match Score',
      tags: ['Vlogs', 'Travel', 'Wellness'],
      payout: '₹3,500 base rate',
      avatarColor: 'from-purple-500 to-pink-600'
    },
    Fashion: {
      name: 'Marcus Bell',
      handle: '@marcus_style',
      followers: '320K',
      engagement: '6.2%',
      match: '92% Match Score',
      tags: ['Streetwear', 'Design', 'Luxury'],
      payout: '₹900 base rate',
      avatarColor: 'from-amber-400 to-red-500'
    },
    Beauty: {
      name: 'Chloe Glam',
      handle: '@chloe_beauty',
      followers: '850K',
      engagement: '4.2%',
      match: '97% Match Score',
      tags: ['Skincare', 'Tutorials', 'Cosmetics'],
      payout: '₹2,100 base rate',
      avatarColor: 'from-pink-400 to-rose-600'
    }
  };

  // Mock creators showcase
  const showcaseCreators = [
    { name: 'David Gaming', handle: '@david_plays', niche: 'Gaming', followers: '680K', engagement: '6.5%', platform: 'YouTube', avatarColor: 'from-emerald-400 to-teal-600' },
    { name: 'Emma Foodie', handle: '@emma_cooks', niche: 'Food', followers: '540K', engagement: '5.1%', platform: 'Instagram', avatarColor: 'from-orange-400 to-red-600' },
    { name: 'Sophia Fitness', handle: '@sophia_fit', niche: 'Fitness', followers: '920K', engagement: '4.9%', platform: 'TikTok', avatarColor: 'from-cyan-400 to-blue-600' }
  ];

  // Mock FAQs
  const faqs = [
    { q: 'How does the Secure Escrow process work?', a: 'Once a brand and creator agree on a campaign brief, the brand locks the budget in our secure digital escrow wallet. The funds are held safely until the creator delivers the content. Once approved, the funds are instantly released to the creator.' },
    { q: 'What is the AI Smart Assist tool?', a: 'Our built-in AI tool generates professional pitch templates, automated reply suggestions, and parses campaign descriptions to match creators based on audience demographics, niche interests, and historical transaction success.' },
    { q: 'Are there any platform contract commissions?', a: 'We support secure contracts with transparent, low escrow transaction fees. Basic usage is completely free for creators, while brands can choose standard or growth packages with zero hidden fees.' },
    { q: 'Can I connect multiple social media handles?', a: 'Yes! Creators can link their YouTube, Instagram, and TikTok handles. Our background scraper automatically updates follower statistics, niches, and engagement metrics in real time.' }
  ];

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 flex flex-col justify-between overflow-x-hidden scroll-smooth">
      
      {/* 1. Header (Navbar) */}
      <header className={`fixed top-0 left-0 w-full px-6 border-b transition-all duration-300 z-50 ${
        scrolled
          ? 'py-3 bg-gray-950/85 backdrop-blur-lg border-gray-900/80 shadow-lg shadow-black/25'
          : 'py-4 bg-gray-950/45 backdrop-blur-md border-gray-900/40'
      }`}>
        <div className="w-full px-6 flex justify-between items-center">
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-2 transition-transform duration-300 hover:scale-105 active:scale-95">
              <Logo expanded={true} />
            </Link>
            <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-gray-400">
              <a href="#features" className="link-underline">Features</a>
              <a href="#playground" className="link-underline">AI Matching</a>
              <a href="#how-it-works" className="link-underline">How it Works</a>
              <a href="#pricing" className="link-underline">Pricing</a>
              <a href="#faq" className="link-underline">FAQs</a>
            </nav>
          </div>
          
          <div className="flex items-center gap-4">
            <button
              onClick={toggleTheme}
              className="p-2 text-gray-400 hover:text-indigo-400 hover:bg-gray-900 rounded-xl transition-all duration-300 hover:scale-115 active:scale-95"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {theme === 'dark' ? <FiSun className="w-4 h-4" /> : <FiMoon className="w-4 h-4" />}
            </button>
            {user ? (
              <Link
                to={
                  user.role?.toUpperCase() === 'ADMIN' ? '/admin/dashboard' :
                  user.role?.toUpperCase() === 'BUSINESS' ? '/business/dashboard' :
                  '/creator/dashboard'
                }
                onMouseMove={handleMagneticMove}
                onMouseLeave={handleMagneticLeave}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-750 text-white text-xs font-bold rounded-xl shadow-lg shadow-indigo-600/10 btn-premium flex items-center justify-center"
              >
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-xs font-bold text-gray-400 hover:text-gray-100 transition-colors link-underline"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onMouseMove={handleMagneticMove}
                  onMouseLeave={handleMagneticLeave}
                  className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-750 text-white text-xs font-bold rounded-xl shadow-lg shadow-indigo-600/10 btn-premium flex items-center justify-center"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>
      
      {/* Spacer to prevent layout shift behind the fixed header */}
      <div className="h-[73px] w-full shrink-0" />

      {/* 2. Hero Section */}
      <section className="relative w-full px-6 pt-20 pb-16 lg:pt-32 lg:pb-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        {/* Ambient Gradient Background Glow */}
        <div className="absolute top-12 left-1/4 w-[400px] h-[400px] bg-indigo-500/10 rounded-full blur-3xl -translate-x-1/2 pointer-events-none animate-pulse-slow"></div>
        <div className="absolute bottom-12 right-1/4 w-[400px] h-[400px] bg-purple-500/10 rounded-full blur-3xl translate-x-1/2 pointer-events-none animate-pulse-slow"></div>

        {/* Hero Left (Text & CTAs) */}
        <div className="space-y-6 lg:col-span-6 text-left z-10 reveal-fade-up">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-[10px] font-bold uppercase tracking-wider">
            <FiAward className="w-3.5 h-3.5" /> Next-generation Creator Logistics
          </span>
          <h1 className="text-4xl sm:text-6xl font-extrabold text-gray-100 tracking-tight leading-[1.12] lg:max-w-xl">
            Connecting Premium Brands with <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">Top-tier Creators</span>
          </h1>
          <p className="text-sm sm:text-base text-gray-400 leading-relaxed max-w-lg">
            InfluencerHub automates campaign briefs, secures creator contracts via verified digital escrow wallets, and optimizes selections with state-of-the-art AI matching.
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-2">
            <Link
              to="/register"
              onMouseMove={handleMagneticMove}
              onMouseLeave={handleMagneticLeave}
              className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-lg shadow-indigo-600/10 btn-premium flex items-center gap-2"
            >
              Get Started Free <FiArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="#playground"
              onMouseMove={handleMagneticMove}
              onMouseLeave={handleMagneticLeave}
              className="px-6 py-3 bg-gray-900 hover:bg-gray-800 text-gray-300 hover:text-gray-100 text-xs font-bold rounded-xl border border-gray-800 btn-premium flex items-center gap-2"
            >
              <FiPlay className="w-3.5 h-3.5 text-indigo-400 fill-indigo-400/20" /> Try AI Demo
            </a>
          </div>
          
          {/* Key Quick Stats */}
          <div className="grid grid-cols-3 gap-6 pt-8 border-t border-gray-900/60 max-w-md">
            <div className="p-3 rounded-xl border border-transparent hover:border-gray-800 hover:bg-gray-900/35 transition-all duration-300 group hover:shadow-lg">
              <p className="text-lg font-bold text-indigo-400 group-hover:scale-105 transition-transform duration-300 origin-left">42,000+</p>
              <p className="text-[10px] text-gray-500 font-semibold uppercase tracking-wider">Active Creators</p>
            </div>
            <div className="p-3 rounded-xl border border-transparent hover:border-gray-800 hover:bg-gray-900/35 transition-all duration-300 group hover:shadow-lg">
              <p className="text-lg font-bold text-indigo-400 group-hover:scale-105 transition-transform duration-300 origin-left">₹2.4M+</p>
              <p className="text-[10px] text-gray-500 font-semibold uppercase tracking-wider">Escrow Locked</p>
            </div>
            <div className="p-3 rounded-xl border border-transparent hover:border-gray-800 hover:bg-gray-900/35 transition-all duration-300 group hover:shadow-lg">
              <p className="text-lg font-bold text-indigo-400 group-hover:scale-105 transition-transform duration-300 origin-left">99.8%</p>
              <p className="text-[10px] text-gray-500 font-semibold uppercase tracking-wider">Campaign Success</p>
            </div>
          </div>
        </div>

        {/* Hero Right (Floating Mock Dashboard) */}
        <div className="lg:col-span-6 z-10 w-full flex justify-center reveal-fade-up">
          <div className="relative w-full max-w-lg aspect-video md:aspect-[4/3] rounded-3xl bg-gray-900/35 border border-gray-800/80 glassmorphism p-6 flex flex-col justify-between shadow-2xl shadow-black/40 overflow-hidden animate-float card-premium">
            
            {/* Top Bar Decoration */}
            <div className="flex justify-between items-center pb-4 border-b border-gray-800/65">
              <div className="flex gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500/70"></span>
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500/70"></span>
                <span className="w-2.5 h-2.5 rounded-full bg-green-500/70"></span>
              </div>
              <span className="text-[10px] font-bold text-gray-500 tracking-widest uppercase">InfluencerHub Dashboard</span>
              <FiBriefcase className="w-4 h-4 text-indigo-400" />
            </div>

            {/* Mock Dashboard Content Grid */}
            <div className="grid grid-cols-12 gap-4 py-4 flex-1">
              
              {/* Left Column - Active Campaigns */}
              <div className="col-span-7 space-y-3">
                <div className="p-3.5 rounded-xl bg-gray-950/60 border border-gray-850 flex flex-col justify-between card-premium">
                  <div className="flex justify-between items-start">
                    <span className="text-[8px] font-bold text-gray-500 uppercase tracking-wider">Campaign Budget</span>
                    <span className="text-[8px] font-bold text-emerald-400 px-2 py-0.5 bg-emerald-500/10 rounded-full flex items-center gap-1">
                      <FiLock className="w-2 h-2" /> Escrow Secure
                    </span>
                  </div>
                  <p className="text-xl font-black text-gray-100 mt-1">₹4,850.00</p>
                  <p className="text-[9px] text-gray-400 mt-1">Acme Tech Corp × Tech Creator Contract</p>
                </div>

                <div className="p-3.5 rounded-xl bg-gray-950/60 border border-gray-850 space-y-2 card-premium">
                  <div className="flex justify-between text-[8px] font-bold text-gray-400">
                    <span>AI MATCH SCORE</span>
                    <span className="text-indigo-400">98% CONFIRMED</span>
                  </div>
                  <div className="w-full h-1.5 bg-gray-900 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-indigo-500 to-pink-500 rounded-full" style={{ width: '98%' }}></div>
                  </div>
                </div>
              </div>

              {/* Right Column - Creator Profile Card Preview */}
              <div className="col-span-5 space-y-3">
                <div className="p-3.5 rounded-xl bg-gradient-to-br from-indigo-500/10 to-purple-500/10 border border-indigo-500/20 text-center flex flex-col items-center justify-center h-full card-premium">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 p-0.5 shadow-md profile-premium">
                    <div className="w-full h-full rounded-full bg-gray-900 flex items-center justify-center font-black text-xs text-white">AR</div>
                  </div>
                  <p className="text-xs font-bold text-gray-100 mt-2">Alex Rivera</p>
                  <p className="text-[9px] text-indigo-400 font-semibold">Tech Creator</p>
                  
                  <div className="flex justify-center gap-3 mt-3 w-full border-t border-gray-800/50 pt-2 text-[9px] font-bold text-gray-400">
                    <div>
                      <p className="text-gray-100">450K</p>
                      <p className="text-[7px] text-gray-500">Reach</p>
                    </div>
                    <div>
                      <p className="text-gray-100">4.8%</p>
                      <p className="text-[7px] text-gray-500">Engage</p>
                    </div>
                  </div>
                </div>
              </div>

            </div>

            {/* Bottom Bar Metrics */}
            <div className="pt-3 border-t border-gray-800/65 flex justify-between items-center text-[8px] font-bold text-gray-500">
              <span className="flex items-center gap-1"><FiCheckCircle className="text-indigo-400" /> Contract Signed</span>
              <span className="flex items-center gap-1"><FiActivity className="text-pink-400" /> Postings Live</span>
              <span className="flex items-center gap-1 text-emerald-400"><FiLock className="text-emerald-400" /> Payment Guaranteed</span>
            </div>

          </div>
        </div>
      </section>



      {/* 4. Feature Cards Section */}
      <section id="features" className="w-full py-20 lg:py-28 relative px-6 text-center space-y-16 reveal-fade-up">
        <div className="space-y-4 max-w-xl mx-auto">
          <span className="px-3 py-1 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-[10px] font-bold uppercase tracking-wider">
            Premium Features
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-100 tracking-tight">Everything you need to secure growth-oriented sponsorships</h2>
          <p className="text-sm text-gray-400">Collaborating with content creators should be secure, straightforward, and driven by transparent data.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 text-left">
          {[
            {
              title: 'Secure Digital Escrow',
              desc: 'Lock campaign budgets in independent wallets. Creators deliver content knowing payment is guaranteed, and brands release funds only upon verification.',
              icon: FiShield,
              color: 'text-emerald-450 border-emerald-500/20 bg-emerald-500/5',
              shadow: 'hover:shadow-emerald-500/5'
            },
            {
              title: 'AI Smart Matchmaker',
              desc: 'Instantly calculate compatibility scores between brand descriptions and creators by analyzing demographics, audience sizes, rates, and past performance.',
              icon: FiCpu,
              color: 'text-indigo-450 border-indigo-500/20 bg-indigo-500/5',
              shadow: 'hover:shadow-indigo-500/5'
            },
            {
              title: 'Real-time Negotiations',
              desc: 'Exchange media briefs, discuss contract conditions, and coordinate deadlines in a unified Chat interface powered by robust WebSocket messaging.',
              icon: FiMessageSquare,
              color: 'text-pink-450 border-pink-500/20 bg-pink-500/5',
              shadow: 'hover:shadow-pink-500/5'
            },
            {
              title: 'Deep Analytics Engine',
              desc: 'Trace campaign budgets, evaluate click-through performances, track follower growth trends, and organize financial logs with beautiful dynamic charts.',
              icon: FiTrendingUp,
              color: 'text-amber-450 border-amber-500/20 bg-amber-500/5',
              shadow: 'hover:shadow-amber-500/5'
            }
          ].map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={idx}
                className="p-6 rounded-2xl bg-gray-900/35 border border-gray-800/80 glassmorphism space-y-4 hover:border-gray-700 transition-all duration-300 shadow-lg card-premium group cursor-pointer"
              >
                <div className={`p-3 rounded-xl w-fit ${item.color} group-hover:scale-115 group-hover:rotate-6 transition-transform duration-300`}>
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-gray-150 group-hover:text-indigo-400 transition-colors duration-300">{item.title}</h3>
                <p className="text-xs text-gray-400 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. Interactive AI Matching Playground */}
      <section id="playground" className="w-full py-20 lg:py-24 relative px-6 text-center space-y-12 reveal-fade-up">
        <div className="space-y-3 max-w-xl mx-auto">
          <span className="px-3 py-1 rounded-full bg-purple-500/10 text-purple-400 border border-purple-500/20 text-[10px] font-bold uppercase tracking-wider">
            AI Showcase Sandbox
          </span>
          <h2 className="text-3xl font-extrabold text-gray-100 tracking-tight">Test the AI Matchmaker Live</h2>
          <p className="text-sm text-gray-400">Select an industry niche category below and experience how our smart system instantly identifies best-fit creators.</p>
        </div>

        {/* Playground Widget Container */}
        <div className="p-6 md:p-8 rounded-3xl bg-gray-900/35 border border-gray-800/80 glassmorphism shadow-2xl relative overflow-hidden text-left grid grid-cols-1 md:grid-cols-12 gap-8 items-center card-premium">
          
          {/* Controls Panel (Left side) */}
          <div className="md:col-span-5 space-y-6">
            <h3 className="text-sm font-bold text-gray-150 uppercase tracking-wider">Select Industry Niche</h3>
            <div className="grid grid-cols-2 gap-3">
              {['Tech', 'Lifestyle', 'Fashion', 'Beauty'].map(category => (
                <button
                  key={category}
                  onClick={() => handleCategorySelect(category)}
                  className={`p-3 text-xs font-bold rounded-xl border text-center transition-all btn-premium ${
                    selectedPlaygroundCategory === category
                      ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-600/15 scale-[1.04]'
                      : 'bg-gray-950/50 border-gray-800 text-gray-450 hover:border-gray-700 hover:text-gray-200'
                  }`}
                >
                  {category} Niche
                </button>
              ))}
            </div>

            <div className="p-4 rounded-xl bg-gray-950/60 border border-gray-850 space-y-2 card-premium">
              <div className="flex justify-between items-center text-[10px] font-bold text-gray-400">
                <span>SIMULATOR STATUS</span>
                <span>{isSimulatingMatch ? 'CALCULATING MATCHES...' : 'MATCH CONFIRMED'}</span>
              </div>
              <div className="w-full h-2 bg-gray-900 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-indigo-500 to-pink-500 rounded-full transition-all duration-150" 
                  style={{ width: `${matchingProgress}%` }}
                ></div>
              </div>
            </div>
          </div>

          {/* Profile Card Output (Right side) */}
          <div className="md:col-span-7 flex justify-center">
            <div className="w-full max-w-sm p-6 rounded-2xl bg-gray-950/70 border border-gray-850 relative overflow-hidden transition-all hover:border-indigo-500/30 card-premium group">
              
              {/* Score Badge */}
              <div className="absolute top-4 right-4 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-[10px] font-bold px-2.5 py-0.5 rounded-full transition-transform duration-300 group-hover:scale-110">
                {playgroundCreators[selectedPlaygroundCategory].match}
              </div>

              {/* User Avatar + Username info */}
              <div className="flex items-center gap-4">
                <div className={`w-14 h-14 rounded-full bg-gradient-to-tr ${playgroundCreators[selectedPlaygroundCategory].avatarColor} p-0.5 profile-premium`}>
                  <div className="w-full h-full rounded-full bg-gray-900 flex items-center justify-center font-black text-sm text-white">
                    {playgroundCreators[selectedPlaygroundCategory].name.split(' ').map(n=>n[0]).join('')}
                  </div>
                </div>
                <div>
                  <h4 className="text-sm font-bold text-gray-100 flex items-center gap-1.5 transition-colors duration-300 group-hover:text-indigo-450">
                    {playgroundCreators[selectedPlaygroundCategory].name} <FiCheckCircle className="w-4 h-4 text-indigo-400 fill-indigo-400/10" />
                  </h4>
                  <p className="text-[10px] text-gray-500">{playgroundCreators[selectedPlaygroundCategory].handle}</p>
                </div>
              </div>

              {/* Creator stats */}
              <div className="grid grid-cols-3 gap-3 my-5 border-y border-gray-900 py-3 text-center">
                <div>
                  <p className="text-xs font-bold text-gray-250">{playgroundCreators[selectedPlaygroundCategory].followers}</p>
                  <p className="text-[8px] font-bold text-gray-500 uppercase tracking-wide">Followers</p>
                </div>
                <div>
                  <p className="text-xs font-bold text-indigo-400">{playgroundCreators[selectedPlaygroundCategory].engagement}</p>
                  <p className="text-[8px] font-bold text-gray-500 uppercase tracking-wide">Engagement</p>
                </div>
                <div>
                  <p className="text-xs font-bold text-emerald-450">{playgroundCreators[selectedPlaygroundCategory].payout}</p>
                  <p className="text-[8px] font-bold text-gray-500 uppercase tracking-wide">Rates</p>
                </div>
              </div>

              {/* Tags row */}
              <div className="flex gap-1.5 flex-wrap">
                {playgroundCreators[selectedPlaygroundCategory].tags.map(tag => (
                  <span key={tag} className="px-2 py-0.5 rounded bg-gray-900 border border-gray-800 text-[8px] font-bold text-gray-400">
                    #{tag}
                  </span>
                ))}
              </div>

            </div>
          </div>

        </div>
      </section>

      {/* 6. How It Works Timeline Section */}
      <section id="how-it-works" className="w-full py-20 lg:py-28 relative px-6 text-center space-y-16 reveal-fade-up">
        <div className="space-y-4 max-w-xl mx-auto">
          <span className="px-3 py-1 rounded-full bg-pink-500/10 text-pink-400 border border-pink-500/20 text-[10px] font-bold uppercase tracking-wider">
            Clear Workflow
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-100 tracking-tight">Step-by-step Campaign Logistics</h2>
          <p className="text-sm text-gray-400">An optimized and secure flow designed to scale influencer relations without trust boundaries.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 text-left relative">
          
          {[
            { step: '01', title: 'Publish Brief', desc: 'Brands outline campaign requirements, deliverables, niches, and budgets.', icon: FiFileText, color: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20' },
            { step: '02', title: 'AI Match & Agree', desc: 'Our smart algorithm calculates fit scores. Brands and creators confirm contract conditions.', icon: FiCpu, color: 'text-purple-400 bg-purple-500/10 border-purple-500/20' },
            { step: '03', title: 'Lock Funds (Escrow)', desc: 'Brands securely lock the agreed fee. Creators start crafting knowing payments are guaranteed.', icon: FiLock, color: 'text-pink-400 bg-pink-500/10 border-pink-500/20' },
            { step: '04', title: 'Verify & Disburse', desc: 'Content is delivered and approved. The system immediately transfers funds to the creator.', icon: FiCheckCircle, color: 'text-emerald-450 bg-emerald-500/10 border-emerald-500/20' }
          ].map((item, idx) => {
            const Icon = item.icon;
            return (
              <div key={idx} className="p-5 rounded-2xl border border-transparent hover:border-gray-800/80 hover:bg-gray-900/20 transition-all duration-300 z-10 relative card-premium group cursor-pointer">
                {idx < 3 && (
                  <div 
                    className="hidden md:block absolute h-0.5 bg-gradient-to-r from-indigo-500/25 via-purple-500/25 to-pink-500/25 z-0 pointer-events-none"
                    style={{
                      top: '44px',
                      left: '44px',
                      right: 'calc(-2rem - 44px)'
                    }}
                  />
                )}
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center border shadow-md ${item.color} group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300 z-10 relative`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="space-y-1 mt-4">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black text-indigo-400 tracking-wider font-mono">{item.step}</span>
                    <h3 className="text-sm font-bold text-gray-150 group-hover:text-indigo-400 transition-colors duration-300">{item.title}</h3>
                  </div>
                  <p className="text-xs text-gray-400 leading-relaxed">{item.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 7. Creator Showcase Grid */}
      <section className="w-full py-20 bg-gray-950 border-y border-gray-900 relative reveal-fade-up">
        <div className="w-full px-6 space-y-16 text-center">
          <div className="space-y-4 max-w-xl mx-auto">
            <span className="px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-450 border border-emerald-500/20 text-[10px] font-bold uppercase tracking-wider">
              Talent Directory
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-100 tracking-tight">Meet Top Creators</h2>
            <p className="text-sm text-gray-400">Discover verified influencers with highly engaged audiences across key sectors.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
            {showcaseCreators.map((creator, idx) => (
              <div 
                key={idx} 
                className="p-6 rounded-2xl bg-gray-900/35 border border-gray-800/80 glassmorphism flex flex-col justify-between card-premium group cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between pb-4 border-b border-gray-900">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full bg-gradient-to-tr ${creator.avatarColor} p-0.5 profile-premium`}>
                        <div className="w-full h-full rounded-full bg-gray-900 flex items-center justify-center font-bold text-xs text-white">
                          {creator.name.split(' ').map(n=>n[0]).join('')}
                        </div>
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-gray-100 flex items-center gap-1 group-hover:text-indigo-400 transition-colors duration-300">
                          {creator.name} <FiCheckCircle className="w-3.5 h-3.5 text-indigo-400" />
                        </h4>
                        <p className="text-[10px] text-gray-500">{creator.handle}</p>
                      </div>
                    </div>
                    <span className="text-[9px] font-bold text-gray-400 bg-gray-900 border border-gray-800 px-2 py-0.5 rounded-full">
                      {creator.niche}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-4 py-4 text-center">
                    <div className="p-2 rounded-xl bg-gray-950/40 border border-gray-850 card-premium">
                      <p className="text-xs font-bold text-gray-150 group-hover:scale-105 transition-transform duration-300 origin-center">{creator.followers}</p>
                      <p className="text-[8px] font-bold text-gray-500 uppercase">Reach</p>
                    </div>
                    <div className="p-2 rounded-xl bg-gray-950/40 border border-gray-850 card-premium">
                      <p className="text-xs font-bold text-indigo-450 group-hover:scale-105 transition-transform duration-300 origin-center">{creator.engagement}</p>
                      <p className="text-[8px] font-bold text-gray-500 uppercase">Engagement</p>
                    </div>
                  </div>
                </div>

                <div className="flex justify-between items-center text-[10px] font-bold text-gray-400 pt-2 border-t border-gray-900">
                  <span>Channel: {creator.platform}</span>
                  <Link to="/register" className="text-indigo-400 hover:text-indigo-300 transition-colors flex items-center gap-1 link-underline group-hover:translate-x-0.5 transition-transform">
                    View Profile <FiArrowRight className="transition-transform duration-300 group-hover:translate-x-1" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Pricing Grid (Interactive Tab Switcher) */}
      <section id="pricing" className="w-full py-20 lg:py-28 relative px-6 text-center space-y-12 reveal-fade-up">
        <div className="space-y-4 max-w-xl mx-auto">
          <span className="px-3 py-1 rounded-full bg-amber-500/10 text-amber-405 border border-amber-500/20 text-[10px] font-bold uppercase tracking-wider">
            Sponsorship Pricing
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-100 tracking-tight">Flexible plans for any collaboration size</h2>
          <p className="text-sm text-gray-400">Scale your brand marketing or creator business with zero setup fees.</p>
          
          {/* Monthly/Annual billing switcher */}
          <div className="flex items-center justify-center gap-3 pt-4">
            <span className={`text-xs font-bold ${billingPeriod === 'monthly' ? 'text-gray-100' : 'text-gray-500'}`}>Monthly</span>
            <button
              onClick={() => setBillingPeriod(prev => prev === 'monthly' ? 'annual' : 'monthly')}
              className="w-12 h-6 rounded-full bg-indigo-600/25 border border-indigo-500/20 relative p-1 transition-all duration-300 flex items-center cursor-pointer"
            >
              <div 
                className={`w-4 h-4 rounded-full bg-indigo-500 transition-all duration-300 ${
                  billingPeriod === 'annual' ? 'translate-x-6' : 'translate-x-0'
                }`}
              ></div>
            </button>
            <span className={`text-xs font-bold ${billingPeriod === 'annual' ? 'text-gray-100' : 'text-gray-500'}`}>
              Annually <span className="text-[9px] font-black text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded-full ml-1">SAVE 20%</span>
            </span>
          </div>
        </div>

        {/* Pricing Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-left max-w-5xl mx-auto items-stretch">
          {[
            {
              name: 'Creator Starter',
              price: '0',
              desc: 'For individual creators establishing their transaction histories.',
              features: ['Up to 3 Active Contracts', 'Standard Chat access', 'Scrape 1 social media handle', '14-day history records'],
              recommended: false,
              cta: 'Get Started Free'
            },
            {
              name: 'Brand Growth Pro',
              price: billingPeriod === 'monthly' ? '79' : '63',
              desc: 'For brands scaling sponsorships with verified digital escrows.',
              features: ['Unlimited Escrow Contracts', 'AI Smart Assistant Suggestions', 'Real-time Chat and file transfers', 'Dynamic analytics boards', 'Premium support access'],
              recommended: true,
              cta: 'Start Pro Trial'
            },
            {
              name: 'Agency Scale',
              price: billingPeriod === 'monthly' ? '299' : '239',
              desc: 'For marketing agencies managing multiple brand portfolios.',
              features: ['Multiple Brand profiles', 'Priority API keys access', 'Dedicated escrow support team', 'Custom contract integration', 'Full CSV reporting logs'],
              recommended: false,
              cta: 'Contact Sales'
            }
          ].map((plan, idx) => {
            const isHovered = hoveredPricingCard === idx;
            const isOtherHovered = hoveredPricingCard !== null && !isHovered;
            
            return (
              <div 
                key={idx}
                onMouseMove={(e) => handlePricingMouseMove(e, idx, plan.recommended)}
                onMouseEnter={() => setHoveredPricingCard(idx)}
                onMouseLeave={() => handlePricingMouseLeave(idx)}
                style={cardTilts[idx] || {}}
                className={`p-8 rounded-3xl bg-gray-900/35 border flex flex-col justify-between relative overflow-hidden transition-all duration-300 ${
                  plan.recommended 
                    ? 'border-indigo-500 shadow-xl shadow-indigo-600/5 ring-1 ring-indigo-500/30' 
                    : 'border-gray-800/80 glassmorphism'
                } ${
                  isOtherHovered ? 'opacity-65 scale-[0.98]' : 'opacity-100'
                }`}
              >
                {plan.recommended && (
                  <div className={`absolute top-4 right-4 bg-indigo-650 text-white text-[8px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider transition-all duration-300 ${
                    isHovered ? 'animate-pulse scale-105 bg-indigo-500' : ''
                  }`}>
                    Popular Plan
                  </div>
                )}
                
                <div className="space-y-6">
                  <div>
                    <h3 className={`text-base font-bold transition-colors duration-300 ${
                      isHovered ? 'text-indigo-400' : 'text-gray-100'
                    }`}>{plan.name}</h3>
                    <p className="text-[11px] text-gray-500 mt-1 leading-relaxed">{plan.desc}</p>
                  </div>

                  <div className="flex items-baseline">
                    <span className="text-3xl font-black text-gray-100">₹</span>
                    <span className={`text-5xl font-black tracking-tight transition-all duration-300 inline-block origin-left ${
                      isHovered ? 'scale-110 text-indigo-400' : 'text-gray-100'
                    }`}>{plan.price}</span>
                    <span className="text-xs font-bold text-gray-500 ml-1">/month</span>
                  </div>

                  <ul className="space-y-3 pt-4 border-t border-gray-900/60 text-xs text-gray-400">
                    {plan.features.map(f => (
                      <li key={f} className="flex items-start gap-2.5">
                        <FiCheck className={`w-4 h-4 text-indigo-400 flex-shrink-0 mt-0.5 transition-transform duration-300 ${
                          isHovered ? 'scale-125 translate-x-0.5' : ''
                        }`} />
                        <span className={`transition-colors duration-350 ${
                          isHovered ? 'text-gray-300' : 'text-gray-400'
                        }`}>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-8">
                  <Link
                    to="/register"
                    className={`w-full block py-3 rounded-xl text-center text-xs font-bold transition-all duration-300 cursor-pointer active:scale-[0.98] ${
                      plan.recommended
                        ? `bg-indigo-600 text-white shadow-lg ${
                            isHovered ? 'bg-indigo-500 shadow-indigo-600/30 scale-[1.02] brightness-110' : 'shadow-indigo-600/10'
                          }`
                        : `bg-gray-850 text-gray-250 border border-gray-800 ${
                            isHovered ? 'border-indigo-500/50 bg-gray-800 scale-[1.02] text-white shadow-md shadow-indigo-600/5' : ''
                          }`
                    }`}
                  >
                    {plan.cta}
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 9. Interactive FAQ Accordion */}
      <section id="faq" className="w-full py-20 bg-gray-950 border-t border-gray-900 relative reveal-fade-up">
        <div className="w-full px-6 space-y-12 text-center">
          <div className="space-y-4 max-w-xl mx-auto">
            <span className="px-3 py-1 rounded-full bg-purple-500/10 text-purple-400 border border-purple-500/20 text-[10px] font-bold uppercase tracking-wider">
              Common Queries
            </span>
            <h2 className="text-3xl font-extrabold text-gray-100 tracking-tight">Frequently Asked Questions</h2>
            <p className="text-sm text-gray-400">Got questions about logistics or payments? Find answers here.</p>
          </div>

          <div className="space-y-4 text-left max-w-2xl mx-auto">
            {faqs.map((faq, idx) => {
              const isOpen = activeFaq === idx;
              return (
                <div 
                  key={idx} 
                  className="rounded-2xl border border-gray-850 bg-gray-900/35 overflow-hidden transition-all duration-300 card-premium group"
                >
                  <button
                    onClick={() => setActiveFaq(isOpen ? null : idx)}
                    className="w-full p-5 flex justify-between items-center text-xs font-bold text-gray-150 hover:text-indigo-400 group-hover:text-indigo-400 transition-colors"
                  >
                    <span>{faq.q}</span>
                    <FiChevronDown 
                      className={`w-4 h-4 text-gray-400 transition-all duration-300 ${
                        isOpen ? 'rotate-180 text-indigo-400' : 'rotate-0'
                      }`} 
                    />
                  </button>
                  {isOpen && (
                    <div className="p-5 pt-0 text-xs text-gray-400 border-t border-gray-950/40 leading-relaxed bg-gray-950/20 animate-fade-in">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 10. Modern Footer (Multi-column) */}
      <footer className="w-full py-16 bg-gray-950 border-t border-gray-900 reveal-fade-up">
        <div className="w-full px-6 grid grid-cols-1 md:grid-cols-12 gap-8 pb-12 border-b border-gray-900">
          
          {/* Brand info (4 cols) */}
          <div className="md:col-span-4 space-y-4 text-left">
            <Link to="/" className="flex items-center gap-2 transition-transform duration-300 hover:scale-105 active:scale-95">
              <Logo expanded={true} />
            </Link>
            <p className="text-[11px] text-gray-500 leading-relaxed max-w-xs">
              InfluencerHub scales collaborations by bridging transparent, AI-driven match metrics with digital escrow trust systems.
            </p>
            <div className="flex gap-4 pt-2">
              <a href="#" className="p-2 bg-gray-900 border border-gray-850 text-gray-450 rounded-xl social-icon-premium"><FiInstagram className="w-4 h-4" /></a>
              <a href="#" className="p-2 bg-gray-900 border border-gray-850 text-gray-450 rounded-xl social-icon-premium"><FiTwitter className="w-4 h-4" /></a>
              <a href="#" className="p-2 bg-gray-900 border border-gray-850 text-gray-450 rounded-xl social-icon-premium"><FiYoutube className="w-4 h-4" /></a>
            </div>
          </div>

          {/* Product links (2 cols) */}
          <div className="md:col-span-2 space-y-3 text-left">
            <h5 className="text-[10px] font-bold text-gray-300 uppercase tracking-widest">Product</h5>
            <ul className="space-y-2 text-[11px] text-gray-500 font-semibold">
              <li><a href="#features" className="link-underline">Features</a></li>
              <li><a href="#playground" className="link-underline">AI Matcher</a></li>
              <li><a href="#pricing" className="link-underline">Pricing Options</a></li>
            </ul>
          </div>

          {/* Company links (2 cols) */}
          <div className="md:col-span-2 space-y-3 text-left">
            <h5 className="text-[10px] font-bold text-gray-300 uppercase tracking-widest">Company</h5>
            <ul className="space-y-2 text-[11px] text-gray-500 font-semibold">
              <li><a href="#" className="link-underline">About Us</a></li>
              <li><a href="#" className="link-underline">Careers</a></li>
              <li><a href="#" className="link-underline">Privacy Policy</a></li>
            </ul>
          </div>

          {/* Support Info (4 cols) */}
          <div className="md:col-span-4 space-y-3 text-left">
            <h5 className="text-[10px] font-bold text-gray-300 uppercase tracking-widest">Help & Support</h5>
            <p className="text-[11px] text-gray-500">Need help setting up escrow? Connect with our dedicated support representatives.</p>
            <div className="text-[11px] text-gray-400 font-semibold flex items-center gap-1.5">
              <FiMail className="text-indigo-400" />
              <a href="mailto:influencerhub02@gmail.com" className="link-underline">influencerhub02@gmail.com</a>
            </div>
          </div>

        </div>

        <div className="w-full px-6 pt-8 flex flex-col sm:flex-row justify-between items-center text-[10px] text-gray-600 gap-4">
          <p>&copy; 2026 InfluencerHub. All rights reserved. Secure escrow integrations.</p>
          <div className="flex gap-4">
            <a href="#" className="link-underline">Terms of Service</a>
            <a href="#" className="link-underline">Privacy Policy</a>
          </div>
        </div>
      </footer>

    </div>
  );
};

export default LandingPage;
