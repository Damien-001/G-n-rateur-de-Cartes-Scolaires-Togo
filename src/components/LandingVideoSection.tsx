import React, { useState, useEffect } from 'react';
import {
  Play,
  ShieldCheck,
  UploadCloud,
  Camera,
  Video
} from 'lucide-react';
import { motion } from 'motion/react';
import { parseVideoSource, isSharedGooglePhotosUrl, resolveGooglePhotosSharedUrl } from '../lib/videoHelper';

interface LandingVideoSectionProps {
  videoUrl?: string;
  videoTitle?: string;
  videoPoster?: string;
  onStartAuth?: (mode: 'signup' | 'signin') => void;
}

export const LandingVideoSection: React.FC<LandingVideoSectionProps> = ({
  videoUrl,
  videoTitle,
  videoPoster,
  onStartAuth
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [resolvedGPhotoUrl, setResolvedGPhotoUrl] = useState<string | null>(null);
  const [resolvedGPhotoPoster, setResolvedGPhotoPoster] = useState<string | null>(null);

  useEffect(() => {
    setResolvedGPhotoUrl(null);
    setResolvedGPhotoPoster(null);
    if (videoUrl && isSharedGooglePhotosUrl(videoUrl)) {
      resolveGooglePhotosSharedUrl(videoUrl).then(res => {
        if (res?.videoUrl) {
          setResolvedGPhotoUrl(res.videoUrl);
          if (res.posterUrl) setResolvedGPhotoPoster(res.posterUrl);
        }
      });
    }
  }, [videoUrl]);

  const effectiveVideoUrl = resolvedGPhotoUrl || videoUrl;
  const effectivePoster = videoPoster || resolvedGPhotoPoster || undefined;
  const videoSource = parseVideoSource(effectiveVideoUrl);

  const displayTitle = videoTitle?.trim() || "Découvrez SukuPass en action — Les badges scolaires en quelques clics";

  return (
    <section id="demo" className="py-20 lg:py-24 bg-[#faf9f6] relative border-t border-slate-200/80">
      <div className="max-w-6xl mx-auto px-6">

        {/* Editorial Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 pb-8 border-b border-slate-200/80">
          <div className="max-w-2xl space-y-2.5">
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.35 }}
              className="text-xs font-semibold text-emerald-700 tracking-wide"
            >
              Démonstration en Vidéo
            </motion.p>

            <motion.h2
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.05, duration: 0.4 }}
              className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight leading-[1.12]"
            >
              Voyez <span className="text-emerald-600">SukuPass</span> en action
            </motion.h2>
          </div>

          <motion.p
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1, duration: 0.4 }}
            className="text-sm sm:text-base text-slate-600 max-w-md leading-relaxed"
          >
            {displayTitle}
          </motion.p>
        </div>

        {/* Single-Elevation Architectural Cinema Frame */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="rounded-xl overflow-hidden bg-slate-950 border border-slate-200 shadow-lg shadow-slate-950/8"
        >
          {/* Minimal Chrome Bar */}
          <div className="px-4 sm:px-5 py-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-700 inline-block" />
                <span className="w-2.5 h-2.5 rounded-full bg-slate-700 inline-block" />
                <span className="w-2.5 h-2.5 rounded-full bg-slate-700 inline-block" />
              </div>
              <span className="text-xs font-mono text-slate-400 truncate hidden sm:inline">
                sukupass.tg • Présentation Officielle
              </span>
            </div>
            <span className="text-[11px] text-slate-400 font-mono tabular-nums whitespace-nowrap shrink-0">
              1080p HD
            </span>
          </div>

          {/* Video Player Display Area */}
          <div className="relative aspect-video w-full bg-slate-950 flex items-center justify-center overflow-hidden">
            {videoSource && !videoSource.isUnsupported ? (
              videoSource.embedUrl ? (
                !isPlaying && effectivePoster ? (
                  <button
                    type="button"
                    onClick={() => setIsPlaying(true)}
                    className="relative w-full h-full group cursor-pointer block border-0 p-0 bg-slate-950"
                    aria-label="Lire la vidéo de présentation"
                  >
                    <img
                      src={effectivePoster}
                      alt="Miniature vidéo de présentation"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                    <div className="absolute inset-0 bg-slate-950/35 flex items-center justify-center group-hover:bg-slate-950/25 transition-colors">
                      <div className="w-16 h-16 sm:w-20 sm:h-20 bg-emerald-600 group-hover:bg-emerald-500 text-white rounded-full flex items-center justify-center shadow-xl transition-transform duration-200 group-hover:scale-105">
                        <Play className="w-7 h-7 sm:w-8 sm:h-8 fill-current ml-0.5" />
                      </div>
                    </div>
                  </button>
                ) : (
                  <iframe
                    src={videoSource.embedUrl}
                    title="Présentation vidéo SukuPass"
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                  />
                )
              ) : (
                <video
                  src={videoSource.directUrl}
                  poster={effectivePoster}
                  controls
                  playsInline
                  className="w-full h-full object-contain"
                >
                  Votre navigateur ne supporte pas la lecture de cette vidéo.
                </video>
              )
            ) : (
              <div className="p-8 sm:p-12 text-center max-w-xl mx-auto space-y-5">
                <div className="w-16 h-16 mx-auto rounded-xl bg-emerald-600/15 border border-emerald-500/25 flex items-center justify-center text-emerald-400">
                  <Video className="w-8 h-8" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                    Vidéo de Démonstration SukuPass
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                    La présentation vidéo officielle est en cours de finalisation.
                    <br className="hidden sm:inline" />
                    Vous êtes administrateur ? Vous pouvez ajouter votre lien vidéo (YouTube, Loom, MP4...) directement depuis la <strong className="text-emerald-400">Console Admin</strong>.
                  </p>
                </div>
                {onStartAuth && (
                  <div className="pt-2">
                    <button
                      onClick={() => onStartAuth('signup')}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm rounded-lg transition-colors cursor-pointer"
                    >
                      Tester SukuPass Gratuitement
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </motion.div>

        {/* Architectural Hairline-Divided Value Highlights Strip */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200 border border-slate-200 rounded-xl bg-white overflow-hidden">
          <div className="p-6 flex items-start gap-4">
            <UploadCloud className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h4 className="text-sm font-semibold text-slate-900">Import Excel en 3s</h4>
              <p className="text-xs text-slate-500 leading-relaxed">
                Chargez toutes vos classes d'un coup avec nom, prénom, date de naissance et matricule.
              </p>
            </div>
          </div>

          <div className="p-6 flex items-start gap-4">
            <Camera className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h4 className="text-sm font-semibold text-slate-900">Webcam Intégrée</h4>
              <p className="text-xs text-slate-500 leading-relaxed">
                Photographiez vos élèves directement avec la caméra de l'ordinateur sans appareil externe.
              </p>
            </div>
          </div>

          <div className="p-6 flex items-start gap-4">
            <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h4 className="text-sm font-semibold text-slate-900">QR Code Anti-Fraude</h4>
              <p className="text-xs text-slate-500 leading-relaxed">
                Chaque carte possède un code infalsifiable scannable sur place pour vérifier l'élève.
              </p>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
};
