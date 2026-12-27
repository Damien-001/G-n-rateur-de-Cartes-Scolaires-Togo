import React, { useState } from 'react';
import { SchoolInfo, CardColors, COLOR_PRESETS, DEFAULT_CARD_COLORS } from '../types';
import { X, Upload, Trash2, Settings, Palette, FileImage, PenTool, Stamp } from 'lucide-react';
import { compressAssetImage } from '../lib/utils';

interface SchoolSettingsProps {
  schoolInfo: SchoolInfo;
  onUpdate: (schoolInfo: SchoolInfo) => void;
  onClose: () => void;
}

export const SchoolSettings: React.FC<SchoolSettingsProps> = ({ schoolInfo, onUpdate, onClose }) => {
  const [formData, setFormData] = useState<SchoolInfo>({
    ...schoolInfo,
    cardColors: { ...DEFAULT_CARD_COLORS, ...schoolInfo.cardColors }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdate(formData);
    onClose();
  };

  const handleImageUpload = async (field: 'logoUrl' | 'signatureUrl' | 'stampUrl', file: File) => {
    const compressed = await compressAssetImage(file, 320, 0.85);
    setFormData(prev => ({ ...prev, [field]: compressed }));
  };

  const removeImage = (field: 'logoUrl' | 'signatureUrl' | 'stampUrl') => {
    setFormData({ ...formData, [field]: undefined });
  };

  const applyColorPreset = (colors: CardColors) => {
    setFormData({ ...formData, cardColors: colors });
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center z-50 p-4 transition-colors duration-200">
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden">
          {/* Header */}
          <div className="h-16 px-6 border-b border-slate-200 flex justify-between items-center bg-emerald-50/50 shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-600/10 border border-emerald-200 flex items-center justify-center shrink-0">
                <Settings className="w-4 h-4 text-emerald-800" />
              </div>
              <h2 className="text-base sm:text-lg font-bold text-emerald-800">Paramètres de l'École</h2>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-emerald-100/70 rounded-lg transition-colors cursor-pointer" aria-label="Fermer">
              <X className="w-5 h-5 text-emerald-800" />
            </button>
          </div>

          <div className="overflow-y-auto flex-1">
          <form onSubmit={handleSubmit} className="p-6 space-y-8">
            {/* Informations générales */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                <FileImage className="w-5 h-5" />
                Informations générales
              </h3>
              
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Nom de l'école</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus-brand outline-none transition-all"
                  placeholder="Ex: ÉCOLE NATIONALE DU TOGO"
                />
              </div>
            </div>

            {/* Images */}
            <div className="space-y-6">
              <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                <FileImage className="w-5 h-5" />
                Images et éléments visuels
              </h3>

              {/* Logo */}
              <div className="bg-slate-50 border border-slate-200 p-4 rounded-lg">
                <label className="block text-sm font-semibold text-gray-700 mb-3">Logo de l'école</label>
                <div className="flex items-center gap-4">
                  <div className="relative w-20 h-20 bg-white rounded-lg border border-dashed border-gray-300 flex items-center justify-center overflow-hidden flex-shrink-0">
                    {formData.logoUrl ? (
                      <>
                        <img src={formData.logoUrl} alt="Logo" className="w-full h-full object-contain p-1" />
                        <button
                          type="button"
                          onClick={() => removeImage('logoUrl')}
                          className="absolute top-1 right-1 w-5 h-5 bg-red-500 hover:bg-red-600 text-white rounded-md flex items-center justify-center transition-colors cursor-pointer"
                          title="Supprimer le logo"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </>
                    ) : (
                      <Upload className="w-6 h-6 text-gray-400" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleImageUpload('logoUrl', file);
                      }}
                      className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:brand-50 file:brand-text hover:file:bg-brand-50 transition-colors cursor-pointer"
                    />
                    <p className="mt-1.5 text-xs text-gray-500">Format recommandé: PNG ou SVG, fond transparent</p>
                  </div>
                </div>
              </div>

              {/* Signature */}
              <div className="bg-slate-50 border border-slate-200 p-4 rounded-lg">
                <label className="block text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                  <PenTool className="w-4 h-4 text-emerald-700" />
                  Signature du Proviseur
                </label>
                <div className="flex items-center gap-4">
                  <div className="relative w-24 h-16 bg-white rounded-lg border border-dashed border-gray-300 flex items-center justify-center overflow-hidden flex-shrink-0">
                    {formData.signatureUrl ? (
                      <>
                        <img src={formData.signatureUrl} alt="Signature" className="w-full h-full object-contain p-1" />
                        <button
                          type="button"
                          onClick={() => removeImage('signatureUrl')}
                          className="absolute top-1 right-1 w-5 h-5 bg-red-500 hover:bg-red-600 text-white rounded-md flex items-center justify-center transition-colors cursor-pointer"
                          title="Supprimer la signature"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </>
                    ) : (
                      <PenTool className="w-5 h-5 text-gray-400" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleImageUpload('signatureUrl', file);
                      }}
                      className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:brand-50 file:brand-text hover:file:bg-brand-50 transition-colors cursor-pointer"
                    />
                    <p className="mt-1.5 text-xs text-gray-500">Format recommandé: PNG avec fond transparent</p>
                  </div>
                </div>
              </div>

              {/* Cachet */}
              <div className="bg-slate-50 border border-slate-200 p-4 rounded-lg">
                <label className="block text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                  <Stamp className="w-4 h-4 text-emerald-700" />
                  Cachet de l'école
                </label>
                <div className="flex items-center gap-4">
                  <div className="relative w-20 h-20 bg-white rounded-full border border-dashed border-gray-300 flex items-center justify-center overflow-hidden flex-shrink-0">
                    {formData.stampUrl ? (
                      <>
                        <img src={formData.stampUrl} alt="Cachet" className="w-full h-full object-contain p-1" />
                        <button
                          type="button"
                          onClick={() => removeImage('stampUrl')}
                          className="absolute top-1 right-1 w-5 h-5 bg-red-500 hover:bg-red-600 text-white rounded-md flex items-center justify-center transition-colors cursor-pointer"
                          title="Supprimer le cachet"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </>
                    ) : (
                      <Stamp className="w-6 h-6 text-gray-400" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleImageUpload('stampUrl', file);
                      }}
                      className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:brand-50 file:brand-text hover:file:bg-brand-50 transition-colors cursor-pointer"
                    />
                    <p className="mt-1.5 text-xs text-gray-500">Format recommandé: PNG circulaire avec fond transparent</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Couleurs */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                <Palette className="w-5 h-5" />
                Couleurs de la carte
              </h3>

              {/* Presets */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-3">Thèmes prédéfinis</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {COLOR_PRESETS.map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => applyColorPreset(preset.colors)}
                      className="p-3 rounded-lg border border-slate-200 hover-border-brand transition-colors group cursor-pointer text-left"
                      title={`Appliquer le thème ${preset.name}`}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <div 
                          className="w-4 h-4 rounded" 
                          style={{ backgroundColor: preset.colors.headerBg }}
                        />
                        <div 
                          className="w-4 h-4 rounded" 
                          style={{ backgroundColor: preset.colors.footerBar }}
                        />
                      </div>
                      <div className="text-xs font-medium text-gray-700 group-hover:brand-text">
                        {preset.name}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Couleurs personnalisées */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Couleur de l'en-tête</label>
                  <div className="flex gap-2">
                    <input
                      type="color"
                      value={formData.cardColors?.headerBg || DEFAULT_CARD_COLORS.headerBg}
                      onChange={(e) => setFormData({
                        ...formData,
                        cardColors: { ...formData.cardColors, headerBg: e.target.value }
                      })}
                      className="w-12 h-10 rounded border border-gray-300 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={formData.cardColors?.headerBg || DEFAULT_CARD_COLORS.headerBg}
                      onChange={(e) => setFormData({
                        ...formData,
                        cardColors: { ...formData.cardColors, headerBg: e.target.value }
                      })}
                      className="flex-1 px-3 py-2 rounded border border-gray-300 focus-brand outline-none text-sm font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Barre du bas</label>
                  <div className="flex gap-2">
                    <input
                      type="color"
                      value={formData.cardColors?.footerBar || DEFAULT_CARD_COLORS.footerBar}
                      onChange={(e) => setFormData({
                        ...formData,
                        cardColors: { ...formData.cardColors, footerBar: e.target.value }
                      })}
                      className="w-12 h-10 rounded border border-gray-300 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={formData.cardColors?.footerBar || DEFAULT_CARD_COLORS.footerBar}
                      onChange={(e) => setFormData({
                        ...formData,
                        cardColors: { ...formData.cardColors, footerBar: e.target.value }
                      })}
                      className="flex-1 px-3 py-2 rounded border border-gray-300 focus-brand outline-none text-sm font-mono"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Boutons */}
            <div className="flex justify-end gap-3 pt-6 border-t border-slate-200">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-lg border border-slate-200 text-gray-700 font-semibold hover:bg-gray-50 transition-colors cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg btn-primary cursor-pointer"
              >
                Enregistrer
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};