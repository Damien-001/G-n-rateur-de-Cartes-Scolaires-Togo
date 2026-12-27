import React, { useState, useEffect } from 'react';
import { recordPageView } from '../lib/analytics';
import {
  Users,
  Shield,
  QrCode,
  Smartphone,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Activity,
  Layers,
  CreditCard,
  Zap,
  FileDown,
  ArrowUp,
  Menu,
  X,
  MessageCircle
} from 'lucide-react';
import { motion, AnimatePresence, useScroll, useSpring } from 'motion/react';
import { IDCard } from './IDCard';
import { IDCardBack } from './IDCardBack';
import { LandingVideoSection } from './LandingVideoSection';
import { LegalPrivacyModal, LegalTab } from './LegalPrivacyModal';
import { PlatformSettings, DEFAULT_PLATFORM_SETTINGS, LandingPricingPlan } from '../types';
import { fetchPlatformSettings, PLATFORM_SETTINGS_STORAGE_KEY, sanitizePricingPlans } from '../lib/db';

interface LandingPageProps {
  onStartAuth: (mode: 'signup' | 'signin') => void;
  onStartOfflineMode?: () => void;
}

const dummyStudent = {
  id: 'preview',
  firstName: 'Amavi',
  lastName: 'KOSSI',
  matricule: 'TG-LOM-2026-981A',
  className: '1ère C',
  schoolYear: '2025-2026',
  birthDate: '2008-09-12',
  birthPlace: 'Kpalimé',
  examCenter: 'Lycée de Tokoin',
  photoUrl: 'https://images.unsplash.com/photo-1617056239820-8ce90ba48193?w=150&h=150&auto=format&fit=crop&crop=faces&q=80',
};

const dummySchool = {
  name: 'LYCÉE SCIENTIFIQUE DE LOMÉ',
  logoUrl: '',
  cardColors: {
    headerBg: '#047857',
    headerText: '#ffffff',
    footerBar: '#059669',
    matriculeText: '#065f46',
  }
};

function toSafeExternalUrl(raw?: string): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onStartAuth, onStartOfflineMode }) => {
  const [faqOpen, setFaqOpen] = useState<number | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [heroPhraseIndex, setHeroPhraseIndex] = useState(0);
  const [legalModal, setLegalModal] = useState<{ open: boolean; tab: LegalTab }>({
    open: false,
    tab: 'privacy'
  });

  const heroPhrases = [
    'en quelques clics',
    'avec QR Code sécurisé',
    'prêts à imprimer en A4',
    'même hors-ligne'
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setHeroPhraseIndex(prev => (prev + 1) % 4);
    }, 3200);
    return () => clearInterval(timer);
  }, []);

  const [platformSettings, setPlatformSettings] = useState<PlatformSettings>(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem(PLATFORM_SETTINGS_STORAGE_KEY) || localStorage.getItem('cartes_togo_platform_settings');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') {
            return {
              ...DEFAULT_PLATFORM_SETTINGS,
              ...parsed,
              pricingPlans: sanitizePricingPlans(parsed.pricingPlans)
            };
          }
        }
      } catch { }
    }
    return DEFAULT_PLATFORM_SETTINGS;
  });

  useEffect(() => {
    fetchPlatformSettings().then(settings => {
      if (settings) {
        setPlatformSettings({
          ...settings,
          pricingPlans: sanitizePricingPlans(settings.pricingPlans)
        });
      }
    });

    const handleSettingsUpdate = (e: any) => {
      if (e.detail) {
        setPlatformSettings({
          ...DEFAULT_PLATFORM_SETTINGS,
          ...e.detail,
          pricingPlans: sanitizePricingPlans(e.detail.pricingPlans)
        });
      }
    };
    const handleStorage = (e: StorageEvent) => {
      if (e.key === PLATFORM_SETTINGS_STORAGE_KEY || e.key === 'cartes_togo_platform_settings') {
        if (e.newValue) {
          try {
            const parsed = JSON.parse(e.newValue);
            if (parsed && typeof parsed === 'object') {
              setPlatformSettings({
                ...DEFAULT_PLATFORM_SETTINGS,
                ...parsed,
                pricingPlans: sanitizePricingPlans(parsed.pricingPlans)
              });
              return;
            }
          } catch { }
        }
        fetchPlatformSettings().then(settings => {
          if (settings) {
            setPlatformSettings({
              ...settings,
              pricingPlans: sanitizePricingPlans(settings.pricingPlans)
            });
          }
        });
      }
    };

    window.addEventListener('cardschool_platform_settings_updated' as any, handleSettingsUpdate);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('cardschool_platform_settings_updated' as any, handleSettingsUpdate);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const handlePlanAction = (plan: LandingPricingPlan) => {
    if (plan.buttonAction === 'signup') {
      onStartAuth('signup');
    } else if (plan.buttonAction === 'contact') {
      const safeUrl = toSafeExternalUrl(plan.buttonUrl);
      if (safeUrl) {
        window.open(safeUrl, '_blank', 'noopener,noreferrer');
      } else {
        const cleanPhone = (platformSettings.whatsappNumber || '22890000000').replace(/[^0-9]/g, '');
        window.open(`https://wa.me/${cleanPhone}`, '_blank', 'noopener,noreferrer');
      }
    } else if (plan.buttonAction === 'custom_url') {
      const safeUrl = toSafeExternalUrl(plan.buttonUrl);
      if (safeUrl) {
        window.open(safeUrl, '_blank', 'noopener,noreferrer');
      } else {
        onStartAuth('signup');
      }
    } else {
      onStartAuth('signup');
    }
  };

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 160,
    damping: 32,
    restDelta: 0.001
  });

  useEffect(() => {
    recordPageView('/landing');
    const handleScroll = () => {
      setScrolled(window.scrollY > 16);
      setShowScrollTop(window.scrollY > 400);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const toggleFaq = (index: number) => {
    setFaqOpen(faqOpen === index ? null : index);
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const features = [
    {
      icon: Users,
      title: "Importation Excel/CSV",
      description: "Importez les listes de classes entières depuis vos fichiers administratifs en 3 secondes. Les données se formatent automatiquement."
    },
    {
      icon: QrCode,
      title: "QR Codes Dynamiques",
      description: "Générez des QR Codes de sécurité uniques à partir du matricule de l'élève pour simplifier la vérification de l'authenticité de la carte."
    },
    {
      icon: Shield,
      title: "Fonds Anti-Falsification",
      description: "Appliquez des motifs Guillochés géométriques ou des filigranes nationaux transparents aux couleurs de l'école ou du Togo."
    },
    {
      icon: Layers,
      title: "Imagerie et Webcam",
      description: "Prenez la photo des élèves directement sur place avec la webcam intégrée et recadrez-la au ratio d'identité standard en un clic."
    },
    {
      icon: FileDown,
      title: "PDF Haute Résolution",
      description: "Téléchargez des planches d'impression A4 prêtes au découpage. Ajustez la densité (8 ou 10 cartes par page) selon vos besoins."
    },
    {
      icon: Activity,
      title: "Mode Hors-Ligne",
      description: "Poursuivez la saisie et les captures de photos même en cas de coupure internet. L'application stocke les données localement."
    }
  ];

  const hasDemoVideo = platformSettings.demoVideoEnabled !== false && Boolean(platformSettings.demoVideoUrl?.trim());

  return (
    <div className="min-h-screen bg-[#faf9f6] text-gray-900 font-sans selection:bg-emerald-600 selection:text-white relative">
      {/* Subtle Top Scroll Progress Rule */}
      <motion.div
        className="fixed top-0 left-0 right-0 h-[2px] bg-emerald-600 z-[100] origin-left"
        style={{ scaleX }}
      />

      {/* Architectural Navigation Header */}
      <header
        className={`fixed top-0 left-0 right-0 h-16 z-50 transition-all duration-200 ${scrolled
          ? 'bg-white/95 backdrop-blur-md border-b border-gray-200 shadow-xs'
          : 'bg-[#faf9f6]/90 backdrop-blur-sm border-b border-gray-200/70'
        }`}
      >
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-6">
          {/* Zone 1: Brand Lockup */}
          <button
            type="button"
            onClick={scrollToTop}
            className="flex items-center gap-2.5 cursor-pointer group shrink-0 bg-transparent border-0 p-0 text-left"
          >
            <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center text-white font-bold text-sm shrink-0">
              S
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-base font-bold text-gray-900 tracking-tight whitespace-nowrap group-hover:text-emerald-700 transition-colors">
                SukuPass
              </span>
              <span className="hidden sm:inline text-[11px] font-medium text-emerald-700 whitespace-nowrap">
                Togo & UEMOA
              </span>
            </div>
          </button>

          {/* Zone 2: Primary Navigation Links */}
          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-gray-600">
            <button
              type="button"
              onClick={scrollToTop}
              className="hover:text-emerald-700 transition-colors relative group py-1 cursor-pointer bg-transparent border-0 whitespace-nowrap shrink-0"
            >
              Accueil
              <span className="absolute bottom-0 left-0 w-0 h-[1.5px] bg-emerald-600 transition-all duration-200 group-hover:w-full" />
            </button>
            {hasDemoVideo && (
              <a href="#demo" className="hover:text-emerald-700 transition-colors relative group py-1 whitespace-nowrap shrink-0">
                Démo Vidéo
                <span className="absolute bottom-0 left-0 w-0 h-[1.5px] bg-emerald-600 transition-all duration-200 group-hover:w-full" />
              </a>
            )}
            <a href="#features" className="hover:text-emerald-700 transition-colors relative group py-1 whitespace-nowrap shrink-0">
              Fonctionnalités
              <span className="absolute bottom-0 left-0 w-0 h-[1.5px] bg-emerald-600 transition-all duration-200 group-hover:w-full" />
            </a>
            <a href="#how-it-works" className="hover:text-emerald-700 transition-colors relative group py-1 whitespace-nowrap shrink-0">
              Comment ça marche
              <span className="absolute bottom-0 left-0 w-0 h-[1.5px] bg-emerald-600 transition-all duration-200 group-hover:w-full" />
            </a>
            {platformSettings.pricingEnabled !== false && (
              <a href="#pricing" className="hover:text-emerald-700 transition-colors relative group py-1 whitespace-nowrap shrink-0">
                Tarifs
                <span className="absolute bottom-0 left-0 w-0 h-[1.5px] bg-emerald-600 transition-all duration-200 group-hover:w-full" />
              </a>
            )}
            <a href="#faq" className="hover:text-emerald-700 transition-colors relative group py-1 whitespace-nowrap shrink-0">
              FAQ
              <span className="absolute bottom-0 left-0 w-0 h-[1.5px] bg-emerald-600 transition-all duration-200 group-hover:w-full" />
            </a>
          </nav>

          {/* Zone 3: Actions */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onStartAuth('signin')}
              className="text-sm font-medium text-slate-700 hover:text-emerald-700 px-2.5 sm:px-3.5 py-2 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Connexion
            </button>

            <button
              type="button"
              onClick={() => onStartAuth('signup')}
              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold px-3.5 sm:px-4 py-2 rounded-lg transition-colors shadow-xs cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5"
            >
              <span>Créer un compte</span>
              <ChevronRight className="w-3.5 h-3.5 hidden sm:inline" />
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer shrink-0"
              aria-label="Ouvrir le menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer Navigation */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-40 lg:hidden"
          >
            <div
              className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px]"
              onClick={() => setMobileMenuOpen(false)}
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="fixed top-16 right-0 bottom-0 w-72 bg-white shadow-2xl p-6 flex flex-col justify-between border-l border-slate-200 overflow-y-auto"
            >
              <div className="space-y-4">
                <p className="text-xs font-semibold text-slate-400">Navigation</p>
                <div className="divide-y divide-slate-100 border-y border-slate-100">
                  {[
                    { label: 'Accueil', href: '#hero', onClick: () => { scrollToTop(); setMobileMenuOpen(false); } },
                    ...(hasDemoVideo
                      ? [{ label: 'Démo Vidéo', href: '#demo', onClick: () => setMobileMenuOpen(false) }]
                      : []),
                    { label: 'Fonctionnalités', href: '#features', onClick: () => setMobileMenuOpen(false) },
                    { label: 'Comment ça marche', href: '#how-it-works', onClick: () => setMobileMenuOpen(false) },
                    ...(platformSettings.pricingEnabled !== false ? [{ label: 'Tarifs & Abonnements', href: '#pricing', onClick: () => setMobileMenuOpen(false) }] : []),
                    { label: 'Foire Aux Questions', href: '#faq', onClick: () => setMobileMenuOpen(false) },
                  ].map((link, idx) => (
                    <a
                      key={idx}
                      href={link.href}
                      onClick={link.onClick}
                      className="block py-3 text-sm font-medium text-slate-700 hover:text-emerald-700 transition-colors"
                    >
                      {link.label}
                    </a>
                  ))}
                </div>

                {onStartOfflineMode && (
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => { onStartOfflineMode(); setMobileMenuOpen(false); }}
                      className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-colors cursor-pointer"
                    >
                      <Activity className="w-4 h-4 text-emerald-600" />
                      Mode Hors-Ligne (Sans Connexion)
                    </button>
                  </div>
                )}
              </div>

              <div className="pt-6 border-t border-slate-100 space-y-2.5">
                <button
                  type="button"
                  onClick={() => { onStartAuth('signin'); setMobileMenuOpen(false); }}
                  className="w-full py-2.5 text-center font-semibold text-sm text-slate-700 hover:bg-slate-50 border border-slate-200 rounded-lg cursor-pointer transition-colors"
                >
                  Se Connecter
                </button>
                <button
                  type="button"
                  onClick={() => { onStartAuth('signup'); setMobileMenuOpen(false); }}
                  className="w-full py-2.5 text-center font-semibold text-sm text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs cursor-pointer transition-colors"
                >
                  Créer un compte école
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hero Section — Clean Asymmetric Architectural Split */}
      <section id="hero" className="pt-28 pb-16 sm:pt-32 sm:pb-20 lg:pt-36 lg:pb-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">

          {/* Left Column: Editorial Value Proposition */}
          <div className="lg:col-span-7 space-y-6">
            <p className="text-xs sm:text-sm font-semibold text-emerald-700 tracking-wide">
              SukuPass Togo • Éducation 2026
            </p>

            <h1 className="text-[clamp(2.15rem,4vw,3.5rem)] font-bold tracking-tight text-gray-900 leading-[1.1] max-w-2xl">
              SukuPass — Les badges scolaires{' '}
              <span className="inline-block relative align-baseline">
                <AnimatePresence mode="wait">
                  <motion.span
                    key={heroPhraseIndex}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                    className="inline-block text-emerald-600"
                  >
                    {heroPhrases[heroPhraseIndex]}
                  </motion.span>
                </AnimatePresence>
              </span>
            </h1>

            <p className="text-base sm:text-lg text-gray-600 max-w-xl leading-relaxed">
              Plateforme tout-en-un pour les directeurs et secrétariats. Importation de listes Excel/CSV, prise de vue par webcam intégrée, impression Recto/Verso automatisée et QR codes de sécurité dynamiques.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                onClick={() => onStartAuth('signup')}
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-sm sm:text-base font-semibold px-6 py-3.5 rounded-lg transition-colors shadow-xs flex items-center justify-center gap-2 cursor-pointer group whitespace-nowrap"
              >
                Essai Gratuit 14 Jours
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </button>
              {onStartOfflineMode ? (
                <button
                  type="button"
                  onClick={onStartOfflineMode}
                  className="bg-white border border-emerald-300 hover:bg-emerald-50 text-emerald-800 text-sm sm:text-base font-semibold px-6 py-3.5 rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  Accès Immédiat
                </button>
              ) : hasDemoVideo ? (
                <a
                  href="#demo"
                  className="bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 text-sm sm:text-base font-semibold px-6 py-3.5 rounded-lg transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  Voir la Démo
                </a>
              ) : null}
            </div>

            {/* Clean Unboxed Payment Methods Strip */}
            <div className="pt-8 mt-4 border-t border-gray-200/80 space-y-3">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                <p className="font-semibold text-gray-500">
                  Paiements Sécurisés & Instantanés
                </p>
                <span className="text-gray-300" aria-hidden="true">·</span>
                <span className="font-semibold text-emerald-700">
                  Activation Immédiate
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm font-medium text-gray-700">
                <span className="flex items-center gap-1.5 whitespace-nowrap">
                  <Smartphone className="w-4 h-4 text-emerald-600 shrink-0" /> T-Money (Togo)
                </span>
                <span className="flex items-center gap-1.5 whitespace-nowrap">
                  <Smartphone className="w-4 h-4 text-emerald-600 shrink-0" /> Flooz / Moov
                </span>
                <span className="flex items-center gap-1.5 whitespace-nowrap">
                  <CreditCard className="w-4 h-4 text-emerald-600 shrink-0" /> Cartes Bancaires (Visa/Mastercard)
                </span>
                <span className="flex items-center gap-1.5 text-emerald-800 whitespace-nowrap">
                  <Zap className="w-3.5 h-3.5 text-amber-500 fill-amber-500 shrink-0" /> Passerelle en Ligne Sécurisée
                </span>
              </div>
            </div>
          </div>

          {/* Right Column: Floating Recto & Verso ID Cards with Animated Rectangular Badges */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 flex flex-col items-center gap-4 sm:gap-5 relative"
          >
            {/* Top Floating Rectangular Badge */}
            <motion.div
              animate={{ y: [0, -7, 0] }}
              transition={{ duration: 3.8, repeat: Infinity, ease: 'easeInOut' }}
              className="self-center sm:self-end sm:mr-2 xl:mr-3 z-20 bg-white border border-gray-200 rounded-lg px-3.5 py-2.5 shadow-lg shadow-emerald-950/10 flex items-center gap-2.5 text-xs"
            >
              <span className="w-7 h-7 rounded-md bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0">
                <QrCode className="w-4 h-4 text-emerald-600" />
              </span>
              <span className="font-semibold text-slate-800 whitespace-nowrap">
                QR Code Sécurisé Actif
              </span>
            </motion.div>

            {/* Floating Recto Card */}
            <motion.div
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 4.6, repeat: Infinity, ease: 'easeInOut', delay: 0.25 }}
              className="scale-[0.84] sm:scale-95 xl:scale-100 origin-center relative z-10"
            >
              <div className="shadow-xl shadow-emerald-950/12 rounded-lg overflow-hidden bg-white border border-gray-200/80">
                <IDCard student={dummyStudent} schoolInfo={dummySchool} showCuttingMarks={false} />
              </div>
            </motion.div>

            {/* Floating Verso Card */}
            <motion.div
              animate={{ y: [0, 6, 0] }}
              transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut', delay: 0.6 }}
              className="scale-[0.84] sm:scale-95 xl:scale-100 origin-center -mt-3 sm:-mt-1 xl:mt-0 relative z-10"
            >
              <div className="shadow-xl shadow-emerald-950/12 rounded-lg overflow-hidden bg-white border border-gray-200/80">
                <IDCardBack student={dummyStudent} schoolInfo={dummySchool} />
              </div>
            </motion.div>

            {/* Bottom Floating Rectangular Badge */}
            <motion.div
              animate={{ y: [0, 7, 0] }}
              transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
              className="self-center sm:self-start sm:ml-2 xl:ml-3 z-20 bg-white border border-gray-200 rounded-lg px-3.5 py-2.5 shadow-lg shadow-emerald-950/10 flex items-center gap-2.5 text-xs"
            >
              <span className="w-7 h-7 rounded-md bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              </span>
              <span className="font-semibold text-emerald-800 whitespace-nowrap">
                Planches PDF A4 Prêtes
              </span>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Regional & Capability Marquee Strip */}
      <div className="bg-emerald-950 text-emerald-100 py-3 overflow-hidden border-y border-emerald-900">
        <motion.div
          animate={{ x: ['0%', '-50%'] }}
          transition={{ duration: 36, repeat: Infinity, ease: 'linear' }}
          className="flex items-center gap-10 whitespace-nowrap w-max text-xs font-medium tracking-wide"
        >
          {[...Array(2)].map((_, groupIdx) => (
            <div key={groupIdx} className="flex items-center gap-10">
              <span>Région Maritime (Lomé)</span>
              <span className="text-emerald-600" aria-hidden="true">•</span>
              <span>Région des Plateaux</span>
              <span className="text-emerald-600" aria-hidden="true">•</span>
              <span>Région Centrale</span>
              <span className="text-emerald-600" aria-hidden="true">•</span>
              <span>Région de la Kara</span>
              <span className="text-emerald-600" aria-hidden="true">•</span>
              <span>Région des Savanes</span>
              <span className="text-emerald-600" aria-hidden="true">•</span>
              <span>Import Excel en 3 secondes</span>
              <span className="text-emerald-600" aria-hidden="true">•</span>
              <span>Impression A4 Recto/Verso</span>
              <span className="text-emerald-600" aria-hidden="true">•</span>
              <span>Mode Hors-Ligne PWA</span>
              <span className="text-emerald-600" aria-hidden="true">•</span>
            </div>
          ))}
        </motion.div>
      </div>

      {/* Official Demo Video Section */}
      {hasDemoVideo && (
        <LandingVideoSection
          videoUrl={platformSettings.demoVideoUrl}
          videoTitle={platformSettings.demoVideoTitle}
          videoPoster={platformSettings.demoVideoPoster}
          onStartAuth={onStartAuth}
        />
      )}

      {/* Features — Architectural Hairline Matrix */}
      <section id="features" className="py-20 lg:py-24 bg-white border-y border-gray-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 pb-8 border-b border-gray-200">
            <div className="max-w-2xl space-y-2.5">
              <p className="text-xs font-semibold text-emerald-700 tracking-wide">
                Fonctionnalités avancées
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 tracking-tight leading-[1.15]">
                Une suite complète d'outils professionnels
              </h2>
            </div>
            <p className="text-sm sm:text-base text-gray-500 max-w-md leading-relaxed">
              Conçu pour répondre aux exigences administratives togolaises en simplifiant le travail quotidien des secrétariats.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-px bg-gray-200 border border-gray-200 rounded-xl overflow-hidden">
            {features.map((item, index) => {
              const IconComp = item.icon;
              return (
                <div
                  key={index}
                  className="p-7 sm:p-8 bg-white hover:bg-gray-50/70 transition-colors duration-150 flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-center justify-between mb-6">
                      <IconComp className="w-5 h-5 text-emerald-600" />
                      <span className="text-xs font-mono tabular-nums text-gray-400">
                        0{index + 1}
                      </span>
                    </div>
                    <h3 className="font-semibold text-lg text-gray-900 mb-2 group-hover:text-emerald-700 transition-colors">
                      {item.title}
                    </h3>
                    <p className="text-sm text-gray-500 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works — Architectural 3-Column Timeline */}
      <section id="how-it-works" className="py-20 lg:py-24 bg-[#faf9f6]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14 pb-8 border-b border-gray-200">
            <div className="max-w-2xl space-y-2.5">
              <p className="text-xs font-semibold text-emerald-700 tracking-wide">
                Guide rapide
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 tracking-tight leading-[1.15]">
                Un flux de travail ultra-rapide
              </h2>
            </div>
            <p className="text-sm sm:text-base text-gray-500 max-w-md leading-relaxed">
              Moins de 10 minutes pour configurer votre école et sortir vos premières planches de cartes.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 lg:gap-12">
            {[
              {
                step: "1",
                title: "Identité de l'École",
                desc: "Configurez le nom de l'établissement, le logo, le cachet et la signature du proviseur dans le tableau de bord."
              },
              {
                step: "2",
                title: "Ajout des élèves",
                desc: "Importez une liste CSV de vos élèves ou ajoutez-les manuellement. Associez les photos via la webcam ou en glissant les fichiers."
              },
              {
                step: "3",
                title: "Impression A4",
                desc: "Choisissez le mode (Recto Seul ou Recto/Verso), puis téléchargez la planche PDF. Découpez au massicot et plastifiez."
              }
            ].map((stepItem, i) => (
              <div key={i} className="pt-6 border-t-2 border-emerald-600/20 hover:border-emerald-600 transition-colors duration-200 space-y-3">
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-600 text-white font-bold text-sm tabular-nums">
                  {stepItem.step}
                </span>
                <h3 className="font-semibold text-lg text-gray-900 pt-1">{stepItem.title}</h3>
                <p className="text-sm text-gray-600 leading-relaxed max-w-sm">
                  {stepItem.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section — Single-Elevation Architectural Tiers */}
      {platformSettings.pricingEnabled !== false && (
        <section id="pricing" className="py-20 lg:py-24 bg-white border-y border-gray-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto space-y-3 mb-14">
              <p className="text-xs font-semibold text-emerald-700 tracking-wide">
                Offres & Abonnements
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 tracking-tight leading-[1.15]">
                {platformSettings.pricingTitle || "Des tarifs transparents, adaptés à votre école"}
              </h2>
              <p className="text-sm sm:text-base text-gray-500 leading-relaxed">
                {platformSettings.pricingSubtitle || "Pas de frais cachés. Choisissez l'abonnement qui correspond à la taille de votre établissement."}
              </p>
            </div>

            {(() => {
              const validPlans = sanitizePricingPlans(platformSettings.pricingPlans);
              const activePlans = validPlans.filter(p => p.enabled !== false && (p.enabled as any) !== 'false' && (p.enabled as any) !== 0 && (p.enabled as any) !== '0');
              const isTwoCards = activePlans.length === 2;
              const isOneCard = activePlans.length === 1;

              const gridContainerClass = isOneCard
                ? "grid grid-cols-1 gap-6 max-w-md mx-auto items-stretch"
                : isTwoCards
                  ? "grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8 max-w-4xl mx-auto items-stretch"
                  : activePlans.length === 3
                    ? "grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto items-stretch"
                    : "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto items-stretch";

              return (
                <div className={gridContainerClass}>
                  {activePlans.map((plan, index) => {
                    const isPopular = Boolean(plan.isPopular);

                    return (
                      <div
                        key={plan.id || index}
                        className={`p-7 sm:p-8 rounded-xl flex flex-col justify-between relative w-full h-full transition-colors ${isPopular
                          ? 'border border-emerald-600 border-t-[3px] border-t-emerald-600 bg-white shadow-md shadow-emerald-950/6'
                          : 'border border-gray-200 bg-gray-50/50 hover:bg-white'
                        }`}
                      >
                        <div className="flex-1 flex flex-col">
                          <div className="flex items-center justify-between gap-2 mb-3 min-h-[1.25rem]">
                            {plan.badge ? (
                              <span className={`text-xs font-semibold ${isPopular ? 'text-emerald-700' : 'text-gray-500'}`}>
                                {plan.badge}
                              </span>
                            ) : <span />}
                            {isPopular && (
                              <span className="text-xs font-semibold text-emerald-700">
                                Recommandé
                              </span>
                            )}
                          </div>

                          <h3 className="text-xl font-bold text-gray-900 tracking-tight">{plan.name}</h3>
                          <p className="text-sm text-gray-500 leading-relaxed mt-1.5 min-h-[2.75rem]">
                            {plan.description}
                          </p>

                          <div className="mt-5 pb-5 border-b border-gray-200/80 flex items-baseline gap-1.5">
                            <span className={`text-3xl font-bold tracking-tight tabular-nums ${isPopular ? 'text-emerald-700' : 'text-gray-900'}`}>
                              {plan.price}
                            </span>
                            {plan.period && (
                              <span className="text-xs text-gray-500 font-medium">{plan.period}</span>
                            )}
                          </div>

                          <ul className="space-y-3 pt-5 text-sm text-gray-600 flex-1">
                            {(plan.features || []).map((feat, fIdx) => (
                              <li key={fIdx} className="flex gap-2.5 items-start">
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                                <span className="leading-snug">{feat}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <button
                          type="button"
                          onClick={() => handlePlanAction(plan)}
                          className={`mt-8 w-full py-3 rounded-lg font-semibold transition-colors cursor-pointer text-sm ${isPopular
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
                            : 'bg-white border border-emerald-600 hover:bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {plan.buttonText || (plan.buttonAction === 'signup' ? 'Commencer gratuitement' : 'Nous contacter')}
                        </button>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        </section>
      )}

      {/* FAQ Section — Refined Editorial Hairline Accordion */}
      <section id="faq" className="py-20 lg:py-24 bg-[#faf9f6]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="space-y-2.5 mb-12">
            <p className="text-xs font-semibold text-emerald-700 tracking-wide">
              Aide & Support
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 tracking-tight">
              Questions Fréquentes
            </h2>
            <p className="text-sm sm:text-base text-gray-500 leading-relaxed">
              Toutes les réponses à vos interrogations sur la plateforme.
            </p>
          </div>

          <div className="border-y border-gray-200 divide-y divide-gray-200">
            {[
              {
                q: "Quel papier utiliser pour imprimer les planches ?",
                a: "Nous recommandons d'utiliser du papier bristol épais (180g ou 220g) ou du papier couché mat. Après impression, découpez les cartes et insérez-les dans des pochettes de plastification thermique de 125 microns pour une solidité optimale."
              },
              {
                q: "Comment payer mon abonnement au Togo ?",
                a: "Vous pouvez régler votre forfait directement en ligne via notre passerelle sécurisée par T-Money, Moov Money (Flooz) ou Carte bancaire (Visa/Mastercard) pour une activation immédiate. Le transfert direct vers nos numéros officiels avec envoi de reçu dans le chat est également disponible."
              },
              {
                q: "Les photos des élèves sont-elles en sécurité ?",
                a: "Oui, la sécurité est notre priorité absolue. Les données scolaires sont hébergées sur notre infrastructure cloud sécurisée (Cloudflare Workers & D1) avec chiffrement en transit (TLS) et isolation stricte par établissement. Seules les personnes autorisées par votre école ont accès à vos élèves."
              },
              {
                q: "Que se passe-t-il si la connexion internet coupe ?",
                a: "Grâce à notre technologie de cache hors-ligne (PWA), vous pouvez continuer d'ajouter des élèves, de prendre des photos avec la webcam et de configurer vos cartes sans interruption. Les modifications seront automatiquement synchronisées sur le serveur Cloudflare D1 dès le retour de votre connexion internet."
              }
            ].map((item, i) => (
              <div key={i}>
                <button
                  type="button"
                  onClick={() => toggleFaq(i)}
                  className="w-full py-5 flex items-center justify-between gap-4 text-left font-semibold text-base text-gray-900 hover:text-emerald-700 transition-colors cursor-pointer bg-transparent border-0"
                  aria-expanded={faqOpen === i}
                >
                  <span>{item.q}</span>
                  <motion.div
                    animate={{ rotate: faqOpen === i ? 90 : 0 }}
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    className="shrink-0"
                  >
                    <ChevronRight className={`w-4 h-4 ${faqOpen === i ? 'text-emerald-600' : 'text-gray-400'}`} />
                  </motion.div>
                </button>
                <AnimatePresence initial={false}>
                  {faqOpen === i && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="pb-5 pr-8 text-sm text-gray-600 leading-relaxed">
                        {item.a}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer — Quiet Architectural Footer */}
      <footer className="bg-gray-900 text-white py-12 px-4 sm:px-6 lg:px-8 border-t border-gray-800">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div className="space-y-1.5">
            <span className="font-bold text-lg text-emerald-400 tracking-tight block">SukuPass</span>
            <p className="text-xs text-gray-400">Les badges scolaires en quelques clics au Togo.</p>
          </div>
          <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-gray-400">
            <a href="#features" className="hover:text-white transition-colors whitespace-nowrap">Fonctionnalités</a>
            {platformSettings.pricingEnabled !== false && (
              <a href="#pricing" className="hover:text-white transition-colors whitespace-nowrap">Tarifs</a>
            )}
            <a href="#faq" className="hover:text-white transition-colors whitespace-nowrap">FAQ</a>
            <button
              type="button"
              onClick={() => setLegalModal({ open: true, tab: 'privacy' })}
              className="hover:text-emerald-400 transition-colors cursor-pointer bg-transparent border-0 p-0 whitespace-nowrap"
            >
              Confidentialité
            </button>
            <button
              type="button"
              onClick={() => setLegalModal({ open: true, tab: 'cgu' })}
              className="hover:text-emerald-400 transition-colors cursor-pointer bg-transparent border-0 p-0 whitespace-nowrap"
            >
              CGU
            </button>
          </nav>
          <div className="text-xs text-gray-500 md:text-right space-y-1">
            <span className="block">&copy; 2026 SukuPass Togo. Tous droits réservés.</span>
            <button
              type="button"
              onClick={() => setLegalModal({ open: true, tab: 'data_protection' })}
              className="text-xs text-emerald-400/80 hover:text-emerald-300 underline cursor-pointer bg-transparent border-0 p-0"
            >
              Conforme Loi n° 2019-014 (IPDCP Togo)
            </button>
          </div>
        </div>
      </footer>

      <LegalPrivacyModal
        isOpen={legalModal.open}
        initialTab={legalModal.tab}
        onClose={() => setLegalModal(prev => ({ ...prev, open: false }))}
      />

      {/* Floating WhatsApp Support Button */}
      {platformSettings.whatsappNumber && (
        <a
          href={`https://wa.me/${platformSettings.whatsappNumber.replace(/[^0-9]/g, '')}?text=${encodeURIComponent("Bonjour, j'ai besoin d'assistance concernant SukuPass.")}`}
          target="_blank"
          rel="noopener noreferrer"
          className="fixed bottom-5 left-5 lg:left-auto lg:right-6 z-50 flex items-center gap-2 bg-[#25D366] hover:bg-[#1ebe5d] text-white px-4 py-2.5 rounded-lg shadow-lg shadow-emerald-950/20 border border-white/15 transition-colors cursor-pointer"
          aria-label="Contacter le support sur WhatsApp"
        >
          <MessageCircle className="w-4 h-4 fill-white/15 shrink-0" />
          <span className="text-xs font-semibold hidden sm:inline whitespace-nowrap">
            Assistance WhatsApp
          </span>
        </a>
      )}

      {/* Floating Scroll To Top Button */}
      <AnimatePresence>
        {showScrollTop && (
          <motion.button
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.18 }}
            onClick={scrollToTop}
            className="fixed bottom-5 lg:bottom-18 right-5 lg:right-6 w-10 h-10 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg flex items-center justify-center shadow-lg shadow-emerald-950/15 z-50 cursor-pointer transition-colors"
            aria-label="Retour en haut"
          >
            <ArrowUp className="w-4 h-4" />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
};
