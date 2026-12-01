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
  X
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
  const [schoolType, setSchoolType] = useState(schoolInfo.schoolType || 'LycÃ©e');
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

  const handleSasPayCheckout = async (plan: { id: string; name: string; price: string; durationDays?: number }) => {
    setSaspayError(null);
    setSaspayLoadingPlanId(plan.id);
    try {
      const numericPrice = String(plan.price || '').replace(/[^\d.]/g, '') || String(platformSettings.annualPriceCFA || 15000);
      const res = await fetch('/api/saspay-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: numericPrice,
          currency: 'XOF',
          description: `${plan.name} - ${schoolInfo.name || 'Établissement'}`,
          country: 'TG',
          customer_email: schoolInfo.managerEmail || 'contact@sukupass.tg',
          customer_name: schoolInfo.name || 'Établissement SukuPass',
          return_url: window.location.href,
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
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div>
              {mode === 'billing' ? (
                <>
                  <h1 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight flex items-center gap-2">
                    <CreditCard className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-600" />
                    Mon Plan & Abonnement
                  </h1>
                  <p className="text-xs sm:text-sm text-gray-500 font-medium">Suivez votre statut d'abonnement SaaS, votre volume de cartes et activez vos licences.</p>
                </>
              ) : (
                <>
                  <h1 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight flex items-center gap-2">
                    <Settings className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-600" />
                    ParamÃ¨tres de l'Ã‰tablissement
                  </h1>
                  <p className="text-xs sm:text-sm text-gray-500 font-medium">Mettez Ã  jour les coordonnÃ©es officielles, logo, signature et cachet de l'Ã©cole.</p>
                </>
              )}
            </div>
          </div>
          <button
            onClick={onBack}
            className="self-start sm:self-auto flex items-center gap-2 px-3.5 sm:px-4 py-2 bg-white border border-gray-200 rounded-xl text-xs font-bold text-gray-700 hover:bg-gray-50 transition-colors shadow-sm cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Retour Ã  la gestion des Ã©lÃ¨ves
          </button>
        </div>

        {/* Global Suspended Warning if applicable */}
        {schoolInfo.subscriptionPlan === 'suspended' && (
          <div className="p-4 bg-red-50 border-2 border-red-200 rounded-2xl flex items-center justify-between text-red-800 animate-pulse-once">
            <div className="flex items-center gap-3">
              <AlertTriangle className="w-6 h-6 text-red-600 shrink-0" />
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider">Compte Actuellement Suspendu</h4>
                <p className="text-xs text-red-700 font-medium">
                  Votre accÃ¨s Ã  la crÃ©ation et l'impression de cartes est temporairement restreint. Envoyez votre preuve de paiement dans le chat pour rÃ©activation immÃ©diate.
                </p>
              </div>
            </div>
            {onOpenChat && (
              <button
                onClick={onOpenChat}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-black rounded-xl shadow cursor-pointer transition-all shrink-0"
              >
                Ouvrir le Chat
              </button>
            )}
          </div>
        )}



        {/* Body Content */}
        {mode === 'billing' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* Left Column: Formule Actuelle, Activation & Assistance */}
            <div className="lg:col-span-6 space-y-6">
              {/* Plan Overview Card */}
              <div className="double-bezel-outer">
              <div className="double-bezel-inner p-6 sm:p-8 space-y-6 bg-white">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Formule Actuelle</span>
                    <h2 className="text-2xl font-black text-gray-900 mt-1 flex flex-wrap items-center gap-2">
                      {isEffectivePro 
                        ? 'Plan PRO IllimitÃ©' 
                        : isPlanExpired
                        ? 'Plan PRO ExpirÃ©'
                        : schoolInfo.subscriptionPlan === 'suspended'
                        ? 'Compte Suspendu'
                        : trialInfo.isTrialExpired
                        ? 'Essai 14 Jours ExpirÃ©'
                        : 'Essai Gratuit 14 Jours'}
                      {isEffectivePro && (
                        <span className="text-xs bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full font-bold">Actif</span>
                      )}
                      {isPlanExpired && (
                        <span className="text-xs bg-amber-100 text-amber-800 px-2.5 py-0.5 rounded-full font-bold">Ã€ renouveler</span>
                      )}
                      {!isEffectivePro && !isPlanExpired && schoolInfo.subscriptionPlan !== 'suspended' && (
                        <span className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${
                          trialInfo.isTrialExpired
                            ? 'bg-red-100 text-red-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}>
                          {trialInfo.isTrialExpired
                            ? 'ExpirÃ©'
                            : `${trialInfo.daysRemaining} jour${trialInfo.daysRemaining > 1 ? 's' : ''} restant${trialInfo.daysRemaining > 1 ? 's' : ''}`}
                        </span>
                      )}
                    </h2>
                  </div>
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center border ${
                    isEffectivePro ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-amber-50 text-amber-600 border-amber-100'
                  }`}>
                    <Sparkles className="w-6 h-6" />
                  </div>
                </div>

                <div className="space-y-4 pt-4 border-t border-gray-100">
                  {!isEffectivePro && !isPlanExpired && schoolInfo.subscriptionPlan !== 'suspended' && (
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs font-bold text-gray-600">
                        <span>DurÃ©e d'Essai Gratuit (14 Jours) :</span>
                        <span className={trialInfo.isTrialExpired ? 'text-red-600 font-black' : 'text-emerald-700 font-black'}>
                          {trialInfo.isTrialExpired
                            ? `ExpirÃ© le ${trialInfo.expiresAtDate}`
                            : `${trialInfo.daysRemaining}j restant${trialInfo.daysRemaining > 1 ? 's' : ''} (jusqu'au ${trialInfo.expiresAtDate})`}
                        </span>
                      </div>
                      <div className="w-full bg-gray-100 h-2.5 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            trialInfo.isTrialExpired || trialInfo.daysRemaining <= 2 ? 'bg-red-500' : 'bg-amber-500'
                          }`}
                          style={{ width: `${trialTimeUsedPercentage}%` }}
                        />
                      </div>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-bold text-gray-600">
                      <span>Cartes GÃ©nÃ©rÃ©es :</span>
                      <span className="text-gray-900">{studentsCount} / {isEffectivePro ? 'IllimitÃ©' : `${maxFreeStudents} max`}</span>
                    </div>

                    {!isEffectivePro && (
                      <div className="w-full bg-gray-100 h-2.5 rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full transition-all duration-500 ${
                            usagePercentage >= 90 ? 'bg-red-500' : 'bg-emerald-600'
                          }`}
                          style={{ width: `${usagePercentage}%` }}
                        />
                      </div>
                    )}
                  </div>

                  {isEffectivePro ? (
                    <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200/80 space-y-2">
                      <p className="text-xs text-emerald-900 font-bold flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        Abonnement annuel actif
                      </p>
                      <p className="text-[11px] text-emerald-700 font-semibold leading-relaxed">
                        Votre Ã©cole bÃ©nÃ©ficie de l'impression illimitÃ©e de cartes, des exports PDF HD, du support prioritaire et du QR-code officiel.
                        {schoolInfo.subscriptionExpiresAt && (
                          <span className="block mt-1 font-bold">Expire le : {new Date(schoolInfo.subscriptionExpiresAt).toLocaleDateString()}</span>
                        )}
                      </p>
                    </div>
                  ) : isPlanExpired ? (
                    <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200 space-y-2">
                      <p className="text-xs text-amber-900 font-bold flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 text-amber-700" />
                        Abonnement annuel arrivÃ© Ã  Ã©chÃ©ance
                      </p>
                      <p className="text-[11px] text-amber-800 font-semibold leading-relaxed">
                        Votre abonnement PRO pour la session prÃ©cÃ©dente est arrivÃ© Ã  terme le {new Date(schoolInfo.subscriptionExpiresAt!).toLocaleDateString()}. Veuillez renouveler votre licence pour la nouvelle rentrÃ©e scolaire afin de rÃ©activer l'impression illimitÃ©e.
                      </p>
                    </div>
                  ) : trialInfo.isTrialExpired ? (
                    <div className="p-4 bg-red-50 rounded-2xl border border-red-200 space-y-2">
                      <p className="text-xs text-red-900 font-bold flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 text-red-600" />
                        PÃ©riode d'Essai Gratuit de 14 Jours ExpirÃ©e
                      </p>
                      <p className="text-[11px] text-red-800 font-semibold leading-relaxed">
                        Votre essai gratuit de 14 jours a expirÃ© le {trialInfo.expiresAtDate}. Activez le Plan PRO Annuel ci-dessous ou saisissez une clÃ© de licence pour dÃ©bloquer l'ajout d'Ã©lÃ¨ves et l'impression illimitÃ©e.
                      </p>
                    </div>
                  ) : (
                    <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200 space-y-2">
                      <p className="text-xs text-amber-900 font-bold flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 text-amber-700" />
                        Conditions de l'Essai Gratuit (14 Jours & {maxFreeStudents} Ã‰lÃ¨ves)
                      </p>
                      <p className="text-[11px] text-amber-800 font-semibold leading-relaxed">
                        Votre essai gratuit est valable <strong>14 jours</strong> (jusqu'au {trialInfo.expiresAtDate}) dans la limite de <strong>{maxFreeStudents} cartes scolaires</strong>. Passez au Plan PRO Annuel pour imprimer toutes les cartes de l'Ã©tablissement sans aucune restriction.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

              {/* License Key Redemption Card */}
              <div className="double-bezel-outer">
                <div className="double-bezel-inner p-6 space-y-4 bg-white">
                  <h2 className="text-sm font-extrabold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                    <Key className="w-4 h-4 text-emerald-600" />
                    Activer une ClÃ© de Licence PRO
                  </h2>
                  <p className="text-xs text-gray-500 font-semibold leading-relaxed">
                    Vous avez reÃ§u une clÃ© de licence PRO de la part de l'administration ? Saisissez-la ci-dessous pour dÃ©bloquer immÃ©diatement votre compte.
                  </p>

                  {licenseFeedback && (
                    <div className={`p-3.5 rounded-xl text-xs font-bold flex items-start gap-2.5 animate-fadeIn ${
                      licenseFeedback.type === 'success' 
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' 
                        : 'bg-red-50 text-red-800 border border-red-200'
                    }`}>
                      {licenseFeedback.type === 'success' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                      )}
                      <div className="flex-1">{licenseFeedback.message}</div>
                    </div>
                  )}

                  <form 
                    onSubmit={handleRedeemLicense}
                    className="flex flex-col sm:flex-row gap-2"
                  >
                    <input
                      type="text"
                      placeholder="Ex: TOGO-PRO-2026-X89A ou avec tirets"
                      value={licenseInputCode}
                      onChange={(e) => {
                        setLicenseInputCode(e.target.value);
                        if (licenseFeedback) setLicenseFeedback(null);
                      }}
                      disabled={isRedeemingLicense}
                      className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 uppercase font-mono font-bold text-xs outline-none focus-brand bg-white disabled:bg-gray-100"
                    />
                    <button
                      type="submit"
                      disabled={isRedeemingLicense || !licenseInputCode.trim()}
                      className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer shrink-0"
                    >
                      {isRedeemingLicense ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>VÃ©rification...</span>
                        </>
                      ) : (
                        <>
                          <CheckCheck className="w-4 h-4" />
                          <span>Activer la ClÃ©</span>
                        </>
                      )}
                    </button>
                  </form>
                </div>
              </div>

              {/* Support & Assistance Card */}
              <div className="double-bezel-outer">
                <div className="double-bezel-inner p-6 space-y-3 bg-white">
                  <h2 className="text-sm font-extrabold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                    <Phone className="w-4 h-4 text-emerald-600" />
                    Assistance & Contacts Officiels
                  </h2>
                  <p className="text-xs text-gray-500 font-semibold leading-relaxed">
                    Besoin d'aide ou d'une facture proforma ? Contactez notre Ã©quipe d'assistance :
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-bold">
                    <a 
                      href={`mailto:${platformSettings.supportEmail}`}
                      className="p-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200/80 rounded-xl flex items-center gap-2 text-slate-800 transition-colors"
                    >
                      <Mail className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span className="truncate">{platformSettings.supportEmail}</span>
                    </a>
                    <a 
                      href={`tel:${platformSettings.supportPhone}`}
                      className="p-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200/80 rounded-xl flex items-center gap-2 text-slate-800 transition-colors"
                    >
                      <Phone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span className="truncate">{platformSettings.supportPhone}</span>
                    </a>
                  </div>
                  {platformSettings.supportNotice && (
                    <p className="text-[11px] text-slate-400 font-medium italic pt-1">
                      â„¹ï¸ {platformSettings.supportNotice}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Colonne de RÃ¨glement & Abonnement */}
            <div className="lg:col-span-6 space-y-6">
              {/* 1. Bloc Paiement SÃ©curisÃ© en Ligne Multi-Formules (Toujours visible et mis en valeur) */}
              <div className="double-bezel-outer">
                <div className="double-bezel-inner p-6 space-y-4 bg-gradient-to-br from-emerald-50 via-teal-50 to-white border-2 border-emerald-300 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-emerald-200/80">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs">
                        <Zap className="w-4 h-4 text-amber-300 fill-amber-300" />
                      </div>
                      <div>
                        <h2 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                          Paiement SÃ©curisÃ© en Ligne
                        </h2>
                        <p className="text-[11px] text-emerald-800 font-bold">
                          Activation PRO ImmÃ©diate & Automatique âš¡
                        </p>
                      </div>
                    </div>
                    <span className="text-[9px] font-black uppercase px-2.5 py-1 rounded-full bg-emerald-600 text-white shadow-2xs">
                      InstantanÃ©
                    </span>
                  </div>

                  <p className="text-xs text-slate-700 font-medium leading-relaxed">
                    RÃ©glez en 1 clic par <strong>T-Money</strong>, <strong>Flooz</strong> ou <strong>Carte bancaire</strong>. Votre compte est dÃ©bloquÃ© sans dÃ©lai d'attente :
                  </p>

                  {/* Liste des forfaits disponibles pour paiement en ligne */}
                  {(() => {
                    const plansWithPayment = (platformSettings.pricingPlans || []).filter(
                      p => p.enabled !== false && p.paymentUrl && p.paymentUrl.trim() !== '' && !p.paymentUrl.includes('saspay.me')
                    );

                    if (plansWithPayment.length > 0) {
                      return (
                        <div className="space-y-2.5 pt-1">
                          {plansWithPayment.map((plan) => {
                            const payUrl = `${plan.paymentUrl}${plan.paymentUrl!.includes('?') ? '&' : '?'}school_id=${encodeURIComponent(schoolInfo.userId || '')}&school_name=${encodeURIComponent(schoolInfo.name || '')}&plan_id=${encodeURIComponent(plan.id)}&duration_days=${plan.durationDays || 365}`;
                            return (
                              <a
                                key={plan.id}
                                href={payUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-full p-3 bg-white hover:bg-emerald-50 text-slate-900 rounded-xl border border-emerald-200 hover:border-emerald-500 flex items-center justify-between gap-3 shadow-xs transition-all cursor-pointer group"
                              >
                                <div className="flex items-center gap-2.5">
                                  <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-black text-xs shrink-0 group-hover:scale-105 transition-transform">
                                    âš¡
                                  </div>
                                  <div>
                                    <div className="flex items-center gap-1.5">
                                      <span className="text-xs font-black text-slate-900">{plan.name}</span>
                                      {plan.badge && (
                                        <span className="text-[9px] font-bold px-1.5 py-0.2 bg-emerald-100 text-emerald-800 rounded">
                                          {plan.badge}
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-[11px] text-slate-500 font-medium">{plan.description}</p>
                                  </div>
                                </div>
                                <div className="text-right flex items-center gap-2 shrink-0">
                                  <div>
                                    <span className="text-xs font-black text-emerald-700 block">{plan.price}</span>
                                    {plan.period && <span className="text-[9px] text-slate-400 font-bold">{plan.period}</span>}
                                  </div>
                                  <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-600" />
                                </div>
                              </a>
                            );
                          })}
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
                            <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold">
                              {saspayError}
                            </div>
                          )}
                          {enabledPlans.map((plan) => (
                            <button
                              key={plan.id}
                              type="button"
                              onClick={() => handleSasPayCheckout(plan)}
                              disabled={saspayLoadingPlanId === plan.id}
                              className="w-full p-3 bg-white hover:bg-emerald-50 text-slate-900 rounded-xl border border-emerald-200 hover:border-emerald-500 flex items-center justify-between gap-3 shadow-xs transition-all cursor-pointer group text-left disabled:opacity-60"
                            >
                              <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-black text-xs shrink-0 group-hover:scale-105 transition-transform">
                                  {saspayLoadingPlanId === plan.id ? <Loader2 className="w-4 h-4 animate-spin" /> : '⚡'}
                                </div>
                                <div>
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-xs font-black text-slate-900">{plan.name}</span>
                                    {plan.badge && (
                                      <span className="text-[9px] font-bold px-1.5 py-0.2 bg-emerald-100 text-emerald-800 rounded">
                                        {plan.badge}
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[11px] text-slate-500 font-medium">Payer par Mobile Money / Carte via SasPay</p>
                                </div>
                              </div>
                              <div className="text-right flex items-center gap-2 shrink-0">
                                <div>
                                  <span className="text-xs font-black text-emerald-700 block">{plan.price}</span>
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
                      <div className="p-3 bg-white/80 rounded-xl border border-emerald-200/80 text-xs text-slate-600 flex items-center justify-between">
                        <span>Paiement en ligne en cours de configuration par l'administration.</span>
                        <span className="text-[10px] font-black text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">Option disponible sous peu</span>
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* 2. Bloc RÃ¨glement Manuel Mobile Money (T-Money & Flooz direct) */}
              <div className="double-bezel-outer">
                <div className="double-bezel-inner p-6 space-y-5 bg-white">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-700">
                        <Smartphone className="w-4 h-4" />
                      </div>
                      <div>
                        <h2 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                          Option alternative : Transfert Manuel Mobile Money
                        </h2>
                        <p className="text-[11px] text-slate-500 font-medium">
                          Validation par l'administrateur aprÃ¨s rÃ©ception du reÃ§u
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] font-black uppercase px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                      Transfert direct
                    </span>
                  </div>

                  <div className="space-y-4">
                    {/* Price banner */}
                    <div className="p-4 bg-gradient-to-br from-emerald-900 via-emerald-800 to-teal-900 rounded-2xl text-white flex items-center justify-between shadow-md">
                      <div>
                        <span className="text-[10px] font-black text-amber-300 uppercase tracking-wider block">Tarif Annuel PRO</span>
                        <h3 className="text-base font-black text-white mt-0.5">Licence Cartes IllimitÃ©es (365 Jours)</h3>
                      </div>
                      <div className="text-right">
                        <span className="text-xl font-black text-emerald-200">
                          {(platformSettings.annualPriceCFA || 30000).toLocaleString()}
                        </span>
                        <span className="text-[10px] text-emerald-300/80 font-bold block">FCFA / an</span>
                      </div>
                    </div>

                    {/* Instructions banner if any */}
                    {platformSettings.paymentInstructions && (
                      <div className="p-3 bg-emerald-50/70 border border-emerald-200/60 rounded-xl text-xs text-emerald-950 font-medium leading-relaxed flex items-start gap-2">
                        <Info className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{platformSettings.paymentInstructions}</span>
                      </div>
                    )}

                    {/* Payment Numbers Cards */}
                    <div className="space-y-2.5">
                      {/* T-Money Card */}
                      <div className="p-3.5 bg-slate-50 hover:bg-slate-100/80 rounded-2xl border border-slate-200/80 transition-all flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center font-black text-amber-700 text-xs shrink-0">
                            TM
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">T-Money (Togocom)</span>
                              <span className="text-[9px] font-mono text-slate-400 font-bold">(*145#)</span>
                            </div>
                            <p className="text-sm font-black text-slate-900 tracking-wide">{platformSettings.tmoneyNumber || '+228 90 00 00 00'}</p>
                            <p className="text-[10px] text-emerald-800 font-bold">Titulaire : {platformSettings.tmoneyHolder || 'SukuPass Togo'}</p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleCopyNumber(platformSettings.tmoneyNumber || '+228 90 00 00 00')}
                          className="px-3 py-1.5 bg-white hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 shrink-0 shadow-xs"
                          title="Copier le numÃ©ro T-Money"
                        >
                          {copiedNumber === (platformSettings.tmoneyNumber || '+228 90 00 00 00') ? (
                            <>
                              <CheckCheck className="w-3.5 h-3.5 text-emerald-600" />
                              <span className="text-emerald-700">CopiÃ© !</span>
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
                      <div className="p-3.5 bg-slate-50 hover:bg-slate-100/80 rounded-2xl border border-slate-200/80 transition-all flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center font-black text-blue-700 text-xs shrink-0">
                            FL
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Moov Flooz (Moov Africa)</span>
                              <span className="text-[9px] font-mono text-slate-400 font-bold">(*155#)</span>
                            </div>
                            <p className="text-sm font-black text-slate-900 tracking-wide">{platformSettings.floozNumber || '+228 95 00 00 00'}</p>
                            <p className="text-[10px] text-emerald-800 font-bold">Titulaire : {platformSettings.floozHolder || 'SukuPass Togo'}</p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleCopyNumber(platformSettings.floozNumber || '+228 95 00 00 00')}
                          className="px-3 py-1.5 bg-white hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 shrink-0 shadow-xs"
                          title="Copier le numÃ©ro Flooz"
                        >
                          {copiedNumber === (platformSettings.floozNumber || '+228 95 00 00 00') ? (
                            <>
                              <CheckCheck className="w-3.5 h-3.5 text-emerald-600" />
                              <span className="text-emerald-700">CopiÃ© !</span>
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
                    <div className="p-3.5 bg-slate-50/90 rounded-2xl border border-slate-200/80 space-y-2">
                      <p className="text-[11px] font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                        <Zap className="w-3.5 h-3.5 text-amber-500" />
                        ProcÃ©dure d'activation en 3 Ã©tapes :
                      </p>
                      <ol className="text-xs text-slate-600 space-y-1.5 font-medium pl-1">
                        <li className="flex items-start gap-2">
                          <span className="w-4 h-4 rounded-full bg-emerald-600 text-white text-[10px] font-black flex items-center justify-center shrink-0 mt-0.5">1</span>
                          <span>TransfÃ©rez les <strong>{(platformSettings.annualPriceCFA || 30000).toLocaleString()} FCFA</strong> vers le numÃ©ro T-Money ou Flooz ci-dessus.</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="w-4 h-4 rounded-full bg-emerald-600 text-white text-[10px] font-black flex items-center justify-center shrink-0 mt-0.5">2</span>
                          <span>Faites une capture d'Ã©cran du SMS de confirmation de transfert reÃ§u sur votre tÃ©lÃ©phone.</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="w-4 h-4 rounded-full bg-emerald-600 text-white text-[10px] font-black flex items-center justify-center shrink-0 mt-0.5">3</span>
                          <span>Envoyez la capture dans le <strong>Chat d'assistance</strong> ci-dessous. DÃ¨s rÃ©ception, l'administrateur valide votre compte immÃ©diatement.</span>
                        </li>
                      </ol>
                    </div>

                    {/* Action Buttons: Chat & WhatsApp */}
                    <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                      {onOpenChat && (
                        <button
                          type="button"
                          onClick={onOpenChat}
                          className="flex-1 py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black rounded-xl flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20 cursor-pointer active:scale-95 transition-all"
                        >
                          <MessageSquare className="w-4 h-4" />
                          <span>Ouvrir le Chat & Envoyer le ReÃ§u</span>
                        </button>
                      )}
                      {platformSettings.whatsappNumber && (
                        <a 
                          href={`https://wa.me/${platformSettings.whatsappNumber.replace(/[^0-9]/g, '')}?text=Bonjour,%20je%20viens%20d'effectuer%20le%20paiement%20PRO%20pour%20l'%C3%A9tablissement%20${encodeURIComponent(schoolInfo.name || '')}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="py-3 px-4 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-all shrink-0"
                        >
                          <PhoneCall className="w-4 h-4 text-emerald-400" /> WhatsApp Direct
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

          </div>
        ) : (
          <div className="w-full double-bezel-outer">
            <div className="double-bezel-inner p-6 sm:p-8 space-y-6 bg-white">
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2 pb-4 border-b border-gray-100">
                <Building2 className="w-5 h-5 text-emerald-600" />
                Profil de l'Ã‰cole
              </h2>

              <form onSubmit={handleSave} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">Nom de l'Ã©tablissement</label>
                  <input 
                    type="text" 
                    value={name} 
                    onChange={e => setName(e.target.value)}
                    required
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus-brand outline-none text-sm font-semibold"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">Type de structure</label>
                    <select 
                      value={schoolType} 
                      onChange={e => setSchoolType(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-gray-200 focus-brand outline-none text-sm bg-white cursor-pointer font-semibold"
                    >
                      <option value="LycÃ©e">LycÃ©e (Second cycle)</option>
                      <option value="CollÃ¨ge">CollÃ¨ge (Premier cycle)</option>
                      <option value="Complexe Scolaire">Complexe Scolaire (Primaire & Sec.)</option>
                      <option value="Primaire">Primaire / Maternelle</option>
                      <option value="UniversitÃ© / Institut">UniversitÃ© / Institut Sup.</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">Ville / LocalitÃ©</label>
                    <input 
                      type="text" 
                      value={location} 
                      onChange={e => setLocation(e.target.value)}
                      required
                      placeholder="LomÃ©, Togo"
                      className="w-full px-4 py-3 rounded-xl border border-gray-200 focus-brand outline-none text-sm font-semibold"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">TÃ©lÃ©phone WhatsApp (Paiement/Alerte)</label>
                  <div className="relative">
                    <Smartphone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input 
                      type="tel" 
                      value={phone} 
                      onChange={e => setPhone(e.target.value)}
                      required
                      placeholder="+228 90 12 34 56"
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 focus-brand outline-none text-sm font-semibold"
                    />
                  </div>
                </div>


                <div className="pt-4 flex items-center justify-between border-t border-slate-200/80 gap-4">
                  {saveStatus === 'success' && (
                    <span className="text-xs text-emerald-800 font-extrabold flex items-center gap-1.5 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-100">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Profil mis Ã  jour !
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
                    className="btn-primary px-6 py-3 cursor-pointer active:scale-95 disabled:opacity-50"
                  >
                    {isSaving ? 'Enregistrement...' : 'Sauvegarder le profil'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>

    </div>
  );
};
