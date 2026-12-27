import React from 'react';
import { Users, Edit2, Trash2 } from 'lucide-react';
import { Student } from '../types';

interface StudentCardItemProps {
  student: Student;
  isSelected: boolean;
  onToggleSelect: (id: string) => void;
  onEdit: (student: Student) => void;
  onDelete: (id: string) => void;
}

export const StudentCardItem: React.FC<StudentCardItemProps> = React.memo(({
  student,
  isSelected,
  onToggleSelect,
  onEdit,
  onDelete,
}) => {
  return (
    <div
      onClick={() => onToggleSelect(student.id)}
      className={`group relative bg-white rounded-xl p-4 border transition-colors duration-150 cursor-pointer select-none ${
        isSelected
          ? 'border-emerald-600 ring-2 ring-emerald-100 bg-emerald-50/20'
          : 'border-slate-200 hover:border-slate-300 shadow-xs'
      }`}
    >
      {/* Selector Checkbox */}
      <div
        className={`absolute top-3.5 right-3.5 w-5 h-5 rounded-md border flex items-center justify-center transition-colors duration-150 ${
          isSelected
            ? 'bg-emerald-600 border-emerald-600 text-white opacity-100'
            : 'bg-white border-slate-300 opacity-80 xl:opacity-0 xl:group-hover:opacity-100'
        }`}
      >
        {isSelected && (
          <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        )}
      </div>

      <div className="flex gap-3.5 min-w-0 items-center">
        {/* Clean Framed Student Photo */}
        <div className={`w-14 h-[4.5rem] rounded-lg overflow-hidden border flex-shrink-0 ${
          isSelected ? 'border-emerald-300' : 'border-slate-200 bg-slate-50'
        }`}>
          {student.photoUrl ? (
            <img src={student.photoUrl} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" loading="lazy" decoding="async" />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gray-100">
              <Users className="w-6 h-6 text-gray-300" />
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0 pr-6 space-y-0.5">
          <h3 className="font-semibold text-sm text-gray-900 group-hover:text-emerald-800 transition-colors duration-150 truncate">
            {student.lastName} {student.firstName}
          </h3>
          <p className="text-xs text-gray-500 font-medium truncate">{student.className}</p>
          <p className="text-xs text-emerald-800 font-mono font-semibold tabular-nums pt-1 truncate">
            {student.matricule}
          </p>
        </div>
      </div>

      {/* Edit and Delete Actions */}
      <div
        className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-end gap-1 opacity-100 xl:opacity-60 xl:group-hover:opacity-100 transition-opacity duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => onEdit(student)}
          title="Modifier"
          className="p-1.5 text-gray-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-md transition-colors cursor-pointer"
        >
          <Edit2 className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onDelete(student.id)}
          title="Supprimer"
          className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
});
