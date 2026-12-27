import React, { useState, useEffect } from 'react';
import { 
  Building2, 
  ExternalLink,
  Smartphone, 
  MapPin, 
  CreditCard, 
  CheckCircle2, 
  AlertTriangle, 
  ArrowLeft,
  Settings,
  Sparkles,
  PhoneCall,
  Key,
  Mail,
  Phone,
  MessageCircle,
  MessageSquare,
  Copy,
  Info,
  Zap,
  Lock,
  ShieldCheck,
  CheckCheck,
  Loader2,
  X,
  ChevronDown
} from 'lucide-react';
import { SchoolInfo, PlatformSettings, DEFAULT_PLATFORM_SETTINGS, getSchoolTrialInfo } from '../types';
import { Session } from '../lib/auth';
import { redeemLicenseKey, fetchPlatformSettings, calculateExtendedExpirationDate } from '../lib/db';

interface SchoolSettingsViewProps {
  session: Session;
  schoolInfo: SchoolInfo;
  studentsCount: number;
  onSaveSchoolInfo: (info: SchoolInfo) => Promise<void>;
  onBack: () => void;
  mode?: 'profile' | 'billing';
  onOpenChat?: () => void;
}

export const SchoolSettingsView: React.FC<SchoolSettingsViewProps> = ({
  session,
  schoolInfo,
  studentsCount,
  onSaveSchoolInfo,
  onBack,
  mode = 'profile',
  onOpenChat,
}) => {
  const [activeTab, setActiveTab] = useState<'profile' | 'billing'>(mode);
  const [name, setName] = useState(schoolInfo.name || '');
  const [schoolType, setSchoolType] = useState(schoolInfo.schoolType || 'Lycée');
  const [region, setRegion] = useState(schoolInfo.region || 'Maritime');
  const [location, setLocation] = useState(schoolInfo.location || '');
  const [phone, setPhone] = useState(schoolInfo.phone || '');
  const [logoUrl, setLogoUrl] = useState(schoolInfo.logoUrl || '');
  const [signatureUrl, setSignatureUrl] = useState(schoolInfo.signatureUrl || '');
  const [stampUrl, setStampUrl] = useState(schoolInfo.stampUrl || '');
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [platformSettings, setPlatformSettings] = useState<PlatformSettings>(DEFAULT_PLATFORM_SETTINGS);

  useEffect(() => {
    const refreshSettings = () => {
      fetchPlatformSettings().then(setPlatformSettings);
    };

    refreshSettings();

    const handleSettingsUpdate = (e: any) => {
      if (e.detail) {
        setPlatformSettings(e.detail);
      } else {
        refreshSettings();
      }
    };

    const handleSubscriptionUpdate = (e: any) => {
      const detail = e?.detail;
      if (detail?.userId && detail.userId !== session.userId) return;
      if (detail?.plan) {
        const newPlan = detail.plan;
        const newExp = detail.expiresAt || schoolInfo.subscriptionExpiresAt;
        if (schoolInfo.subscriptionPlan !== newPlan || schoolInfo.subscriptionExpiresAt !== newExp) {
          onSaveSchoolInfo({
            ...schoolInfo,
            subscriptionPlan: newPlan,
            subscriptionExpiresAt: newExp
          });
        }
      }
    };

    window.addEventListener('cardschool_platform_settings_updated', handleSettingsUpdate);
    window.addEventListener('cardschool_subscription_updated', handleSubscriptionUpdate);
    window.addEventListener('cardschool_school_registered', handleSubscriptionUpdate);
    window.addEventListener('storage', refreshSettings);
    window.addEventListener('focus', refreshSettings);

    return () => {
      window.removeEventListener('cardschool_platform_settings_updated', handleSettingsUpdate);
      window.removeEventListener('cardschool_subscription_updated', handleSubscriptionUpdate);
      window.removeEventListener('cardschool_school_registered', handleSubscriptionUpdate);
      window.removeEventListener('storage', refreshSettings);
      window.removeEventListener('focus', refreshSettings);
    };
  }, [schoolInfo, onSaveSchoolInfo, session.userId]);

  // Simulation parameters for SaaS
  const isPlanExpired = schoolInfo.subscriptionPlan === 'pro' && !!schoolInfo.subscriptionExpiresAt && new Date(schoolInfo.subscriptionExpiresAt).getTime() < Date.now();
  const isEffectivePro = schoolInfo.subscriptionPlan === 'pro' && !isPlanExpired;
  const currentPlan = schoolInfo.subscriptionPlan || 'free';
  const maxFreeStudents = schoolInfo.customQuota || 15;
  const usagePercentage = Math.min(100, Math.round((studentsCount / maxFreeStudents) * 100));
  const trialInfo = getSchoolTrialInfo(schoolInfo);
  const trialTimeUsedPercentage = Math.min(100, Math.max(5, Math.round(((14 - trialInfo.daysRemaining) / 14) * 100)));

  // Copy Feedback State
  const [copiedNumber, setCopiedNumber] = useState<string | null>(null);

  const handleCopyNumber = (num: string) => {
    if (!num) return;
    navigator.clipboard.writeText(num.replace(/\s+/g, ''));
    setCopiedNumber(num);
    setTimeout(() => setCopiedNumber(null), 2500);
  };

  // License Key Redemption State (Optionnel / Secours)
  const [licenseInputCode, setLicenseInputCode] = useState('');
  const [isRedeemingLicense, setIsRedeemingLicense] = useState(false);
  const [licenseFeedback, setLicenseFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [saspayLoadingPlanId, setSaspayLoadingPlanId] = useState<string | null>(null);
  const [saspayError, setSaspayError] = useState<string | null>(null);
  const [showManualPayment, setShowManualPayment] = useState(false);
  const [paymentReturned, setPaymentReturned] = useState(false);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('payment') === 'returned') {
        setPaymentReturned(true);
        params.delete('payment');
        params.delete('plan');
        const nextQuery = params.toString();
        const nextUrl = `${window.location.pathname}${nextQuery ? `?${nextQuery}` : ''}${window.location.hash}`;
        window.history.replaceState({}, '', nextUrl);
      }
    } catch { }
  }, []);

  const buildSafePaymentUrl = (rawUrl: string, plan: { id: string; durationDays?: number }) => {
    try {
      const parsed = new URL(rawUrl.trim());
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
      const returnUrl = `${window.location.origin}/?tab=billing&payment=returned&plan=${encodeURIComponent(plan.id)}`;
      parsed.searchParams.set('school_id', schoolInfo.userId || '');
      parsed.searchParams.set('school_name', schoolInfo.name || '');
      parsed.searchParams.set('plan_id', plan.id);
      parsed.searchParams.set('duration_days', String(plan.durationDays || 365));
      if (!parsed.searchParams.has('return_url')) {
        parsed.searchParams.set('return_url', returnUrl);
      }
      return parsed.toString();
    } catch {
      return null;
    }
  };

  const handleSasPayCheckout = async (plan: { id: string; name: string; price: string; durationDays?: number }) => {
    setSaspayError(null);
    setSaspayLoadingPlanId(plan.id);
    try {
      const returnUrl = `${window.location.origin}/?tab=billing&payment=returned&plan=${encodeURIComponent(plan.id)}`;
      const res = await fetch('/api/saspay-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currency: 'XOF',
          description: `${plan.name} - ${schoolInfo.name || 'Établissement'}`,
          country: 'TG',
          customer_email: schoolInfo.managerEmail || 'contact@sukupass.tg',
          customer_name: schoolInfo.name || 'Établissement SukuPass',
          return_url: returnUrl,
          school_id: schoolInfo.userId || '',
          school_name: schoolInfo.name || '',
          plan_id: plan.id,
          duration_days: plan.durationDays || 365
        })
      });
      const data = await res.json();
      if (!res.ok || !data.checkout_url) {
        throw new Error(data.error || 'Impossible de créer la session de paiement SasPay.');
      }
      window.location.href = data.checkout_url;
    } catch (err: any) {
      setSaspayError(err.message || 'Erreur lors de la redirection vers SasPay.');
    } finally {
      setSaspayLoadingPlanId(null);
    }
  };

  const handleRedeemLicense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!licenseInputCode.trim()) return;

    setIsRedeemingLicense(true);
    setLicenseFeedback(null);

    try {
      const res = await redeemLicenseKey(licenseInputCode.trim(), session.userId, schoolInfo.name || name);
      if (res.success) {
        setLicenseFeedback({ type: 'success', message: res.message });
        setLicenseInputCode('');
        const expStr = calculateExtendedExpirationDate(schoolInfo.subscriptionExpiresAt, 12);
        await onSaveSchoolInfo({
          ...schoolInfo,
          subscriptionPlan: 'pro',
          subscriptionExpiresAt: expStr
        });
      } else {
        setLicenseFeedback({ type: 'error', message: res.message });
      }
    } catch (err: any) {
      setLicenseFeedback({ 
        type: 'error', 
        message: err?.message || "Une erreur inattendue est survenue lors de l'activation." 
      });
    } finally {
      setIsRedeemingLicense(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveStatus('idle');

    try {
      const updatedInfo: SchoolInfo = {
        ...schoolInfo,
        name: name.trim(),
        schoolType: schoolType,
        location: location.trim(),
        phone: phone.trim(),
        logoUrl: logoUrl || undefined,
        signatureUrl: signatureUrl || undefined,
        stampUrl: stampUrl || undefined,
        // Keep subscription fields
        subscriptionPlan: currentPlan,
        subscriptionExpiresAt: schoolInfo.subscriptionExpiresAt,
      };
      await onSaveSchoolInfo(updatedInfo);
      setSaveStatus('success');
      setTimeout(() => setSaveStatus('idle'), 3000);
    } catch (err) {
      console.error(err);
      setSaveStatus('error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#faf9f6] pb-16 font-sans">
      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        
        {/* Navigation & Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-slate-200">
          <div className="flex items-center gap-4">
            <div>
              {mode === 'billing' ? (
                <>
                  <h1 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight flex items-center gap-2.5">
                    <CreditCard className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-600 shrink-0" />
                    Mon Plan & Abonnement
                  </h1>
                  <p className="text-xs sm:text-sm text-gray-500 font-medium mt-1">Suivez votre statut d'abonnement SaaS, votre volume de cartes et activez vos licences.</p>
                </>
              ) : (
                <>
                  <h1 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight flex items-center gap-2.5">
                    <Settings className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-600 shrink-0" />
                    Paramètres de l'Établissement
                  </h1>
                  <p className="text-xs sm:text-sm text-gray-500 font-medium mt-1">Mettez à jour les coordonnées officielles, logo, signature et cachet de l'école.</p>
                </>
              )}
            </div>
          </div>
          <button
            onClick={onBack}
            className="self-start sm:self-auto flex items-center gap-2 px-3.5 sm:px-4 py-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            Retour à la gestion des élèves
          </button>
        </div>

        {/* Global Suspended Warning if applicable */}
        {schoolInfo.subscriptionPlan === 'suspended' && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-red-800">
            <div className="flex items-center gap-3">
              <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider">Compte Actuellement Suspendu</h4>
                <p className="text-xs text-red-700 font-medium mt-0.5">
                  Votre accès à la création et l'impression de cartes est temporairement restreint. Envoyez votre preuve de paiement dans le chat pour réactivation immédiate.
                </p>
              </div>
            </div>
            {onOpenChat && (
              <button
                onClick={onOpenChat}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-black rounded-lg cursor-pointer transition-colors shrink-0"
              >
                Ouvrir le Chat
              </button>
            )}
          </div>
        )}



        {paymentReturned && mode === 'billing' && (
          <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start justify-between gap-3 text-emerald-900">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider">Retour de paiement enregistré</h4>
                <p className="text-xs text-emerald-800 font-medium mt-0.5">
                  Si votre règlement a été validé, votre abonnement PRO est activé automatiquement dans quelques instants. Sinon, contactez le support via le chat ci-dessous.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPaymentReturned(false)}
              className="p-1 text-emerald-600 hover:bg-emerald-100 rounded-lg transition-colors cursor-pointer shrink-0"
              aria-label="Fermer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Body Content */}
        {mode === 'billing' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* Left Column: Formule Actuelle, Activation & Assistance */}
            <div className="lg:col-span-6 space-y-6">
              {/* Plan Overview Card */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7 space-y-6 shadow-2xs">
                <div className="flex justify-between items-start gap-4">
                  <div>
                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Formule Actuelle</span>
                    <h2 className="text-2xl font-black text-gray-900 mt-1 flex flex-wrap items-center gap-2">
                      {isEffectivePro 
                        ? 'Plan PRO Illimité' 
                        : isPlanExpired
                        ? 'Plan PRO Expiré'
                        : schoolInfo.subscriptionPlan === 'suspended'
                        ? 'Compte Suspendu'
                        : trialInfo.isTrialExpired
                        ? 'Essai 14 Jours Expiré'
                        : 'Essai Gratuit 14 Jours'}
                      {isEffectivePro && (
                        <span className="text-xs bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-md font-bold">Actif</span>
                      )}
                      {isPlanExpired && (
                        <span className="text-xs bg-amber-100 text-amber-800 px-2.5 py-0.5 rounded-md font-bold">Ã€ renouveler</span>
                      )}
                      {!isEffectivePro && !isPlanExpired && schoolInfo.subscriptionPlan !== 'suspended' && (
                        <span className={`text-xs px-2.5 py-0.5 rounded-md font-bold tabular-nums ${
                          trialInfo.isTrialExpired
                            ? 'bg-red-100 text-red-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}>
                          {trialInfo.isTrialExpired
                            ? 'Expiré'
                            : `${trialInfo.daysRemaining} jour${trialInfo.daysRemaining > 1 ? 's' : ''} restant${trialInfo.daysRemaining > 1 ? 's' : ''}`}
                        </span>
                      )}
                    </h2>
                  </div>
                  <div className={`w-11 h-11 rounded-lg flex items-center justify-center border shrink-0 ${
                    isEffectivePro ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-amber-50 text-amber-600 border-amber-100'
                  }`}>
                    <Sparkles className="w-5 h-5" />
                  </div>
                </div>

                <div className="space-y-4 pt-4 border-t border-gray-100">
                  {!isEffectivePro && !isPlanExpired && schoolInfo.subscriptionPlan !== 'suspended' && (
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs font-bold text-gray-600 gap-2">
                        <span>Durée d'Essai Gratuit (14 Jours) :</span>
                        <span className={`tabular-nums ${trialInfo.isTrialExpired ? 'text-red-600 font-black' : 'text-emerald-700 font-black'}`}>
                          {trialInfo.isTrialExpired
                            ? `Expiré le ${trialInfo.expiresAtDate}`
                            : `${trialInfo.daysRemaining}j restant${trialInfo.daysRemaining > 1 ? 's' : ''} (jusqu'au ${trialInfo.expiresAtDate})`}
                        </span>
                      </div>
                      <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            trialInfo.isTrialExpired || trialInfo.daysRemaining <= 2 ? 'bg-red-500' : 'bg-amber-500'
                          }`}
                          style={{ width: `${trialTimeUsedPercentage}%` }}
                        />
                      </div>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-bold text-gray-600 gap-2">
                      <span>Cartes Générées :</span>
                      <span className="text-gray-900 tabular-nums">{studentsCount} / {isEffectivePro ? 'Illimité' : `${maxFreeStudents} max`}</span>
                    </div>

                    {!isEffectivePro && (
                      <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full transition-all duration-300 ${
                            usagePercentage >= 90 ? 'bg-red-500' : 'bg-emerald-600'
                          }`}
                          style={{ width: `${usagePercentage}%` }}
                        />
                      </div>
                    )}
                  </div>

                  {isEffectivePro ? (
                    <div className="p-4 bg-emerald-50 rounded-lg border border-emerald-200 space-y-2">
                      <p className="text-xs text-emerald-900 font-bold flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        Abonnement annuel actif
                      </p>
                      <p className="text-[11px] text-emerald-700 font-semibold leading-relaxed">
                        Votre école bénéficie de l'impression illimitée de cartes, des exports PDF HD, du support prioritaire et du QR-code officiel.
                        {schoolInfo.subscriptionExpiresAt && (
                          <span className="block mt-1 font-bold tabular-nums">Expire le : {new Date(schoolInfo.subscriptionExpiresAt).toLocaleDateString()}</span>
                        )}
                      </p>
                    </div>
                  ) : isPlanExpired ? (
                    <div className="p-4 bg-amber-50 rounded-lg border border-amber-200 space-y-2">
                      <p className="text-xs text-amber-900 font-bold flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 text-amber-700" />
                        Abonnement annuel arrivé à échéance
                      </p>
                      <p className="text-[11px] text-amber-800 font-semibold leading-relaxed">
                        Votre abonnement PRO pour la session précédente est arrivé à terme le {new Date(schoolInfo.subscriptionExpiresAt!).toLocaleDateString()}. Veuillez renouveler votre licence pour la nouvelle rentrée scolaire afin de réactiver l'impression illimitée.
                      </p>
                    </div>
                  ) : trialInfo.isTrialExpired ? (
                    <div className="p-4 bg-red-50 rounded-lg border border-red-200 space-y-2">
                      <p className="text-xs text-red-900 font-bold flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 text-red-600" />
                        Période d'Essai Gratuit de 14 Jours Expirée
                      </p>
                      <p className="text-[11px] text-red-800 font-semibold leading-relaxed">
                        Votre essai gratuit de 14 jours a expiré le {trialInfo.expiresAtDate}. Activez le Plan PRO Annuel ci-dessous ou saisissez une clé de licence pour débloquer l'ajout d'élèves et l'impression illimitée.
                      </p>
                    </div>
                  ) : (
                    <div className="p-4 bg-amber-50 rounded-lg border border-amber-200 space-y-2">
                      <p className="text-xs text-amber-900 font-bold flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 text-amber-700" />
                        Conditions de l'Essai Gratuit (14 Jours & {maxFreeStudents} Ã‰lèves)
                      </p>
                      <p className="text-[11px] text-amber-800 font-semibold leading-relaxed">
                        Votre essai gratuit est valable <strong>14 jours</strong> (jusqu'au {trialInfo.expiresAtDate}) dans la limite de <strong>{maxFreeStudents} cartes scolaires</strong>. Passez au Plan PRO Annuel pour imprimer toutes les cartes de l'établissement sans aucune restriction.
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Support & Assistance Card */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3 shadow-2xs">
                <h2 className="text-xs font-extrabold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                  <Phone className="w-4 h-4 text-emerald-600" />
                  Assistance & Contacts Officiels
                </h2>
                <p className="text-xs text-gray-500 font-semibold leading-relaxed">
                  Besoin d'aide ou d'une facture proforma ? Contactez notre équipe d'assistance :
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-bold">
                  <a 
                    href={`mailto:${platformSettings.supportEmail}`}
                    className="p-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg flex items-center gap-2 text-slate-800 transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span className="truncate">{platformSettings.supportEmail}</span>
                  </a>
                  <a 
                    href={`tel:${platformSettings.supportPhone}`}
                    className="p-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg flex items-center gap-2 text-slate-800 transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span className="truncate tabular-nums">{platformSettings.supportPhone}</span>
                  </a>
                </div>
                {platformSettings.supportNotice && (
                  <p className="text-[11px] text-slate-400 font-medium italic pt-1">
                    â„¹ï¸  {platformSettings.supportNotice}
                  </p>
                )}
              </div>
            </div>

            {/* Colonne de Règlement & Abonnement */}
            <div className="lg:col-span-6 space-y-6">
              {/* 1. Bloc Paiement Sécurisé en Ligne Multi-Formules (Toujours visible et mis en valeur) */}
              <div className="p-6 space-y-4 bg-gradient-to-br from-emerald-50 via-teal-50 to-white border border-emerald-200 border-t-[3px] border-t-emerald-600 rounded-xl shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-emerald-200/80">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      <Zap className="w-4 h-4 text-amber-300 fill-amber-300" />
                    </div>
                    <div>
                      <h2 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                        Paiement Sécurisé en Ligne
                      </h2>
                      <p className="text-[11px] text-emerald-800 font-bold">
                        Activation PRO Immédiate & Automatique âš¡
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-emerald-600 text-white">
                    Instantané
                  </span>
                </div>

                <p className="text-xs text-slate-700 font-medium leading-relaxed">
                  Réglez en 1 clic par <strong>T-Money</strong>, <strong>Flooz</strong> ou <strong>Carte bancaire</strong>. Votre compte est débloqué sans délai d'attente :
                </p>

                {/* Liste des forfaits disponibles pour paiement en ligne */}
                {(() => {
                  const plansWithPayment = (platformSettings.pricingPlans || [])
                    .filter(p => p.enabled !== false && p.paymentUrl && p.paymentUrl.trim() !== '')
                    .map(p => ({ plan: p, safeUrl: buildSafePaymentUrl(p.paymentUrl || '', p) }))
                    .filter((item): item is { plan: typeof item.plan; safeUrl: string } => Boolean(item.safeUrl));

                  if (plansWithPayment.length > 0) {
                    return (
                      <div className="space-y-2.5 pt-1">
                        {plansWithPayment.map(({ plan, safeUrl }) => (
                          <a
                            key={plan.id}
                            href={safeUrl}
                            target="_self"
                            rel="noopener noreferrer"
                            className="w-full p-3.5 bg-white hover:bg-emerald-50 text-slate-900 rounded-lg border border-emerald-200 hover:border-emerald-500 flex items-center justify-between gap-3 transition-colors cursor-pointer group"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-9 h-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
                                <Zap className="w-4 h-4 text-amber-300 fill-amber-300" />
                              </div>
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-xs font-black text-slate-900">{plan.name}</span>
                                  {plan.badge && (
                                    <span className="text-[9px] font-bold px-1.5 py-0.5 bg-emerald-100 text-emerald-800 rounded">
                                      {plan.badge}
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-slate-500 font-medium truncate">{plan.description || 'Payer par T-Money, Flooz ou Carte via SasPay'}</p>
                              </div>
                            </div>
                            <div className="text-right flex items-center gap-2.5 shrink-0">
                              <div>
                                <span className="text-sm font-black text-emerald-700 block tabular-nums">{plan.price}</span>
                                {plan.period && <span className="text-[10px] text-slate-400 font-bold">{plan.period}</span>}
                              </div>
                              <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-600" />
                            </div>
                          </a>
                        ))}
                      </div>
                    );
                  }

                  // Si aucun lien externe configuré par l'admin, proposer le paiement direct via SasPay pour les forfaits payants
                  const enabledPlans = (platformSettings.pricingPlans || []).filter(p => {
                    if (p.enabled === false) return false;
                    const numeric = Number(String(p.price || '').replace(/[^\d.]/g, ''));
                    return Number.isFinite(numeric) && numeric > 0;
                  });
                  if (enabledPlans.length > 0) {
                    return (
                      <div className="space-y-2.5 pt-1">
                        {saspayError && (
                          <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-bold">
                            {saspayError}
                          </div>
                        )}
                        {enabledPlans.map((plan) => (
                          <button
                            key={plan.id}
                            type="button"
                            onClick={() => handleSasPayCheckout(plan)}
                            disabled={saspayLoadingPlanId === plan.id}
                            className="w-full p-3 bg-white hover:bg-emerald-50 text-slate-900 rounded-lg border border-emerald-200 hover:border-emerald-500 flex items-center justify-between gap-3 transition-colors cursor-pointer group text-left disabled:opacity-60"
                          >
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-black text-xs shrink-0">
                                {saspayLoadingPlanId === plan.id ? <Loader2 className="w-4 h-4 animate-spin" /> : '⚡'}
                              </div>
                              <div>
                                <div className="flex items-center gap-1.5">
                                  <span className="text-xs font-black text-slate-900">{plan.name}</span>
                                  {plan.badge && (
                                    <span className="text-[9px] font-bold px-1.5 py-0.5 bg-emerald-100 text-emerald-800 rounded">
                                      {plan.badge}
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-slate-500 font-medium">Payer par Mobile Money / Carte via SasPay</p>
                              </div>
                            </div>
                            <div className="text-right flex items-center gap-2 shrink-0">
                              <div>
                                <span className="text-xs font-black text-emerald-700 block tabular-nums">{plan.price}</span>
                                {plan.period && <span className="text-[9px] text-slate-400 font-bold">{plan.period}</span>}
                              </div>
                              <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-600" />
                            </div>
                          </button>
                        ))}
                      </div>
                    );
                  }

                  return (
                    <div className="p-3 bg-white/80 rounded-lg border border-emerald-200 text-xs text-slate-600 flex items-center justify-between gap-2">
                      <span>Paiement en ligne en cours de configuration par l'administration.</span>
                      <span className="text-[10px] font-black text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded shrink-0">Option disponible sous peu</span>
                    </div>
                  );
                })()}
              </div>

              {/* 2. Secours repliable : Transfert Manuel Mobile Money (T-Money & Flooz direct) */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
                <button
                  type="button"
                  onClick={() => setShowManualPayment(prev => !prev)}
                  className="w-full p-5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 transition-colors cursor-pointer"
                  aria-expanded={showManualPayment}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-700 shrink-0">
                      <Smartphone className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                        Un souci avec le paiement en ligne ?
                      </h2>
                      <p className="text-[11px] text-slate-500 font-medium">
                        Payer par transfert manuel (T-Money / Flooz) avec validation admin
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="hidden sm:inline-block text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                      Secours
                    </span>
                    <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${showManualPayment ? 'rotate-180' : ''}`} />
                  </div>
                </button>

                {showManualPayment && (
                <div className="px-5 pb-5 pt-4 border-t border-slate-100 space-y-4">

                  {/* Instructions banner if any */}
                  {platformSettings.paymentInstructions && (
                    <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-lg text-xs text-emerald-950 font-medium leading-relaxed flex items-start gap-2">
                      <Info className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{platformSettings.paymentInstructions}</span>
                    </div>
                  )}

                  {/* Payment Numbers Cards */}
                  <div className="space-y-2.5">
                    {/* T-Money Card */}
                    <div className="p-3.5 bg-slate-50 hover:bg-slate-100/80 rounded-lg border border-slate-200 transition-colors flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center font-black text-amber-700 text-xs shrink-0">
                          TM
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">T-Money (Togocom)</span>
                            <span className="text-[9px] font-mono text-slate-400 font-bold">(*145#)</span>
                          </div>
                          <p className="text-sm font-black text-slate-900 tracking-wide tabular-nums">{platformSettings.tmoneyNumber || '+228 90 00 00 00'}</p>
                          <p className="text-[10px] text-emerald-800 font-bold">Titulaire : {platformSettings.tmoneyHolder || 'SukuPass Togo'}</p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleCopyNumber(platformSettings.tmoneyNumber || '+228 90 00 00 00')}
                        className="px-3 py-1.5 bg-white hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 shrink-0"
                        title="Copier le numéro T-Money"
                      >
                        {copiedNumber === (platformSettings.tmoneyNumber || '+228 90 00 00 00') ? (
                          <>
                            <CheckCheck className="w-3.5 h-3.5 text-emerald-600" />
                            <span className="text-emerald-700">Copié !</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5 text-slate-400" />
                            <span>Copier</span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* Flooz Card */}
                    <div className="p-3.5 bg-slate-50 hover:bg-slate-100/80 rounded-lg border border-slate-200 transition-colors flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center font-black text-blue-700 text-xs shrink-0">
                          FL
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Moov Flooz (Moov Africa)</span>
                            <span className="text-[9px] font-mono text-slate-400 font-bold">(*155#)</span>
                          </div>
                          <p className="text-sm font-black text-slate-900 tracking-wide tabular-nums">{platformSettings.floozNumber || '+228 95 00 00 00'}</p>
                          <p className="text-[10px] text-emerald-800 font-bold">Titulaire : {platformSettings.floozHolder || 'SukuPass Togo'}</p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleCopyNumber(platformSettings.floozNumber || '+228 95 00 00 00')}
                        className="px-3 py-1.5 bg-white hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 shrink-0"
                        title="Copier le numéro Flooz"
                      >
                        {copiedNumber === (platformSettings.floozNumber || '+228 95 00 00 00') ? (
                          <>
                            <CheckCheck className="w-3.5 h-3.5 text-emerald-600" />
                            <span className="text-emerald-700">Copié !</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5 text-slate-400" />
                            <span>Copier</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* 3-Step Simple Guide */}
                  <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200 space-y-2">
                    <p className="text-[11px] font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-amber-500" />
                      Procédure d'activation en 3 étapes :
                    </p>
                    <ol className="text-xs text-slate-600 space-y-1.5 font-medium pl-1">
                      <li className="flex items-start gap-2">
                        <span className="w-4 h-4 rounded-full bg-emerald-600 text-white text-[10px] font-black flex items-center justify-center shrink-0 mt-0.5 tabular-nums">1</span>
                        <span>Transférez les <strong>{(platformSettings.annualPriceCFA || 30000).toLocaleString()} FCFA</strong> vers le numéro T-Money ou Flooz ci-dessus.</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="w-4 h-4 rounded-full bg-emerald-600 text-white text-[10px] font-black flex items-center justify-center shrink-0 mt-0.5 tabular-nums">2</span>
                        <span>Faites une capture d'écran du SMS de confirmation de transfert reçu sur votre téléphone.</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="w-4 h-4 rounded-full bg-emerald-600 text-white text-[10px] font-black flex items-center justify-center shrink-0 mt-0.5 tabular-nums">3</span>
                        <span>Envoyez la capture dans le <strong>Chat d'assistance</strong> ci-dessous. Dès réception, l'administrateur valide votre compte immédiatement.</span>
                      </li>
                    </ol>
                  </div>

                  {/* Action Buttons: Chat & WhatsApp */}
                  <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                    {onOpenChat && (
                      <button
                        type="button"
                        onClick={onOpenChat}
                        className="flex-1 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black rounded-lg flex items-center justify-center gap-2 cursor-pointer transition-colors"
                      >
                        <MessageSquare className="w-4 h-4" />
                        <span>Ouvrir le Chat & Envoyer le Reçu</span>
                      </button>
                    )}
                    {platformSettings.whatsappNumber && (
                      <a 
                        href={`https://wa.me/${platformSettings.whatsappNumber.replace(/[^0-9]/g, '')}?text=Bonjour,%20je%20viens%20d'effectuer%20le%20paiement%20PRO%20pour%20l'%C3%A9tablissement%20${encodeURIComponent(schoolInfo.name || '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg flex items-center justify-center gap-2 cursor-pointer transition-colors shrink-0"
                      >
                        <PhoneCall className="w-4 h-4 text-emerald-400" /> WhatsApp Direct
                      </a>
                    )}
                  </div>
                </div>
                )}
              </div>
            </div>

          </div>
        ) : (
          <div className="w-full bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6 shadow-2xs">
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2 pb-4 border-b border-gray-100">
              <Building2 className="w-5 h-5 text-emerald-600" />
              Profil de l'École
            </h2>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">Nom de l'établissement</label>
                <input 
                  type="text" 
                  value={name} 
                  onChange={e => setName(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 rounded-lg border border-gray-200 focus-brand outline-none text-sm font-semibold transition-colors"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">Type de structure</label>
                  <select 
                    value={schoolType} 
                    onChange={e => setSchoolType(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-lg border border-gray-200 focus-brand outline-none text-sm bg-white cursor-pointer font-semibold transition-colors"
                  >
                    <option value="Lycée">Lycée (Second cycle)</option>
                    <option value="Collège">Collège (Premier cycle)</option>
                    <option value="Complexe Scolaire">Complexe Scolaire (Primaire & Sec.)</option>
                    <option value="Primaire">Primaire / Maternelle</option>
                    <option value="Université / Institut">Université / Institut Sup.</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">Ville / Localité</label>
                  <input 
                    type="text" 
                    value={location} 
                    onChange={e => setLocation(e.target.value)}
                    required
                    placeholder="Lomé, Togo"
                    className="w-full px-4 py-2.5 rounded-lg border border-gray-200 focus-brand outline-none text-sm font-semibold transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">Téléphone WhatsApp (Paiement/Alerte)</label>
                <div className="relative">
                  <Smartphone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input 
                    type="tel" 
                    value={phone} 
                    onChange={e => setPhone(e.target.value)}
                    required
                    placeholder="+228 90 12 34 56"
                    className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-gray-200 focus-brand outline-none text-sm font-semibold tabular-nums transition-colors"
                  />
                </div>
              </div>

              <div className="pt-4 flex items-center justify-between border-t border-slate-200 gap-4">
                {saveStatus === 'success' && (
                  <span className="text-xs text-emerald-800 font-extrabold flex items-center gap-1.5 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Profil mis à jour !
                  </span>
                )}
                {saveStatus === 'error' && (
                  <span className="text-xs text-red-700 font-bold bg-red-50 px-3 py-1.5 rounded-lg border border-red-200">
                    Erreur lors de la sauvegarde.
                  </span>
                )}
                {saveStatus === 'idle' && <div />}

                <button 
                  type="submit"
                  disabled={isSaving}
                  className="btn-primary px-6 py-2.5 cursor-pointer disabled:opacity-50"
                >
                  {isSaving ? 'Enregistrement...' : 'Sauvegarder le profil'}
                </button>
              </div>
            </form>
          </div>
        )}

      </div>

    </div>
  );
};
