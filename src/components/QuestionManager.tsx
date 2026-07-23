import React, { useState, useEffect } from 'react';
import { QuestionDb } from '../types';
import { db, runWithRetry, storage } from '../lib/firebase';
import { getLocalQuestions, saveLocalQuestions, saveSingleLocalQuestion, deleteSingleLocalQuestion } from '../lib/offlineDb';
import { 
  collection, 
  getDocs, 
  query, 
  where, 
  doc, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  orderBy,
  writeBatch
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Check, 
  X, 
  Search, 
  Filter, 
  Image as ImageIcon, 
  CheckCircle2, 
  XCircle, 
  Eye, 
  RefreshCw, 
  AlertCircle,
  Settings,
  ChevronLeft,
  ChevronRight,
  UploadCloud,
  AlertTriangle,
  FileSpreadsheet,
  FileText,
  Layers,
  CheckSquare
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import * as XLSX from 'xlsx';

interface QuestionManagerProps {
  onBack?: () => void;
}

interface ParsedRow {
  rowNum: number;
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
  hasFigure: boolean;
  figureUrl: string;
  isActive: boolean;
  docId: string;
  errors: string[];
  isDbDuplicate: boolean;
}

const getSrcPath = (refStr: string) => {
  if (!refStr) return '';
  if (refStr.startsWith('http://') || refStr.startsWith('https://') || refStr.startsWith('data:')) {
    return refStr;
  }
  const hasExtension = /\.[a-zA-Z0-9]+$/.test(refStr);
  const filenameWithExt = hasExtension ? refStr : `${refStr}.png`;
  return `/figures/${filenameWithExt}`;
};

const compressImage = (file: File): Promise<string> => {
  return new Promise((resolve) => {
    let objectUrl: string | null = null;
    try {
      objectUrl = URL.createObjectURL(file);
    } catch (err) {
      console.warn("URL.createObjectURL failed, falling back to FileReader:", err);
    }

    const processImageSrc = (src: string, isObjectUrl: boolean) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        
        const MAX_DIM = 600;
        if (width > MAX_DIM || height > MAX_DIM) {
          if (width > height) {
            height = Math.round((height * MAX_DIM) / width);
            width = MAX_DIM;
          } else {
            width = Math.round((width * MAX_DIM) / height);
            height = MAX_DIM;
          }
        }
        
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
          if (isObjectUrl && objectUrl) {
            URL.revokeObjectURL(objectUrl);
          }
          resolve(dataUrl);
        } else {
          if (isObjectUrl && objectUrl) {
            URL.revokeObjectURL(objectUrl);
          }
          resolve(src);
        }
      };
      img.onerror = () => {
        if (isObjectUrl && objectUrl) {
          URL.revokeObjectURL(objectUrl);
        }
        resolve(src);
      };
      img.src = src;
    };

    if (objectUrl) {
      processImageSrc(objectUrl, true);
    } else {
      // Fallback to FileReader
      const reader = new FileReader();
      reader.onload = (e) => {
        const resultSrc = e.target?.result as string || '';
        processImageSrc(resultSrc, false);
      };
      reader.onerror = () => {
        resolve('');
      };
      reader.readAsDataURL(file);
    }
  });
};

const compressImageToBlob = (file: File): Promise<Blob> => {
  return new Promise((resolve, reject) => {
    let objectUrl: string | null = null;
    try {
      objectUrl = URL.createObjectURL(file);
    } catch (err) {
      console.warn("URL.createObjectURL failed in Blob conversion, falling back to FileReader:", err);
    }

    const processImageSrc = (src: string, isObjectUrl: boolean) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        
        const MAX_DIM = 600;
        if (width > MAX_DIM || height > MAX_DIM) {
          if (width > height) {
            height = Math.round((height * MAX_DIM) / width);
            width = MAX_DIM;
          } else {
            width = Math.round((width * MAX_DIM) / height);
            height = MAX_DIM;
          }
        }
        
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          canvas.toBlob((blob) => {
            if (isObjectUrl && objectUrl) {
              URL.revokeObjectURL(objectUrl);
            }
            if (blob) {
              resolve(blob);
            } else {
              reject(new Error("કન્વર્ઝન નિષ્ફળ ગયું (Blob conversion failed)"));
            }
          }, 'image/jpeg', 0.85);
        } else {
          if (isObjectUrl && objectUrl) {
            URL.revokeObjectURL(objectUrl);
          }
          reject(new Error("કેનવાસ કોન્ટેક્સ્ટ મેળવવામાં નિષ્ફળતા (Failed to get canvas context)"));
        }
      };
      img.onerror = () => {
        if (isObjectUrl && objectUrl) {
          URL.revokeObjectURL(objectUrl);
        }
        reject(new Error("ચિત્ર લોડ કરવામાં ભૂલ (Failed to load image)"));
      };
      img.src = src;
    };

    if (objectUrl) {
      processImageSrc(objectUrl, true);
    } else {
      // Fallback to FileReader
      const reader = new FileReader();
      reader.onload = (e) => {
        const resultSrc = e.target?.result as string;
        if (resultSrc) {
          processImageSrc(resultSrc, false);
        } else {
          reject(new Error("ફાઈલ વાંચવામાં ભૂલ (Failed to read file content)"));
        }
      };
      reader.onerror = () => reject(new Error("ફાઈલ વાંચવામાં ભૂલ (Failed to read file)"));
      reader.readAsDataURL(file);
    }
  });
};

const uploadWithTimeout = (
  fileRef: any,
  data: Blob,
  timeoutMs = 8000
): Promise<any> => {
  return new Promise<any>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error("Firebase Storage upload timed out. Please check if your Firebase Storage bucket exists and is configured."));
    }, timeoutMs);

    uploadBytes(fileRef, data)
      .then((res) => {
        clearTimeout(timer);
        resolve(res);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
};

export const QuestionManager: React.FC<QuestionManagerProps> = () => {
  const [questions, setQuestions] = useState<QuestionDb[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Filtering state
  const [searchTerm, setSearchTerm] = useState('');
  const [filterTrade, setFilterTrade] = useState('All');
  const [filterSubject, setFilterSubject] = useState('All');
  const [filterYear, setFilterYear] = useState('All');
  const [filterHasFigure, setFilterHasFigure] = useState<boolean | null>(null);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'add' | 'edit'>('add');
  const [editingQuestion, setEditingQuestion] = useState<QuestionDb | null>(null);

  // Form State
  const [formQuestionNumber, setFormQuestionNumber] = useState<number>(1);
  const [formTrade, setFormTrade] = useState('Welder');
  const [formYear, setFormYear] = useState('1st Year');
  const [formSubject, setFormSubject] = useState('Trade Theory');
  const [formQuestionGuj, setFormQuestionGuj] = useState('');
  const [formQuestionEng, setFormQuestionEng] = useState('');
  const [formOptAGuj, setFormOptAGuj] = useState('');
  const [formOptAEng, setFormOptAEng] = useState('');
  const [formOptBGuj, setFormOptBGuj] = useState('');
  const [formOptBEng, setFormOptBEng] = useState('');
  const [formOptCGuj, setFormOptCGuj] = useState('');
  const [formOptCEng, setFormOptCEng] = useState('');
  const [formOptDGuj, setFormOptDGuj] = useState('');
  const [formOptDEng, setFormOptDEng] = useState('');
  const [formCorrectAnswer, setFormCorrectAnswer] = useState<'A' | 'B' | 'C' | 'D'>('A');
  const [formHasFigure, setFormHasFigure] = useState(false);
  const [formFigureUrl, setFormFigureUrl] = useState('');
  const [formIsActive, setFormIsActive] = useState(true);

  // New figure management states
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  // Excel Import States
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [parsedRows, setParsedRows] = useState<ParsedRow[]>([]);
  const [importStats, setImportStats] = useState({
    total: 0,
    valid: 0,
    invalid: 0,
    duplicates: 0,
    excelDuplicates: 0,
    ready: 0
  });
  const [duplicateHandling, setDuplicateHandling] = useState<'skip' | 'overwrite'>('skip');
  const [importStep, setImportStep] = useState<'upload' | 'preview' | 'importing' | 'summary'>('upload');
  const [importProgress, setImportProgress] = useState(0);
  const [importSummary, setImportSummary] = useState({
    totalProcessed: 0,
    success: 0,
    skipped: 0,
    invalid: 0,
    failed: 0
  });
  const [isDraggingExcel, setIsDraggingExcel] = useState(false);

  // ES Cleanup States
  const [isCleanupModalOpen, setIsCleanupModalOpen] = useState(false);
  const [isCleaningUp, setIsCleaningUp] = useState(false);

  useEffect(() => {
    fetchQuestions();
  }, []);

  const fetchQuestions = async () => {
    setIsLoading(true);
    setError('');
    
    // 1. Load from local cache immediately so it works offline
    try {
      const localList = await getLocalQuestions();
      if (localList && localList.length > 0) {
        setQuestions(localList);
      }
    } catch (localErr) {
      console.warn("Failed to load local questions:", localErr);
    }

    // 2. Fetch from Firestore to sync if online
    try {
      const q = query(collection(db, 'questions'));
      const snap = await runWithRetry(() => getDocs(q), 1, 1500); // 1 retry, faster timeout if offline
      const list: QuestionDb[] = [];
      snap.forEach(docSnap => {
        list.push(docSnap.data() as QuestionDb);
      });
      // Sort by questionNumber
      list.sort((a, b) => a.questionNumber - b.questionNumber);
      if (list.length > 0) {
        setQuestions(list);
        await saveLocalQuestions(list);
      }
    } catch (firestoreErr) {
      console.warn("Firestore fetch failed (possibly offline). Using local cache:", firestoreErr);
    } finally {
      setIsLoading(false);
    }
  };

  const generateQuestionId = (trade: string, subject: string, year: string, qNo: number) => {
    const t = (trade || 'welder').toLowerCase().replace(/\s+/g, '_');
    
    let s = 'th';
    const subLower = (subject || '').toLowerCase();
    if (subLower.includes('theory') || subLower === 'tt' || subLower === 'th') {
      s = 'th';
    } else if (
      subLower.includes('calc') || 
      subLower.includes('calculation') || 
      subLower.includes('workshop') || 
      subLower === 'wcs'
    ) {
      s = 'wcs';
    } else if (
      subLower.includes('drawing') || 
      subLower.includes('engg') || 
      subLower === 'ed'
    ) {
      s = 'ed';
    } else if (
      subLower.includes('employability') || 
      subLower.includes('skills') || 
      subLower === 'es'
    ) {
      s = 'es';
    } else if (
      subLower.includes('wcs & ed') || 
      subLower.includes('wcs_ed')
    ) {
      s = 'wcs_ed';
    }
    
    let y = '1y';
    const yLower = (year || '').toLowerCase();
    if (yLower.includes('2nd') || yLower.includes('2') || yLower.includes('second')) y = '2y';
    
    return `${t}_${s}_${y}_${String(qNo).padStart(3, '0')}`;
  };

  const parseExcelAndValidate = (file: File) => {
    setImportFile(file);
    setImportStep('upload');
    setIsLoading(true);
    
    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const data = evt.target?.result;
        if (!data) {
          throw new Error("ફાઈલ રીડ કરવામાં ભૂલ આવી (Failed to read file content)");
        }
        
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const json = XLSX.utils.sheet_to_json<any>(worksheet, { defval: '' });
        
        if (!json || json.length === 0) {
          showToast("પસંદ કરેલ એક્સેલ ફાઈલ ખાલી છે.", "error");
          setIsLoading(false);
          return;
        }

        const REQUIRED_HEADERS = [
          'QuestionNo', 'Trade', 'Subject', 'Year', 
          'QuestionEnglish', 'QuestionGujarati', 
          'OptionAEnglish', 'OptionAGujarati', 
          'OptionBEnglish', 'OptionBGujarati', 
          'OptionCEnglish', 'OptionCGujarati', 
          'OptionDEnglish', 'OptionDGujarati', 
          'CorrectAnswer'
        ];

        const firstRow = json[0];
        const rowKeys = Object.keys(firstRow).map(k => k.toLowerCase().trim());
        const missingHeaders = REQUIRED_HEADERS.filter(h => !rowKeys.includes(h.toLowerCase()));
        
        if (missingHeaders.length > 0) {
          showToast(`આવશ્યક કૉલમ ખૂટે છે: ${missingHeaders.join(', ')}`, 'error');
          setIsLoading(false);
          return;
        }

        const getVal = (row: any, key: string): any => {
          const normalizedKey = key.toLowerCase().trim();
          const foundKey = Object.keys(row).find(k => k.toLowerCase().trim() === normalizedKey);
          return foundKey ? row[foundKey] : '';
        };

        const rows: ParsedRow[] = [];
        const seenIdsInExcel = new Set<string>();
        
        let validCount = 0;
        let invalidCount = 0;
        let duplicateCount = 0;
        let excelDuplicateCount = 0;

        json.forEach((row, index) => {
          const rowNum = index + 2; // Excel row is 2-based (header is row 1)
          
          // Skip completely blank rows
          const isRowBlank = Object.keys(row).every(key => {
            const val = String(row[key] ?? '').trim();
            return val === '';
          });
          if (isRowBlank) {
            return;
          }
          
          const qNoRaw = getVal(row, 'QuestionNo');
          const qNo = parseInt(String(qNoRaw).trim(), 10);
          const isQNoInvalid = isNaN(qNo) || qNo <= 0;

          // Normalise Trade
          const tradeRaw = String(getVal(row, 'Trade') || '').trim();
          let trade = 'Welder';
          let isTradeInvalid = false;
          const tLower = tradeRaw.toLowerCase();
          if (tLower === 'welder') trade = 'Welder';
          else if (tLower === 'electrician') trade = 'Electrician';
          else if (tLower === 'fitter') trade = 'Fitter';
          else if (tLower === 'all' || tLower === 'all trades' || tLower === 'all_trades' || tLower === 'common') trade = 'All';
          else isTradeInvalid = true;

          // Normalise Subject
          const subjectRaw = String(getVal(row, 'Subject') || '').trim();
          let subject = 'Trade Theory';
          let isSubjectInvalid = false;
          const subLower = subjectRaw.toLowerCase();
          if (subLower.includes('theory') || subLower === 'tt' || subLower === 'th') {
            subject = 'Trade Theory';
          } else if (subLower.includes('calc') || subLower.includes('calculation') || subLower.includes('workshop') || subLower === 'wcs' || subLower.includes('drawing') || subLower.includes('engg') || subLower === 'ed' || subLower.includes('wcs & ed') || subLower.includes('wcs_ed')) {
            subject = 'WCS & ED';
          } else if (subLower.includes('employability') || subLower.includes('skills') || subLower === 'es') {
            subject = 'Employability Skills';
          } else {
            isSubjectInvalid = true;
          }

          // Normalise Year
          const yearRaw = String(getVal(row, 'Year') || '').trim();
          let year = 'All';
          let isYearInvalid = false;
          const yLower = yearRaw.toLowerCase();
          if (yLower.includes('1st') || yLower.includes('1') || yLower.includes('first')) {
            year = '1st Year';
          } else if (yLower.includes('2nd') || yLower.includes('2') || yLower.includes('second')) {
            year = '2nd Year';
          } else if (yLower.includes('all') || yLower.includes('both') || yLower.includes('common') || yearRaw === '') {
            year = 'All';
          } else {
            isYearInvalid = true;
          }

          const questionEnglish = String(getVal(row, 'QuestionEnglish') || '').trim();
          const questionGujarati = String(getVal(row, 'QuestionGujarati') || '').trim();
          
          const optAE = String(getVal(row, 'OptionAEnglish') || '').trim();
          const optAG = String(getVal(row, 'OptionAGujarati') || '').trim();
          const optBE = String(getVal(row, 'OptionBEnglish') || '').trim();
          const optBG = String(getVal(row, 'OptionBGujarati') || '').trim();
          const optCE = String(getVal(row, 'OptionCEnglish') || '').trim();
          const optCG = String(getVal(row, 'OptionCGujarati') || '').trim();
          const optDE = String(getVal(row, 'OptionDEnglish') || '').trim();
          const optDG = String(getVal(row, 'OptionDGujarati') || '').trim();

          const correctRaw = String(getVal(row, 'CorrectAnswer') || '').toUpperCase().trim();
          const isCorrectInvalid = !['A', 'B', 'C', 'D'].includes(correctRaw);
          const correctAnswer = correctRaw as 'A' | 'B' | 'C' | 'D';

          const hasFigRaw = getVal(row, 'HasFigure');
          const hasFigure = hasFigRaw === true || 
                             String(hasFigRaw).toLowerCase() === 'true' || 
                             String(hasFigRaw) === '1' || 
                             String(hasFigRaw).toLowerCase() === 'yes';

          const figureId = String(getVal(row, 'FigureID') || '').trim();

          const activeRaw = getVal(row, 'Active');
          const isActive = activeRaw === undefined || 
                           activeRaw === true || 
                           String(activeRaw).toLowerCase() === 'true' || 
                           String(activeRaw) === '1' || 
                           String(activeRaw).toLowerCase() === 'yes' ||
                           activeRaw === '';

          const errors: string[] = [];
          if (isQNoInvalid) errors.push("ખોટો અથવા ખાલી પ્રશ્ન ક્રમાંક (Invalid QuestionNo)");
          if (isTradeInvalid) errors.push(`ખોટો ટ્રેડ (Invalid Trade value: "${tradeRaw}")`);
          if (isSubjectInvalid) errors.push(`ખોટો વિષય (Invalid Subject value: "${subjectRaw}")`);
          if (isYearInvalid) errors.push(`ખોટું વર્ષ (Invalid Year: "${yearRaw}")`);
          if (!questionEnglish) errors.push("અંગ્રેજી પ્રશ્ન ખાલી છે (Missing QuestionEnglish)");
          if (!questionGujarati) errors.push("ગુજરાતી પ્રશ્ન ખાલી છે (Missing QuestionGujarati)");
          const isEs = subject === 'Employability Skills';
          const isOptAInvalid = isEs ? !optAE : (!optAE || !optAG);
          const isOptBInvalid = isEs ? !optBE : (!optBE || !optBG);
          const isOptCInvalid = isEs ? !optCE : (!optCE || !optCG);
          const isOptDInvalid = isEs ? !optDE : (!optDE || !optDG);

          if (isOptAInvalid) errors.push("વિકલ્પ A ખાલી છે (Option A content missing)");
          if (isOptBInvalid) errors.push("વિકલ્પ B ખાલી છે (Option B content missing)");
          if (isOptCInvalid) errors.push("વિકલ્પ C ખાલી છે (Option C content missing)");
          if (isOptDInvalid) errors.push("વિકલ્પ D ખાલી છે (Option D content missing)");
          if (isCorrectInvalid) errors.push(`સાચો જવાબ ખોટો છે (Invalid CorrectAnswer: "${correctRaw}")`);

          let docId = '';
          let isInternalDuplicate = false;
          let isDbDuplicate = false;

          if (!isQNoInvalid && !isTradeInvalid && !isSubjectInvalid && !isYearInvalid) {
            docId = generateQuestionId(trade, subject, year, qNo);
            if (seenIdsInExcel.has(docId)) {
              isInternalDuplicate = true;
              excelDuplicateCount++;
              errors.push(`એક્સેલ ફાઈલમાં આ પ્રશ્ન નંબર ડુપ્લીકેટ છે (Duplicate QuestionNo in Excel)`);
            } else {
              seenIdsInExcel.add(docId);
            }
            isDbDuplicate = questions.some(q => q.questionId === docId);
          }

          if (errors.length > 0) {
            invalidCount++;
          } else if (isDbDuplicate) {
            duplicateCount++;
          } else {
            validCount++;
          }

          rows.push({
            rowNum,
            questionNumber: qNo,
            trade,
            trainingYear: year,
            subject,
            questionGujarati,
            questionEnglish,
            optionA_Gujarati: optAG,
            optionA_English: optAE,
            optionB_Gujarati: optBG,
            optionB_English: optBE,
            optionC_Gujarati: optCG,
            optionC_English: optCE,
            optionD_Gujarati: optDG,
            optionD_English: optDE,
            correctAnswer,
            hasFigure,
            figureUrl: hasFigure ? figureId : '',
            isActive,
            docId,
            errors,
            isDbDuplicate
          });
        });

        setParsedRows(rows);
        setImportStats({
          total: rows.length,
          valid: validCount,
          invalid: invalidCount,
          duplicates: duplicateCount,
          excelDuplicates: excelDuplicateCount,
          ready: validCount + (duplicateHandling === 'overwrite' ? duplicateCount : 0)
        });
        setImportStep('preview');
      } catch (err: any) {
        console.error("Excel parse failed:", err);
        showToast("એક્સેલ ફાઈલ વાંચવામાં અસમર્થ: " + err.message, "error");
      } finally {
        setIsLoading(false);
      }
    };
    reader.onerror = () => {
      showToast("ફાઈલ વાંચવામાં નિષ્ફળતા", "error");
      setIsLoading(false);
    };
    reader.readAsArrayBuffer(file);
  };

  const updateReadyCount = (handling: 'skip' | 'overwrite', rowsList: ParsedRow[] = parsedRows) => {
    const valid = rowsList.filter(r => r.errors.length === 0 && !r.isDbDuplicate).length;
    const duplicates = rowsList.filter(r => r.errors.length === 0 && r.isDbDuplicate).length;
    setImportStats(prev => ({
      ...prev,
      ready: valid + (handling === 'overwrite' ? duplicates : 0)
    }));
  };

  const startImportQuestions = async () => {
    const importable = parsedRows.filter(row => {
      if (row.errors.length > 0) return false;
      if (row.isDbDuplicate && duplicateHandling === 'skip') return false;
      return true;
    });

    if (importable.length === 0) {
      showToast("આયાત કરવા માટે કોઈ લાયક પ્રશ્નો મળ્યા નથી.", "error");
      return;
    }

    setImportStep('importing');
    setImportProgress(0);

    const now = new Date().toISOString();
    const newQuestionsList: QuestionDb[] = [];
    const currentQuestionsMap = new Map<string, QuestionDb>(questions.map(q => [q.questionId, q]));

    for (let i = 0; i < importable.length; i++) {
      const row = importable[i];
      let existingCreatedAt = now;
      if (row.isDbDuplicate) {
        const existing = currentQuestionsMap.get(row.docId);
        if (existing?.createdAt) {
          existingCreatedAt = existing.createdAt;
        }
      }

      // Explicitly normalize WCS and ED to WCS & ED under subject structure
      let mappedSubject = row.subject;
      const subLower = (row.subject || '').toLowerCase();
      if (
        subLower === 'wcs' || 
        subLower === 'ed' || 
        subLower.includes('calc') || 
        subLower.includes('drawing') || 
        subLower.includes('wcs & ed') || 
        subLower.includes('wcs_ed')
      ) {
        mappedSubject = 'WCS & ED';
      }

      const data: QuestionDb = {
        questionId: row.docId,
        questionNumber: row.questionNumber,
        trade: row.trade,
        trainingYear: row.trainingYear,
        subject: mappedSubject,
        questionGujarati: row.questionGujarati,
        questionEnglish: row.questionEnglish,
        optionA_Gujarati: row.optionA_Gujarati,
        optionA_English: row.optionA_English,
        optionB_Gujarati: row.optionB_Gujarati,
        optionB_English: row.optionB_English,
        optionC_Gujarati: row.optionC_Gujarati,
        optionC_English: row.optionC_English,
        optionD_Gujarati: row.optionD_Gujarati,
        optionD_English: row.optionD_English,
        correctAnswer: row.correctAnswer,
        figureUrl: row.figureUrl,
        figureFileName: row.figureUrl,
        imageUrl: row.figureUrl,
        imagePath: row.figureUrl,
        hasFigure: !!row.figureUrl,
        isActive: row.isActive,
        updatedAt: now,
        createdAt: existingCreatedAt
      };
      newQuestionsList.push(data);
    }

    // Merge into current questions list
    const updatedQuestions = [...questions];
    for (const newQ of newQuestionsList) {
      const idx = updatedQuestions.findIndex(q => q.questionId === newQ.questionId);
      if (idx !== -1) {
        updatedQuestions[idx] = newQ;
      } else {
        updatedQuestions.push(newQ);
      }
    }
    // Sort
    updatedQuestions.sort((a, b) => a.questionNumber - b.questionNumber);

    // Save ALL questions locally (so offline quiz works immediately!)
    try {
      await saveLocalQuestions(updatedQuestions);
      setQuestions(updatedQuestions);
    } catch (localErr) {
      console.error("Local save failed during import:", localErr);
    }

    let firestoreSuccess = 0;
    let firestoreFailed = 0;

    // Background sync to Firestore (with 1 retry, 1s delay)
    for (let i = 0; i < newQuestionsList.length; i++) {
      const q = newQuestionsList[i];
      try {
        const docRef = doc(db, 'questions', q.questionId);
        await runWithRetry(() => setDoc(docRef, q), 1, 1000);
        firestoreSuccess++;
      } catch (err) {
        console.warn("Firestore import sync failed for question:", q.questionId, err);
        firestoreFailed++;
      }
      setImportProgress(i + 1);
      // Brief sleep to avoid UI freeze
      await new Promise(r => setTimeout(r, 10));
    }

    const skippedCount = parsedRows.filter(r => r.errors.length === 0 && r.isDbDuplicate && duplicateHandling === 'skip').length;
    const invalidCount = parsedRows.filter(r => r.errors.length > 0).length;

    setImportSummary({
      totalProcessed: parsedRows.length,
      success: newQuestionsList.length,
      skipped: skippedCount,
      invalid: invalidCount,
      failed: firestoreFailed
    });
    setImportStep('summary');
  };

  const handleDragOverExcel = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingExcel(true);
  };

  const handleDragLeaveExcel = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingExcel(false);
  };

  const handleDropExcel = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingExcel(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      const ext = file.name.split('.').pop()?.toLowerCase();
      if (ext === 'xlsx' || ext === 'xls') {
        parseExcelAndValidate(file);
      } else {
        showToast("માત્ર એક્સેલ ફાઈલ (.xlsx અથવા .xls) સ્વીકાર્ય છે.", "error");
      }
    }
  };

  const handleToggleActive = async (qId: string, currentStatus: boolean) => {
    try {
      const updatedStatus = !currentStatus;
      const now = new Date().toISOString();
      
      const existing = questions.find(q => q.questionId === qId);
      if (existing) {
        const updatedQ = { ...existing, isActive: updatedStatus, updatedAt: now };
        await saveSingleLocalQuestion(updatedQ);
        setQuestions(prev => prev.map(q => q.questionId === qId ? updatedQ : q));
      }

      showToast('પ્રશ્નની સ્થિતિ બદલાયેલ છે!', 'success');

      // Attempt background sync to Firestore
      try {
        const qDocRef = doc(db, 'questions', qId);
        await runWithRetry(() => updateDoc(qDocRef, { isActive: updatedStatus, updatedAt: now }), 1, 1000);
      } catch (fsErr) {
        console.warn("Firestore toggle active status sync failed:", fsErr);
      }
    } catch (err: any) {
      showToast('સ્થિતિ બદલવામાં ભૂલ: ' + err.message, 'error');
    }
  };

  const handleDeleteQuestion = async (qId: string) => {
    if (!window.confirm('શું તમે ખરેખર આ પ્રશ્ન ડિલીટ કરવા માંગો છો?')) return;
    try {
      await deleteSingleLocalQuestion(qId);
      setQuestions(prev => prev.filter(q => q.questionId !== qId));
      showToast('પ્રશ્ન સફળતાપૂર્વક ડિલીટ થયો!', 'success');

      // Attempt background sync to Firestore
      try {
        const qDocRef = doc(db, 'questions', qId);
        await runWithRetry(() => deleteDoc(qDocRef), 1, 1000);
      } catch (fsErr) {
        console.warn("Firestore delete sync failed:", fsErr);
      }
    } catch (err: any) {
      showToast('પ્રશ્ન ડિલીટ કરવામાં ભૂલ: ' + err.message, 'error');
    }
  };

  const handleCleanupES = async () => {
    setIsCleaningUp(true);
    try {
      const esQuestionsToDelete = questions.filter(q => q.subject === 'Employability Skills');
      if (esQuestionsToDelete.length === 0) {
        showToast('ડેટાબેઝમાં કોઈ પણ Employability Skills ના પ્રશ્નો મળ્યા નથી.', 'success');
        setIsCleanupModalOpen(false);
        setIsCleaningUp(false);
        return;
      }

      // Delete locally first
      const remainingQuestions = questions.filter(q => q.subject !== 'Employability Skills');
      await saveLocalQuestions(remainingQuestions);
      setQuestions(remainingQuestions);

      showToast(`${esQuestionsToDelete.length} Employability Skills ના જૂના પ્રશ્નો લોકલ સ્ટોરેજમાંથી કાઢી નાખવામાં આવ્યા છે!`, 'success');

      // Attempt background sync to Firestore
      try {
        const chunkSize = 100;
        for (let i = 0; i < esQuestionsToDelete.length; i += chunkSize) {
          const chunk = esQuestionsToDelete.slice(i, i + chunkSize);
          const batch = writeBatch(db);

          chunk.forEach(q => {
            const qDocRef = doc(db, 'questions', q.questionId);
            batch.delete(qDocRef);
          });

          await runWithRetry(() => batch.commit(), 1, 2000);
        }
      } catch (fsErr) {
        console.warn("Firestore ES cleanup sync failed:", fsErr);
      }

      setIsCleanupModalOpen(false);
    } catch (err: any) {
      showToast('ES પ્રશ્નો કાઢી નાખવામાં ભૂલ: ' + err.message, 'error');
    } finally {
      setIsCleaningUp(false);
    }
  };

  const showToast = (msg: string, type: 'success' | 'error') => {
    if (type === 'success') {
      setSuccessMsg(msg);
      setTimeout(() => setSuccessMsg(''), 4000);
    } else {
      setError(msg);
      setTimeout(() => setError(''), 4000);
    }
  };

  const openAddModal = () => {
    setModalMode('add');
    setEditingQuestion(null);
    
    // Auto-calculate next question number
    const nextNum = questions.length > 0 ? Math.max(...questions.map(q => q.questionNumber)) + 1 : 1;
    setFormQuestionNumber(nextNum);
    setFormTrade('Welder');
    setFormYear('1st Year');
    setFormSubject('Trade Theory');
    setFormQuestionGuj('');
    setFormQuestionEng('');
    setFormOptAGuj('');
    setFormOptAEng('');
    setFormOptBGuj('');
    setFormOptBEng('');
    setFormOptCGuj('');
    setFormOptCEng('');
    setFormOptDGuj('');
    setFormOptDEng('');
    setFormCorrectAnswer('A');
    setFormHasFigure(false);
    setFormFigureUrl('');
    setFormIsActive(true);
    setSelectedFile(null);
    setImagePreviewUrl(null);
    
    setIsModalOpen(true);
  };

  const openEditModal = (q: QuestionDb) => {
    setModalMode('edit');
    setEditingQuestion(q);
    
    setFormQuestionNumber(q.questionNumber);
    setFormTrade(q.trade);
    setFormYear(q.trainingYear);
    setFormSubject(q.subject);
    setFormQuestionGuj(q.questionGujarati);
    setFormQuestionEng(q.questionEnglish);
    setFormOptAGuj(q.optionA_Gujarati);
    setFormOptAEng(q.optionA_English);
    setFormOptBGuj(q.optionB_Gujarati);
    setFormOptBEng(q.optionB_English);
    setFormOptCGuj(q.optionC_Gujarati);
    setFormOptCEng(q.optionC_English);
    setFormOptDGuj(q.optionD_Gujarati);
    setFormOptDEng(q.optionD_English);
    setFormCorrectAnswer(q.correctAnswer);
    setFormHasFigure(q.hasFigure);
    setFormFigureUrl(q.figureUrl);
    setFormIsActive(q.isActive);
    setSelectedFile(null);
    setImagePreviewUrl(null);
    
    setIsModalOpen(true);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      const url = URL.createObjectURL(file);
      setImagePreviewUrl(url);
      setFormHasFigure(true);
    }
  };

  const handleRemoveFigure = () => {
    if (window.confirm("શું તમે ખરેખર આ આકૃતિ દૂર કરવા માંગો છો?\n(Are you sure you want to remove this figure?)")) {
      setSelectedFile(null);
      setImagePreviewUrl(null);
      setFormFigureUrl('');
      setFormHasFigure(false);
    }
  };

  const handleCancelNewImage = () => {
    setSelectedFile(null);
    setImagePreviewUrl(null);
    if (!formFigureUrl) {
      setFormHasFigure(false);
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!formQuestionGuj || !formQuestionEng) {
      showToast('ગુજરાતી અને અંગ્રેજી બંને ભાષામાં પ્રશ્ન લખવો જરૂરી છે.', 'error');
      return;
    }

    const docId = editingQuestion ? editingQuestion.questionId : generateQuestionId(formTrade, formSubject, formYear, formQuestionNumber);
    const now = new Date().toISOString();

    setIsUploading(true);
    let finalFigureUrl = formFigureUrl;

    if (formHasFigure) {
      if (selectedFile) {
        let compressedBlob: Blob | null = null;
        try {
          // 1. Image Compression (Before upload attempt)
          compressedBlob = await compressImageToBlob(selectedFile);
        } catch (compressErr: any) {
          console.error("Image compression failed:", compressErr);
          showToast("આકૃતિ કમ્પ્રેસ કરવામાં ભૂલ આવી: " + compressErr.message, 'error');
          setIsUploading(false);
          return;
        }

        // 2. Firebase Storage Upload attempt with timeout
        try {
          const fileExt = 'jpg'; // Compressed to JPEG
          const fileRef = ref(storage, `figures/${docId}_${Date.now()}.${fileExt}`);
          const uploadResult = await uploadWithTimeout(fileRef, compressedBlob, 8000);
          finalFigureUrl = await getDownloadURL(uploadResult.ref);
        } catch (storageErr: any) {
          console.warn("Storage upload failed, falling back to Base64 store:", storageErr);
          
          // Clearly report the exact error to the admin
          const errMsg = storageErr.message || "Unknown error";
          showToast(`સ્ટોરેજ અપલોડ નિષ્ફળ: ${errMsg}. કોમ્પ્રેસ્ડ આકૃતિ સેવ થશે.`, 'error');
          
          // Get compressed Base64 string as fallback
          try {
            finalFigureUrl = await compressImage(selectedFile);
          } catch (base64Err: any) {
            console.error("Base64 compression failed:", base64Err);
            showToast("આકૃતિ પ્રોસેસ કરવામાં ભૂલ આવી.", 'error');
            setIsUploading(false);
            return;
          }
        }
      } else if (!finalFigureUrl) {
        // Fallback default figure name if none is set
        finalFigureUrl = `welder_q${formQuestionNumber}`;
      }
    } else {
      finalFigureUrl = '';
    }

    const data: QuestionDb = {
      questionId: docId,
      questionNumber: formQuestionNumber,
      trade: formTrade,
      trainingYear: formYear,
      subject: formSubject,
      questionGujarati: formQuestionGuj,
      questionEnglish: formQuestionEng,
      optionA_Gujarati: formOptAGuj,
      optionA_English: formOptAEng,
      optionB_Gujarati: formOptBGuj,
      optionB_English: formOptBEng,
      optionC_Gujarati: formOptCGuj,
      optionC_English: formOptCEng,
      optionD_Gujarati: formOptDGuj,
      optionD_English: formOptDEng,
      correctAnswer: formCorrectAnswer,
      figureUrl: finalFigureUrl,
      figureFileName: finalFigureUrl,
      imageUrl: finalFigureUrl,
      imagePath: finalFigureUrl,
      hasFigure: !!finalFigureUrl,
      isActive: formIsActive,
      updatedAt: now,
      createdAt: editingQuestion?.createdAt || now
    };

    try {
      // 1. Save locally first (ensuring full offline capability!)
      await saveSingleLocalQuestion(data);
      
      if (modalMode === 'add') {
        setQuestions(prev => [...prev, data].sort((a, b) => a.questionNumber - b.questionNumber));
        showToast('નવો પ્રશ્ન સફળતાપૂર્વક ઉમેરાયો!', 'success');
      } else {
        setQuestions(prev => prev.map(q => q.questionId === docId ? data : q).sort((a, b) => a.questionNumber - b.questionNumber));
        showToast('પ્રશ્ન સફળતાપૂર્વક અપડેટ થયો!', 'success');
      }
      setIsModalOpen(false);

      // 2. Attempt background sync to Firestore
      try {
        await runWithRetry(() => setDoc(doc(db, 'questions', docId), data), 1, 1000);
      } catch (fsErr) {
        console.warn("Firestore save sync failed (offline mode):", fsErr);
      }
    } catch (err: any) {
      showToast('સાચવવામાં ભૂલ: ' + err.message, 'error');
    } finally {
      setIsUploading(false);
    }
  };

  // Filtering calculations
  const filteredQuestions = questions.filter(q => {
    const sTerm = searchTerm.toLowerCase();
    const matchesSearch = 
      q.questionEnglish.toLowerCase().includes(sTerm) ||
      q.questionGujarati.toLowerCase().includes(sTerm) ||
      q.questionNumber.toString().includes(sTerm);
    
    const matchesTrade = filterTrade === 'All' || q.trade === filterTrade;
    const matchesSubject = filterSubject === 'All' || (
      filterSubject === 'WCS & ED'
        ? (q.subject === 'WCS & ED' || q.subject === 'Workshop Calc & Sci' || q.subject === 'Engineering Drawing' || q.subject === 'wcs_ed' || q.subject === 'wcs' || q.subject === 'ed')
        : q.subject === filterSubject
    );
    const matchesYear = filterYear === 'All' || q.trainingYear === filterYear;
    const matchesFigure = filterHasFigure === null || q.hasFigure === filterHasFigure;

    return matchesSearch && matchesTrade && matchesSubject && matchesYear && matchesFigure;
  });

  // Pagination calculations
  const totalPages = Math.ceil(filteredQuestions.length / itemsPerPage) || 1;
  const paginatedQuestions = filteredQuestions.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className="space-y-6 font-sans text-slate-800">
      {/* Toast Messages */}
      <AnimatePresence>
        {successMsg && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-6 right-6 z-50 bg-emerald-600 text-white px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2 text-xs font-semibold"
          >
            <CheckCircle2 size={16} />
            <span>{successMsg}</span>
          </motion.div>
        )}
        {error && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-6 right-6 z-50 bg-rose-600 text-white px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2 text-xs font-semibold"
          >
            <AlertCircle size={16} />
            <span>{error}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Control Panel / Filter bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h2 className="text-lg font-bold flex items-center gap-2 text-slate-800">
              <Settings className="w-5 h-5 text-slate-600" />
              <span>પ્રશ્ન બેંક સંચાલન (Question Bank Admin)</span>
            </h2>
            <p className="text-xs text-slate-500">
              ડેટાબેઝના પ્રશ્નો ઉમેરો, સંપાદિત કરો અને સક્રિય સ્થિતિ સેટ કરો ({questions.length} કુલ પ્રશ્નો)
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={fetchQuestions}
              disabled={isLoading}
              className="px-3 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-slate-600 flex items-center gap-1 text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
              <span>રીફ્રેશ</span>
            </button>
            <button
              onClick={() => {
                setImportStep('upload');
                setImportFile(null);
                setParsedRows([]);
                setImportStats({
                  total: 0,
                  valid: 0,
                  invalid: 0,
                  duplicates: 0,
                  excelDuplicates: 0,
                  ready: 0
                });
                setIsImportModalOpen(true);
              }}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl flex items-center gap-1.5 text-xs font-bold shadow-md transition-all active:scale-95 cursor-pointer"
            >
              <FileSpreadsheet size={15} />
              <span>Excel માંથી Import (Excel Import)</span>
            </button>
            <button
              onClick={openAddModal}
              className="px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl flex items-center gap-1.5 text-xs font-bold shadow-md transition-all active:scale-95 cursor-pointer"
            >
              <Plus size={15} />
              <span>નવો પ્રશ્ન (Add Question)</span>
            </button>
            <button
              onClick={() => setIsCleanupModalOpen(true)}
              className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl flex items-center gap-1.5 text-xs font-bold shadow-md transition-all active:scale-95 cursor-pointer"
            >
              <AlertTriangle size={15} />
              <span>જૂના ES પ્રશ્નો કાઢી નાખો (ES Cleanup)</span>
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 pt-2 border-t border-slate-50">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              placeholder="શોધો (નંબર કે પ્રશ્નથી)..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-slate-500"
            />
          </div>

          <div>
            <select
              value={filterTrade}
              onChange={(e) => { setFilterTrade(e.target.value); setCurrentPage(1); }}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-slate-500"
            >
              <option value="All">તમામ ટ્રેડ (Trade: All)</option>
              <option value="Welder">Welder</option>
              <option value="Electrician">Electrician</option>
              <option value="Fitter">Fitter</option>
            </select>
          </div>

          <div>
            <select
              value={filterSubject}
              onChange={(e) => { setFilterSubject(e.target.value); setCurrentPage(1); }}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-slate-500"
            >
              <option value="All">તમામ વિષય (Subject: All)</option>
              <option value="Trade Theory">Trade Theory</option>
              <option value="WCS & ED">WCS & ED</option>
              <option value="Employability Skills">Employability Skills</option>
            </select>
          </div>

          <div>
            <select
              value={filterYear}
              onChange={(e) => { setFilterYear(e.target.value); setCurrentPage(1); }}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-slate-500"
            >
              <option value="All">તમામ વર્ષ (Year: All)</option>
              <option value="1st Year">1st Year</option>
              <option value="2nd Year">2nd Year</option>
            </select>
          </div>

          <div>
            <select
              value={filterHasFigure === null ? 'All' : filterHasFigure ? 'Yes' : 'No'}
              onChange={(e) => {
                const val = e.target.value;
                setFilterHasFigure(val === 'All' ? null : val === 'Yes');
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-slate-500"
            >
              <option value="All">તમામ (With/Without Diagrams)</option>
              <option value="Yes">માત્ર ડાયાગ્રામવાળા (Has Diagram)</option>
              <option value="No">ડાયાગ્રામ વગરના (No Diagram)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Questions Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-slate-500 flex flex-col items-center justify-center gap-3">
            <RefreshCw className="animate-spin w-8 h-8 text-slate-600" />
            <p className="text-xs font-semibold">પ્રશ્ન બેંક લોડ થઈ રહી છે...</p>
          </div>
        ) : filteredQuestions.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            કોઈ પ્રશ્નો મળ્યા નથી (No questions found)
          </div>
        ) : (
          <div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[900px]">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100 text-slate-600 text-xs font-bold font-sans">
                    <th className="p-4 w-16 text-center">નંબર</th>
                    <th className="p-4 w-[40%]">પ્રશ્ન વિગત (Question details)</th>
                    <th className="p-4">ટ્રેડ અને વિષય</th>
                    <th className="p-4">વિકલ્પો અને સાચો ઉત્તર</th>
                    <th className="p-4 text-center">આકૃતિ</th>
                    <th className="p-4 text-center">સ્થિતિ (Status)</th>
                    <th className="p-4 text-center">ક્રિયાઓ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                  {paginatedQuestions.map((q, idx) => (
                    <tr key={`${q.questionId}-${idx}`} className="hover:bg-slate-50/40 transition-colors">
                      {/* Question Number */}
                      <td className="p-4 text-center font-bold font-mono text-slate-500 text-sm">
                        {q.questionNumber}
                      </td>

                      {/* Question Texts */}
                      <td className="p-4">
                        <div className="space-y-1.5">
                          <div className="font-bold text-slate-800 text-xs leading-relaxed">
                            {q.questionGujarati}
                          </div>
                          <div className="text-slate-500 font-medium italic leading-relaxed border-t border-slate-50 pt-1">
                            {q.questionEnglish}
                          </div>
                        </div>
                      </td>

                      {/* Category metadata */}
                      <td className="p-4 font-semibold text-slate-600">
                        <div className="space-y-1">
                          <span className="px-2 py-0.5 bg-slate-100 rounded text-slate-700 text-[10px] uppercase font-bold">
                            {q.trade}
                          </span>
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            {q.subject} ({q.trainingYear})
                          </div>
                        </div>
                      </td>

                      {/* Options & correct answer */}
                      <td className="p-4 font-medium text-slate-600">
                        <div className="space-y-1 max-w-xs">
                          <div className={`p-1 rounded text-[10px] ${q.correctAnswer === 'A' ? 'bg-emerald-50 text-emerald-800 font-bold border border-emerald-100' : 'text-slate-500'}`}>
                            A: {q.optionA_Gujarati || q.optionA_English}
                          </div>
                          <div className={`p-1 rounded text-[10px] ${q.correctAnswer === 'B' ? 'bg-emerald-50 text-emerald-800 font-bold border border-emerald-100' : 'text-slate-500'}`}>
                            B: {q.optionB_Gujarati || q.optionB_English}
                          </div>
                          <div className={`p-1 rounded text-[10px] ${q.correctAnswer === 'C' ? 'bg-emerald-50 text-emerald-800 font-bold border border-emerald-100' : 'text-slate-500'}`}>
                            C: {q.optionC_Gujarati || q.optionC_English}
                          </div>
                          <div className={`p-1 rounded text-[10px] ${q.correctAnswer === 'D' ? 'bg-emerald-50 text-emerald-800 font-bold border border-emerald-100' : 'text-slate-500'}`}>
                            D: {q.optionD_Gujarati || q.optionD_English}
                          </div>
                        </div>
                      </td>

                      {/* Has figure indicator */}
                      <td className="p-4 text-center">
                        {q.hasFigure ? (
                          <div className="inline-flex flex-col items-center gap-1">
                            <img 
                              src={getSrcPath(q.figureUrl)} 
                              alt={`Q${q.questionNumber} Figure`} 
                              className="w-12 h-12 object-contain bg-slate-50 border border-slate-200 rounded shadow-sm hover:scale-105 transition-transform cursor-pointer"
                              onClick={() => openEditModal(q)}
                              referrerPolicy="no-referrer"
                            />
                            <span className="text-[9px] text-slate-400 font-mono truncate max-w-[80px]" title={q.figureUrl}>
                              {q.figureUrl.startsWith('data:') ? 'Custom Image' : q.figureUrl.split('/').pop()}
                            </span>
                          </div>
                        ) : (
                          <button
                            onClick={() => openEditModal(q)}
                            className="px-2 py-1.5 border border-dashed border-slate-300 hover:border-slate-500 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-600 inline-flex items-center gap-1 text-[10px] font-bold cursor-pointer transition-colors"
                          >
                            <Plus size={11} />
                            <span>Upload Figure</span>
                          </button>
                        )}
                      </td>

                      {/* Active Toggle */}
                      <td className="p-4 text-center">
                        <button
                          onClick={() => handleToggleActive(q.questionId, q.isActive)}
                          className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border transition-colors cursor-pointer ${
                            q.isActive 
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100' 
                              : 'bg-slate-50 text-slate-400 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {q.isActive ? 'Active (સક્રિય)' : 'Inactive (બંધ)'}
                        </button>
                      </td>

                      {/* Actions */}
                      <td className="p-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => openEditModal(q)}
                            className="p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-800 rounded-lg transition-colors inline-flex"
                            title="સંપાદન (Edit)"
                          >
                            <Edit size={14} />
                          </button>
                          <button
                            onClick={() => handleDeleteQuestion(q.questionId)}
                            className="p-1 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors inline-flex"
                            title="ડિલીટ (Delete)"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            <div className="p-4 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs text-slate-500 font-semibold">
                કુલ {filteredQuestions.length} માંથી {(currentPage - 1) * itemsPerPage + 1} થી {Math.min(currentPage * itemsPerPage, filteredQuestions.length)} પ્રશ્નો દર્શાવે છે
              </span>

              <div className="flex gap-1">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                >
                  <ChevronLeft size={14} />
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                  <button
                    key={p}
                    onClick={() => setCurrentPage(p)}
                    className={`px-2.5 py-1 text-xs font-bold rounded-lg ${currentPage === p ? 'bg-slate-800 text-white' : 'border border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                  >
                    {p}
                  </button>
                ))}
                <button
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Modal Popup */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-3xl border border-slate-100 shadow-2xl w-full max-w-3xl overflow-hidden max-h-[90vh] flex flex-col"
          >
            {/* Modal Header */}
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <div>
                <h3 className="text-sm font-bold text-slate-800">
                  {modalMode === 'add' ? 'નવો પ્રશ્ન ઉમેરો (Create Question)' : 'પ્રશ્ન સંપાદિત કરો (Edit Question)'}
                </h3>
                <p className="text-[11px] text-slate-500">સાચવતા પહેલા બધી વિગતો અને સાચો વિકલ્પ ચકાસી લો.</p>
              </div>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 hover:bg-slate-200 rounded-lg text-slate-500 hover:text-slate-800"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Body Form */}
            <form onSubmit={handleFormSubmit} className="p-6 overflow-y-auto space-y-4 flex-1 text-xs">
              
              {/* Question metadata row */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div>
                  <label className="block text-slate-600 font-bold mb-1">પ્રશ્ન નંબર (Question No.)</label>
                  <input
                    type="number"
                    value={formQuestionNumber}
                    onChange={(e) => setFormQuestionNumber(parseInt(e.target.value) || 1)}
                    className="w-full px-3 py-1.5 border rounded-lg focus:outline-none focus:border-slate-500 font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="block text-slate-600 font-bold mb-1">ટ્રેડ (Trade)</label>
                  <select
                    value={formTrade}
                    onChange={(e) => setFormTrade(e.target.value)}
                    className="w-full px-3 py-1.5 border rounded-lg focus:outline-none focus:border-slate-500"
                  >
                    <option value="Welder">Welder</option>
                    <option value="Electrician">Electrician</option>
                    <option value="Fitter">Fitter</option>
                    <option value="All">All</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-600 font-bold mb-1">વર્ષ (Year)</label>
                  <select
                    value={formYear}
                    onChange={(e) => setFormYear(e.target.value)}
                    className="w-full px-3 py-1.5 border rounded-lg focus:outline-none focus:border-slate-500"
                  >
                    <option value="1st Year">1st Year</option>
                    <option value="2nd Year">2nd Year</option>
                    <option value="All">All</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-600 font-bold mb-1">વિષય (Subject)</label>
                  <select
                    value={formSubject}
                    onChange={(e) => setFormSubject(e.target.value)}
                    className="w-full px-3 py-1.5 border rounded-lg focus:outline-none focus:border-slate-500"
                  >
                    <option value="Trade Theory">Trade Theory</option>
                    <option value="WCS & ED">WCS & ED</option>
                    <option value="Employability Skills">Employability Skills</option>
                  </select>
                </div>
              </div>

              {/* Question text side by side */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-600 font-bold mb-1">પ્રશ્ન લખાણ (Gujarati) <span className="text-rose-500">*</span></label>
                  <textarea
                    value={formQuestionGuj}
                    onChange={(e) => setFormQuestionGuj(e.target.value)}
                    rows={3}
                    placeholder="આકૃતિમાં દર્શાવેલ..."
                    className="w-full px-3 py-1.5 border rounded-lg focus:outline-none focus:border-slate-500 leading-relaxed font-semibold text-slate-800"
                    required
                  />
                </div>
                <div>
                  <label className="block text-slate-600 font-bold mb-1">Question Text (English) <span className="text-rose-500">*</span></label>
                  <textarea
                    value={formQuestionEng}
                    onChange={(e) => setFormQuestionEng(e.target.value)}
                    rows={3}
                    placeholder="What is the name of the defect shown..."
                    className="w-full px-3 py-1.5 border rounded-lg focus:outline-none focus:border-slate-500 leading-relaxed text-slate-600 italic"
                    required
                  />
                </div>
              </div>

              {/* Option A & B */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-50 pt-3">
                <div className="space-y-3">
                  <div className="font-bold text-slate-700">વિકલ્પ A (Option A)</div>
                  <input
                    type="text"
                    value={formOptAGuj}
                    onChange={(e) => setFormOptAGuj(e.target.value)}
                    placeholder="વિકલ્પ A ગુજરાતી"
                    className="w-full px-3 py-1.5 border rounded-lg focus:outline-none focus:border-slate-500 font-semibold"
                  />
                  <input
                    type="text"
                    value={formOptAEng}
                    onChange={(e) => setFormOptAEng(e.target.value)}
                    placeholder="Option A English"
                    className="w-full px-3 py-1.5 border rounded-lg focus:outline-none focus:border-slate-500 italic"
                  />
                </div>
                <div className="space-y-3">
                  <div className="font-bold text-slate-700">વિકલ્પ B (Option B)</div>
                  <input
                    type="text"
                    value={formOptBGuj}
                    onChange={(e) => setFormOptBGuj(e.target.value)}
                    placeholder="વિકલ્પ B ગુજરાતી"
                    className="w-full px-3 py-1.5 border rounded-lg focus:outline-none focus:border-slate-500 font-semibold"
                  />
                  <input
                    type="text"
                    value={formOptBEng}
                    onChange={(e) => setFormOptBEng(e.target.value)}
                    placeholder="Option B English"
                    className="w-full px-3 py-1.5 border rounded-lg focus:outline-none focus:border-slate-500 italic"
                  />
                </div>
              </div>

              {/* Option C & D */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-50 pt-3">
                <div className="space-y-3">
                  <div className="font-bold text-slate-700">વિકલ્પ C (Option C)</div>
                  <input
                    type="text"
                    value={formOptCGuj}
                    onChange={(e) => setFormOptCGuj(e.target.value)}
                    placeholder="વિકલ્પ C ગુજરાતી"
                    className="w-full px-3 py-1.5 border rounded-lg focus:outline-none focus:border-slate-500 font-semibold"
                  />
                  <input
                    type="text"
                    value={formOptCEng}
                    onChange={(e) => setFormOptCEng(e.target.value)}
                    placeholder="Option C English"
                    className="w-full px-3 py-1.5 border rounded-lg focus:outline-none focus:border-slate-500 italic"
                  />
                </div>
                <div className="space-y-3">
                  <div className="font-bold text-slate-700">વિકલ્પ D (Option D)</div>
                  <input
                    type="text"
                    value={formOptDGuj}
                    onChange={(e) => setFormOptDGuj(e.target.value)}
                    placeholder="વિકલ્પ D ગુજરાતી"
                    className="w-full px-3 py-1.5 border rounded-lg focus:outline-none focus:border-slate-500 font-semibold"
                  />
                  <input
                    type="text"
                    value={formOptDEng}
                    onChange={(e) => setFormOptDEng(e.target.value)}
                    placeholder="Option D English"
                    className="w-full px-3 py-1.5 border rounded-lg focus:outline-none focus:border-slate-500 italic"
                  />
                </div>
              </div>

              {/* Correct answer & Figure settings */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-50 pt-3">
                <div>
                  <label className="block text-slate-600 font-bold mb-1">સાચો ઉત્તર (Correct Option)</label>
                  <select
                    value={formCorrectAnswer}
                    onChange={(e) => setFormCorrectAnswer(e.target.value as 'A' | 'B' | 'C' | 'D')}
                    className="w-full px-3 py-1.5 border rounded-lg focus:outline-none focus:border-slate-500 font-mono font-bold text-emerald-700"
                  >
                    <option value="A">A</option>
                    <option value="B">B</option>
                    <option value="C">C</option>
                    <option value="D">D</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-600 font-bold mb-1">પ્રશ્ન સક્રિય રાખવો છે (Is Active?)</label>
                  <div className="flex items-center gap-2 mt-2">
                    <input
                      type="checkbox"
                      id="form-is-active"
                      checked={formIsActive}
                      onChange={(e) => setFormIsActive(e.target.checked)}
                      className="w-4 h-4 text-emerald-600 border-gray-300 rounded focus:ring-emerald-500 cursor-pointer"
                    />
                    <label htmlFor="form-is-active" className="font-bold text-slate-700 cursor-pointer">
                      પ્રશ્ન સક્રિય (Active) રાખવો છે
                    </label>
                  </div>
                </div>
              </div>

              {/* Figure Management Section */}
              <div className="border-t border-slate-100 pt-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-700 text-xs flex items-center gap-1">
                    <ImageIcon className="w-4 h-4 text-slate-500" />
                    <span>આકૃતિ વ્યવસ્થાપન (Figure Management)</span>
                  </span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      id="form-has-figure"
                      checked={formHasFigure}
                      onChange={(e) => {
                        setFormHasFigure(e.target.checked);
                        if (!e.target.checked) {
                          setSelectedFile(null);
                          setImagePreviewUrl(null);
                        }
                      }}
                      className="w-4 h-4 text-slate-800 border-gray-300 rounded focus:ring-slate-500 cursor-pointer"
                    />
                    <label htmlFor="form-has-figure" className="font-semibold text-slate-600 text-xs cursor-pointer">
                      આકૃતિ સામેલ છે (Has Figure)
                    </label>
                  </div>
                </div>

                {formHasFigure && (
                  <div className="bg-slate-50 border border-slate-200/60 rounded-2xl p-4 space-y-4">
                    {/* Preview Area */}
                    {(imagePreviewUrl || formFigureUrl) ? (
                      <div className="flex flex-col sm:flex-row items-center gap-4 bg-white p-3 rounded-xl border border-slate-100 shadow-sm">
                        <div className="relative w-32 h-32 bg-slate-50 border border-slate-150 rounded-lg overflow-hidden flex items-center justify-center">
                          <img
                            src={imagePreviewUrl || getSrcPath(formFigureUrl)}
                            alt="Figure preview"
                            className="w-full h-full object-contain"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                        <div className="flex-1 space-y-2 text-left">
                          <div>
                            <span className="px-2 py-0.5 bg-slate-100 text-slate-600 font-bold text-[9px] rounded uppercase tracking-wide">
                              {imagePreviewUrl ? "સેવ કર્યા વિનાનું પ્રિવ્યુ (Unsaved Preview)" : "હાલનું ચિત્ર (Current Image)"}
                            </span>
                            <div className="text-[11px] font-mono text-slate-500 mt-1 truncate max-w-xs" title={selectedFile?.name || formFigureUrl}>
                              {selectedFile ? `ફાઈલ: ${selectedFile.name}` : `માર્ગ: ${formFigureUrl}`}
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            <label className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-[10px] font-bold cursor-pointer inline-flex items-center gap-1 transition-colors">
                              <Plus size={12} />
                              <span>ચિત્ર બદલો (Replace Image)</span>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={handleFileChange}
                                className="hidden"
                              />
                            </label>

                            <button
                              type="button"
                              onClick={handleRemoveFigure}
                              className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-[10px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
                            >
                              <Trash2 size={12} />
                              <span>દૂર કરો (Remove Image)</span>
                            </button>

                            {selectedFile && (
                              <button
                                type="button"
                                onClick={handleCancelNewImage}
                                className="px-3 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-lg text-[10px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
                              >
                                <X size={12} />
                                <span>રદ કરો (Cancel Selection)</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ) : (
                      // No image assigned yet
                      <div className="border-2 border-dashed border-slate-200 hover:border-slate-400 bg-white hover:bg-slate-50/50 rounded-2xl p-6 transition-all">
                        <label className="flex flex-col items-center justify-center gap-2 cursor-pointer">
                          <ImageIcon className="w-8 h-8 text-slate-400" />
                          <span className="text-xs font-bold text-slate-600">આકૃતિ ફાઈલ સિલેક્ટ કરવા અહીં ક્લિક કરો</span>
                          <span className="text-[10px] text-slate-400">મોબાઈલ ગેલેરી અથવા કૅમેરાથી ફોટો પસંદ કરો</span>
                          <span className="mt-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[10px] font-bold transition-colors">
                            ચિત્ર પસંદ કરો (Select Image)
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleFileChange}
                            className="hidden"
                          />
                        </label>
                      </div>
                    )}

                    {/* Manual Override Option */}
                    <div className="flex items-center gap-2 pt-2 border-t border-slate-150">
                      <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">મેન્યુઅલ પાથ (Manual Path / Figure ID):</span>
                      <input
                        type="text"
                        value={formFigureUrl}
                        onChange={(e) => setFormFigureUrl(e.target.value)}
                        placeholder="ઉદા. welder_q9 (મેન્યુઅલ એન્ટ્રી)"
                        className="flex-1 px-3 py-1 border rounded-lg focus:outline-none focus:border-slate-500 font-mono text-[11px]"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Status active and action row */}
              <div className="border-t border-slate-100 pt-4 flex justify-end items-center bg-slate-50/50 -mx-6 -mb-6 p-4">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    disabled={isUploading}
                    className="px-4 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl font-bold text-slate-600 disabled:opacity-50 cursor-pointer"
                  >
                    રદ કરો (Cancel)
                  </button>
                  <button
                    type="submit"
                    disabled={isUploading}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl font-bold shadow-md flex items-center gap-1.5 disabled:opacity-75 cursor-pointer"
                  >
                    {isUploading && <RefreshCw size={14} className="animate-spin" />}
                    <span>{isUploading ? 'અપલોડ થઈ રહ્યું છે...' : 'સેવ કરો (Save Question)'}</span>
                  </button>
                </div>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* ES Cleanup Modal */}
      {isCleanupModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-3xl border border-slate-100 shadow-2xl w-full max-w-md overflow-hidden flex flex-col text-xs text-slate-800 font-sans"
          >
            {/* Header */}
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-rose-50">
              <h3 className="text-sm font-bold text-rose-800 flex items-center gap-1.5">
                <AlertTriangle className="w-5 h-5" />
                <span>જૂના ES પ્રશ્નો કાઢી નાખો (Employability Skills Cleanup)</span>
              </h3>
              <button 
                onClick={() => setIsCleanupModalOpen(false)}
                className="p-1.5 hover:bg-rose-100 rounded-lg text-rose-700 hover:text-rose-900 cursor-pointer"
                disabled={isCleaningUp}
              >
                <X size={16} />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 space-y-4">
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-2xl flex items-start gap-2 text-amber-800 leading-normal">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold mb-1">મહત્વપૂર્ણ ચેતવણી (Critical Warning):</p>
                  <p>આ ક્રિયા ફક્ત <strong>Employability Skills (ES)</strong> વિષયના જૂના પ્રશ્નોને જ ડેટાબેઝમાંથી કાઢી નાખશે.</p>
                  <p className="mt-1 font-semibold text-rose-700">Trade Theory અને WCS & ED ના પ્રશ્નોને કોઈ પણ અસર થશે નહીં.</p>
                </div>
              </div>

              <div className="space-y-1 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                <div className="flex justify-between items-center text-slate-600">
                  <span>કુલ ES પ્રશ્નો (Current ES Questions):</span>
                  <span className="font-bold text-slate-850 text-sm">
                    {questions.filter(q => q.subject === 'Employability Skills').length}
                  </span>
                </div>
                <div className="flex justify-between items-center text-slate-600">
                  <span>અન્ય પ્રશ્નો (Trade Theory, WCS & ED):</span>
                  <span className="font-bold text-slate-850 text-sm">
                    {questions.filter(q => q.subject !== 'Employability Skills').length}
                  </span>
                </div>
              </div>

              <div className="text-slate-700 space-y-1 text-[11px] leading-relaxed">
                <p className="font-bold text-rose-600 text-xs">
                  "Are you sure you want to delete all existing ES questions? This action cannot be undone."
                </p>
                <p className="text-slate-500">
                  શું તમે ખરેખર બધા વર્તમાન ES પ્રશ્નો કાઢી નાખવા માંગો છો? આ ક્રિયા પછી પાછી ખેંચી શકાશે નહીં.
                </p>
              </div>

              {/* Safety Checkbox */}
              <label className="flex items-start gap-2.5 p-3 bg-rose-50/40 rounded-xl border border-rose-100/50 cursor-pointer select-none">
                <input 
                  type="checkbox" 
                  id="safetyCheckbox"
                  className="mt-0.5 rounded border-slate-300 text-rose-600 focus:ring-rose-500 w-4 h-4 cursor-pointer"
                />
                <span className="text-[10px] text-rose-800 font-medium leading-tight">
                  હું સમજું છું કે આ ક્રિયા કાયમી છે અને બધા ES પ્રશ્નો કાયમ માટે કાઢી નાખવામાં આવશે. (I understand that this action is permanent.)
                </span>
              </label>
            </div>

            {/* Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsCleanupModalOpen(false)}
                disabled={isCleaningUp}
                className="px-4 py-2 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-xl font-bold transition-all disabled:opacity-50 cursor-pointer"
              >
                રદ કરો (Cancel)
              </button>
              <button
                type="button"
                onClick={() => {
                  const cb = document.getElementById('safetyCheckbox') as HTMLInputElement;
                  if (!cb || !cb.checked) {
                    showToast("કૃપા કરીને પૂર્વે આપેલ ચેકબોક્સ પર ટીક કરીને મંજૂરી આપો.", "error");
                    return;
                  }
                  handleCleanupES();
                }}
                disabled={isCleaningUp}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold transition-all shadow-md active:scale-95 flex items-center gap-1 disabled:opacity-50 cursor-pointer"
              >
                {isCleaningUp && <RefreshCw size={13} className="animate-spin" />}
                <span>હા, પ્રશ્નો કાઢી નાખો (Delete ES Questions)</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Excel Import Modal */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-3xl border border-slate-100 shadow-2xl w-full max-w-4xl overflow-hidden max-h-[90vh] flex flex-col text-xs text-slate-800 font-sans"
          >
            {/* Modal Header */}
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-emerald-50">
              <div>
                <h3 className="text-sm font-bold text-emerald-800 flex items-center gap-1.5">
                  <FileSpreadsheet className="w-5 h-5" />
                  <span>Excel ફાઈલમાંથી પ્રશ્નો Import કરો (Excel Question Importer)</span>
                </h3>
                <p className="text-[11px] text-emerald-600 font-medium">
                  એક્સેલ શીટ અપલોડ કરીને સેંકડો પ્રશ્નો એકસાથે ડેટાબેઝમાં સુરક્ષિત આયાત કરો.
                </p>
              </div>
              <button 
                onClick={() => {
                  if (importStep === 'importing') {
                    showToast("આયાત ચાલુ છે, અત્યારે બંધ કરી શકાશે નહીં.", "error");
                    return;
                  }
                  setIsImportModalOpen(false);
                }}
                className="p-1.5 hover:bg-emerald-100 rounded-lg text-emerald-700 hover:text-emerald-900 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto flex-1 space-y-5">
              {importStep === 'upload' && (
                <div className="space-y-4">
                  {/* Drag and drop zone */}
                  <div
                    onDragOver={handleDragOverExcel}
                    onDragLeave={handleDragLeaveExcel}
                    onDrop={handleDropExcel}
                    onClick={() => document.getElementById('excelFileInput')?.click()}
                    className={`border-2 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-colors ${
                      isDraggingExcel 
                        ? 'border-emerald-500 bg-emerald-50/50 text-emerald-700' 
                        : 'border-slate-200 hover:border-slate-300 bg-slate-50 text-slate-500'
                    }`}
                  >
                    <UploadCloud className={`w-12 h-12 mb-3 ${isDraggingExcel ? 'text-emerald-500' : 'text-slate-400'}`} />
                    <p className="font-bold text-slate-700 mb-1">
                      એક્સેલ ફાઈલ અહીં ડ્રેગ-એન્ડ-ડ્રોપ કરો અથવા ક્લિક કરો
                    </p>
                    <p className="text-[10px] text-slate-400">
                      માત્ર .xlsx અથવા .xls ફોર્મેટ સ્વીકાર્ય છે (મહત્તમ ૧૦ MB)
                    </p>
                    <input
                      id="excelFileInput"
                      type="file"
                      accept=".xlsx, .xls"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) parseExcelAndValidate(file);
                      }}
                      className="hidden"
                    />
                  </div>

                  {/* Required Column Reference Guide */}
                  <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 space-y-2">
                    <h4 className="font-bold text-slate-700 flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-slate-500" />
                      <span>આવશ્યક એક્સેલ કોલમ બંધારણ (Required Columns Format)</span>
                    </h4>
                    <p className="text-[10px] text-slate-500 leading-relaxed">
                      આયાત સફળ થવા માટે તમારી એક્સેલ શીટમાં નીચે મુજબની કોલમ્સ પ્રથમ રો (Row 1) માં હોવી ફરજિયાત છે:
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 pt-1 font-mono text-[10px]">
                      <div className="p-1.5 bg-white rounded border border-slate-200 text-slate-700 font-bold truncate">QuestionNo</div>
                      <div className="p-1.5 bg-white rounded border border-slate-200 text-slate-700 font-bold truncate">Trade</div>
                      <div className="p-1.5 bg-white rounded border border-slate-200 text-slate-700 font-bold truncate">Subject</div>
                      <div className="p-1.5 bg-white rounded border border-slate-200 text-slate-700 font-bold truncate">Year</div>
                      <div className="p-1.5 bg-white rounded border border-slate-200 text-slate-700 font-bold truncate">QuestionEnglish</div>
                      <div className="p-1.5 bg-white rounded border border-slate-200 text-slate-700 font-bold truncate">QuestionGujarati</div>
                      <div className="p-1.5 bg-white rounded border border-slate-200 text-slate-700 font-bold truncate">OptionAEnglish</div>
                      <div className="p-1.5 bg-white rounded border border-slate-200 text-slate-700 font-bold truncate">OptionAGujarati</div>
                      <div className="p-1.5 bg-white rounded border border-slate-200 text-slate-700 font-bold truncate">OptionBEnglish</div>
                      <div className="p-1.5 bg-white rounded border border-slate-200 text-slate-700 font-bold truncate">OptionBGujarati</div>
                      <div className="p-1.5 bg-white rounded border border-slate-200 text-slate-700 font-bold truncate">OptionCEnglish</div>
                      <div className="p-1.5 bg-white rounded border border-slate-200 text-slate-700 font-bold truncate">OptionCGujarati</div>
                      <div className="p-1.5 bg-white rounded border border-slate-200 text-slate-700 font-bold truncate">OptionDEnglish</div>
                      <div className="p-1.5 bg-white rounded border border-slate-200 text-slate-700 font-bold truncate">OptionDGujarati</div>
                      <div className="p-1.5 bg-white rounded border border-slate-200 text-slate-700 font-bold truncate">CorrectAnswer</div>
                      <div className="p-1.5 bg-white bg-slate-50 rounded border border-dashed border-slate-200 text-slate-400 truncate">HasFigure (વૈકલ્પિક)</div>
                      <div className="p-1.5 bg-white bg-slate-50 rounded border border-dashed border-slate-200 text-slate-400 truncate">FigureID (વૈકલ્પિક)</div>
                      <div className="p-1.5 bg-white bg-slate-50 rounded border border-dashed border-slate-200 text-slate-400 truncate">Active (વૈકલ્પિક)</div>
                    </div>
                    <div className="text-[10px] text-amber-600 font-semibold bg-amber-50 p-2 rounded-lg border border-amber-100 mt-2">
                      નોંધ: CorrectAnswer ની વેલ્યુ માત્ર 'A', 'B', 'C' કે 'D' જ હોવી જોઈએ. Trade માત્ર 'Welder', 'Electrician', કે 'Fitter' જ હોવા જોઈએ.
                    </div>
                  </div>
                </div>
              )}

              {importStep === 'preview' && (
                <div className="space-y-4">
                  {/* Stats Cards */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="p-3 bg-blue-50 border border-blue-100 rounded-2xl">
                      <span className="text-[10px] text-blue-500 font-bold block uppercase tracking-wider">કુલ પ્રશ્નો (Total Rows)</span>
                      <span className="text-xl font-black text-blue-700">{importStats.total}</span>
                    </div>
                    <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-2xl">
                      <span className="text-[10px] text-emerald-500 font-bold block uppercase tracking-wider">લાયક પ્રશ્નો (Valid Rows)</span>
                      <span className="text-xl font-black text-emerald-700">{importStats.valid}</span>
                    </div>
                    <div className="p-3 bg-amber-50 border border-amber-100 rounded-2xl">
                      <span className="text-[10px] text-amber-500 font-bold block uppercase tracking-wider">હાલના ડુપ્લિકેટ (DB Duplicates)</span>
                      <span className="text-xl font-black text-amber-700">{importStats.duplicates}</span>
                    </div>
                    <div className="p-3 bg-rose-50 border border-rose-100 rounded-2xl">
                      <span className="text-[10px] text-rose-500 font-bold block uppercase tracking-wider">અમાન્ય પ્રશ્નો (Invalid Rows)</span>
                      <span className="text-xl font-black text-rose-700">{importStats.invalid}</span>
                    </div>
                  </div>

                  {/* Duplicate Handling Configuration */}
                  <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h4 className="font-bold text-slate-700">ડુપ્લિકેટ પ્રશ્નો માટે સેટિંગ (Duplicate Question Handling)</h4>
                      <p className="text-[10px] text-slate-500">
                        જો એક્સેલનો પ્રશ્ન નંબર ડેટાબેઝમાં પહેલેથી જ મોજૂદ હોય, તો શું કરવું?
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          setDuplicateHandling('skip');
                          updateReadyCount('skip');
                        }}
                        className={`px-3 py-1.5 rounded-xl font-bold border text-[11px] cursor-pointer transition-all ${
                          duplicateHandling === 'skip'
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        Skip Duplicate (ડુપ્લિકેટ સ્કીપ કરો)
                      </button>
                      <button
                        onClick={() => {
                          setDuplicateHandling('overwrite');
                          updateReadyCount('overwrite');
                        }}
                        className={`px-3 py-1.5 rounded-xl font-bold border text-[11px] cursor-pointer transition-all ${
                          duplicateHandling === 'overwrite'
                            ? 'bg-amber-600 text-white border-amber-600 shadow-md'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        Overwrite Duplicate (અપડેટ કરો)
                      </button>
                    </div>
                  </div>

                  {duplicateHandling === 'overwrite' && (
                    <div className="p-2.5 bg-amber-50 border border-amber-100 text-amber-800 rounded-xl flex items-center gap-2 text-[10px] font-semibold">
                      <AlertTriangle size={14} className="text-amber-600 shrink-0" />
                      <span>સાવધાની: Overwrite વિકલ્પ પસંદ કરવાથી ડેટાબેઝમાં પહેલેથી રહેલા પ્રશ્નોની વિગતો બદલાઈ જશે. (Existing questions will be updated!)</span>
                    </div>
                  )}

                  {/* Preview Table */}
                  <div className="space-y-2">
                    <h4 className="font-bold text-slate-700">આયાત પૂર્વાવલોકન (Question Import Preview Table)</h4>
                    <div className="border border-slate-150 rounded-2xl overflow-hidden max-h-60 overflow-y-auto">
                      <table className="w-full text-left border-collapse">
                        <thead className="bg-slate-100 sticky top-0 font-bold border-b border-slate-250 text-slate-700">
                          <tr>
                            <th className="p-2.5 text-center w-12">રો</th>
                            <th className="p-2.5 w-16">પ્રશ્ન ક્રમ</th>
                            <th className="p-2.5 w-20">ટ્રેડ</th>
                            <th className="p-2.5 w-24">વિષય</th>
                            <th className="p-2.5">ગુજરાતી પ્રશ્ન</th>
                            <th className="p-2.5 w-14 text-center">જવાબ</th>
                            <th className="p-2.5 w-32">સ્થિતિ</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {parsedRows.map((row, idx) => (
                            <tr key={`${row.rowNum}-${idx}`} className={`hover:bg-slate-50/50 ${row.errors.length > 0 ? 'bg-rose-50/20' : row.isDbDuplicate ? 'bg-amber-50/10' : ''}`}>
                              <td className="p-2.5 text-center font-mono text-slate-400">{row.rowNum}</td>
                              <td className="p-2.5 font-bold">{row.questionNumber}</td>
                              <td className="p-2.5">{row.trade}</td>
                              <td className="p-2.5 truncate max-w-[100px]" title={row.subject}>{row.subject}</td>
                              <td className="p-2.5 font-medium">
                                <div className="truncate max-w-sm" title={row.questionGujarati}>{row.questionGujarati}</div>
                                <div className="text-[10px] text-slate-400 truncate max-w-sm" title={row.questionEnglish}>{row.questionEnglish}</div>
                              </td>
                              <td className="p-2.5 text-center font-bold font-mono text-slate-600">{row.correctAnswer}</td>
                              <td className="p-2.5">
                                {row.errors.length > 0 ? (
                                  <div className="space-y-0.5">
                                    <span className="inline-flex px-1.5 py-0.5 bg-rose-100 text-rose-800 rounded text-[9px] font-bold">અમાન્ય (Invalid)</span>
                                    {row.errors.map((err, i) => (
                                      <div key={i} className="text-[9px] text-rose-600 font-medium leading-tight">{err}</div>
                                    ))}
                                  </div>
                                ) : row.isDbDuplicate ? (
                                  <div>
                                    <span className="inline-flex px-1.5 py-0.5 bg-amber-100 text-amber-800 rounded text-[9px] font-bold">ડુપ્લિકેટ (Exists)</span>
                                    <div className="text-[9px] text-amber-600 font-medium">{duplicateHandling === 'skip' ? 'આયાત નહીં થાય' : 'ઓવરરાઇટ થશે'}</div>
                                  </div>
                                ) : (
                                  <span className="inline-flex px-1.5 py-0.5 bg-emerald-100 text-emerald-800 rounded text-[9px] font-bold">તૈયાર (Valid)</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {importStep === 'importing' && (
                <div className="py-8 flex flex-col items-center justify-center space-y-4">
                  <RefreshCw className="w-10 h-10 text-emerald-600 animate-spin" />
                  <div className="text-center">
                    <h4 className="font-bold text-slate-700">પ્રશ્નો ડેટાબેઝમાં આયાત થઈ રહ્યા છે...</h4>
                    <p className="text-[10px] text-slate-500 mt-1">
                      આયાત પ્રક્રિયા દરમિયાન કૃપા કરીને વિન્ડો બંધ કરશો નહીં.
                    </p>
                  </div>
                  <div className="w-full max-w-md bg-slate-100 h-3 rounded-full overflow-hidden border border-slate-200">
                    <div 
                      className="bg-emerald-600 h-full rounded-full transition-all duration-300"
                      style={{ width: `${(importProgress / Math.max(1, parsedRows.filter(r => r.errors.length === 0 && (duplicateHandling === 'overwrite' || !r.isDbDuplicate)).length)) * 100}%` }}
                    />
                  </div>
                  <div className="font-mono text-xs font-bold text-slate-600">
                    આયાત પ્રગતિ: {importProgress} / {parsedRows.filter(r => r.errors.length === 0 && (duplicateHandling === 'overwrite' || !r.isDbDuplicate)).length} પ્રશ્નો
                  </div>
                </div>
              )}

              {importStep === 'summary' && (
                <div className="space-y-4 py-4">
                  <div className="flex flex-col items-center justify-center text-center space-y-2 mb-4">
                    <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600 border border-emerald-200">
                      <Check className="w-6 h-6 stroke-[3]" />
                    </div>
                    <h3 className="font-black text-slate-800 text-sm">પ્રશ્નો આયાત પ્રક્રિયા પૂર્ણ થઈ ગઈ છે!</h3>
                    <p className="text-[10px] text-slate-400">નીચે આયાત વિગતોનો સંપૂર્ણ સંક્ષિપ્ત રિપોર્ટ દર્શાવેલ છે.</p>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-5 gap-3 max-w-2xl mx-auto font-bold">
                    <div className="p-3 bg-slate-50 border border-slate-100 rounded-2xl text-center">
                      <span className="text-[9px] text-slate-400 font-bold block uppercase tracking-wider">કુલ પ્રક્રિયા (Processed)</span>
                      <span className="text-lg font-black text-slate-700">{importSummary.totalProcessed}</span>
                    </div>
                    <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-2xl text-center">
                      <span className="text-[9px] text-emerald-500 font-bold block uppercase tracking-wider">સફળ આયાત (Success)</span>
                      <span className="text-lg font-black text-emerald-700">{importSummary.success}</span>
                    </div>
                    <div className="p-3 bg-amber-50 border border-amber-100 rounded-2xl text-center">
                      <span className="text-[9px] text-amber-500 font-bold block uppercase tracking-wider">ડુપ્લિકેટ સ્કીપ (Skipped)</span>
                      <span className="text-lg font-black text-amber-700">{importSummary.skipped}</span>
                    </div>
                    <div className="p-3 bg-rose-50 border border-rose-100 rounded-2xl text-center">
                      <span className="text-[9px] text-rose-500 font-bold block uppercase tracking-wider">અમાન્ય સ્કીપ (Invalid)</span>
                      <span className="text-lg font-black text-rose-700">{importSummary.invalid}</span>
                    </div>
                    <div className="p-3 bg-red-50 border border-red-100 rounded-2xl text-center">
                      <span className="text-[9px] text-red-500 font-bold block uppercase tracking-wider">નિષ્ફળ (Failed)</span>
                      <span className="text-lg font-black text-red-700">{importSummary.failed}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-100 flex justify-end items-center bg-slate-50 gap-2">
              {importStep === 'upload' && (
                <button
                  type="button"
                  onClick={() => setIsImportModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-100 rounded-xl font-bold text-slate-600 cursor-pointer"
                >
                  બંધ કરો (Close)
                </button>
              )}

              {importStep === 'preview' && (
                <div className="flex justify-between w-full items-center">
                  <div className="text-[11px] font-bold text-slate-600">
                    આયાત માટે કુલ <span className="text-emerald-600 font-black text-xs">{importStats.ready}</span> પ્રશ્નો તૈયાર છે
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setImportFile(null);
                        setParsedRows([]);
                        setImportStep('upload');
                      }}
                      className="px-4 py-2 border border-slate-200 hover:bg-slate-100 rounded-xl font-bold text-slate-600 cursor-pointer"
                    >
                      ફરીથી પસંદ કરો (Back)
                    </button>
                    <button
                      type="button"
                      disabled={importStats.ready === 0 || importStats.invalid > 0}
                      onClick={() => {
                        startImportQuestions();
                      }}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl font-bold shadow-md flex items-center gap-1.5 cursor-pointer"
                    >
                      <CheckSquare size={14} />
                      <span>આયાત કરો (Import Questions)</span>
                    </button>
                  </div>
                </div>
              )}

              {importStep === 'importing' && (
                <div className="text-[11px] font-bold text-amber-600 animate-pulse">
                  કૃપા કરીને રાહ જુઓ, ડેટા સેવ થઈ રહ્યો છે... (Saving data, do not close)
                </div>
              )}

              {importStep === 'summary' && (
                <button
                  type="button"
                  onClick={() => {
                    fetchQuestions();
                    setIsImportModalOpen(false);
                  }}
                  className="px-5 py-2.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl font-black shadow-md cursor-pointer"
                >
                  રીફ્રેશ અને વિન્ડો બંધ કરો (Refresh & Close)
                </button>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};
