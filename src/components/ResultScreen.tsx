/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState } from 'react';
import { Student, SubjectId, Question } from '../types';
import { SUBJECTS, QUESTIONS } from '../data/questions';
import { 
  Trophy, 
  X, 
  Check, 
  RotateCcw, 
  Home, 
  Award, 
  AlertTriangle, 
  BookOpen, 
  Printer, 
  ArrowRight,
  ShieldAlert,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { motion } from 'motion/react';
import { sound } from '../utils/sound';
import { QuizImage } from './QuizImage';

interface ResultScreenProps {
  student: Student;
  subjectId: SubjectId;
  score: number;
  totalQuestions: number;
  attemptsLog: { questionId: string; selectedIndex: number | null; isCorrect: boolean }[];
  activeQuestions?: Question[];
  onRetry: () => void;
  onGoHome: () => void;
}

export const ResultScreen: React.FC<ResultScreenProps> = ({
  student,
  subjectId,
  score,
  totalQuestions,
  attemptsLog,
  activeQuestions = [],
  onRetry,
  onGoHome,
}) => {
  const targetSubId = subjectId === 'wcs' || subjectId === 'ed' ? 'wcs_ed' : subjectId;
  const subject = SUBJECTS.find((s) => s.id === targetSubId)!;
  const percentage = Math.round((score / totalQuestions) * 100);
  const isPassed = percentage >= 40; // Passing score is 40%

  const [showCertificate, setShowCertificate] = useState(isPassed);
  const [showQuestionsReview, setShowQuestionsReview] = useState(false);
  const certificateRef = useRef<HTMLDivElement | null>(null);

  // Play success or warning sound on mount
  React.useEffect(() => {
    if (isPassed) {
      sound.playSuccess();
    }
  }, [isPassed]);

  const handlePrint = () => {
    window.print();
  };

  const getQuestionDetails = (qId: string): Question => {
    const activeQ = activeQuestions?.find((q) => q.id === qId);
    if (activeQ) return activeQ;
    const staticQ = QUESTIONS.find((q) => q.id === qId);
    if (staticQ) return staticQ;
    // Extreme fallback to avoid crashes
    return {
      id: qId,
      subject: subjectId,
      trade: student.trade,
      year: student.year,
      questionText: "પ્રશ્ન ઉપલબ્ધ નથી (Question details not found)",
      options: ["", "", "", ""],
      correctOptionIndex: 0,
      explanation: "કોઈ સ્પષ્ટીકરણ ઉપલબ્ધ નથી."
    };
  };

  return (
    <div className="w-full max-w-2xl mx-auto px-4 py-6 font-sans">
      
      {/* Score overview card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
        className="bg-white rounded-2xl border border-slate-100 shadow-xl p-6 text-center relative overflow-hidden mb-6"
      >
        <div className="absolute top-0 right-0 -mr-6 -mt-6 w-24 h-24 bg-amber-50 rounded-full blur-xl pointer-events-none" />
        
        {isPassed ? (
          <div className="inline-flex items-center justify-center p-3 bg-emerald-100 text-emerald-600 rounded-2xl mb-4">
            <Trophy className="w-10 h-10 animate-bounce" />
          </div>
        ) : (
          <div className="inline-flex items-center justify-center p-3 bg-red-100 text-red-600 rounded-2xl mb-4">
            <ShieldAlert className="w-10 h-10 animate-pulse" />
          </div>
        )}

        <h2 className="text-xl md:text-2xl font-bold text-slate-800">
          {isPassed ? 'અભિનંદન! તમે પાસ થયા છો!' : 'સુધારણાની જરૂર છે!'}
        </h2>
        <p className="text-slate-400 text-xs mt-0.5">
          {isPassed ? 'Congratulations! You have passed the quiz.' : 'Keep practicing to achieve a passing score of 40%.'}
        </p>

        {/* Circular gauge metric */}
        <div className="my-6 relative flex items-center justify-center">
          <div className="w-32 h-32 rounded-full border-4 border-slate-100 flex flex-col items-center justify-center bg-slate-50 shadow-inner">
            <span className={`text-3xl font-extrabold ${isPassed ? 'text-emerald-600' : 'text-red-500'}`}>
              {percentage}%
            </span>
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">
              સ્કોર: {score} / {totalQuestions}
            </span>
          </div>
        </div>

        {/* Passing / failing tag */}
        <div className="inline-block px-4 py-1.5 rounded-xl font-bold text-xs shadow-sm mb-4">
          {isPassed ? (
            <span className="text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl">
              પરિણામ: પાસ (PASS)
            </span>
          ) : (
            <span className="text-red-700 bg-red-50 border border-red-200 px-3 py-1.5 rounded-xl">
              પરિણામ: નાપાસ / સુધારણા જરૂરી (FAIL)
            </span>
          )}
        </div>

        {/* Student parameters */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 bg-slate-50 border border-slate-100 rounded-xl text-left text-[11px] text-slate-500">
          <div>
            <span className="block font-medium">વિદ્યાર્થી (Name):</span>
            <strong className="text-slate-700">{student.name}</strong>
          </div>
          <div>
            <span className="block font-medium">ITI નું નામ (ITI Name):</span>
            <strong className="text-slate-700">{student.itiName}</strong>
          </div>
          <div>
            <span className="block font-medium">રોલ નંબર (Roll No):</span>
            <strong className="text-slate-700 font-mono">{student.rollNumber || 'N/A'}</strong>
          </div>
          <div>
            <span className="block font-medium">ટ્રેડ (Trade):</span>
            <strong className="text-slate-700">{student.trade}</strong>
          </div>
          <div>
            <span className="block font-medium">વર્ષ (Training Year):</span>
            <strong className="text-slate-700">{student.year}</strong>
          </div>
          <div>
            <span className="block font-medium">વિષય (Subject):</span>
            <strong className="text-slate-700">{subject.gujaratiName}</strong>
          </div>
        </div>
      </motion.div>

      {/* Printable Digital Certificate (if passed) */}
      {isPassed && showCertificate && (
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="print:p-0 print:border-none print:shadow-none mb-6"
        >
          <div 
            ref={certificateRef}
            className="bg-white border-8 border-double border-amber-800 rounded-xl p-6 relative overflow-hidden shadow-xl print:shadow-none print:border-8 print:border-double"
            style={{ backgroundImage: 'radial-gradient(#fbfaf6 1px, transparent 1px)', backgroundColor: '#fffdf9', backgroundSize: '16px 16px' }}
          >
            {/* Elegant Certificate Border lines */}
            <div className="absolute inset-2 border border-amber-600/30 pointer-events-none" />

            {/* Certificate Header */}
            <div className="text-center space-y-2 mt-2">
              <div className="flex justify-center mb-1">
                <Award size={48} className="text-amber-600 animate-pulse" />
              </div>
              <h1 className="text-lg md:text-xl font-serif font-black tracking-widest text-amber-950">
                ITI GUJARAT DIGITAL CERTIFICATE
              </h1>
              <p className="text-[9px] tracking-widest text-amber-800 uppercase font-bold">
                ડીજીટલ કૌશલ્ય પ્રમાણપત્ર
              </p>
            </div>

            {/* Certificate Content */}
            <div className="text-center my-6 space-y-4">
              <p className="font-serif italic text-xs text-slate-500">
                આથી પ્રમાણિત કરવામાં આવે છે કે (This is to certify that)
              </p>
              
              <h3 className="text-xl md:text-2xl font-bold font-sans text-slate-800 border-b border-dashed border-amber-800/40 max-w-xs mx-auto pb-1">
                {student.name}
              </h3>
              
              <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
                તેમણે {student.rollNumber ? `રોલ નંબર ${student.rollNumber} અંતર્ગત, ` : ''}<strong className="text-slate-800">{student.itiName}</strong> સંસ્થા ખાતેથી, આઈ.ટી.આઈ. (ITI) ના ટ્રેડ <strong className="text-slate-800">{student.trade} ({student.year})</strong> ના વિષય <strong className="text-slate-800">{subject.gujaratiName} ({subject.name})</strong> ની ઓનલાઇન સ્વ-મૂલ્યાંકન ક્વિઝ સફળતાપૂર્વક પૂર્ણ કરી છે.
              </p>

              <div className="flex items-center justify-center gap-2">
                <span className="text-xs text-slate-500 font-serif italic">તેમનો પ્રાપ્તાંક સ્કોર</span>
                <strong className="text-emerald-700 font-bold bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-lg text-sm">{percentage}%</strong>
                <span className="text-xs text-slate-500 font-serif italic">રહેલો છે.</span>
              </div>
            </div>

            {/* Footer Signatures and Stamp */}
            <div className="flex justify-between items-end mt-8 pt-4 border-t border-amber-800/10 text-[10px] text-slate-500 font-serif relative">
              {/* Shiny Gold Seal */}
              <div className="absolute left-1/2 -translate-x-1/2 -top-6 flex items-center justify-center">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-amber-400 via-amber-200 to-amber-500 border-4 border-amber-600 flex items-center justify-center shadow-lg relative">
                  <div className="absolute inset-1 border border-dashed border-amber-700 rounded-full" />
                  <span className="text-[8px] font-bold text-amber-950 font-sans tracking-tight text-center">PASS<br/>VERIFIED</span>
                </div>
              </div>

              <div>
                <p className="font-mono">{new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}</p>
                <p className="border-t border-slate-200 pt-1 mt-0.5">નિર્ધારિત તારીખ (Date)</p>
              </div>

              <div className="text-right">
                <p className="italic font-bold text-amber-900 text-xs">ITI Quiz Engine</p>
                <p className="border-t border-slate-200 pt-1 mt-0.5">અધિકૃત હસ્તાક્ષર (Signature)</p>
              </div>
            </div>
          </div>

          {/* Certificate controls */}
          <div className="flex gap-2 justify-center mt-3 print:hidden">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl border border-slate-200 transition-all shadow-sm"
            >
              <Printer size={14} />
              <span>પ્રમાણપત્ર પ્રિન્ટ કરો (Print PDF)</span>
            </button>
          </div>
        </motion.div>
      )}

      {/* Question review accordion toggle */}
      <div className="mb-6">
        <button
          onClick={() => setShowQuestionsReview((prev) => !prev)}
          className="w-full flex items-center justify-between p-4 bg-white rounded-2xl border border-slate-100 shadow-sm text-slate-700 font-bold text-xs"
        >
          <span className="flex items-center gap-2">
            <BookOpen size={16} className="text-indigo-500" />
            પ્રશ્નવાર ઉત્તરોની ચકાસણી કરો (Review Questions)
          </span>
          {showQuestionsReview ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>

        {showQuestionsReview && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="space-y-4 mt-3"
          >
            {attemptsLog.map((attempt, index) => {
              const question = getQuestionDetails(attempt.questionId);
              const isCorrect = attempt.isCorrect;

              return (
                <div key={`${attempt.questionId}-${index}`} className="bg-white rounded-xl border border-slate-100 p-4 shadow-sm">
                  <div className="flex items-start gap-2 mb-2">
                    <span className={`w-5 h-5 rounded-md flex items-center justify-center font-bold text-xs shrink-0 mt-0.5 ${
                      isCorrect ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-500'
                    }`}>
                      {index + 1}
                    </span>
                    <h4 className="font-bold text-slate-800 text-xs leading-relaxed">
                      {question.questionText}
                    </h4>
                  </div>

                  {/* Question Figure / Diagram */}
                  {(question.hasFigure || question.diagramType) && (
                    <div className="pl-7 mb-3 max-w-xs">
                      <QuizImage 
                        type={question.diagramType} 
                        hasFigure={question.hasFigure}
                        figureUrl={question.figureUrl}
                        figureFileName={question.figureFileName}
                        imageUrl={question.imageUrl}
                        imagePath={question.imagePath}
                        questionText={question.questionText}
                      />
                    </div>
                  )}

                  <div className="space-y-2 pl-7 text-xs">
                    {/* User's choice */}
                    <div className="flex items-center gap-2">
                      <span className="text-slate-400 font-medium text-[11px]">તમારો જવાબ:</span>
                      {attempt.selectedIndex !== null ? (
                        <span className={`px-2.5 py-1 rounded-lg font-semibold flex items-center gap-1 ${
                          isCorrect 
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' 
                            : 'bg-red-50 text-red-600 border border-red-100'
                        }`}>
                          {isCorrect ? <Check size={12} /> : <X size={12} />}
                          {question.options[attempt.selectedIndex]}
                        </span>
                      ) : (
                        <span className="px-2 py-1 rounded-lg bg-amber-50 text-amber-700 border border-amber-100 flex items-center gap-1">
                          <AlertTriangle size={12} />
                          સમય મર્યાદા પૂરી થઈ ગઈ
                        </span>
                      )}
                    </div>

                    {/* Correct choice if they missed it */}
                    {!isCorrect && (
                      <div className="flex items-center gap-2">
                        <span className="text-slate-400 font-medium text-[11px]">સાચો જવાબ:</span>
                        <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-100 font-semibold flex items-center gap-1">
                          <Check size={12} />
                          {question.options[question.correctOptionIndex]}
                        </span>
                      </div>
                    )}

                    {/* Technical explanation */}
                    <div className="mt-3 bg-slate-50 border border-slate-100 rounded-xl p-3 text-[11px] leading-relaxed text-slate-500">
                      <strong className="block text-slate-600 mb-1">સમજૂતી (Explanation):</strong>
                      {question.explanation}
                    </div>
                  </div>
                </div>
              );
            })}
          </motion.div>
        )}
      </div>

      {/* Footer operations */}
      <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-slate-100 print:hidden">
        <button
          onClick={onRetry}
          className="flex-1 py-3 px-4 bg-slate-800 hover:bg-slate-900 text-white font-semibold rounded-xl flex items-center justify-center gap-2 transition-all shadow-md shadow-slate-900/10"
        >
          <RotateCcw size={16} />
          <span>ફરીથી પરીક્ષા આપો (Retry Quiz)</span>
        </button>

        <button
          onClick={onGoHome}
          className="flex-1 py-3 px-4 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-semibold rounded-xl flex items-center justify-center gap-2 transition-all shadow-sm"
        >
          <Home size={16} />
          <span>હોમપેજ પર જાઓ (Go Home)</span>
        </button>
      </div>

    </div>
  );
};
