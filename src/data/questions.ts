/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Question, Subject, SubjectId } from '../types';
import esQuestionsJson from './es_questions.json';

export const SUBJECTS: Subject[] = [
  {
    id: 'theory',
    name: 'Trade Theory',
    gujaratiName: 'ટ્રેડ થિયરી',
    description: 'Core technical concepts, safety guidelines, and tools for your trade.',
    gujaratiDescription: 'તમારા ટ્રેડ માટેના મુખ્ય તાંત્રિક સિદ્ધાંતો, સલામતી માર્ગદર્શિકા અને સાધનો.',
    color: 'emerald',
    icon: 'BookOpen',
  },
  {
    id: 'wcs_ed',
    name: 'WCS & ED',
    gujaratiName: 'વર્કશોપ કેલ્ક્યુલેશન અને ડ્રોઇંગ (WCS & ED)',
    description: 'Workshop Calculation & Science and Engineering Drawing.',
    gujaratiDescription: 'વર્કશોપ કેલ્ક્યુલેશન અને સાયન્સ તથા એન્જિનિયરિંગ ડ્રોઇંગ.',
    color: 'sky',
    icon: 'Calculator',
  },
  {
    id: 'es',
    name: 'Employability Skills (ES)',
    gujaratiName: 'એમ્પ્લોયેબિલિટી સ્કિલ્સ',
    description: 'English literacy, IT skills, communication, and entrepreneurship.',
    gujaratiDescription: 'અંગ્રેજી ભાષા જ્ઞાન, આઈટી સ્કિલ્સ, કમ્યુનિકેશન અને ઉદ્યોગ સાહસિકતા.',
    color: 'purple',
    icon: 'Briefcase',
  }
];

const STATIC_QUESTIONS: Question[] = [
  // ==========================================
  // ELECTRICIAN TRADE QUESTIONS
  // ==========================================
  
  // 1. Electrician - Theory - 1st Year
  {
    id: 'elec_th_1y_1',
    subject: 'theory',
    trade: 'Electrician',
    year: '1st Year',
    questionText: 'Which fire extinguisher is used to extinguish electrical fires?\n(વીજળીથી લાગેલી આગને ઓલવવા માટે કયા અગ્નિશામક સાધનનો ઉપયોગ થાય છે?)',
    options: [
      'Water Extinguisher (પાણીવાળું સાધન)',
      'Halon / Carbon Dioxide (CO2) Extinguisher (હેલોન / કાર્બન ડાયોક્સાઇડ)',
      'Foam Extinguisher (ફીણવાળું સાધન)',
      'Soda Acid Extinguisher (સોડા એસિડ સાધન)'
    ],
    correctOptionIndex: 1,
    explanation: 'વીજળીના લાઈવ વાયરો પર પાણી કે ફીણવાળા અગ્નિશામકનો ઉપયોગ કરવાથી આંચકો લાગવાનો ભય રહે છે. હેલોન અથવા CO2 વાયુ વીજળી વહન કરતો નથી, તેથી તે સૌથી સુરક્ષિત છે.',
    diagramType: 'flowchart'
  },
  {
    id: 'elec_th_1y_2',
    subject: 'theory',
    trade: 'Electrician',
    year: '1st Year',
    questionText: 'What is the unit of electric current?\n(વિદ્યુત પ્રવાહ (Current) નો એકમ શું છે?)',
    options: [
      'Volt (વોલ્ટ)',
      'Ohm (ઓહ્મ)',
      'Ampere (એમ્પીયર)',
      'Watt (વોટ)'
    ],
    correctOptionIndex: 2,
    explanation: 'વિદ્યુત પ્રવાહને એમ્પીયર (A) માં માપવામાં આવે છે. વોલ્ટેજ માટે વોલ્ટ, અવરોધ માટે ઓહ્મ અને પાવર માટે વોટ એકમ વપરાય છે.',
    diagramType: 'resistor'
  },

  // 2. Electrician - Theory - 2nd Year
  {
    id: 'elec_th_2y_1',
    subject: 'theory',
    trade: 'Electrician',
    year: '2nd Year',
    questionText: 'Which rule is used to determine the direction of induced EMF in a DC Generator?\n(ડીસી જનરેટરમાં પ્રેરિત EMF ની દિશા નક્કી કરવા માટે કયા નિયમનો ઉપયોગ થાય છે?)',
    options: [
      'Fleming\'s Left Hand Rule (ફ્લેમિંગના ડાબા હાથનો નિયમ)',
      'Fleming\'s Right Hand Rule (ફ્લેમિંગના જમણા હાથનો નિયમ)',
      'Cork Screw Rule (કોર્ક સ્ક્રુનો નિયમ)',
      'Right Hand Thumb Rule (જમણા હાથના અંગૂઠાનો નિયમ)'
    ],
    correctOptionIndex: 1,
    explanation: 'ડીસી જનરેટરમાં ઈલેક્ટ્રોમોટિવ ફોર્સ (EMF) ની દિશા નક્કી કરવા ફ્લેમિંગના જમણા હાથના નિયમ (Fleming\'s Right Hand Rule) નો ઉપયોગ થાય છે.',
    diagramType: 'vector'
  },
  {
    id: 'elec_th_2y_2',
    subject: 'theory',
    trade: 'Electrician',
    year: '2nd Year',
    questionText: 'What is the working principle of a Transformer?\n(ટ્રાન્સફોર્મર કયા સિદ્ધાંત પર કાર્ય કરે છે?)',
    options: [
      'Self-Induction (સ્વ-પ્રેરણ)',
      'Mutual Induction (પરસ્પર પ્રેરણ / મ્યુચ્યુઅલ ઇન્ડક્શન)',
      'Joule\'s Law (જૂલનો નિયમ)',
      'Fleming\'s Law (ફ્લેમિંગનો નિયમ)'
    ],
    correctOptionIndex: 1,
    explanation: 'ટ્રાન્સફોર્મર ફેરાડેના પરસ્પર પ્રેરણ (Mutual Induction) ના સિદ્ધાંત પર કાર્ય કરે છે, જેમાં બે વાઇન્ડિંગ્સ વચ્ચે ચુંબકીય જોડાણ હોય છે.',
    diagramType: 'circuit'
  },

  // 3. Electrician - WCS - 1st Year
  {
    id: 'elec_wcs_1y_1',
    subject: 'wcs',
    trade: 'Electrician',
    year: '1st Year',
    questionText: 'If a resistor has a resistance of 10 Ohms and a current of 2 Amperes flows through it, what is the voltage across it?\n(જો કોઈ રઝિસ્ટરનો અવરોધ 10 ઓહ્મ હોય અને તેમાંથી 2 એમ્પીયર પ્રવાહ વહેતો હોય, તો વોલ્ટેજ કેટલો થાય?)',
    options: [
      '5 Volts (વોલ્ટ)',
      '12 Volts (વોલ્ટ)',
      '20 Volts (વોલ્ટ)',
      '0.2 Volts (વોલ્ટ)'
    ],
    correctOptionIndex: 2,
    explanation: 'ઓહ્મના નિયમ મુજબ V = I × R. તેથી, વોલ્ટેજ = 2 એમ્પીયર × 10 ઓહ્મ = 20 વોલ્ટ.',
    diagramType: 'triangle'
  },

  // 4. Electrician - WCS - 2nd Year
  {
    id: 'elec_wcs_2y_1',
    subject: 'wcs',
    trade: 'Electrician',
    year: '2nd Year',
    questionText: 'Calculate the electrical energy consumed by a 1000 Watt heater in 3 hours.\n(1000 વોટના હીટર દ્વારા 3 કલાકમાં વપરાતી વીજ ઉર્જા ગણો.)',
    options: [
      '1 Unit (1 kWh)',
      '2 Units (2 kWh)',
      '3 Units (3 kWh)',
      '300 Units (300 kWh)'
    ],
    correctOptionIndex: 2,
    explanation: 'વીજ ઉર્જા = પાવર (kW) × સમય (કલાક). 1000 Watts = 1 kW. તેથી, 1 kW × 3 કલાક = 3 kWh અથવા 3 યુનિટ થાય.',
    diagramType: 'vector'
  },

  // 5. Electrician - ED - 1st Year
  {
    id: 'elec_ed_1y_1',
    subject: 'ed',
    trade: 'Electrician',
    year: '1st Year',
    questionText: 'Which electrical symbol is represented by two parallel vertical lines of equal length?\n(એન્જિનિયરિંગ ડ્રોઇંગમાં સમાન લંબાઈની બે સમાંતર ઉભી લીટીઓ કયો ઇલેક્ટ્રિકલ સંકેત દર્શાવે છે?)',
    options: [
      'Battery (બેટરી)',
      'Capacitor (કેપેસિટર)',
      'Resistor (રઝિસ્ટર)',
      'Inductor (ઇન્ડક્ટર)'
    ],
    correctOptionIndex: 1,
    explanation: 'સમાન લંબાઈની બે સમાંતર ઉભી લીટીઓ કેપેસિટર (Capacitor) નો પ્રતીક છે. બેટરીમાં એક લીટી લાંબી અને એક નાની-જાડી હોય છે.',
    diagramType: 'geometrical'
  },

  // 6. Electrician - ED - 2nd Year
  {
    id: 'elec_ed_2y_1',
    subject: 'ed',
    trade: 'Electrician',
    year: '2nd Year',
    questionText: 'What does a circle containing an "A" represent in a schematic diagram?\n(સર્કિટ ડાયોગ્રામમાં "A" લખેલું ગોળ વર્તુળ શું દર્શાવે છે?)',
    options: [
      'Ammeter (એમીટર)',
      'Voltmeter (વોલ્ટમીટર)',
      'Alternator (અલ્ટરનેટર)',
      'Anode (એનોડ)'
    ],
    correctOptionIndex: 0,
    explanation: 'પરિપથમાં "A" ચિહ્ન દર્શાવે છે કે તે વિદ્યુત પ્રવાહ માપવા માટેનું એમીટર (Ammeter) સાધન છે.',
    diagramType: 'circuit'
  },


  // ==========================================
  // FITTER TRADE QUESTIONS
  // ==========================================

  // 1. Fitter - Theory - 1st Year
  {
    id: 'fitter_th_1y_1',
    subject: 'theory',
    trade: 'Fitter',
    year: '1st Year',
    questionText: 'Which precision instrument is used to measure outer dimensions with an accuracy of 0.01 mm?\n(કયા ચોકસાઇવાળા સાધનનો ઉપયોગ 0.01 મીમીની સચોટતા સાથે બહારના માપ માપવા માટે થાય છે?)',
    options: [
      'Vernier Caliper (વર્નિયર કેલિપર)',
      'Outside Micrometer (આઉટસાઇડ માઇક્રોમીટર)',
      'Steel Rule (સ્ટીલ રૂલ)',
      'Bevel Protractor (બેવેલ પ્રોટ્રેક્ટર)'
    ],
    correctOptionIndex: 1,
    explanation: 'સામાન્ય આઉટસાઇડ માઇક્રોમીટરની લઘુત્તમ માપન શક્તિ (Least Count) 0.01 mm હોય છે, જ્યારે સામાન્ય વર્નિયર કેલિપરની 0.02 mm હોય છે.',
    diagramType: 'caliper'
  },
  {
    id: 'fitter_th_1y_2',
    subject: 'theory',
    trade: 'Fitter',
    year: '1st Year',
    questionText: 'What is the purpose of a Bench Vice in a fitting workshop?\n(ફિટિંગ વર્કશોપમાં બેન્ચ વાઇસ (Bench Vice) નો હેતુ શું છે?)',
    options: [
      'To cut metals (ધાતુ કાપવા માટે)',
      'To hold the workpiece firmly (જોબને મજબૂત રીતે પકડવા માટે)',
      'To measure lengths (લંબાઈ માપવા માટે)',
      'To drill holes (છિદ્ર પાડવા માટે)'
    ],
    correctOptionIndex: 1,
    explanation: 'બેન્ચ વાઇસનો મુખ્ય ઉપયોગ ફાઇલિંગ, હેક્સોઇંગ કે ચેનલિંગ કરતી વખતે જોબ અથવા વર્કપીસને સુરક્ષિત અને મજબૂત રીતે પકડી રાખવાનો છે.',
    diagramType: 'geometrical'
  },

  // 2. Fitter - Theory - 2nd Year
  {
    id: 'fitter_th_2y_1',
    subject: 'theory',
    trade: 'Fitter',
    year: '2nd Year',
    questionText: 'Which type of fit is characterized by a positive clearance where the hole is always larger than the shaft?\n(છિદ્ર (Hole) હંમેશા શાફ્ટ (Shaft) કરતાં મોટું હોય તેવા પોઝિટિવ અંતરવાળા ફિટને શું કહેવાય?)',
    options: [
      'Interference Fit (ઇન્ટરફરન્સ ફિટ)',
      'Transition Fit (ટ્રાન્ઝિશન ફિટ)',
      'Clearance Fit (ક્લિયરન્સ ફિટ)',
      'Shrinkage Fit (શ્રીંકેજ ફિટ)'
    ],
    correctOptionIndex: 2,
    explanation: 'જ્યારે હોલની સાઇઝ શાફ્ટની સાઇઝ કરતાં હંમેશા મોટી હોય છે, ત્યારે તેને સરળ હલનચલન માટે વપરાતું ક્લિયરન્સ ફિટ (Clearance Fit) કહેવાય છે.',
    diagramType: 'projection'
  },

  // 3. Fitter - WCS - 1st Year
  {
    id: 'fitter_wcs_1y_1',
    subject: 'wcs',
    trade: 'Fitter',
    year: '1st Year',
    questionText: 'What is the density of iron/mild steel used for calculating weights in fitting?\n(ફિટિંગ જોબના વજન ગણતરી માટે આયર્ન / માઈલ્ડ સ્ટીલની ઘનતા સામાન્ય રીતે કેટલી લેવાય છે?)',
    options: [
      '2.7 g/cm³',
      '7.85 g/cm³',
      '8.9 g/cm³',
      '1.0 g/cm³'
    ],
    correctOptionIndex: 1,
    explanation: 'માઈલ્ડ સ્ટીલની સરેરાશ ઘનતા (Density) 7.85 ગ્રામ પ્રતિ ઘન સેન્ટીમીટર (g/cm³) છે.',
    diagramType: 'vector'
  },

  // 4. Fitter - WCS - 2nd Year
  {
    id: 'fitter_wcs_2y_1',
    subject: 'wcs',
    trade: 'Fitter',
    year: '2nd Year',
    questionText: 'Which type of friction occurs between two surfaces in relative motion?\n(સાપેક્ષ ગતિમાં રહેલી બે સપાટીઓ વચ્ચે કયું ઘર્ષણ (Friction) થાય છે?)',
    options: [
      'Static Friction (સ્થિર ઘર્ષણ)',
      'Dynamic / Kinetic Friction (ગતિશીલ ઘર્ષણ)',
      'Limiting Friction (સીમાંત ઘર્ષણ)',
      'Rolling Friction (રોલિંગ ઘર્ષણ)'
    ],
    correctOptionIndex: 1,
    explanation: 'જ્યારે બે પદાર્થો એકબીજાની સાપેક્ષ ગતિમાં હોય ત્યારે સપાટીઓ વચ્ચે ગતિશીલ કે કાઇનેટિક ઘર્ષણ (Dynamic/Kinetic Friction) બળ લાગે છે.',
    diagramType: 'vector'
  },

  // 5. Fitter - ED - 1st Year
  {
    id: 'fitter_ed_1y_1',
    subject: 'ed',
    trade: 'Fitter',
    year: '1st Year',
    questionText: 'Which projection angle is standard in Indian Engineering Drawings (BIS)?\n(ભારતીય ડ્રોઇંગ સ્ટાન્ડર્ડ (BIS) મુજબ કયા પ્રોજેક્શન એન્ગલનો વધુ ઉપયોગ થાય છે?)',
    options: [
      'First Angle Projection (પ્રથમ કોણીય પ્રક્ષેપ)',
      'Third Angle Projection (તૃતીય કોણીય પ્રક્ષેપ)',
      'Second Angle Projection (દ્વિતીય પ્રક્ષેપ)',
      'Fourth Angle Projection (ચતુર્થ પ્રક્ષેપ)'
    ],
    correctOptionIndex: 0,
    explanation: 'ભારત અને યુરોપના મોટા ભાગના દેશોમાં BIS મુજબ "First Angle Projection Method" નો ઉપયોગ ડ્રોઇંગ શીટ્સમાં વ્યાપકપણે થાય છે.',
    diagramType: 'projection'
  },

  // 6. Fitter - ED - 2nd Year
  {
    id: 'fitter_ed_2y_1',
    subject: 'ed',
    trade: 'Fitter',
    year: '2nd Year',
    questionText: 'Which drawing representation shows an object cut into parts to reveal inner details?\n(સાધનની અંદરની વિગતો દર્શાવવા માટે કયા ડ્રોઇંગ દેખાવનો ઉપયોગ થાય છે જેમાં ભાગ કપાયેલો બતાવાય છે?)',
    options: [
      'Orthographic View (ઓર્થોગ્રાફિક દેખાવ)',
      'Isometric View (આઇસોમેટ્રિક દેખાવ)',
      'Sectional View (સેક્શનલ વ્યુ / છેદિત દેખાવ)',
      'Perspective View (પર્સ્પેક્ટિવ દેખાવ)'
    ],
    correctOptionIndex: 2,
    explanation: 'વસ્તુની આંતરિક રચનાઓ સ્પષ્ટ કરવા માટે તેને કાલ્પનિક કટીંગ પ્લેનથી કાપીને દર્શાવવામાં આવતા દેખાવને સેક્શનલ વ્યુ (Sectional View) કહેવાય છે.',
    diagramType: 'projection'
  },


  // ==========================================
  // WELDER TRADE QUESTIONS
  // ==========================================

  // 1. Welder - Theory - 1st Year
  {
    id: 'welder_th_1y_1',
    subject: 'theory',
    trade: 'Welder',
    year: '1st Year',
    questionText: 'What protective gear is essential to save eyes from ultraviolet (UV) and infrared (IR) rays during arc welding?\n(આર્ક વેલ્ડિંગ કરતી વખતે આંખોને અલ્ટ્રાવાયોલેટ અને ઇન્ફ્રારેડ કિરણોથી બચાવવા માટે શાનો ઉપયોગ થાય છે?)',
    options: [
      'Normal Sunglasses (સામાન્ય સનગ્લાસ)',
      'Dark Filter Glass Handshield / Helmet (ડાર્ક ફિલ્ટર ગ્લાસવાળું હેન્ડ શીલ્ડ કે હેલ્મેટ)',
      'Leather Apron (ચામડાનું એપ્રોન)',
      'Wire Brush (તારનું બ્રશ)'
    ],
    correctOptionIndex: 1,
    explanation: 'આર્ક વેલ્ડિંગ દરમિયાન ખૂબ જ હાનિકારક UV અને IR કિરણો પેદા થાય છે. તેનાથી બચવા માટે વિશિષ્ટ ડાર્ક ફિલ્ટર ગ્લાસવાળા હેલ્મેટ કે ફેસ શીલ્ડનો ઉપયોગ કરવો ફરજિયાત છે.',
    diagramType: 'flowchart'
  },
  {
    id: 'welder_th_1y_2',
    subject: 'theory',
    trade: 'Welder',
    year: '1st Year',
    questionText: 'What is the color of the Acetylene gas cylinder in a gas welding system?\n(ગેસ વેલ્ડિંગ સિસ્ટમમાં એસીટીલીન સિલિન્ડરનો બાહ્ય રંગ કેવો હોય છે?)',
    options: [
      'Maroon / Dark Red (મરૂન / ઘેરો લાલ)',
      'Black (કાળો)',
      'Blue (વાદળી)',
      'Green (લીલો)'
    ],
    correctOptionIndex: 0,
    explanation: 'એસીટીલીન સિલિન્ડર હંમેશા મરૂન (ઘેરા લાલ) રંગના હોય છે, જ્યારે ઓક્સિજન સિલિન્ડર કાળા રંગના હોય છે.',
    diagramType: 'vector'
  },

  // 2. Welder - WCS - 1st Year
  {
    id: 'welder_wcs_1y_1',
    subject: 'wcs',
    trade: 'Welder',
    year: '1st Year',
    questionText: 'If current is 120 Amps and voltage is 25 Volts, what is the electric power in Watts consumed during welding?\n(જો કરંટ 120 એમ્પીયર અને વોલ્ટેજ 25 વોલ્ટ હોય, તો વેલ્ડિંગ દરમિયાન વપરાતો પાવર વોટમાં કેટલો થાય?)',
    options: [
      '3000 Watts (વોટ)',
      '300 Watts (વોટ)',
      '145 Watts (વોટ)',
      '4.8 Watts (વોટ)'
    ],
    correctOptionIndex: 0,
    explanation: 'પાવર ગણવાનું સૂત્ર P = V × I છે. તેથી, 25 વોલ્ટ × 120 એમ્પીયર = 3000 વોટ.',
    diagramType: 'triangle'
  },

  // 3. Welder - ED - 1st Year
  {
    id: 'welder_ed_1y_1',
    subject: 'ed',
    trade: 'Welder',
    year: '1st Year',
    questionText: 'Which engineering drawing symbol represents a "Fillet Weld"?\n(કયું એન્જિનિયરિંગ ડ્રોઇંગ પ્રતીક "ફિલેટ વેલ્ડ" (Fillet Weld) દર્શાવે છે?)',
    options: [
      'Semi-circle (અર્ધવર્તુળ)',
      'Triangle (ત્રિકોણ સંકેત)',
      'Square (ચોરસ સંકેત)',
      'Parallel lines (સમાંતર લીટીઓ)'
    ],
    correctOptionIndex: 1,
    explanation: 'એન્જિનિયરિંગ ડ્રોઇંગના પ્રતીકોમાં ફિલેટ વેલ્ડને ત્રિકોણાકાર સંકેત (Triangle) દ્વારા દર્શાવવામાં આવે છે.',
    diagramType: 'triangle'
  },


  // ==========================================
  // EMPLOYABILITY SKILLS (ALL TRADES / FALLBACK)
  // ==========================================
];

const mappedEsQuestions: Question[] = (esQuestionsJson as any[]).map((q: any) => {
  const correctOptionIndex = { A: 0, B: 1, C: 2, D: 3 }[q.correctAnswer as string] ?? 0;
  
  const optionA = q.options.A?.gujarati && q.options.A?.english 
    ? `${q.options.A.gujarati} (${q.options.A.english})` 
    : (q.options.A?.gujarati || q.options.A?.english || '');
  const optionB = q.options.B?.gujarati && q.options.B?.english 
    ? `${q.options.B.gujarati} (${q.options.B.english})` 
    : (q.options.B?.gujarati || q.options.B?.english || '');
  const optionC = q.options.C?.gujarati && q.options.C?.english 
    ? `${q.options.C.gujarati} (${q.options.C.english})` 
    : (q.options.C?.gujarati || q.options.C?.english || '');
  const optionD = q.options.D?.gujarati && q.options.D?.english 
    ? `${q.options.D.gujarati} (${q.options.D.english})` 
    : (q.options.D?.gujarati || q.options.D?.english || '');

  const questionText = q.questionGujarati && q.questionEnglish
    ? `${q.questionGujarati}\n(${q.questionEnglish})`
    : (q.questionGujarati || q.questionEnglish || '');

  return {
    id: q.questionId,
    subject: 'es' as const,
    trade: 'All' as const,
    year: 'All' as const,
    questionText,
    options: [optionA, optionB, optionC, optionD],
    correctOptionIndex,
    explanation: q.explanation || "કોઈ સ્પષ્ટીકરણ ઉપલબ્ધ નથી.",
    hasFigure: !!q.hasFigure,
    figureUrl: q.figureFileName || '',
    figureFileName: q.figureFileName || '',
    imageUrl: q.imageUrl || '',
    imagePath: q.imagePath || ''
  };
});

export const QUESTIONS: Question[] = [
  ...STATIC_QUESTIONS.map((q) => {
    if (q.subject === 'wcs' || q.subject === 'ed') {
      return { ...q, subject: 'wcs_ed' as const };
    }
    return q;
  }),
  ...mappedEsQuestions
];

/**
 * Filter questions for a specific trade, year, and subject.
 * Fallback to general questions ('All') if specific ones are not enough.
 */
export function getQuestionsForQuiz(trade: string, year: string, subjectId: SubjectId): Question[] {
  const targetSubId = subjectId === 'wcs' || subjectId === 'ed' ? 'wcs_ed' : subjectId;
  
  const isMatch = (qSub: string) => {
    if (targetSubId === 'wcs_ed') {
      return qSub === 'wcs' || qSub === 'ed' || qSub === 'wcs_ed';
    }
    return qSub === targetSubId;
  };

  // 1. Get exact matching questions
  let matched = QUESTIONS.filter(
    (q) =>
      (q.trade === trade || q.trade === 'All') &&
      (q.year === year || q.year === 'All') &&
      isMatch(q.subject)
  );

  // 2. If nothing matched or fewer than 2 questions, grab any questions of that subject as fallback
  if (matched.length < 2) {
    matched = QUESTIONS.filter((q) => isMatch(q.subject));
  }

  // Return all matched questions so we can slice dynamically based on user selection
  return matched;
}
