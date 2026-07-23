/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Student, Subject, SubjectId, QuizAttempt } from '../types';
import { SUBJECTS } from '../data/questions';
import { 
  BookOpen, 
  Calculator, 
  Compass, 
  Briefcase, 
  Trophy, 
  Percent, 
  LogOut, 
  Volume2, 
  VolumeX, 
  Award, 
  ChevronRight, 
  Clock, 
  User, 
  Calendar,
  Sparkles,
  CheckCircle2,
  XCircle,
  FileText
} from 'lucide-react';
import { motion } from 'motion/react';
import { sound } from '../utils/sound';

interface DashboardProps {
  student: Student;
  attempts: QuizAttempt[];
  onSelectSubject: (subjectId: SubjectId) => void;
  onLogout: () => void;
  onViewCertificate: (attempt: QuizAttempt) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  student,
  attempts: rawAttempts,
  onSelectSubject,
  onLogout,
  onViewCertificate,
}) => {
  const [isMuted, setIsMuted] = useState(sound.getMuteState());

  const handleMuteToggle = () => {
    const nextState = sound.toggleMute();
    setIsMuted(nextState);
  };

  // Map legacy attempts to combined subject wcs_ed
  const attempts = rawAttempts.map((a) => {
    if (a.subjectId === 'wcs' || a.subjectId === 'ed') {
      return { ...a, subjectId: 'wcs_ed' as const };
    }
    return a;
  });

  // Compute stats
  const totalAttempts = attempts.length;
  const passedAttempts = attempts.filter((a) => a.passed).length;
  const averagePercentage = totalAttempts > 0 
    ? Math.round(attempts.reduce((sum, a) => sum + a.percentage, 0) / totalAttempts)
    : 0;
  
  const highScores: Record<SubjectId, number> = {
    theory: 0,
    wcs_ed: 0,
    es: 0,
    wcs: 0,
    ed: 0,
  };

  attempts.forEach((a) => {
    if (a.percentage > highScores[a.subjectId]) {
      highScores[a.subjectId] = a.percentage;
    }
  });

  // Helper to map icon names to Lucide icons
  const renderSubjectIcon = (iconName: string, colorClass: string) => {
    const size = 26;
    switch (iconName) {
      case 'BookOpen':
        return <BookOpen size={size} className={colorClass} />;
      case 'Calculator':
        return <Calculator size={size} className={colorClass} />;
      case 'Compass':
        return <Compass size={size} className={colorClass} />;
      case 'Briefcase':
        return <Briefcase size={size} className={colorClass} />;
      default:
        return <BookOpen size={size} className={colorClass} />;
    }
  };

  const getSubjectStyles = (color: string) => {
    switch (color) {
      case 'emerald':
        return {
          bg: 'bg-emerald-50 hover:bg-emerald-100/70 border-emerald-100',
          badge: 'bg-emerald-500 text-white',
          text: 'text-emerald-700',
          iconBg: 'bg-emerald-100 text-emerald-600',
          button: 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/10',
        };
      case 'sky':
        return {
          bg: 'bg-sky-50 hover:bg-sky-100/70 border-sky-100',
          badge: 'bg-sky-500 text-white',
          text: 'text-sky-700',
          iconBg: 'bg-sky-100 text-sky-600',
          button: 'bg-sky-600 hover:bg-sky-700 shadow-sky-600/10',
        };
      case 'amber':
        return {
          bg: 'bg-amber-50 hover:bg-amber-100/70 border-amber-100',
          badge: 'bg-amber-500 text-slate-900',
          text: 'text-amber-800',
          iconBg: 'bg-amber-100 text-amber-700',
          button: 'bg-amber-600 hover:bg-amber-700 shadow-amber-600/10',
        };
      case 'purple':
        return {
          bg: 'bg-purple-50 hover:bg-purple-100/70 border-purple-100',
          badge: 'bg-purple-500 text-white',
          text: 'text-purple-700',
          iconBg: 'bg-purple-100 text-purple-600',
          button: 'bg-purple-600 hover:bg-purple-700 shadow-purple-600/10',
        };
      default:
        return {
          bg: 'bg-slate-50 border-slate-100',
          badge: 'bg-slate-500 text-white',
          text: 'text-slate-700',
          iconBg: 'bg-slate-100 text-slate-600',
          button: 'bg-slate-600 hover:bg-slate-700',
        };
    }
  };

  const getSubjectNameGuj = (subjId: SubjectId) => {
    const match = SUBJECTS.find(s => s.id === subjId);
    return match ? match.gujaratiName : subjId;
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-6 font-sans">
      
      {/* Header Panel */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6 bg-white p-5 rounded-2xl border border-slate-100 shadow-sm relative overflow-hidden">
        <div className="flex items-center gap-4 w-full sm:w-auto">
          <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-lg shadow-inner">
            {student.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-slate-800">{student.name}</h2>
              <span className="text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100 px-2 py-0.5 rounded-full">
                {student.year}
              </span>
            </div>
            <p className="text-slate-500 text-xs mt-0.5">
              ITI: <span className="font-semibold text-slate-700">{student.itiName}</span> | ટ્રેડ: <span className="font-semibold text-slate-700">{student.trade}</span>
            </p>
            <p className="text-slate-500 text-[11px] mt-0.5">
              મોબાઇલ (Mobile): <span className="font-semibold text-slate-700">{student.mobile || 'N/A'}</span> | રોલ નં (Roll No): <span className="font-mono font-semibold text-slate-700">{student.rollNumber || 'N/A'}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 justify-end w-full sm:w-auto border-t sm:border-t-0 pt-3 sm:pt-0">
          {/* Audio toggle */}
          <button
            onClick={handleMuteToggle}
            className={`p-2.5 rounded-xl border transition-all ${
              isMuted 
                ? 'bg-red-50 border-red-100 text-red-500 hover:bg-red-100' 
                : 'bg-slate-50 border-slate-100 text-slate-600 hover:bg-slate-100'
            }`}
            title={isMuted ? "અવાજ ચાલુ કરો (Unmute)" : "અવાજ બંધ કરો (Mute)"}
          >
            {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>

          {/* Logout button */}
          <button
            onClick={onLogout}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-600 hover:text-white bg-red-50 hover:bg-red-600 border border-red-100 rounded-xl transition-all"
          >
            <LogOut size={14} />
            <span>લોગઆઉટ</span>
          </button>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-3 gap-3 mb-8">
        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm text-center flex flex-col justify-center">
          <div className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-indigo-50 text-indigo-600 mx-auto mb-1.5">
            <Clock size={16} />
          </div>
          <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">કુલ ટેસ્ટ</p>
          <p className="text-lg md:text-xl font-bold text-slate-800">{totalAttempts}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm text-center flex flex-col justify-center">
          <div className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 mx-auto mb-1.5">
            <Trophy size={16} />
          </div>
          <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">ઉત્તીર્ણ (Pass)</p>
          <p className="text-lg md:text-xl font-bold text-slate-800">{passedAttempts}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm text-center flex flex-col justify-center">
          <div className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-amber-50 text-amber-600 mx-auto mb-1.5">
            <Percent size={16} />
          </div>
          <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">સરેરાશ ટકા</p>
          <p className="text-lg md:text-xl font-bold text-slate-800">{averagePercentage}%</p>
        </div>
      </div>

      {/* Subjects Grid */}
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-4">
          <Sparkles className="w-5 h-5 text-emerald-500" />
          <h3 className="text-base font-bold text-slate-800">અભ્યાસના વિષયો (Subjects)</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {SUBJECTS.map((subject, index) => {
            const style = getSubjectStyles(subject.color);
            const score = highScores[subject.id];

            return (
              <motion.div
                key={subject.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: index * 0.05 }}
                className={`${style.bg} border rounded-2xl p-5 shadow-sm transition-all flex flex-col justify-between`}
              >
                <div>
                  <div className="flex justify-between items-start gap-2 mb-3">
                    <div className={`p-2.5 rounded-xl ${style.iconBg} shadow-sm`}>
                      {renderSubjectIcon(subject.icon, style.text)}
                    </div>
                    {score > 0 ? (
                      <span className="text-[10px] font-bold bg-white border border-slate-200 text-slate-700 px-2.5 py-1 rounded-lg flex items-center gap-1 shadow-sm">
                        <Trophy size={10} className="text-amber-500 shrink-0" />
                        શ્રેષ્ઠ: {score}%
                      </span>
                    ) : (
                      <span className="text-[10px] font-medium bg-white/60 text-slate-500 px-2 py-0.5 rounded-md">
                        નવી ક્વિઝ
                      </span>
                    )}
                  </div>

                  <h4 className="text-base font-bold text-slate-800 tracking-tight leading-snug">
                    {subject.gujaratiName}
                  </h4>
                  <p className="text-xs text-slate-400 font-medium font-mono mb-2">
                    {subject.name}
                  </p>
                  <p className="text-xs text-slate-600 font-sans leading-relaxed">
                    {subject.gujaratiDescription}
                  </p>
                </div>

                <button
                  onClick={() => {
                    sound.playTick();
                    onSelectSubject(subject.id);
                  }}
                  className={`w-full mt-5 text-white font-semibold text-xs py-2.5 px-4 rounded-xl flex items-center justify-center gap-1.5 transition-all shadow-md ${style.button}`}
                >
                  <span>ટેસ્ટ શરૂ કરો (Start Quiz)</span>
                  <ChevronRight size={14} />
                </button>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* History attempts */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
        <h3 className="text-base font-bold text-slate-800 mb-4 flex items-center gap-2">
          <FileText className="w-5 h-5 text-indigo-500" />
          ક્વિઝ પ્રયાસો અને ઇતિહાસ (Quiz History)
        </h3>

        {attempts.length === 0 ? (
          <div className="text-center py-8 text-slate-400">
            <Award className="w-10 h-10 mx-auto text-slate-300 stroke-1 mb-2" />
            <p className="text-xs font-sans">હજુ સુધી કોઈ ટેસ્ટ આપવામાં આવી નથી.</p>
            <p className="text-[10px] mt-0.5">કોઈપણ એક વિષય પસંદ કરીને તમારી પ્રથમ ટેસ્ટ શરૂ કરો!</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 max-h-[280px] overflow-y-auto pr-1">
            {attempts.slice().reverse().map((attempt, idx) => (
              <div key={`${attempt.id}-${idx}`} className="py-3 flex items-center justify-between gap-4 text-xs">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-700">
                      {getSubjectNameGuj(attempt.subjectId)}
                    </span>
                    <span className={`inline-flex items-center gap-0.5 text-[9px] font-bold px-1.5 py-0.5 rounded-md ${
                      attempt.passed 
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' 
                        : 'bg-red-50 text-red-600 border border-red-100'
                    }`}>
                      {attempt.passed ? <CheckCircle2 size={10} /> : <XCircle size={10} />}
                      {attempt.passed ? 'પાસ (Pass)' : 'ફેલ (Fail)'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] text-slate-400 font-sans">
                    <span>તારીખ: {attempt.date}</span>
                    <span>•</span>
                    <span>સ્કોર: <strong className="text-slate-600">{attempt.score}/{attempt.totalQuestions}</strong></span>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <div className="text-right mr-2">
                    <span className="text-xs font-bold text-slate-800">{attempt.percentage}%</span>
                  </div>
                  
                  {/* Certificate available if scored >= 40% */}
                  {attempt.passed && (
                    <button
                      onClick={() => onViewCertificate(attempt)}
                      className="px-2.5 py-1.5 font-semibold text-[10px] text-emerald-700 bg-emerald-50 hover:bg-emerald-600 hover:text-white border border-emerald-100 hover:border-emerald-600 rounded-lg transition-all flex items-center gap-1 shadow-sm"
                    >
                      <Award size={11} className="shrink-0" />
                      <span>સર્ટિફિકેટ</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
};
