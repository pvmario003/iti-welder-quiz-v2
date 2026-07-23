/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { QuizAttempt } from '../types';
import { db, runWithRetry } from '../lib/firebase';
import { collection, getDocs, query, orderBy, deleteDoc, doc } from 'firebase/firestore';
import { QuestionManager } from './QuestionManager';
import { 
  Shield, 
  ArrowLeft, 
  Search, 
  RefreshCw, 
  Trash2, 
  Award, 
  Calendar, 
  Phone, 
  BookOpen, 
  School, 
  Clock,
  Download,
  AlertTriangle,
  GraduationCap
} from 'lucide-react';
import { motion } from 'motion/react';

interface AdminDashboardProps {
  onBack: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onBack }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [passcode, setPasscode] = useState('');
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'attempts' | 'questions'>('attempts');

  // Default secure admin passcode
  const ADMIN_PASSCODE = 'ITI_GUJARAT_ADMIN';

  const handleAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (passcode === ADMIN_PASSCODE) {
      setIsAuthenticated(true);
      fetchAttempts();
    } else {
      setError('ખોટો સંચાલક પાસકોડ! (Incorrect Admin Passcode!)');
    }
  };

  const fetchAttempts = async () => {
    setIsLoading(true);
    setError('');
    try {
      const q = query(collection(db, 'quiz_attempts'));
      const querySnapshot = await runWithRetry(() => getDocs(q));
      const list: QuizAttempt[] = [];
      querySnapshot.forEach((d) => {
        list.push(d.data() as QuizAttempt);
      });
      
      // Sort attempts by timestamp in ID (newer first)
      list.sort((a, b) => {
        const idA = parseInt(a.id.replace('att_', '')) || 0;
        const idB = parseInt(b.id.replace('att_', '')) || 0;
        return idB - idA;
      });

      setAttempts(list);
    } catch (err: any) {
      console.error(err);
      setError('પરિણામો લોડ કરવામાં નિષ્ફળતા. (Failed to load results from Firestore: ' + err.message + ')');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteAttempt = async (id: string) => {
    if (!window.confirm('શું તમે ખરેખર આ પરિણામ ડિલીટ કરવા માંગો છો? (Are you sure you want to delete this result?)')) {
      return;
    }
    try {
      await runWithRetry(() => deleteDoc(doc(db, 'quiz_attempts', id)));
      setAttempts(prev => prev.filter(att => att.id !== id));
    } catch (err: any) {
      alert('ભૂલ આવી: ' + err.message);
    }
  };

  const filteredAttempts = attempts.filter((att) => {
    const term = searchQuery.toLowerCase();
    return (
      att.studentName.toLowerCase().includes(term) ||
      att.studentMobile.includes(term) ||
      att.itiName.toLowerCase().includes(term) ||
      att.trade.toLowerCase().includes(term) ||
      att.subjectId.toLowerCase().includes(term) ||
      (att.rollNumber && att.rollNumber.toLowerCase().includes(term))
    );
  });

  const exportToCSV = () => {
    if (filteredAttempts.length === 0) return;
    
    const headers = ['ID', 'Student Name', 'Mobile', 'Roll Number', 'ITI Name', 'Trade', 'Year', 'Subject', 'Score', 'Total Questions', 'Percentage', 'Passed', 'Date'];
    const rows = filteredAttempts.map(att => [
      att.id,
      att.studentName,
      att.studentMobile,
      att.rollNumber || 'N/A',
      att.itiName,
      att.trade,
      att.year,
      att.subjectId,
      att.score,
      att.totalQuestions,
      `${att.percentage}%`,
      att.passed ? 'PASS' : 'FAIL',
      att.date
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(e => e.map(val => `"${val}"`).join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `ITI_Gujarat_Quiz_Results_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="w-full max-w-5xl mx-auto px-4 py-6 font-sans text-sm">
      {/* 1. AUTH SCREEN */}
      {!isAuthenticated ? (
        <div className="max-w-md mx-auto mt-12">
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl border border-slate-100 shadow-xl p-6 md:p-8 relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 -mr-6 -mt-6 w-24 h-24 bg-rose-50 rounded-full blur-xl pointer-events-none" />
            
            <button
              onClick={onBack}
              className="absolute left-4 top-4 text-slate-500 hover:text-slate-800 flex items-center gap-1 text-xs"
            >
              <ArrowLeft size={14} />
              <span>પાછા જાઓ (Back)</span>
            </button>

            <div className="text-center mt-6 mb-6">
              <div className="inline-flex items-center justify-center p-3 bg-slate-100 text-slate-700 rounded-2xl mb-3 shadow-inner">
                <Shield className="w-8 h-8" />
              </div>
              <h2 className="text-xl font-bold text-slate-800">
                પોર્ટલ સંચાલક લોગિન
              </h2>
              <p className="text-slate-500 text-xs mt-1">
                ITI Gujarat Portal Admin Authentication
              </p>
              <div className="h-1 w-12 bg-slate-400 mx-auto mt-3 rounded-full" />
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-100 rounded-xl text-red-600 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="space-y-4">
              <div>
                <label className="block text-slate-600 font-semibold mb-1 text-xs">
                  પાસકોડ દાખલ કરો (Admin Passcode) <span className="text-red-500">*</span>
                </label>
                <input
                  type="password"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="મેળવવા માટે: ITI_GUJARAT_ADMIN"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-500/20 text-center font-mono font-bold tracking-widest text-slate-800"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-slate-800 hover:bg-slate-900 text-white font-semibold py-2.5 rounded-xl shadow-md transition-all active:scale-95 text-xs"
              >
                ડેશબોર્ડ અનલોક કરો (Unlock Dashboard)
              </button>
            </form>
          </motion.div>
        </div>
      ) : (
        /* 2. ADMIN DASHBOARD CONTENT */
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="space-y-6"
        >
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
            <div className="flex items-center gap-3">
              <button
                onClick={onBack}
                className="p-2 hover:bg-slate-50 rounded-xl text-slate-500 hover:text-slate-800 transition-colors"
              >
                <ArrowLeft size={18} />
              </button>
              <div>
                <div className="flex items-center gap-2">
                  <Shield className="w-5 h-5 text-emerald-600" />
                  <h1 className="text-xl font-bold text-slate-800">
                    પોર્ટલ સંચાલક ડેશબોર્ડ (Admin Dashboard)
                  </h1>
                </div>
                <p className="text-slate-500 text-xs">
                  વિદ્યાર્થી ક્વિઝ પરિણામોનું રીઅલ-ટાઇમ મોનિટરિંગ (Real-time student quiz result tracker)
                </p>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={fetchAttempts}
                disabled={isLoading}
                className="px-3 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-slate-600 flex items-center gap-1 text-xs font-semibold disabled:opacity-50"
              >
                <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
                <span>તાજું કરો (Refresh)</span>
              </button>
              
              <button
                onClick={exportToCSV}
                disabled={filteredAttempts.length === 0}
                className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl flex items-center gap-1 text-xs font-semibold shadow-sm shadow-emerald-600/10 disabled:opacity-50"
              >
                <Download size={14} />
                <span>CSV એક્સપોર્ટ</span>
              </button>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex border-b border-slate-100 gap-2 mb-4 bg-white p-2 rounded-xl">
            <button
              onClick={() => setActiveTab('attempts')}
              className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${
                activeTab === 'attempts'
                  ? 'bg-slate-800 text-white shadow'
                  : 'text-slate-500 hover:bg-slate-50'
              }`}
            >
              વિદ્યાર્થી ગુણ પત્રક (Results Tracker)
            </button>
            <button
              onClick={() => setActiveTab('questions')}
              className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${
                activeTab === 'questions'
                  ? 'bg-slate-800 text-white shadow'
                  : 'text-slate-500 hover:bg-slate-50'
              }`}
            >
              પ્રશ્ન બેંક સંચાલન (Question Bank)
            </button>
          </div>

          {activeTab === 'questions' ? (
            <QuestionManager />
          ) : (
            <>
            {/* Statistics boxes */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm text-center">
              <span className="text-slate-400 text-xs font-semibold">કુલ પ્રયાસો (Total Quizzes)</span>
              <p className="text-2xl font-bold text-slate-800 mt-1">{attempts.length}</p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm text-center">
              <span className="text-slate-400 text-xs font-semibold">પાસ થયેલ (Passed)</span>
              <p className="text-2xl font-bold text-emerald-600 mt-1">
                {attempts.filter(a => a.passed).length}
              </p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm text-center">
              <span className="text-slate-400 text-xs font-semibold">નાપાસ થયેલ (Failed)</span>
              <p className="text-2xl font-bold text-rose-500 mt-1">
                {attempts.filter(a => !a.passed).length}
              </p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm text-center">
              <span className="text-slate-400 text-xs font-semibold">પાસ થવાની સરેરાશ</span>
              <p className="text-2xl font-bold text-sky-600 mt-1">
                {attempts.length > 0 
                  ? `${Math.round((attempts.filter(a => a.passed).length / attempts.length) * 100)}%`
                  : '0%'
                }
              </p>
            </div>
          </div>

          {/* Search bar */}
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="વિદ્યાર્થીનું નામ, મોબાઇલ, ITI, ટ્રેડ અથવા વિષય દ્વારા શોધો..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-500/10 text-slate-800 text-xs"
            />
          </div>

          {/* Error display */}
          {error && (
            <div className="p-3 bg-red-50 border border-red-100 rounded-xl text-red-600 text-xs">
              {error}
            </div>
          )}

          {/* Results list table */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            {isLoading ? (
              <div className="p-12 text-center text-slate-500 flex flex-col items-center justify-center gap-3">
                <RefreshCw className="animate-spin w-8 h-8 text-emerald-600" />
                <p className="text-xs font-semibold">ડેટા લોડ થઈ રહ્યો છે, કૃપા કરીને થોડીવાર રાહ જુઓ...</p>
              </div>
            ) : filteredAttempts.length === 0 ? (
              <div className="p-12 text-center text-slate-400">
                કોઈ પરિણામ મળ્યા નથી (No results found)
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[900px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100 text-slate-600 text-xs font-bold font-sans">
                      <th className="p-4">વિદ્યાર્થીની વિગત (Student Details)</th>
                      <th className="p-4">ITI & ટ્રેડ (ITI Details)</th>
                      <th className="p-4">વિષય (Subject)</th>
                      <th className="p-4 text-center">પરિણામ (Score)</th>
                      <th className="p-4 text-center">સ્થિતિ (Status)</th>
                      <th className="p-4">તારીખ/સમય (Date)</th>
                      <th className="p-4 text-center">ક્રિયા (Action)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-sans text-xs text-slate-700">
                    {filteredAttempts.map((att, idx) => (
                      <tr key={`${att.id}-${idx}`} className="hover:bg-slate-50/50 transition-colors">
                        {/* Student Detail */}
                        <td className="p-4">
                          <div className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
                            <GraduationCap className="w-4 h-4 text-emerald-600" />
                            {att.studentName}
                          </div>
                          <div className="text-slate-500 text-[11px] mt-1 flex items-center gap-1">
                            <Phone size={12} className="text-slate-400" />
                            <span>{att.studentMobile}</span>
                            {att.rollNumber && (
                              <span className="ml-2 px-1.5 py-0.5 bg-slate-100 rounded text-slate-600 font-mono text-[10px]">
                                {att.rollNumber}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* ITI detail */}
                        <td className="p-4">
                          <div className="font-semibold flex items-center gap-1">
                            <School size={12} className="text-slate-400" />
                            {att.itiName}
                          </div>
                          <div className="text-slate-500 text-[11px] mt-1 flex items-center gap-1">
                            <BookOpen size={12} className="text-slate-400" />
                            <span>{att.trade} ({att.year})</span>
                          </div>
                        </td>

                        {/* Subject */}
                        <td className="p-4 font-semibold text-slate-600 uppercase">
                          {att.subjectId === 'theory' && 'Trade Theory'}
                          {(att.subjectId === 'wcs' || att.subjectId === 'ed' || att.subjectId === 'wcs_ed') && 'WCS & ED'}
                          {att.subjectId === 'es' && 'Employability Skills'}
                        </td>

                        {/* Score */}
                        <td className="p-4 text-center">
                          <div className="font-bold text-slate-800 text-sm">
                            {att.score} / {att.totalQuestions}
                          </div>
                          <div className="text-slate-500 text-[10px] mt-0.5 font-mono">
                            {att.percentage}%
                          </div>
                        </td>

                        {/* Status */}
                        <td className="p-4 text-center">
                          <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            att.passed 
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                              : 'bg-red-50 text-red-600 border border-red-200'
                          }`}>
                            {att.passed ? 'PASS' : 'FAIL'}
                          </span>
                        </td>

                        {/* Date */}
                        <td className="p-4 text-slate-500">
                          <div className="flex items-center gap-1 text-[11px]">
                            <Calendar size={12} />
                            <span>{att.date}</span>
                          </div>
                        </td>

                        {/* Action */}
                        <td className="p-4 text-center">
                          <button
                            onClick={() => handleDeleteAttempt(att.id)}
                            className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors inline-flex"
                            title="ડિલીટ કરો"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          </>
          )}
        </motion.div>
      )}
    </div>
  );
};
