/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Student {
  name: string;
  trade: string;
  year: string;
  rollNumber: string;
  itiName: string;
  mobile: string;
  uid?: string;
}

export type SubjectId = 'theory' | 'wcs_ed' | 'es' | 'wcs' | 'ed';

export interface Subject {
  id: SubjectId;
  name: string;
  gujaratiName: string;
  description: string;
  gujaratiDescription: string;
  color: string; // Tailwind bg/text key (e.g. 'emerald', 'sky', 'amber', 'purple')
  icon: string;
}

export interface Question {
  id: string;
  subject: SubjectId;
  trade: 'Electrician' | 'Fitter' | 'Welder' | 'All';
  year: '1st Year' | '2nd Year' | 'All';
  questionText: string;
  options: string[];
  correctOptionIndex: number; // 0 for A, 1 for B, 2 for C, 3 for D
  explanation: string; // Explanation in Gujarati
  diagramType?: 'circuit' | 'vector' | 'triangle' | 'projection' | 'geometrical' | 'flowchart' | 'resistor' | 'caliper';
  hasFigure?: boolean;
  figureUrl?: string;
  figureFileName?: string;
  imageUrl?: string;
  imagePath?: string;
}

export interface QuizAttempt {
  id: string;
  studentName: string;
  studentMobile: string;
  studentUid?: string;
  rollNumber: string;
  itiName: string;
  trade: string;
  year: string;
  subjectId: SubjectId;
  score: number;
  totalQuestions: number;
  percentage: number;
  date: string;
  passed: boolean;
  selectedQuestionCount?: number;
  attemptedQuestionCount?: number;
}

export interface QuestionDb {
  questionId: string;
  questionNumber: number;
  trade: string;
  trainingYear: string;
  subject: string;
  questionGujarati: string;
  questionEnglish: string;
  optionA_Gujarati: string;
  optionA_English: string;
  optionB_Gujarati: string;
  optionB_English: string;
  optionC_Gujarati: string;
  optionC_English: string;
  optionD_Gujarati: string;
  optionD_English: string;
  correctAnswer: 'A' | 'B' | 'C' | 'D';
  figureUrl: string;
  figureFileName?: string;
  imageUrl?: string;
  imagePath?: string;
  hasFigure: boolean;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

