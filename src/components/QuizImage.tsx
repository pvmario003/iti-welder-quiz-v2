/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

interface QuizImageProps {
  type?: 'circuit' | 'vector' | 'triangle' | 'projection' | 'geometrical' | 'flowchart' | 'resistor' | 'caliper';
  hasFigure?: boolean;
  figureUrl?: string;
  figureFileName?: string;
  imageUrl?: string;
  imagePath?: string;
  questionText?: string;
}

export const QuizImage: React.FC<QuizImageProps> = ({ 
  type, 
  hasFigure, 
  figureUrl, 
  figureFileName,
  imageUrl,
  imagePath,
  questionText = ''
}) => {
  const rawRef = figureUrl || figureFileName || imageUrl || imagePath || '';

  const getSrcPath = (ref: string, tryRoot: boolean) => {
    if (!ref) return '';
    if (ref.startsWith('http://') || ref.startsWith('https://') || ref.startsWith('data:')) {
      return ref;
    }
    const hasExtension = /\.[a-zA-Z0-9]+$/.test(ref);
    const filenameWithExt = hasExtension ? ref : `${ref}.png`;
    return tryRoot ? `/${filenameWithExt}` : `/figures/${filenameWithExt}`;
  };

  const [tryRootPath, setTryRootPath] = React.useState(false);
  const [imgError, setImgError] = React.useState(false);

  React.useEffect(() => {
    setTryRootPath(false);
    setImgError(false);
  }, [rawRef, type]);

  if (!hasFigure && !type) return null;

  if (hasFigure) {
    if (!rawRef) {
      return (
        <div className="w-full flex flex-col items-center justify-center my-4 p-4 bg-slate-50 border border-slate-100 rounded-xl max-w-sm mx-auto text-center gap-1.5">
          <svg className="text-slate-400 w-5 h-5" fill="none" viewBox="0 0 240 160" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <span className="text-xs font-semibold text-slate-500">આકૃતિ ઉપલબ્ધ નથી (Figure unavailable)</span>
        </div>
      );
    }

    if (imgError) {
      return (
        <div className="w-full flex flex-col items-center justify-center my-4 p-4 bg-slate-50 border border-slate-100 rounded-xl max-w-sm mx-auto text-center gap-1.5">
          <svg className="text-slate-400 w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <span className="text-xs font-semibold text-slate-500">આકૃતિ ઉપલબ્ધ નથી (Figure unavailable)</span>
          <span className="text-[10px] font-mono text-slate-400">Reference: {rawRef}</span>
        </div>
      );
    }

    const currentSrc = getSrcPath(rawRef, tryRootPath);

    return (
      <div className="w-full flex flex-col items-center justify-center my-4 p-4 bg-white border border-slate-100 rounded-xl overflow-hidden shadow-sm max-w-sm mx-auto">
        <img 
          src={currentSrc} 
          alt={`Question Figure: ${rawRef}`}
          onError={() => {
            if (!tryRootPath) {
              setTryRootPath(true);
            } else {
              setImgError(true);
            }
          }}
          className="w-full h-auto max-h-[180px] object-contain rounded-lg"
          referrerPolicy="no-referrer"
        />
        <span className="text-[10px] font-mono text-slate-400 mt-2">આકૃતિ: {rawRef}</span>
      </div>
    );
  }

  return (
    <div className="w-full flex justify-center my-4 p-4 bg-slate-50 border border-slate-100 rounded-xl overflow-hidden shadow-sm max-w-sm mx-auto">
      {type === 'circuit' && (
        <svg viewBox="0 0 240 160" className="w-full h-auto max-h-[160px]" aria-label="Simple circuit diagram">
          {/* Wire loop */}
          <rect x="30" y="30" width="180" height="100" rx="4" fill="none" stroke="#475569" strokeWidth="2.5" />
          
          {/* DC Battery (Voltage V) */}
          <rect x="25" y="65" width="10" height="30" fill="white" />
          <line x1="20" y1="70" x2="40" y2="70" stroke="#0284c7" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="25" y1="80" x2="35" y2="80" stroke="#0284c7" strokeWidth="2" strokeLinecap="round" />
          <line x1="20" y1="90" x2="40" y2="90" stroke="#0284c7" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="25" y1="100" x2="35" y2="100" stroke="#0284c7" strokeWidth="2" strokeLinecap="round" />
          <text x="12" y="85" fill="#0284c7" className="font-bold text-xs font-sans">+</text>
          <text x="12" y="100" fill="#0284c7" className="font-bold text-xs font-sans">-</text>
          <text x="45" y="88" fill="#0284c7" className="font-mono font-bold text-[14px]">V</text>

          {/* Resistor (Load R) */}
          <rect x="100" y="20" width="40" height="20" fill="white" stroke="#10b981" strokeWidth="2.5" />
          <line x1="100" y1="20" x2="140" y2="40" stroke="#10b981" strokeWidth="2" />
          <line x1="100" y1="40" x2="140" y2="20" stroke="#10b981" strokeWidth="2" />
          <text x="115" y="15" fill="#10b981" className="font-mono font-bold text-[14px]">R</text>

          {/* Switch */}
          <rect x="185" y="65" width="30" height="30" fill="white" />
          <line x1="210" y1="75" x2="210" y2="60" stroke="#475569" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="210" cy="75" r="3" fill="#475569" />
          <circle cx="210" cy="100" r="3" fill="#475569" />
          
          {/* Current Flow arrow (I) */}
          <path d="M 120 110 L 140 110" stroke="#f59e0b" strokeWidth="2" fill="none" markerEnd="url(#arrow)" />
          <path d="M 136 107 L 142 110 L 136 113" fill="#f59e0b" />
          <text x="115" y="125" fill="#f59e0b" className="font-mono font-bold text-[14px]">I</text>

          <text x="75" y="150" fill="#64748b" className="font-sans text-[11px] text-center">પરિપથ (Circuit Diagram)</text>
        </svg>
      )}

      {type === 'resistor' && (
        <svg viewBox="0 0 240 100" className="w-full h-auto max-h-[100px]" aria-label="Resistor with color bands">
          {/* Wire Leads */}
          <line x1="10" y1="50" x2="230" y2="50" stroke="#cbd5e1" strokeWidth="4" strokeLinecap="round" />
          
          {/* Resistor Body */}
          <rect x="50" y="25" width="140" height="50" rx="15" fill="#fef08a" stroke="#ca8a04" strokeWidth="2" />
          <rect x="70" y="25" width="10" height="50" rx="1" fill="#9a3412" /> {/* Band 1: Brown */}
          <rect x="95" y="25" width="10" height="50" rx="1" fill="#1e293b" /> {/* Band 2: Black */}
          <rect x="120" y="25" width="10" height="50" rx="1" fill="#dc2626" /> {/* Band 3: Red */}
          <rect x="155" y="25" width="10" height="50" rx="1" fill="#eab308" /> {/* Band 4: Gold */}

          {/* Labels */}
          <text x="52" y="90" fill="#475569" className="font-sans text-[11px] font-medium">બ્રાઉન</text>
          <text x="91" y="90" fill="#475569" className="font-sans text-[11px] font-medium">બ્લેક</text>
          <text x="122" y="90" fill="#475569" className="font-sans text-[11px] font-medium">રેડ</text>
          <text x="152" y="90" fill="#475569" className="font-sans text-[11px] font-medium">ગોલ્ડ</text>
        </svg>
      )}

      {type === 'triangle' && (
        <svg viewBox="0 0 240 160" className="w-full h-auto max-h-[160px]" aria-label="Right angle triangle">
          {/* Right angle symbol */}
          <path d="M 60 120 L 75 120 L 75 135" fill="none" stroke="#64748b" strokeWidth="1.5" />
          
          {/* Triangle outline */}
          <polygon points="60,35 60,135 180,135" fill="#f0fdf4" stroke="#16a34a" strokeWidth="2.5" strokeLinejoin="miter" />
          
          {/* Vertices */}
          <text x="50" y="30" fill="#16a34a" className="font-sans font-bold text-xs">A</text>
          <text x="45" y="145" fill="#16a34a" className="font-sans font-bold text-xs">B</text>
          <text x="185" y="145" fill="#16a34a" className="font-sans font-bold text-xs">C</text>

          {/* Measurements */}
          <text x="25" y="90" fill="#374151" className="font-mono font-semibold text-xs">લંબ = 4 cm</text>
          <text x="100" y="152" fill="#374151" className="font-mono font-semibold text-xs">પાયો = 3 cm</text>
          <text x="130" y="75" fill="#b91c1c" className="font-mono font-bold text-sm">કર્ણ = ?</text>
        </svg>
      )}

      {type === 'vector' && (
        <svg viewBox="0 0 240 160" className="w-full h-auto max-h-[160px]" aria-label="Graph of speed">
          {/* Axes */}
          <line x1="40" y1="130" x2="220" y2="130" stroke="#475569" strokeWidth="2" strokeLinecap="round" /> {/* X axis */}
          <line x1="40" y1="20" x2="40" y2="130" stroke="#475569" strokeWidth="2" strokeLinecap="round" /> {/* Y axis */}
          
          {/* X Arrow */}
          <path d="M 216 127 L 222 130 L 216 133" fill="#475569" />
          {/* Y Arrow */}
          <path d="M 37 24 L 40 18 L 43 24" fill="#475569" />

          {/* Axis Labels */}
          <text x="210" y="146" fill="#475569" className="font-sans text-[11px] font-bold">સમય (t)</text>
          <text x="10" y="15" fill="#475569" className="font-sans text-[11px] font-bold">અંતર (d)</text>

          {/* Graph line */}
          <line x1="40" y1="130" x2="180" y2="40" stroke="#0284c7" strokeWidth="3" strokeLinecap="round" />
          
          {/* Point indicators */}
          <line x1="180" y1="40" x2="180" y2="130" stroke="#94a3b8" strokeWidth="1" strokeDasharray="3,3" />
          <line x1="40" y1="40" x2="180" y2="40" stroke="#94a3b8" strokeWidth="1" strokeDasharray="3,3" />
          
          <circle cx="180" cy="40" r="4.5" fill="#f59e0b" />
          <text x="140" y="32" fill="#0284c7" className="font-sans text-[11px] font-bold">ઝડપ = d / t</text>
        </svg>
      )}

      {type === 'projection' && (
        <svg viewBox="0 0 240 120" className="w-full h-auto max-h-[120px]" aria-label="First angle projection symbol">
          {/* Center line horizontal */}
          <line x1="15" y1="60" x2="225" y2="60" stroke="#64748b" strokeWidth="1" strokeDasharray="16,4,4,4" />
          
          {/* Cone Frustum (Left Side) */}
          <line x1="30" y1="40" x2="80" y2="30" stroke="#1e293b" strokeWidth="1.8" />
          <line x1="30" y1="80" x2="80" y2="90" stroke="#1e293b" strokeWidth="1.8" />
          <line x1="30" y1="40" x2="30" y2="80" stroke="#1e293b" strokeWidth="1.8" /> {/* Small end circle projection */}
          <line x1="80" y1="30" x2="80" y2="90" stroke="#1e293b" strokeWidth="1.8" /> {/* Big end circle projection */}
          {/* Dashed vertical center for frustum */}
          <line x1="55" y1="20" x2="55" y2="100" stroke="#64748b" strokeWidth="1" strokeDasharray="12,3,3,3" />

          {/* Two Concentric Circles (Right Side) */}
          <circle cx="160" cy="60" r="30" fill="none" stroke="#1e293b" strokeWidth="1.8" />
          <circle cx="160" cy="60" r="18" fill="none" stroke="#1e293b" strokeWidth="1.8" />
          {/* Dashed vertical center for circles */}
          <line x1="160" y1="15" x2="160" y2="105" stroke="#64748b" strokeWidth="1" strokeDasharray="12,3,3,3" />

          {/* Dimension indicators for clarity */}
          <text x="25" y="112" fill="#64748b" className="font-sans text-[10px] text-center">શંકુ આડછેદ (Frustum)</text>
          <text x="135" y="112" fill="#64748b" className="font-sans text-[10px] text-center">અક્ષીય વર્તુળો</text>
        </svg>
      )}

      {type === 'geometrical' && (
        <svg viewBox="0 0 240 130" className="w-full h-auto max-h-[130px]" aria-label="Engineering drawing lines">
          {/* Continuous Thick Line */}
          <line x1="20" y1="25" x2="220" y2="25" stroke="#1e293b" strokeWidth="3" />
          <text x="20" y="17" fill="#475569" className="font-sans font-semibold text-[10px]">1. સળંગ જાડી રેખા (Continuous Thick) - દ્રશ્ય કિનારી</text>

          {/* Dashed Thin Line */}
          <line x1="20" y1="65" x2="220" y2="65" stroke="#1e293b" strokeWidth="1.5" strokeDasharray="6,4" />
          <text x="20" y="57" fill="#475569" className="font-sans font-semibold text-[10px]">2. તૂટક રેખા (Dashed Thin) - અદ્રશ્ય ભાગો (Hidden)</text>

          {/* Chain Thin Line */}
          <line x1="20" y1="105" x2="220" y2="105" stroke="#1e293b" strokeWidth="1.5" strokeDasharray="16,4,3,4" />
          <text x="20" y="97" fill="#475569" className="font-sans font-semibold text-[10px]">3. ચેઇન રેખા (Chain Thin) - કેન્દ્ર રેખા (Centerline)</text>
        </svg>
      )}

      {type === 'flowchart' && (
        <svg viewBox="0 0 240 140" className="w-full h-auto max-h-[140px]" aria-label="Communication loop flowchart">
          {/* Sender Box */}
          <rect x="15" y="15" width="70" height="30" rx="5" fill="#f3e8ff" stroke="#a855f7" strokeWidth="1.5" />
          <text x="50" y="34" fill="#7e22ce" className="font-sans text-[11px] font-bold text-center" textAnchor="middle">પ્રેષક (Sender)</text>

          {/* Arrow top */}
          <path d="M 85 30 L 147 30" stroke="#a855f7" strokeWidth="1.5" fill="none" />
          <path d="M 143 27 L 149 30 L 143 33" fill="#a855f7" />
          <text x="117" y="24" fill="#7e22ce" className="font-sans text-[9px] font-semibold" textAnchor="middle">સંદેશો</text>

          {/* Receiver Box */}
          <rect x="150" y="15" width="75" height="30" rx="5" fill="#e0f2fe" stroke="#0284c7" strokeWidth="1.5" />
          <text x="187" y="34" fill="#0369a1" className="font-sans text-[11px] font-bold text-center" textAnchor="middle">મેળવનાર</text>

          {/* Feedback Arrow bottom */}
          <path d="M 187 45 L 187 85 L 50 85 L 50 50" stroke="#f59e0b" strokeWidth="1.5" fill="none" strokeDasharray="2,2" />
          <path d="M 47 54 L 50 48 L 53 54" fill="#f59e0b" />
          <text x="115" y="102" fill="#d97706" className="font-sans text-[11px] font-bold text-center" textAnchor="middle">પ્રતિભાવ / પ્રતિસાદ (Feedback)</text>
        </svg>
      )}
    </div>
  );
};
