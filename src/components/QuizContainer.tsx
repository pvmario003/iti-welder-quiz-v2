/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Student, SubjectId, Question } from '../types';
import { QUESTIONS, SUBJECTS, getQuestionsForQuiz } from '../data/questions';
import { QuizImage } from './QuizImage';
import { Confetti } from './Confetti';
import { sound } from '../utils/sound';
import { db, runWithRetry } from '../lib/firebase';
import { collection, getDocs } from 'firebase/firestore';
import { getLocalQuestions, saveLocalQuestions } from '../lib/offlineDb';
import { 
  Clock, 
  HelpCircle, 
  ArrowRight, 
  X, 
  Check, 
  Volume2, 
  VolumeX, 
  AlertCircle,
  HelpCircle as QuestionIcon
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface QuizContainerProps {
  student: Student;
  subjectId: SubjectId;
  onFinish: (
    score: number,
    totalQuestions: number,
    results: { questionId: string; selectedIndex: number | null; isCorrect: boolean }[],
    activeQuestions: Question[],
    selectedCount: number,
    attemptedCount: number
  ) => void;
  onCancel: () => void;
}

export const QuizContainer: React.FC<QuizContainerProps> = ({
  student,
  subjectId,
  onFinish,
  onCancel,
}) => {
  const subject = SUBJECTS.find((s) => s.id === subjectId)!;
  
  const [allAvailableQuestions, setAllAvailableQuestions] = useState<Question[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [isLoadingQuestions, setIsLoadingQuestions] = useState(true);
  const [quizStarted, setQuizStarted] = useState(false);
  const [selectedCount, setSelectedCount] = useState<number>(10);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isLocked, setIsLocked] = useState(false);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);
  const [showCelebration, setShowCelebration] = useState(false);
  const [isMuted, setIsMuted] = useState(sound.getMuteState());

  // Store student answers for review screen
  const [attemptsLog, setAttemptsLog] = useState<{ questionId: string; selectedIndex: number | null; isCorrect: boolean }[]>([]);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const currentQuestion = questions[currentIndex];

  // Fetch questions on mount / student parameter change
  useEffect(() => {
    const mapDbQuestionsToQuizQuestions = (dbQs: any[]): Question[] => {
      const list: Question[] = [];
      dbQs.forEach((q) => {
        if (q.isActive) {
          // Map Firestore fields to our SubjectId
          let mappedSubject: SubjectId = 'theory';
          const qSubject = (q.subject || '').trim();
          const qSubjectLower = qSubject.toLowerCase();
          if (qSubject === 'Trade Theory' || qSubjectLower === 'theory' || qSubjectLower === 'tt') {
            mappedSubject = 'theory';
          } else if (
            qSubject === 'Workshop Calc & Sci' || 
            qSubject === 'Engineering Drawing' || 
            qSubject === 'WCS & ED' || 
            qSubjectLower === 'wcs' || 
            qSubjectLower === 'ed' || 
            qSubjectLower === 'wcs_ed'
          ) {
            mappedSubject = 'wcs_ed';
          } else if (qSubject === 'Employability Skills' || qSubjectLower === 'es') {
            mappedSubject = 'es';
          }

          // Check match for trade, year, and subject
          const matchesTrade = q.trade === student.trade || q.trade === 'All';
          const matchesYear = q.trainingYear === student.year || q.trainingYear === 'All';
          
          const isTargetWcsEd = subjectId === 'wcs_ed' || subjectId === 'wcs' || subjectId === 'ed';
          const matchesSubject = isTargetWcsEd ? (mappedSubject === 'wcs_ed') : (mappedSubject === subjectId);

          if (matchesTrade && matchesYear && matchesSubject) {
            const correctOptionIndex = { A: 0, B: 1, C: 2, D: 3 }[q.correctAnswer as string] ?? 0;
            
            const optionA = q.optionA_Gujarati && q.optionA_English 
              ? `${q.optionA_Gujarati} (${q.optionA_English})` 
              : (q.optionA_Gujarati || q.optionA_English || '');
            const optionB = q.optionB_Gujarati && q.optionB_English 
              ? `${q.optionB_Gujarati} (${q.optionB_English})` 
              : (q.optionB_Gujarati || q.optionB_English || '');
            const optionC = q.optionC_Gujarati && q.optionC_English 
              ? `${q.optionC_Gujarati} (${q.optionC_English})` 
              : (q.optionC_Gujarati || q.optionC_English || '');
            const optionD = q.optionD_Gujarati && q.optionD_English 
              ? `${q.optionD_Gujarati} (${q.optionD_English})` 
              : (q.optionD_Gujarati || q.optionD_English || '');

            const questionText = q.questionGujarati && q.questionEnglish
              ? `${q.questionGujarati}\n(${q.questionEnglish})`
              : (q.questionGujarati || q.questionEnglish || '');

            list.push({
              id: q.questionId,
              subject: mappedSubject,
              trade: q.trade,
              year: q.trainingYear,
              questionText,
              options: [optionA, optionB, optionC, optionD],
              correctOptionIndex,
              explanation: q.explanation || "કોઈ સ્પષ્ટીકરણ ઉપલબ્ધ નથી.",
              hasFigure: !!q.hasFigure,
              figureUrl: q.figureUrl || '',
              figureFileName: q.figureFileName || q.figureUrl || '',
              imageUrl: q.imageUrl || '',
              imagePath: q.imagePath || ''
            });
          }
        }
      });
      return list;
    };

    const loadQuestions = async () => {
      setIsLoadingQuestions(true);
      
      let gotLocal = false;
      let localList: Question[] = [];

      // 1. Load from offline DB cache first
      try {
        const cachedQs = await getLocalQuestions();
        if (cachedQs && cachedQs.length > 0) {
          localList = mapDbQuestionsToQuizQuestions(cachedQs);
          if (localList.length > 0) {
            setAllAvailableQuestions(localList);
            gotLocal = true;
            setIsLoadingQuestions(false); // Stop loader so offline feels instant!
          }
        }
      } catch (localErr) {
        console.warn("Error reading local questions inside QuizContainer:", localErr);
      }

      // 2. Fetch from Firestore to get updates (completely silent if we already have local data!)
      try {
        const qRef = collection(db, 'questions');
        const snap = await runWithRetry(() => getDocs(qRef), 1, 1500); // 1 retry, 1.5s timeout for fast offline fallback
        
        const rawList: any[] = [];
        snap.forEach((docSnap) => {
          rawList.push(docSnap.data());
        });

        // Cache the raw list locally
        if (rawList.length > 0) {
          await saveLocalQuestions(rawList);
        }

        const onlineMappedList = mapDbQuestionsToQuizQuestions(rawList);
        if (onlineMappedList.length > 0) {
          setAllAvailableQuestions(onlineMappedList);
        } else if (!gotLocal) {
          // If no questions match but we got nothing from local, fallback to static
          const fallback = getQuestionsForQuiz(student.trade, student.year, subjectId);
          setAllAvailableQuestions(fallback);
        }
      } catch (firestoreErr) {
        console.warn("Firestore fetch failed in QuizContainer (possibly offline):", firestoreErr);
        if (!gotLocal) {
          // Fallback to static if we didn't have anything locally cached
          const fallback = getQuestionsForQuiz(student.trade, student.year, subjectId);
          setAllAvailableQuestions(fallback);
        }
      } finally {
        setIsLoadingQuestions(false);
      }
    };

    loadQuestions();
  }, [student.trade, student.year, subjectId]);

  // Set default selectedCount once available questions load
  useEffect(() => {
    if (allAvailableQuestions.length > 0) {
      const N = allAvailableQuestions.length;
      setSelectedCount(N < 10 ? N : 10);
    }
  }, [allAvailableQuestions]);

  const handleStartQuiz = () => {
    sound.playTick();
    const N = allAvailableQuestions.length;
    if (N === 0) return;
    
    // Shuffle list of questions
    const shuffled = [...allAvailableQuestions].sort(() => 0.5 - Math.random());
    const count = Math.min(selectedCount, N);
    
    // Set selected count questions
    setQuestions(shuffled.slice(0, count));
    setCurrentIndex(0);
    setSelectedOption(null);
    setIsLocked(false);
    setScore(0);
    setAttemptsLog([]);
    setQuizStarted(true);
  };

  // Start timer on question change
  useEffect(() => {
    if (!currentQuestion) return;

    setTimeLeft(30);
    setSelectedOption(null);
    setIsLocked(false);
    setShowCelebration(false);

    if (timerRef.current) clearInterval(timerRef.current);

    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          // Time's up!
          clearInterval(timerRef.current!);
          handleTimesUp();
          return 0;
        }
        // Play gentle warning ticks in last 5 seconds
        if (prev <= 6) {
          sound.playTick();
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [currentIndex, currentQuestion]);

  const handleTimesUp = () => {
    if (!currentQuestion) return;
    setIsLocked(true);
    sound.playWrong();
    // Log timed-out answer
    setAttemptsLog((prev) => [
      ...prev,
      {
        questionId: currentQuestion.id,
        selectedIndex: null,
        isCorrect: false,
      },
    ]);
  };

  const handleOptionSelect = (optionIndex: number) => {
    if (isLocked || !currentQuestion) return;

    // Pause timer
    if (timerRef.current) clearInterval(timerRef.current);
    setIsLocked(true);
    setSelectedOption(optionIndex);

    const isCorrect = optionIndex === currentQuestion.correctOptionIndex;

    if (isCorrect) {
      setScore((prev) => prev + 1);
      setShowCelebration(true);
      sound.playCorrect();
    } else {
      sound.playWrong();
    }

    // Log the answer
    setAttemptsLog((prev) => [
      ...prev,
      {
        questionId: currentQuestion.id,
        selectedIndex: optionIndex,
        isCorrect,
      },
    ]);
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      // Done with quiz
      onFinish(score, questions.length, attemptsLog, questions, selectedCount, attemptsLog.length);
    }
  };

  const handleMuteToggle = () => {
    const nextState = sound.toggleMute();
    setIsMuted(nextState);
  };

  const progressPercent = questions.length > 0 ? ((currentIndex + 1) / questions.length) * 100 : 0;

  // Calculate timer circle circumference properties
  const radius = 24;
  const strokeWidth = 4;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (timeLeft / 30) * circumference;

  if (isLoadingQuestions) {
    return (
      <div className="w-full max-w-lg mx-auto px-4 py-12 min-h-[90vh] flex flex-col justify-center items-center gap-4 text-center">
        <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="font-bold text-slate-700 text-xs">પ્રશ્નો લોડ થઈ રહ્યા છે... (Loading questions...)</p>
      </div>
    );
  }

  if (allAvailableQuestions.length === 0) {
    return (
      <div className="w-full max-w-lg mx-auto px-4 py-12 min-h-[90vh] flex flex-col justify-center items-center gap-4 text-center">
        <AlertCircle size={48} className="text-rose-500" />
        <p className="font-bold text-slate-700 text-xs">કોઈ પ્રશ્નો ઉપલબ્ધ નથી. (No questions available)</p>
        <button
          onClick={onCancel}
          className="mt-4 px-4 py-2 bg-slate-800 text-white font-semibold rounded-xl text-xs hover:bg-slate-900"
        >
          પાછા જાઓ (Go Back)
        </button>
      </div>
    );
  }

  if (!quizStarted) {
    const N = allAvailableQuestions.length;
    const standardOptions = [10, 20, 30, 50, 100].filter((opt) => opt < N);

    return (
      <div className="w-full max-w-lg mx-auto px-4 py-6 min-h-[90vh] flex flex-col justify-center">
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl border border-slate-100 shadow-xl p-6 relative"
        >
          {/* Header */}
          <div className="text-center mb-6">
            <span className="text-[10px] font-bold tracking-wider uppercase bg-slate-100 text-slate-500 px-2.5 py-1 rounded-md">
              {subject.gujaratiName} | {subject.name}
            </span>
            <h2 className="text-base font-bold text-slate-800 leading-tight mt-3">
              કેટલા પ્રશ્નોની ક્વિઝ આપવી છે?
            </h2>
            <p className="text-xs text-slate-500 mt-1 font-medium font-sans">
              How many questions do you want to attempt?
            </p>
          </div>

          {/* Options Grid */}
          <div className="grid grid-cols-2 gap-3 mb-6">
            {standardOptions.map((opt) => {
              const isSelected = selectedCount === opt;
              return (
                <button
                  key={opt}
                  onClick={() => setSelectedCount(opt)}
                  className={`p-3 rounded-xl border text-center transition-all flex flex-col items-center justify-center gap-1 cursor-pointer ${
                    isSelected
                      ? 'border-emerald-500 bg-emerald-50/50 text-emerald-800 font-bold shadow-md shadow-emerald-500/5'
                      : 'border-slate-100 bg-white hover:bg-slate-50 text-slate-600 hover:border-slate-200'
                  }`}
                >
                  <span className="text-sm font-extrabold">{opt}</span>
                  <span className="text-[10px] font-medium leading-none">પ્રશ્નો / Questions</span>
                </button>
              );
            })}

            {/* All Available Option */}
            <button
              onClick={() => setSelectedCount(N)}
              className={`col-span-2 p-3.5 rounded-xl border text-center transition-all flex flex-col items-center justify-center gap-1 cursor-pointer ${
                selectedCount === N
                  ? 'border-emerald-500 bg-emerald-50/50 text-emerald-800 font-bold shadow-md shadow-emerald-500/5'
                  : 'border-slate-100 bg-white hover:bg-slate-50 text-slate-600 hover:border-slate-200'
              }`}
            >
              <span className="text-sm font-extrabold flex items-center gap-1.5">
                બધા ઉપલબ્ધ પ્રશ્નો ({N})
              </span>
              <span className="text-[10px] font-medium leading-none text-slate-500">
                All Available Questions ({N})
              </span>
            </button>
          </div>

          {/* Action Buttons */}
          <div className="space-y-2.5">
            <button
              onClick={handleStartQuiz}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 px-4 rounded-xl flex items-center justify-center gap-2 transition-all shadow-md shadow-emerald-600/10 cursor-pointer text-xs"
            >
              <span>ક્વિઝ શરૂ કરો (Start Quiz)</span>
              <ArrowRight size={14} />
            </button>

            <button
              onClick={onCancel}
              className="w-full bg-slate-50 hover:bg-slate-100 text-slate-600 font-semibold py-2.5 px-4 rounded-xl flex items-center justify-center gap-1.5 transition-all text-xs cursor-pointer"
            >
              <span>પાછા જાઓ (Go Back)</span>
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-lg mx-auto px-4 py-4 min-h-[90vh] flex flex-col justify-between relative">
      
      {/* Header Info */}
      <div className="mb-4">
        <div className="flex justify-between items-center mb-2">
          <div>
            <span className="text-[10px] font-bold tracking-wider uppercase bg-slate-100 text-slate-500 px-2 py-0.5 rounded-md">
              {subject.name}
            </span>
            <h2 className="text-sm font-bold text-slate-800 leading-tight mt-0.5">
              {subject.gujaratiName}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {/* Sound Toggle */}
            <button
              onClick={handleMuteToggle}
              className={`p-1.5 rounded-lg border transition-all ${
                isMuted 
                  ? 'bg-red-50 border-red-100 text-red-400' 
                  : 'bg-slate-50 border-slate-100 text-slate-400'
              }`}
            >
              {isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
            </button>

            {/* Cancel Button */}
            <button
              onClick={() => {
                if (window.confirm('શું તમે ખરેખર ટેસ્ટમાંથી બહાર નીકળવા માંગો છો? તમારો ચાલુ સ્કોર સાચવવામાં આવશે નહીં.')) {
                  onCancel();
                }
              }}
              className="p-1.5 rounded-lg bg-slate-50 border border-slate-100 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-all"
              title="ટેસ્ટ બંધ કરો"
            >
              <X size={14} />
            </button>
          </div>
        </div>

        {/* Progress Bar & Counter */}
        <div className="flex items-center gap-3">
          <div className="flex-1 bg-slate-100 h-2 rounded-full overflow-hidden">
            <div 
              className="bg-emerald-500 h-full transition-all duration-300 rounded-full" 
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <span className="text-xs font-mono font-bold text-slate-400 shrink-0">
            {currentIndex + 1}/{questions.length}
          </span>
        </div>
      </div>

      {/* Main Card with Question and Options */}
      <motion.div
        key={currentIndex}
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -20 }}
        transition={{ duration: 0.3 }}
        className="bg-white rounded-2xl border border-slate-100 shadow-lg p-5 md:p-6 relative flex-1 flex flex-col justify-between"
      >
        <Confetti active={showCelebration} duration={2500} />

        <div>
          {/* Question text & Timer */}
          <div className="flex justify-between items-start gap-4 mb-4">
            <div className="flex gap-2">
              <div className="w-5 h-5 rounded-md bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                {currentIndex + 1}
              </div>
              <h3 className="font-bold text-slate-800 text-sm md:text-base leading-relaxed">
                {currentQuestion.questionText}
              </h3>
            </div>

            {/* Rounded Circular Timer SVG */}
            <div className="relative w-12 h-12 shrink-0">
              <svg className="w-full h-full transform -rotate-90">
                <circle
                  cx="24"
                  cy="24"
                  r={radius}
                  className="stroke-slate-100 fill-none"
                  strokeWidth={strokeWidth}
                />
                <circle
                  cx="24"
                  cy="24"
                  r={radius}
                  className={`fill-none transition-all duration-1000 ${
                    timeLeft <= 5 ? 'stroke-red-500' : timeLeft <= 10 ? 'stroke-amber-500' : 'stroke-emerald-500'
                  }`}
                  strokeWidth={strokeWidth}
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center font-mono">
                <span className={`text-xs font-bold ${timeLeft <= 5 ? 'text-red-500 font-black animate-pulse' : 'text-slate-600'}`}>
                  {timeLeft}
                </span>
                <span className="text-[7px] text-slate-400 uppercase -mt-0.5">sec</span>
              </div>
            </div>
          </div>

          {/* Optional Question Diagram or Figure */}
          {(currentQuestion.hasFigure || currentQuestion.diagramType) && (
            <QuizImage 
              type={currentQuestion.diagramType} 
              hasFigure={currentQuestion.hasFigure}
              figureUrl={currentQuestion.figureUrl}
              figureFileName={currentQuestion.figureFileName}
              imageUrl={currentQuestion.imageUrl}
              imagePath={currentQuestion.imagePath}
              questionText={currentQuestion.questionText}
            />
          )}

          {/* Option list */}
          <div className="space-y-3 mt-4">
            {currentQuestion.options.map((option, idx) => {
              const isSelected = selectedOption === idx;
              const isCorrectAnswer = idx === currentQuestion.correctOptionIndex;
              const isWrongAnswer = isSelected && !isCorrectAnswer;

              // Card styling depending on selected state
              let cardStyle = 'border-slate-100 bg-white hover:bg-slate-50 text-slate-700';
              let badgeElement = null;

              if (isLocked) {
                if (isCorrectAnswer) {
                  cardStyle = 'border-emerald-200 bg-emerald-50/70 text-emerald-800 font-semibold';
                  badgeElement = (
                    <span className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center">
                      <Check size={12} strokeWidth={3} />
                    </span>
                  );
                } else if (isWrongAnswer) {
                  cardStyle = 'border-red-200 bg-red-50/70 text-red-800';
                  badgeElement = (
                    <span className="w-5 h-5 rounded-full bg-red-500 text-white flex items-center justify-center">
                      <X size={12} strokeWidth={3} />
                    </span>
                  );
                } else {
                  cardStyle = 'border-slate-100 bg-slate-50/50 text-slate-400 opacity-60';
                }
              }

              return (
                <button
                  key={idx}
                  onClick={() => handleOptionSelect(idx)}
                  disabled={isLocked}
                  style={{ minHeight: '44px' }}
                  className={`w-full text-left px-4 py-2.5 rounded-xl border text-xs transition-all flex items-center justify-between gap-3 ${cardStyle}`}
                >
                  <div className="flex items-center gap-3">
                    <span className={`w-6 h-6 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${
                      isSelected 
                        ? 'bg-slate-800 text-white' 
                        : isLocked && isCorrectAnswer 
                        ? 'bg-emerald-500 text-white'
                        : 'bg-slate-100 text-slate-500'
                    }`}>
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span className="leading-snug">{option}</span>
                  </div>
                  {badgeElement}
                </button>
              );
            })}
          </div>
        </div>

        {/* Real-time explanation block on answer lock */}
        <AnimatePresence>
          {isLocked && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-5 border-t border-slate-100 pt-4"
            >
              {timeLeft === 0 && selectedOption === null ? (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-100 text-amber-800 text-[11px] flex gap-2 mb-3">
                  <Clock size={16} className="shrink-0 mt-0.5 text-amber-500" />
                  <p><strong>સમય પૂરો થઈ ગયો છે! (Time\'s up!)</strong> સાચો જવાબ નીચે મુજબ છે.</p>
                </div>
              ) : selectedOption === currentQuestion.correctOptionIndex ? (
                <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-800 text-[11px] font-semibold flex gap-2 mb-3">
                  <Check size={16} className="shrink-0 text-emerald-500 mt-0.5" />
                  <p>અભિનંદન! સાચો જવાબ છે! (Correct Answer!)</p>
                </div>
              ) : (
                <div className="p-2.5 rounded-xl bg-red-50 text-red-800 text-[11px] font-semibold flex gap-2 mb-3">
                  <X size={16} className="shrink-0 text-red-500 mt-0.5" />
                  <p>ખોટો જવાબ! સાચો જવાબ <strong>{String.fromCharCode(65 + currentQuestion.correctOptionIndex)}</strong> છે.</p>
                </div>
              )}

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs">
                <div className="flex items-center gap-1.5 text-slate-500 font-bold mb-1 uppercase tracking-wider text-[9px]">
                  <AlertCircle size={12} className="text-indigo-500" />
                  વિગતવાર સમજૂતી (Explanation)
                </div>
                <p className="text-slate-600 leading-relaxed text-[11px] font-sans">
                  {currentQuestion.explanation}
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Footer Navigation */}
      <div className="mt-4 flex justify-end">
        {isLocked && (
          <button
            onClick={handleNext}
            className="w-full sm:w-auto bg-slate-800 hover:bg-slate-900 text-white font-semibold py-2.5 px-6 rounded-xl flex items-center justify-center gap-2 transition-all shadow-md"
          >
            <span>{currentIndex < questions.length - 1 ? 'આગળનો પ્રશ્ન' : 'પરિણામ જુઓ'}</span>
            <ArrowRight size={16} />
          </button>
        )}
      </div>

    </div>
  );
};
