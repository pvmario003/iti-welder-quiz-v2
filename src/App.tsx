/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Student, SubjectId, QuizAttempt, Question } from './types';
import { StudentLogin } from './components/StudentLogin';
import { Dashboard } from './components/Dashboard';
import { QuizContainer } from './components/QuizContainer';
import { ResultScreen } from './components/ResultScreen';
import { AdminDashboard } from './components/AdminDashboard';
import { SUBJECTS } from './data/questions';
import { Award, Printer, ArrowLeft, Heart, LogOut, AlertTriangle, Shield } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { db, auth, logoutUser, subscribeToAuth, runWithRetry } from './lib/firebase';
import { collection, query, where, getDocs, doc, setDoc } from 'firebase/firestore';
import appLogo from './assets/images/app_logo.png';

type ActiveView = 'login' | 'dashboard' | 'quiz' | 'result' | 'certificate_only' | 'admin';

export default function App() {
  const [student, setStudent] = useState<Student | null>(() => {
    try {
      const saved = localStorage.getItem('iti_current_student');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [attempts, setAttempts] = useState<QuizAttempt[]>(() => {
    try {
      const savedStudentStr = localStorage.getItem('iti_current_student');
      if (savedStudentStr) {
        const savedStudent = JSON.parse(savedStudentStr) as Student;
        const savedAttempts = localStorage.getItem(`iti_local_attempts_${savedStudent.mobile}`);
        return savedAttempts ? JSON.parse(savedAttempts) : [];
      }
    } catch {}
    return [];
  });

  const [view, setView] = useState<ActiveView>(() => {
    try {
      const saved = localStorage.getItem('iti_current_student');
      return saved ? 'dashboard' : 'login';
    } catch {
      return 'login';
    }
  });

  const [selectedSubjectId, setSelectedSubjectId] = useState<SubjectId>('theory');
  
  // Current active quiz details
  const [currentScore, setCurrentScore] = useState(0);
  const [currentTotal, setCurrentTotal] = useState(0);
  const [currentAttemptsLog, setCurrentAttemptsLog] = useState<{ questionId: string; selectedIndex: number | null; isCorrect: boolean }[]>([]);
  const [currentActiveQuestions, setCurrentActiveQuestions] = useState<Question[]>([]);

  // Historical certificate view target
  const [viewingCertificateAttempt, setViewingCertificateAttempt] = useState<QuizAttempt | null>(null);

  // Logout custom confirmation modal state
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  // Splash screen state
  const [showSplash, setShowSplash] = useState(true);

  // Hide splash screen after a duration
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowSplash(false);
    }, 2500);
    return () => clearTimeout(timer);
  }, []);

  // Listen for Auth changes & handle persistent login session
  useEffect(() => {
    const unsubscribe = subscribeToAuth(async (firebaseUser) => {
      if (firebaseUser) {
        try {
          // Search student profile where uid matches authenticated user with retry
          const q = query(
            collection(db, 'students'),
            where('uid', '==', firebaseUser.uid)
          );
          const querySnapshot = await runWithRetry(() => getDocs(q));
          if (!querySnapshot.empty) {
            const studentDoc = querySnapshot.docs[0];
            const data = studentDoc.data() as Student;
            setStudent(data);
            localStorage.setItem('iti_current_student', JSON.stringify(data));
            
            // Fetch quiz attempts from Firestore for this student with retry
            const attemptsQuery = query(
              collection(db, 'quiz_attempts'),
              where('studentMobile', '==', data.mobile)
            );
            const attemptsSnapshot = await runWithRetry(() => getDocs(attemptsQuery));
            const fetchedAttempts: QuizAttempt[] = [];
            attemptsSnapshot.forEach((doc) => {
              fetchedAttempts.push(doc.data() as QuizAttempt);
            });
            
            // Sort attempts by ID newer first
            fetchedAttempts.sort((a, b) => {
              const idA = parseInt(a.id.replace('att_', '')) || 0;
              const idB = parseInt(b.id.replace('att_', '')) || 0;
              return idB - idA;
            });

            setAttempts(fetchedAttempts);
            localStorage.setItem(`iti_local_attempts_${data.mobile}`, JSON.stringify(fetchedAttempts));
            setView('dashboard');
          } else {
            // Check if we have a locally cached student matching this uid
            const savedStudentStr = localStorage.getItem('iti_current_student');
            if (savedStudentStr) {
              const savedStudent = JSON.parse(savedStudentStr) as Student;
              if (savedStudent.uid === firebaseUser.uid) {
                setStudent(savedStudent);
                const localAttemptsStr = localStorage.getItem(`iti_local_attempts_${savedStudent.mobile}`);
                if (localAttemptsStr) {
                  setAttempts(JSON.parse(localAttemptsStr));
                }
                setView('dashboard');
              }
            }
          }
        } catch (err) {
          console.error('Error fetching student profile on auth change:', err);
          // If Firestore fails (quota/network), keep the locally cached student
          const savedStudentStr = localStorage.getItem('iti_current_student');
          if (savedStudentStr) {
            const savedStudent = JSON.parse(savedStudentStr) as Student;
            setStudent(savedStudent);
            const localAttemptsStr = localStorage.getItem(`iti_local_attempts_${savedStudent.mobile}`);
            if (localAttemptsStr) {
              setAttempts(JSON.parse(localAttemptsStr));
            }
            setView('dashboard');
          }
        }
      } else {
        // If there's no active firebase user, but we have a locally logged in current student, keep them logged in!
        const savedStudentStr = localStorage.getItem('iti_current_student');
        if (savedStudentStr) {
          const savedStudent = JSON.parse(savedStudentStr) as Student;
          setStudent(savedStudent);
          const localAttemptsStr = localStorage.getItem(`iti_local_attempts_${savedStudent.mobile}`);
          if (localAttemptsStr) {
            setAttempts(JSON.parse(localAttemptsStr));
          }
          setView((prev) => (prev === 'admin' ? 'admin' : 'dashboard'));
        } else {
          setStudent(null);
          setAttempts([]);
          setView((prev) => (prev === 'admin' ? 'admin' : 'login'));
        }
      }
    });

    return () => unsubscribe();
  }, []);

  const handleLogin = async (newStudent: Student) => {
    setStudent(newStudent);
    localStorage.setItem('iti_current_student', JSON.stringify(newStudent));
    setView('dashboard');

    // Fetch quiz attempts from Firestore for this student with retry
    try {
      const q = query(
        collection(db, 'quiz_attempts'),
        where('studentMobile', '==', newStudent.mobile)
      );
      const querySnapshot = await runWithRetry(() => getDocs(q));
      const fetchedAttempts: QuizAttempt[] = [];
      querySnapshot.forEach((doc) => {
        fetchedAttempts.push(doc.data() as QuizAttempt);
      });
      
      fetchedAttempts.sort((a, b) => {
        const idA = parseInt(a.id.replace('att_', '')) || 0;
        const idB = parseInt(b.id.replace('att_', '')) || 0;
        return idB - idA;
      });

      setAttempts(fetchedAttempts);
      localStorage.setItem(`iti_local_attempts_${newStudent.mobile}`, JSON.stringify(fetchedAttempts));
    } catch (e) {
      console.error('Error fetching attempts on login:', e);
      // Fallback to local attempts if Firestore fails
      const localAttemptsStr = localStorage.getItem(`iti_local_attempts_${newStudent.mobile}`);
      if (localAttemptsStr) {
        setAttempts(JSON.parse(localAttemptsStr));
      }
    }
  };

  const handleLogout = () => {
    setShowLogoutConfirm(true);
  };

  const confirmLogout = async () => {
    try {
      await logoutUser();
    } catch (e) {
      console.error('Error logging out:', e);
    }
    setStudent(null);
    setAttempts([]);
    setCurrentScore(0);
    setCurrentTotal(0);
    setCurrentAttemptsLog([]);
    setViewingCertificateAttempt(null);
    setSelectedSubjectId('theory');
    setView('login');
    setShowLogoutConfirm(false);
    
    // Clear current student in localStorage
    localStorage.removeItem('iti_current_student');
  };

  const handleSelectSubject = (subjectId: SubjectId) => {
    setSelectedSubjectId(subjectId);
    setView('quiz');
  };

  const handleFinishQuiz = async (
    score: number,
    total: number,
    log: { questionId: string; selectedIndex: number | null; isCorrect: boolean }[],
    activeQuestions: Question[],
    selectedQuestionCount?: number,
    attemptedQuestionCount?: number
  ) => {
    if (!student) return;

    setCurrentScore(score);
    setCurrentTotal(total);
    setCurrentAttemptsLog(log);
    setCurrentActiveQuestions(activeQuestions);

    const percentage = Math.round((score / total) * 100);
    const passed = percentage >= 40; // 40% passing standard

    const attemptId = `att_${Date.now()}`;
    const newAttempt: QuizAttempt = {
      id: attemptId,
      studentName: student.name,
      studentMobile: student.mobile,
      studentUid: student.uid || auth.currentUser?.uid || '',
      rollNumber: student.rollNumber,
      itiName: student.itiName,
      trade: student.trade,
      year: student.year,
      subjectId: selectedSubjectId,
      score,
      totalQuestions: total,
      percentage,
      date: new Date().toLocaleDateString('gu-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      }) + " " + new Date().toLocaleTimeString('gu-IN', { hour: '2-digit', minute: '2-digit' }),
      passed,
      selectedQuestionCount: selectedQuestionCount ?? total,
      attemptedQuestionCount: attemptedQuestionCount ?? log.length,
    };

    try {
      // Save quiz results to Firestore with retry
      await runWithRetry(() => setDoc(doc(db, 'quiz_attempts', attemptId), newAttempt));
    } catch (e) {
      console.error('Error saving attempt to Firestore:', e);
    }

    setAttempts((prev) => {
      const updated = [newAttempt, ...prev];
      localStorage.setItem(`iti_local_attempts_${student.mobile}`, JSON.stringify(updated));
      return updated;
    });
    setView('result');
  };

  const handleViewHistoricalCertificate = (attempt: QuizAttempt) => {
    setViewingCertificateAttempt(attempt);
    setView('certificate_only');
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 selection:bg-emerald-100 flex flex-col justify-between">
      
      {/* Splash Screen */}
      <AnimatePresence>
        {showSplash && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            className="fixed inset-0 z-[9999] bg-white flex flex-col items-center justify-center p-6"
          >
            <motion.div
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.15, duration: 0.4, type: 'spring' }}
              className="flex flex-col items-center text-center"
            >
              {/* Logo container with shadow and ring */}
              <div className="w-32 h-32 md:w-40 md:h-40 rounded-3xl bg-white shadow-2xl border border-slate-100 p-4 mb-6 flex items-center justify-center relative overflow-hidden">
                <img
                  src={appLogo}
                  alt="ITI Gujarat Quiz Logo"
                  className="w-full h-full object-contain"
                  referrerPolicy="no-referrer"
                />
              </div>

              <h1 className="text-2xl md:text-3xl font-black text-slate-800 tracking-tight font-sans">
                ITI Gujarati Quiz
              </h1>
              <p className="text-xs text-emerald-600 font-bold uppercase tracking-wider mt-1 font-sans">
                સ્વ-અભ્યાસ પ્લેટફોર્મ (Self-Study Platform)
              </p>

              {/* Progress loader */}
              <div className="w-40 h-1 bg-slate-100 rounded-full mt-8 overflow-hidden relative">
                <motion.div
                  initial={{ left: '-100%' }}
                  animate={{ left: '100%' }}
                  transition={{ repeat: Infinity, duration: 1.5, ease: 'easeInOut' }}
                  className="absolute top-0 bottom-0 w-1/2 bg-emerald-500 rounded-full"
                />
              </div>

              <div className="mt-12 text-[10px] font-bold text-slate-400 font-mono flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>GUJARAT ONLINE TRAINING</span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Brand Navigation Bar */}
      <header className="bg-white border-b border-slate-100 py-3.5 px-4 shadow-sm sticky top-0 z-50 print:hidden">
        <div className="max-w-4xl mx-auto flex justify-between items-center">
          <div 
            onClick={() => {
              if (student && view !== 'quiz') {
                setView('dashboard');
              }
            }}
            className={`flex items-center gap-2 ${student && view !== 'quiz' ? 'cursor-pointer' : ''}`}
          >
            <div className="w-8 h-8 rounded-lg bg-white overflow-hidden shadow-md flex items-center justify-center border border-slate-100 shrink-0">
              <img
                src={appLogo}
                alt="Logo"
                className="w-7 h-7 object-contain"
                referrerPolicy="no-referrer"
              />
            </div>
            <div>
              <h1 className="text-sm font-black text-slate-800 tracking-tight font-sans">
                ITI GUJARAT
              </h1>
              <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider -mt-0.5">
                સ્વ-અભ્યાસ પ્લેટફોર્મ
              </p>
            </div>
          </div>

          <div className="text-[10px] font-bold text-slate-400 font-mono flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>GUJARAT ONLINE TRAINING</span>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-grow py-4">
        <AnimatePresence mode="wait">
          {view === 'login' && (
            <motion.div
              key="login"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.25 }}
            >
              <StudentLogin onLogin={handleLogin} initialProfile={student} />
              
              {/* Admin Portal Entry Button */}
              <div className="flex justify-center mt-4">
                <button
                  onClick={() => setView('admin')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-[11px] font-bold text-slate-500 hover:text-slate-800 transition-colors bg-white hover:bg-slate-50 rounded-full border border-slate-200/60 shadow-sm"
                >
                  <Shield size={13} className="text-slate-400" />
                  <span>પોર્ટલ સંચાલક ડેશબોર્ડ (Admin Results Portal)</span>
                </button>
              </div>
            </motion.div>
          )}

          {view === 'admin' && (
            <motion.div
              key="admin"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
            >
              <AdminDashboard onBack={() => setView(student ? 'dashboard' : 'login')} />
            </motion.div>
          )}

          {view === 'dashboard' && student && (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
            >
              <Dashboard
                student={student}
                attempts={attempts}
                onSelectSubject={handleSelectSubject}
                onLogout={handleLogout}
                onViewCertificate={handleViewHistoricalCertificate}
              />
            </motion.div>
          )}

          {view === 'quiz' && student && (
            <motion.div
              key="quiz"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
            >
              <QuizContainer
                student={student}
                subjectId={selectedSubjectId}
                onFinish={handleFinishQuiz}
                onCancel={() => setView('dashboard')}
              />
            </motion.div>
          )}

          {view === 'result' && student && (
            <motion.div
              key="result"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
            >
              <ResultScreen
                student={student}
                subjectId={selectedSubjectId}
                score={currentScore}
                totalQuestions={currentTotal}
                attemptsLog={currentAttemptsLog}
                activeQuestions={currentActiveQuestions}
                onRetry={() => setView('quiz')}
                onGoHome={() => setView('dashboard')}
              />
            </motion.div>
          )}

          {view === 'certificate_only' && viewingCertificateAttempt && (
            <motion.div
              key="certificate_only"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 15 }}
              className="w-full max-w-2xl mx-auto px-4 py-8"
            >
              {/* Historical Certificate View Block */}
              <div className="mb-4 flex items-center justify-between print:hidden">
                <button
                  onClick={() => {
                    setViewingCertificateAttempt(null);
                    setView('dashboard');
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-600 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition-all shadow-sm"
                >
                  <ArrowLeft size={14} />
                  <span>પાછા જાઓ (Back to Dashboard)</span>
                </button>

                <button
                  onClick={() => window.print()}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-all shadow-md shadow-emerald-600/10"
                >
                  <Printer size={14} />
                  <span>પ્રિન્ટ પ્રમાણપત્ર (Print PDF)</span>
                </button>
              </div>

              {/* Classical Certificate Design */}
              <div 
                className="bg-white border-8 border-double border-amber-800 rounded-xl p-8 relative overflow-hidden shadow-2xl print:shadow-none print:border-8 print:border-double"
                style={{ backgroundImage: 'radial-gradient(#fbfaf6 1px, transparent 1px)', backgroundColor: '#fffdf9', backgroundSize: '16px 16px' }}
              >
                <div className="absolute inset-2 border border-amber-600/30 pointer-events-none" />

                <div className="text-center space-y-2 mt-4">
                  <div className="flex justify-center mb-1">
                    <Award size={52} className="text-amber-600" />
                  </div>
                  <h1 className="text-xl md:text-2xl font-serif font-black tracking-widest text-amber-950">
                    ITI GUJARAT DIGITAL CERTIFICATE
                  </h1>
                  <p className="text-[10px] tracking-widest text-amber-800 uppercase font-bold">
                    ડીજીટલ કૌશલ્ય પ્રમાણપત્ર
                  </p>
                </div>

                <div className="text-center my-8 space-y-4">
                  <p className="font-serif italic text-xs text-slate-500">
                    આથી પ્રમાણિત કરવામાં આવે છે કે (This is to certify that)
                  </p>
                  
                  <h3 className="text-2xl font-bold font-sans text-slate-800 border-b border-dashed border-amber-800/40 max-w-sm mx-auto pb-1">
                    {viewingCertificateAttempt.studentName}
                  </h3>
                  
                  <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed font-sans">
                    તેમણે {(viewingCertificateAttempt.rollNumber || student?.rollNumber) ? `રોલ નંબર ${viewingCertificateAttempt.rollNumber || student?.rollNumber} અંતર્ગત, ` : ''}<strong className="text-slate-800">{viewingCertificateAttempt.itiName || student?.itiName || 'ITI'}</strong> સંસ્થા ખાતેથી, આઈ.ટી.આઈ. (ITI) ના ટ્રેડ <strong className="text-slate-800">{viewingCertificateAttempt.trade} ({viewingCertificateAttempt.year || student?.year || '1st Year'})</strong> ના વિષય <strong className="text-slate-800">
                      {SUBJECTS.find(s => s.id === (viewingCertificateAttempt.subjectId === 'wcs' || viewingCertificateAttempt.subjectId === 'ed' ? 'wcs_ed' : viewingCertificateAttempt.subjectId))?.gujaratiName || viewingCertificateAttempt.subjectId}
                    </strong> ની ઓનલાઇન સ્વ-મૂલ્યાંકન ક્વિઝ સફળતાપૂર્વક પૂર્ણ કરી છે.
                  </p>

                  <div className="flex items-center justify-center gap-2">
                    <span className="text-xs text-slate-500 font-serif italic">તેમનો પ્રાપ્તાંક સ્કોર</span>
                    <strong className="text-emerald-700 font-bold bg-emerald-50 border border-emerald-100 px-2.5 py-0.5 rounded-lg text-sm">{viewingCertificateAttempt.percentage}%</strong>
                    <span className="text-xs text-slate-500 font-serif italic">રહેલો છે.</span>
                  </div>
                </div>

                <div className="flex justify-between items-end mt-12 pt-4 border-t border-amber-800/10 text-[10px] text-slate-500 font-serif relative">
                  <div className="absolute left-1/2 -translate-x-1/2 -top-6 flex items-center justify-center">
                    <div className="w-16 h-16 rounded-full bg-gradient-to-br from-amber-400 via-amber-200 to-amber-500 border-4 border-amber-600 flex items-center justify-center shadow-lg relative">
                      <div className="absolute inset-1 border border-dashed border-amber-700 rounded-full" />
                      <span className="text-[8px] font-bold text-amber-950 font-sans tracking-tight text-center">PASS<br/>VERIFIED</span>
                    </div>
                  </div>

                  <div>
                    <p className="font-mono">{viewingCertificateAttempt.date}</p>
                    <p className="border-t border-slate-200 pt-1 mt-0.5">નિર્ધારિત તારીખ (Date)</p>
                  </div>

                  <div className="text-right">
                    <p className="italic font-bold text-amber-900 text-xs">ITI Quiz Engine</p>
                    <p className="border-t border-slate-200 pt-1 mt-0.5">અધિકૃત હસ્તાક્ષર (Signature)</p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Elegant minimalist footer */}
      <footer className="py-4 text-center text-[10px] text-slate-400 border-t border-slate-100 bg-white print:hidden">
        <div className="max-w-4xl mx-auto px-4 flex flex-col sm:flex-row justify-between items-center gap-2">
          <div className="flex flex-col sm:items-start items-center">
            <p>© 2026 ITI Gujarati Quiz System. All Rights Reserved.</p>
            <p className="text-[9px] text-slate-400 font-semibold mt-0.5">App Developer: Gaurav Dodiya (ITI PORBANDAR)</p>
          </div>
          <p className="flex items-center gap-1">
            Made with <Heart size={10} className="text-red-500 fill-red-500" /> for ITI Students
          </p>
        </div>
      </footer>

      {/* Custom Logout Confirmation Dialog */}
      <AnimatePresence>
        {showLogoutConfirm && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 overflow-y-auto print:hidden">
            {/* Backdrop with elegant blur */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowLogoutConfirm(false)}
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
            />

            {/* Modal Card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: 'spring', duration: 0.4 }}
              className="relative bg-white w-full max-w-sm rounded-2xl p-6 shadow-2xl border border-slate-100 text-center z-10"
            >
              <div className="w-12 h-12 rounded-full bg-red-50 text-red-500 flex items-center justify-center mx-auto mb-4 border border-red-100">
                <AlertTriangle size={20} className="animate-pulse" />
              </div>

              <h3 className="text-sm font-bold text-slate-800 leading-snug mb-1">
                શું તમે ખરેખર લોગઆઉટ કરવા માંગો છો?
              </h3>
              <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider mb-6">
                Are you sure you want to logout?
              </p>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setShowLogoutConfirm(false)}
                  className="w-full py-2 px-4 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 bg-white hover:bg-slate-50 transition-all active:scale-95"
                >
                  રદ કરો (Cancel)
                </button>
                <button
                  type="button"
                  onClick={confirmLogout}
                  className="w-full py-2 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-xs font-semibold text-white transition-all shadow-md shadow-red-600/10 active:scale-95 flex items-center justify-center gap-1.5"
                >
                  <LogOut size={13} />
                  <span>હા, લોગઆઉટ કરો (Yes)</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
