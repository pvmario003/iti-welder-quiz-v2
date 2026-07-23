/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Student } from '../types';
import { 
  Award, 
  GraduationCap, 
  User, 
  BookOpen, 
  AlertCircle, 
  School, 
  Phone, 
  Lock, 
  Eye, 
  EyeOff, 
  ArrowLeft, 
  CheckCircle2, 
  ShieldAlert 
} from 'lucide-react';
import { motion } from 'motion/react';
import { hashPassword } from '../utils/crypto';
import { db, auth, signInAnonymously, runWithRetry } from '../lib/firebase';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import appLogo from '../assets/images/app_logo.png';

interface StudentLoginProps {
  onLogin: (student: Student) => void;
  initialProfile?: Student | null;
}

const TRADES = [
  { id: 'Electrician', guj: 'ઇલેક્ટ્રિશિયન (Electrician)' },
  { id: 'Fitter', guj: 'ફિટર (Fitter)' },
  { id: 'Welder', guj: 'વેલ્ડર (Welder)' },
];

export const StudentLogin: React.FC<StudentLoginProps> = ({ onLogin, initialProfile }) => {
  const [mode, setMode] = useState<'login' | 'register' | 'forgot_password'>('login');

  // Login & Registration fields
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [itiName, setItiName] = useState('');
  const [trade, setTrade] = useState('Electrician');
  const [year, setYear] = useState('1st Year');
  const [rollNumber, setRollNumber] = useState('');

  // Forgot password flow states
  const [forgotStep, setForgotStep] = useState<1 | 2 | 3>(1);
  const [forgotMobile, setForgotMobile] = useState('');
  const [forgotVerifyName, setForgotVerifyName] = useState('');
  const [forgotVerifyItiName, setForgotVerifyItiName] = useState('');
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState('');
  const [forgotTargetUser, setForgotTargetUser] = useState<any | null>(null);

  // UI state
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleTradeChange = (val: string) => {
    setTrade(val);
    if (val === 'Welder') {
      setYear('1st Year');
    }
  };

  const validateMobile = (num: string) => {
    const mobileRegex = /^[0-9]{10}$/;
    return mobileRegex.test(num.trim());
  };

  // 1. handle Login
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!mobile.trim() || !password.trim()) {
      setError('કૃપા કરીને મોબાઇલ નંબર અને પાસવર્ડ દાખલ કરો. (Please enter mobile number and password)');
      return;
    }

    if (!validateMobile(mobile)) {
      setError('મોબાઇલ નંબર ૧૦ અંકનો હોવો જોઈએ. (Mobile number must be a 10-digit number)');
      return;
    }

    setIsLoading(true);
    let userData: any = null;
    let currentUid = 'local-uid-' + Date.now();

    try {
      // Try to authenticate anonymously first
      try {
        const userCredential = await signInAnonymously(auth);
        currentUid = userCredential.user.uid;
      } catch (authErr) {
        console.warn('Anonymous auth failed, continuing offline/local:', authErr);
      }

      const studentDocRef = doc(db, 'students', mobile.trim());
      let studentDocSnap = null;
      try {
        studentDocSnap = await runWithRetry(() => getDoc(studentDocRef));
      } catch (dbErr) {
        console.warn('Firestore getDoc failed, falling back to local storage:', dbErr);
      }

      if (studentDocSnap && studentDocSnap.exists()) {
        userData = studentDocSnap.data();
        
        // Sync to local storage
        const localStudents = JSON.parse(localStorage.getItem('iti_local_students') || '{}');
        localStudents[mobile.trim()] = {
          ...userData,
          mobile: mobile.trim()
        };
        localStorage.setItem('iti_local_students', JSON.stringify(localStudents));
      } else {
        // Look up in local storage fallback
        const localStudents = JSON.parse(localStorage.getItem('iti_local_students') || '{}');
        userData = localStudents[mobile.trim()];
      }

      if (!userData) {
        setError('આ મોબાઇલ નંબર રજીસ્ટર નથી. (This mobile number is not registered)');
        setIsLoading(false);
        return;
      }

      // Compute and verify hash
      const computedHash = await hashPassword(password);
      if (computedHash !== userData.passwordHash) {
        setError('ખોટો પાસવર્ડ. કૃપા કરીને ફરીથી પ્રયત્ન કરો. (Incorrect password. Please try again)');
        setIsLoading(false);
        return;
      }

      // Always update student's document with the current active anonymous UID with auto-retry
      if (currentUid && !currentUid.startsWith('local-uid-')) {
        try {
          await runWithRetry(() => setDoc(studentDocRef, { uid: currentUid }, { merge: true }));
        } catch (setErr) {
          console.warn('Failed to update student UID in Firestore:', setErr);
        }
      }

      // Successful login
      setSuccessMsg('લોગિન સફળ રહ્યું! (Login successful!)');
      setTimeout(() => {
        onLogin({
          uid: currentUid,
          name: userData.name,
          itiName: userData.itiName,
          trade: userData.trade,
          year: userData.year,
          rollNumber: userData.rollNumber || '',
          mobile: userData.mobile,
        });
        setIsLoading(false);
      }, 800);

    } catch (err: any) {
      console.error(err);
      setError('લોગિન કરવામાં કંઈક ભૂલ થઈ. (Something went wrong. Please try again: ' + err.message + ')');
      setIsLoading(false);
    }
  };

  // 2. handle Registration
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!name.trim()) {
      setError('કૃપા કરીને પૂરું નામ દાખલ કરો. (Please enter your full name)');
      return;
    }
    if (!itiName.trim()) {
      setError('કૃપા કરીને ITI નું નામ દાખલ કરો. (Please enter your ITI Name)');
      return;
    }
    if (!mobile.trim()) {
      setError('કૃપા કરીને તમારો મોબાઇલ નંબર દાખલ કરો. (Please enter your mobile number)');
      return;
    }
    if (!validateMobile(mobile)) {
      setError('મોબાઇલ નંબર ૧૦ અંકનો હોવો જોઈએ. (Mobile number must be exactly 10 digits)');
      return;
    }
    if (!password) {
      setError('કૃપા કરીને પાસવર્ડ સેટ કરો. (Please enter a password)');
      return;
    }
    if (password.length < 4) {
      setError('પાસવર્ડ ઓછામાં ઓછો ૪ અક્ષરનો હોવો જોઈએ. (Password must be at least 4 characters)');
      return;
    }
    if (password !== confirmPassword) {
      setError('પાસવર્ડ અને કન્ફર્મ પાસવર્ડ સરખા હોવા જોઈએ. (Passwords do not match)');
      return;
    }

    setIsLoading(true);
    let uid = 'local-uid-' + Date.now();
    try {
      // Authenticate anonymously first
      try {
        const userCredential = await signInAnonymously(auth);
        uid = userCredential.user.uid;
      } catch (authErr) {
        console.warn('Anonymous auth failed during registration, continuing offline/local:', authErr);
      }

      const mobileTrimmed = mobile.trim();
      let existsInFirestore = false;

      // Check if student already registered in Firestore
      const studentDocRef = doc(db, 'students', mobileTrimmed);
      try {
        const studentDocSnap = await runWithRetry(() => getDoc(studentDocRef));
        if (studentDocSnap.exists()) {
          existsInFirestore = true;
        }
      } catch (dbErr) {
        console.warn('Firestore read failed during registration check, checking local:', dbErr);
      }

      // Check local storage
      const localStudents = JSON.parse(localStorage.getItem('iti_local_students') || '{}');
      const existsLocally = !!localStudents[mobileTrimmed];

      if (existsInFirestore || existsLocally) {
        setError('આ મોબાઇલ નંબર પહેલેથી જ રજીસ્ટર થયેલ છે. (This mobile number is already registered)');
        setIsLoading(false);
        return;
      }

      // Hash password
      const passwordHash = await hashPassword(password);

      const newUser = {
        uid,
        name: name.trim(),
        itiName: itiName.trim(),
        mobile: mobileTrimmed,
        trade,
        year,
        rollNumber: rollNumber.trim().toUpperCase(),
        passwordHash,
        createdAt: new Date().toISOString(),
      };

      // Save user to local storage first (reliable backup)
      localStudents[mobileTrimmed] = newUser;
      localStorage.setItem('iti_local_students', JSON.stringify(localStudents));

      // Save user to Firestore with auto-retry
      try {
        await runWithRetry(() => setDoc(studentDocRef, newUser));
      } catch (saveErr) {
        console.warn('Saving student to Firestore failed, registered locally only:', saveErr);
      }

      setSuccessMsg('રજીસ્ટ્રેશન સફળ રહ્યું! હવે લોગિન કરો. (Registration successful! You can now log in.)');
      setTimeout(() => {
        setMode('login');
        setMobile(newUser.mobile);
        setPassword('');
        setConfirmPassword('');
        setIsLoading(false);
      }, 1500);

    } catch (err: any) {
      console.error(err);
      setError('રજીસ્ટ્રેશનમાં કંઈક ભૂલ થઈ. (Failed to register. Please try again: ' + err.message + ')');
      setIsLoading(false);
    }
  };

  // 3. handle Forgot Password Steps
  const handleForgotStep1 = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!forgotMobile.trim()) {
      setError('કૃપા કરીને રજીસ્ટર્ડ મોબાઇલ નંબર દાખલ કરો. (Please enter your registered mobile number)');
      return;
    }
    if (!validateMobile(forgotMobile)) {
      setError('મોબાઇલ નંબર ૧૦ અંકનો હોવો જોઈએ. (Mobile number must be a 10-digit number)');
      return;
    }

    setIsLoading(true);
    try {
      try {
        await signInAnonymously(auth);
      } catch (authErr) {
        console.warn('Anonymous auth failed during forgot password, proceeding offline:', authErr);
      }

      let userData: any = null;
      const studentDocRef = doc(db, 'students', forgotMobile.trim());
      try {
        const studentDocSnap = await runWithRetry(() => getDoc(studentDocRef));
        if (studentDocSnap.exists()) {
          userData = studentDocSnap.data();
        }
      } catch (dbErr) {
        console.warn('Firestore lookup failed during forgot password, checking local:', dbErr);
      }

      if (!userData) {
        const localStudents = JSON.parse(localStorage.getItem('iti_local_students') || '{}');
        userData = localStudents[forgotMobile.trim()];
      }

      if (!userData) {
        setError('આ મોબાઇલ નંબર રજીસ્ટર નથી. (This mobile number is not registered)');
        setIsLoading(false);
        return;
      }

      setForgotTargetUser(userData);
      setForgotStep(2);
      setIsLoading(false);
    } catch (err: any) {
      console.error(err);
      setError('ખાતું શોધવામાં કંઈક ભૂલ થઈ. (Something went wrong. Please try again)');
      setIsLoading(false);
    }
  };

  const handleForgotStep2 = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!forgotVerifyName.trim() || !forgotVerifyItiName.trim()) {
      setError('કૃપા કરીને બધી વિગતો ભરો. (Please fill all identity verification fields)');
      return;
    }

    // Check match case-insensitively/trimmed
    const isNameMatch = forgotTargetUser.name.toLowerCase().trim() === forgotVerifyName.toLowerCase().trim();
    const isItiMatch = forgotTargetUser.itiName.toLowerCase().trim() === forgotVerifyItiName.toLowerCase().trim();

    if (!isNameMatch || !isItiMatch) {
      setError('વેરિફિકેશન નિષ્ફળ! વિગતો મેળ ખાતી નથી. (Verification failed! Full Name or ITI Name is incorrect.)');
      return;
    }

    setForgotStep(3);
  };

  const handleForgotStep3 = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!forgotNewPassword) {
      setError('કૃપા કરીને નવો પાસવર્ડ સેટ કરો. (Please enter a new password)');
      return;
    }
    if (forgotNewPassword.length < 4) {
      setError('નવો પાસવર્ડ ઓછામાં ઓછો ૪ અક્ષરનો હોવો જોઈએ. (New password must be at least 4 characters)');
      return;
    }
    if (forgotNewPassword !== forgotConfirmPassword) {
      setError('પાસવર્ડ અને કન્ફર્મ પાસવર્ડ સરખા હોવા જોઈએ. (Passwords do not match)');
      return;
    }

    setIsLoading(true);
    try {
      try {
        await signInAnonymously(auth);
      } catch (authErr) {
        console.warn('Anonymous auth failed during password reset, proceeding offline:', authErr);
      }

      const newHash = await hashPassword(forgotNewPassword);
      
      // Update local storage first
      const localStudents = JSON.parse(localStorage.getItem('iti_local_students') || '{}');
      if (localStudents[forgotTargetUser.mobile]) {
        localStudents[forgotTargetUser.mobile].passwordHash = newHash;
        localStorage.setItem('iti_local_students', JSON.stringify(localStudents));
      }

      // Try updating Firestore
      try {
        const studentDocRef = doc(db, 'students', forgotTargetUser.mobile);
        await runWithRetry(() => setDoc(studentDocRef, {
          passwordHash: newHash
        }, { merge: true }));
      } catch (saveErr) {
        console.warn('Failed to update password in Firestore, updated locally only:', saveErr);
      }

      setSuccessMsg('પાસવર્ડ સફળતાપૂર્વક બદલાઈ ગયો છે! (Password updated successfully!)');
      setTimeout(() => {
        setMode('login');
        setMobile(forgotTargetUser.mobile);
        setPassword('');
        setForgotStep(1);
        setForgotMobile('');
        setForgotVerifyName('');
        setForgotVerifyItiName('');
        setForgotNewPassword('');
        setForgotConfirmPassword('');
        setForgotTargetUser(null);
        setIsLoading(false);
      }, 1500);

    } catch (err: any) {
      console.error(err);
      setError('પાસવર્ડ અપડેટ કરવામાં કંઈક ભૂલ થઈ. (Failed to update password. Please try again)');
      setIsLoading(false);
    }
  };

  const resetForms = () => {
    setError('');
    setSuccessMsg('');
    setPassword('');
    setConfirmPassword('');
    setForgotStep(1);
    setForgotMobile('');
    setForgotVerifyName('');
    setForgotVerifyItiName('');
    setForgotNewPassword('');
    setForgotConfirmPassword('');
    setForgotTargetUser(null);
  };

  return (
    <div className="w-full max-w-md mx-auto px-4 py-6 flex flex-col justify-center min-h-[85vh]">
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="bg-white rounded-2xl border border-slate-100 shadow-xl p-6 md:p-8 relative overflow-hidden"
      >
        {/* Aesthetic background decorations */}
        <div className="absolute top-0 right-0 -mr-6 -mt-6 w-24 h-24 bg-emerald-50 rounded-full blur-xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 -ml-6 -mb-6 w-24 h-24 bg-sky-50 rounded-full blur-xl pointer-events-none" />

        <div className="text-center mb-6 relative">
          <div className="inline-flex items-center justify-center w-24 h-24 bg-white rounded-3xl mb-3 shadow-md border border-slate-150 p-2.5 relative overflow-hidden">
            <img
              src={appLogo}
              alt="ITI Gujarat Quiz Logo"
              className="w-full h-full object-contain"
              referrerPolicy="no-referrer"
            />
          </div>
          <h1 className="text-2xl md:text-3xl font-bold font-sans text-slate-800 tracking-tight">
            ITI Gujarati Quiz
          </h1>
          <p className="text-slate-500 text-xs mt-1 font-sans font-medium">
            {mode === 'login' && 'વિદ્યાર્થી લોગીન સિસ્ટમ (Student Login System)'}
            {mode === 'register' && 'નવું વિદ્યાર્થી રજીસ્ટ્રેશન (New Student Registration)'}
            {mode === 'forgot_password' && 'પાસવર્ડ રીસેટ પ્રક્રિયા (Password Reset System)'}
          </p>
          <div className="h-1 w-16 bg-emerald-500 mx-auto mt-3 rounded-full" />
        </div>

        {error && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="mb-5 p-3 bg-red-50 border border-red-100 rounded-xl text-red-600 text-xs font-sans flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </motion.div>
        )}

        {successMsg && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="mb-5 p-3 bg-emerald-50 border border-emerald-100 rounded-xl text-emerald-700 text-xs font-sans flex items-start gap-2"
          >
            <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-emerald-600" />
            <span>{successMsg}</span>
          </motion.div>
        )}

        {/* 1. LOGIN MODE */}
        {mode === 'login' && (
          <form onSubmit={handleLoginSubmit} className="space-y-4 font-sans text-sm">
            {/* Mobile Number */}
            <div>
              <label className="block text-slate-600 font-semibold mb-1 text-xs">
                મોબાઇલ નંબર (Mobile Number) <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="tel"
                  maxLength={10}
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                  placeholder="૧૦ અંકનો મોબાઇલ નંબર (e.g. 9876543210)"
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all text-slate-800"
                  disabled={isLoading}
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="block text-slate-600 font-semibold text-xs">
                  પાસવર્ડ (Password) <span className="text-red-500">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    resetForms();
                    setMode('forgot_password');
                  }}
                  className="text-xs text-emerald-600 hover:text-emerald-700 font-semibold"
                >
                  પાસવર્ડ ભૂલી ગયા? (Forgot Password?)
                </button>
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="તમારો ગુપ્ત પાસવર્ડ દાખલ કરો"
                  className="w-full pl-9 pr-10 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all text-slate-800"
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-6 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 px-4 rounded-xl shadow-md shadow-emerald-600/20 transition-all hover:-translate-y-0.5 active:translate-y-0 flex items-center justify-center disabled:opacity-75 disabled:pointer-events-none"
            >
              {isLoading ? 'વેરિફાય થઈ રહ્યું છે...' : 'લોગિન કરો (Log In)'}
            </button>

            {/* Register redirection */}
            <div className="text-center pt-4 border-t border-slate-100 mt-4">
              <span className="text-slate-500 text-xs">નવા વિદ્યાર્થી છો? </span>
              <button
                type="button"
                onClick={() => {
                  resetForms();
                  setMode('register');
                }}
                className="text-xs text-emerald-600 hover:text-emerald-700 font-bold ml-1"
              >
                અહીં રજીસ્ટ્રેશન કરો (Register here)
              </button>
            </div>
          </form>
        )}

        {/* 2. REGISTRATION MODE */}
        {mode === 'register' && (
          <form onSubmit={handleRegisterSubmit} className="space-y-4 font-sans text-sm max-h-[60vh] overflow-y-auto pr-1">
            {/* Full Name */}
            <div>
              <label className="block text-slate-600 font-semibold mb-1 text-xs">
                વિદ્યાર્થીનું નામ (Full Name) <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="દા.ત. અજય કુમાર સોલંકી"
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all text-slate-800"
                  disabled={isLoading}
                />
              </div>
            </div>

            {/* ITI Name */}
            <div>
              <label className="block text-slate-600 font-semibold mb-1 text-xs">
                ITI નું નામ (ITI Name) <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <School className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={itiName}
                  onChange={(e) => setItiName(e.target.value)}
                  placeholder="દા.ત. ITI PORBANDAR"
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all text-slate-800"
                  disabled={isLoading}
                />
              </div>
            </div>

            {/* Mobile Number */}
            <div>
              <label className="block text-slate-600 font-semibold mb-1 text-xs">
                મોબાઇલ નંબર (Mobile Number) <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="tel"
                  maxLength={10}
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                  placeholder="૧૦ અંકનો રજીસ્ટર્ડ મોબાઈલ નંબર"
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all text-slate-800"
                  disabled={isLoading}
                />
              </div>
            </div>

            {/* Password */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-600 font-semibold mb-1 text-xs">
                  પાસવર્ડ (Password) <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="ઓછામાં ઓછા ૪ અક્ષર"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all text-slate-800 text-xs"
                    disabled={isLoading}
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-600 font-semibold mb-1 text-xs">
                  કન્ફર્મ પાસવર્ડ <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="પાસવર્ડ ફરીથી લખો"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all text-slate-800 text-xs"
                    disabled={isLoading}
                  />
                </div>
              </div>
            </div>

            {/* Roll Number / ID */}
            <div>
              <label className="block text-slate-600 font-semibold mb-1 text-xs">
                રોલ નંબર / રજીસ્ટ્રેશન ID (Roll / Reg Number) <span className="text-[10px] text-slate-400">(વૈકલ્પિક)</span>
              </label>
              <div className="relative">
                <Award className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={rollNumber}
                  onChange={(e) => setRollNumber(e.target.value)}
                  placeholder="દા.ત. R2209240101"
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all text-slate-800 font-mono text-sm"
                  disabled={isLoading}
                />
              </div>
            </div>

            {/* Trade Select */}
            <div>
              <label className="block text-slate-600 font-semibold mb-1 text-xs">
                ટ્રેડ પસંદ કરો (Select ITI Trade)
              </label>
              <div className="relative">
                <BookOpen className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                <select
                  value={trade}
                  onChange={(e) => handleTradeChange(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all text-slate-800 bg-white appearance-none"
                  disabled={isLoading}
                >
                  {TRADES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.guj}
                    </option>
                  ))}
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none border-l-4 border-r-4 border-t-4 border-transparent border-t-slate-500 w-0 h-0" />
              </div>
            </div>

            {/* Year selection */}
            <div>
              <label className="block text-slate-600 font-semibold mb-1 text-xs">
                અભ્યાસનું વર્ષ (Training Year)
              </label>
              <div className="grid grid-cols-2 gap-3">
                {['1st Year', '2nd Year'].map((y) => {
                  const isDisabled = trade === 'Welder' && y === '2nd Year';
                  return (
                    <button
                      key={y}
                      type="button"
                      disabled={isDisabled || isLoading}
                      onClick={() => setYear(y)}
                      className={`py-2 px-4 rounded-xl border font-medium text-xs transition-all ${
                        isDisabled
                          ? 'border-slate-100 bg-slate-50 text-slate-300 cursor-not-allowed opacity-50'
                          : year === y
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-700 shadow-sm'
                          : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
                      }`}
                    >
                      {y === '1st Year' ? 'પ્રથમ વર્ષ (1st Year)' : 'બીજું વર્ષ (2nd Year)'}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Register Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 px-4 rounded-xl shadow-md shadow-emerald-600/20 transition-all hover:-translate-y-0.5 active:translate-y-0 flex items-center justify-center disabled:opacity-75 disabled:pointer-events-none mt-2"
            >
              {isLoading ? 'ખાતું બની રહ્યું છે...' : 'રજીસ્ટ્રેશન કરો (Register Now)'}
            </button>

            {/* Back to login */}
            <div className="text-center pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  resetForms();
                  setMode('login');
                }}
                className="text-xs text-slate-500 hover:text-emerald-600 font-semibold inline-flex items-center gap-1"
                disabled={isLoading}
              >
                <ArrowLeft size={12} />
                <span>પાછા લોગિન સ્ક્રીન પર જાઓ (Back to Login)</span>
              </button>
            </div>
          </form>
        )}

        {/* 3. FORGOT PASSWORD MODE */}
        {mode === 'forgot_password' && (
          <div className="space-y-4 font-sans text-sm">
            <div className="mb-4 text-center">
              <span className="inline-flex items-center justify-center px-3 py-1 bg-amber-50 border border-amber-100 rounded-full text-[10px] text-amber-700 font-bold gap-1">
                <ShieldAlert size={12} />
                <span>ઓળખ ચકાસણી (Identity Verification Required)</span>
              </span>
            </div>

            {/* STEP 1: Enter Mobile */}
            {forgotStep === 1 && (
              <form onSubmit={handleForgotStep1} className="space-y-4">
                <p className="text-xs text-slate-500 leading-relaxed mb-1">
                  કૃપા કરીને તમારો રજીસ્ટર્ડ ૧૦ અંકનો મોબાઇલ નંબર દાખલ કરો જેથી અમે તમારું ખાતું શોધી શકીએ.
                </p>
                <div>
                  <label className="block text-slate-600 font-semibold mb-1 text-xs">
                    મોબાઇલ નંબર (Mobile Number) <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="tel"
                      maxLength={10}
                      value={forgotMobile}
                      onChange={(e) => setForgotMobile(e.target.value.replace(/\D/g, ''))}
                      placeholder="દા.ત. 9876543210"
                      className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all text-slate-800"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2.5 px-4 rounded-xl shadow-md transition-all active:scale-95 text-xs disabled:opacity-75"
                >
                  {isLoading ? 'શોધાઈ રહ્યું છે...' : 'આગળ વધો (Find Account)'}
                </button>
              </form>
            )}

            {/* STEP 2: Verify details */}
            {forgotStep === 2 && (
              <form onSubmit={handleForgotStep2} className="space-y-4">
                <div className="p-3 bg-amber-50/50 rounded-xl border border-amber-100/50 text-[11px] text-slate-600 leading-relaxed">
                  ખાતાની માલિકી ચકાસવા માટે, કૃપા કરીને રજીસ્ટ્રેશન વખતે આપેલું તમારું <strong className="text-slate-800">પૂરું નામ</strong> અને <strong className="text-slate-800">ITI નું નામ</strong> નીચે દાખલ કરો.
                </div>

                <div>
                  <label className="block text-slate-600 font-semibold mb-1 text-xs">
                    વિદ્યાર્થીનું પૂરું નામ (Full Name) <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      value={forgotVerifyName}
                      onChange={(e) => setForgotVerifyName(e.target.value)}
                      placeholder="દા.ત. અજય કુમાર સોલંકી"
                      className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all text-slate-800"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-600 font-semibold mb-1 text-xs">
                    ITI નું નામ (ITI Name) <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <School className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      value={forgotVerifyItiName}
                      onChange={(e) => setForgotVerifyItiName(e.target.value)}
                      placeholder="દા.ત. ITI PORBANDAR"
                      className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all text-slate-800"
                    />
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setForgotStep(1)}
                    className="w-1/3 py-2 px-3 border border-slate-200 rounded-xl text-xs font-semibold text-slate-500 hover:bg-slate-50 active:scale-95"
                  >
                    પાછા જાઓ
                  </button>
                  <button
                    type="submit"
                    className="w-2/3 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2 px-4 rounded-xl shadow-md text-xs active:scale-95"
                  >
                    ઓળખ ચકાસો (Verify Identity)
                  </button>
                </div>
              </form>
            )}

            {/* STEP 3: Reset password */}
            {forgotStep === 3 && (
              <form onSubmit={handleForgotStep3} className="space-y-4">
                <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-100 text-[11px] text-emerald-800 font-semibold">
                  ઓળખ સફળતાપૂર્વક ચકાસાયેલ છે! કૃપા કરીને નવો પાસવર્ડ સેટ કરો.
                </div>

                <div>
                  <label className="block text-slate-600 font-semibold mb-1 text-xs">
                    નવો પાસવર્ડ (New Password) <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="password"
                      value={forgotNewPassword}
                      onChange={(e) => setForgotNewPassword(e.target.value)}
                      placeholder="ઓછામાં ઓછા ૪ અક્ષરનો નવો પાસવર્ડ"
                      className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all text-slate-800"
                      disabled={isLoading}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-600 font-semibold mb-1 text-xs">
                    નવો પાસવર્ડ કન્ફર્મ કરો <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="password"
                      value={forgotConfirmPassword}
                      onChange={(e) => setForgotConfirmPassword(e.target.value)}
                      placeholder="નવો પાસવર્ડ ફરીથી લખો"
                      className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all text-slate-800"
                      disabled={isLoading}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2.5 px-4 rounded-xl shadow-md transition-all active:scale-95 text-xs disabled:opacity-75 disabled:pointer-events-none"
                >
                  {isLoading ? 'પ્રોસેસિંગ...' : 'નવો પાસવર્ડ સેટ કરો (Update Password)'}
                </button>
              </form>
            )}

            {/* Back to login */}
            <div className="text-center pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  resetForms();
                  setMode('login');
                }}
                className="text-xs text-slate-500 hover:text-emerald-600 font-semibold inline-flex items-center gap-1"
              >
                <ArrowLeft size={12} />
                <span>પાછા લોગિન સ્ક્રીન પર જાઓ (Back to Login)</span>
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
};
