import React from 'react';
import {
  Download,
  CheckCircle2
} from 'lucide-react';
import { Student, SchoolInfo } from '../types';
import { ImportExport } from './ImportExport';

interface SchoolConfigSidebarProps {
  schoolInfo: SchoolInfo;
  setSchoolInfo: (info: SchoolInfo) => void;
  setIsSchoolSettingsOpen: (open: boolean) => void;
  students: Student[];
  onImport: (newStudents: Student[], targetClass?: string) => Promise<void> | void;
  allClasses?: string[];
  currentClassFilter?: string;
  isEffectivePro?: boolean;
  effectiveQuota?: number;
}

export const SchoolConfigSidebar: React.FC<SchoolConfigSidebarProps> = ({
  students,
  onImport,
  allClasses = [],
  currentClassFilter = 'all',
  isEffectivePro = false,
  effectiveQuota = 15,
}) => {
  return (
    <div className="space-y-5">
      {/* CSV Import/Export panel — clean single-elevation surface */}
      <section className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
        <div className="flex items-center gap-2 mb-4 pb-3 border-b border-slate-100">
          <Download className="w-4 h-4 text-emerald-600 shrink-0" />
          <h2 className="text-sm font-semibold text-gray-900">Import / Export</h2>
        </div>
        <ImportExport
          onImport={onImport}
          students={students}
          allClasses={allClasses}
          currentClassFilter={currentClassFilter}
          isEffectivePro={isEffectivePro}
          effectiveQuota={effectiveQuota}
        />
      </section>

      {/* Printing guide — refined institutional panel preserving exact emerald gradient */}
      <div className="bg-gradient-to-br from-emerald-800 to-emerald-950 rounded-xl p-5 text-white border border-emerald-700/30 shadow-sm">
        <h3 className="font-semibold text-sm tracking-tight mb-3 pb-2.5 border-b border-white/10">
          Guide d'impression
        </h3>
        <ul className="text-xs space-y-2.5 text-white/90 font-medium">
          <li className="flex gap-2.5 items-center">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
            <span>Format A4 Portrait</span>
          </li>
          <li className="flex gap-2.5 items-center">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
            <span>Marges : "Aucune" ou "Par défaut"</span>
          </li>
          <li className="flex gap-2.5 items-center">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
            <span>Échelle : 100%</span>
          </li>
          <li className="flex gap-2.5 items-center">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
            <span>Activer "Graphiques d'arrière-plan"</span>
          </li>
        </ul>
      </div>
    </div>
  );
};
