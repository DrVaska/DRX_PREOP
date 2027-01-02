#!/usr/bin/env node
/**
 * 202-Patient Automated Clinical, Integrity, Offline & Print Simulation Suite
 * Preop Clinic Preoperative Questionnaire (Form IV-300-7/a) v0.94
 * Usage: node tests/run_60_patient_simulations.js
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const srcPath = path.resolve(__dirname, '..', 'app', 'todua_preop_questionnaire_source.html');
const htmlPath = path.resolve(__dirname, '..', 'app', 'todua_preop_questionnaire_standalone.html');
const srcHtml = fs.readFileSync(srcPath, 'utf8');
const html = fs.readFileSync(htmlPath, 'utf8');
const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
if (!scriptMatch) throw new Error('No <script> block found in standalone HTML');

const els = {};
const makeEl = (id) => ({
  id, value: '', textContent: '', innerHTML: '', checked: false, disabled: false,
  style: {}, classList: { add(){}, remove(){}, toggle(){} },
  getAttribute(){ return ''; }, setAttribute(){},
  getBoundingClientRect(){ return { width: 320, height: 144, left: 0, top: 0 }; },
  getContext(){ return { scale(){}, setTransform(){}, beginPath(){}, moveTo(){}, lineTo(){}, stroke(){}, clearRect(){}, drawImage(){} }; },
  toDataURL(){ return 'data:image/png;base64,AAA'; },
  focus(){}, select(){}, scrollIntoView(){}, remove(){}
});
const storage = {};
const sandbox = {
  window: { scrollTo(){}, print(){}, devicePixelRatio: 1, lucide: { createIcons(){} } },
  document: {
    getElementById: (id) => (els[id] = els[id] || makeEl(id)),
    querySelectorAll: () => [],
    createElement: () => makeEl('dyn'),
    body: { appendChild(){} }
  },
  sessionStorage: {
    getItem: (k) => storage[k] || null,
    setItem: (k, v) => { storage[k] = v; },
    removeItem: (k) => { delete storage[k]; }
  },
  URL: { createObjectURL: () => 'blob:1', revokeObjectURL(){} },
  Blob: class {},
  Image: class {},
  Path2D: class { constructor(d) { this.d = d; } },
  URLSearchParams,
  setTimeout: () => 0,
  clearTimeout: () => {},
  console
};
sandbox.window.window = sandbox.window;
vm.runInNewContext(scriptMatch[1], sandbox);
const api = sandbox.window.__TODUA_PREOP_V3__;

function baseHealthy(age, sex, w, h, name) {
  const s = api.defaultState();
  s.patient.fullName = name;
  s.patient.age = String(age);
  s.patient.sex = sex;
  s.patient.weight = String(w);
  s.patient.height = String(h);
  s.patient.cardNumber = 'C-' + age;
  s.patient.wardNumber = 'W-' + (age % 10);
  s.patient.npoAcknowledged = true;
  api.OFFICIAL_ITEMS.forEach(i => {
    if (!i.textOnly) s.officialAnswers[i.id] = 'no';
    if (i.subs && i.alwaysShowSubs) i.subs.forEach(sub => s.officialAnswers[sub.id] = 'no');
  });
  api.SNAQ_ITEMS.forEach(i => s.snaqAnswers[i.id] = 'no');
  api.MODERN_ITEMS.forEach(m => s.modernAnswers[m.id] = m.safeYes ? 'yes' : 'no');
  if (sex === 'female') s.gyn.pregnant = 'no';
  s.signature = { dataUrl: 'data:image/png;base64,AAA', strokeLengthPx: 90, strokePoints: 25, signedAt: '2026-12-19', signedPayloadHash: api.computePayloadHash(s), valid: true, invalidatedReason: '' };
  return s;
}

const patients = [];
const addCase = (id, label, buildFn, checkFn) => patients.push({ id, label, buildFn, checkFn });

addCase(1, 'Healthy 24F', () => baseHealthy(24, 'female', 55, 165, 'P1'), (s, t, r, sum, issues) => {
  if (t.ariscat.active || t.vte.active || t.rcri.active || t.stopBang.active || t.obese.active || t.cfs.active) issues.push('Over-triggered');
});
addCase(2, 'Healthy 32M', () => baseHealthy(32, 'male', 75, 180, 'P2'), (s, t, r, sum, issues) => {
  if (t.ariscat.active || t.vte.active || t.rcri.active || t.stopBang.active || t.obese.active || t.cfs.active) issues.push('Over-triggered');
});
addCase(3, 'Healthy 54M', () => baseHealthy(54, 'male', 76, 178, 'P3'), (s, t, r, sum, issues) => {
  if (t.ariscat.active || t.vte.active || t.rcri.active || t.obese.active) issues.push('Over-triggered');
});
addCase(4, 'Healthy 58F', () => baseHealthy(58, 'female', 62, 166, 'P4'), (s, t, r, sum, issues) => {
  if (!t.obese.active || t.ariscat.active || t.vte.active) issues.push('Trigger mismatch');
});
addCase(5, 'Short stature 45F (146cm)', () => baseHealthy(45, 'female', 50, 146, 'P5'), (s, t, r, sum, issues) => {
  if (!r.anthro.ibwNote || !r.anthro.ibwNote.includes('152')) issues.push('Missing <152cm Devine IBW clinical note');
});
addCase(6, '30M smoker', () => { const s = baseHealthy(30, 'male', 72, 176, 'P6'); s.officialAnswers.q39 = 'yes'; return s; }, (s, t, r, sum, issues) => {
  if (!t.ariscat.active || r.apfel.provisionalCount !== 0) issues.push('Smoker logic failed');
});
addCase(7, '29F asthma', () => { const s = baseHealthy(29, 'female', 60, 165, 'P7'); s.officialAnswers.q13 = 'yes'; return s; }, (s, t, r, sum, issues) => {
  if (!t.ariscat.active || t.vte.active) issues.push('Asthma trigger failed');
});
addCase(8, '42M COPD', () => { const s = baseHealthy(42, 'male', 74, 175, 'P8'); s.modernAnswers.m_lung_chronic = 'yes'; s.modernChips.m_lung_chronic = ['copd']; return s; }, (s, t, r, sum, issues) => {
  if (!t.ariscat.active || !t.vte.active || r.vte.provisionalCount !== 2) issues.push('COPD logic failed');
});
addCase(9, '35F recent COVID', () => { const s = baseHealthy(35, 'female', 58, 165, 'P9'); s.modernAnswers.m_resp_infection = 'yes'; return s; }, (s, t, r, sum, issues) => {
  if (!t.ariscat.active || r.ariscat.provisionalCount !== 17) issues.push('Recent URI ARISCAT failed');
});
addCase(10, '40M hemoptysis (q12_a)', () => { const s = baseHealthy(40, 'male', 75, 178, 'P10'); s.officialAnswers.q12 = 'yes'; s.officialAnswers.q12_a = 'yes'; return s; }, (s, t, r, sum, issues) => {
  if (!t.ariscat.active || !sum.immediate.some(x => x.includes('სისხლიანი'))) issues.push('Hemoptysis must be in Immediate');
});
addCase(11, '38F varicose veins', () => { const s = baseHealthy(38, 'female', 62, 168, 'P11'); s.officialAnswers.q25 = 'yes'; return s; }, (s, t, r, sum, issues) => {
  if (!t.vte.active || r.vte.provisionalCount !== 1) issues.push('Varicose Caprini failed');
});
addCase(12, '45F prior DVT/PE', () => { const s = baseHealthy(45, 'female', 64, 166, 'P12'); s.modernAnswers.m3_vte = 'yes'; return s; }, (s, t, r, sum, issues) => {
  if (!t.vte.active || r.vte.provisionalCount !== 4) issues.push('DVT/PE Caprini failed');
});
addCase(13, '36M q43 bleeding', () => { const s = baseHealthy(36, 'male', 72, 177, 'P13'); s.officialAnswers.q43 = 'yes'; return s; }, (s, t, r, sum, issues) => {
  if (t.vte.active || r.vte.provisionalCount !== 0 || !sum.verify.some(x => x.includes('№43'))) issues.push('q43 logic failed');
});
addCase(14, '48F cancer in remission', () => { const s = baseHealthy(48, 'female', 64, 165, 'P14'); s.modernAnswers.m_cancer = 'yes'; s.modernChips.m_cancer = ['past_cancer']; return s; }, (s, t, r, sum, issues) => {
  if (!t.vte.active || r.vte.provisionalCount !== 3 || !r.vte.usedFactors.includes('გადატანილი ონკოლოგია (+2)')) issues.push('Past cancer must add +2 in Caprini');
});
addCase(15, '52F active cancer + mastectomy', () => { const s = baseHealthy(52, 'female', 65, 165, 'P15'); s.modernAnswers.m_cancer = 'yes'; s.modernChips.m_cancer = ['active_cancer', 'mastectomy']; return s; }, (s, t, r, sum, issues) => {
  if (!t.vte.active || r.vte.provisionalCount !== 3 || !sum.immediate.some(x => x.includes('ლიმფოდისექცია'))) issues.push('Active cancer/mastectomy failed');
});
addCase(16, '31F pregnant', () => { const s = baseHealthy(31, 'female', 64, 165, 'P16'); s.gyn.pregnant = 'yes'; return s; }, (s, t, r, sum, issues) => {
  if (!t.vte.active || !sum.immediate.some(x => x.includes('ორსულობა'))) issues.push('Pregnancy must be in Immediate');
});
addCase(17, '55M rest angina (q1_b)', () => { const s = baseHealthy(55, 'male', 76, 177, 'P17'); s.officialAnswers.q1 = 'yes'; s.officialAnswers.q1_b = 'yes'; return s; }, (s, t, r, sum, issues) => {
  if (!t.rcri.active || !sum.immediate.some(x => x.includes('მოსვენებისას'))) issues.push('Rest angina must be in Immediate');
});
addCase(18, '50M epilepsy ONLY', () => { const s = baseHealthy(50, 'male', 76, 178, 'P18'); s.modernAnswers.m4_neuro = 'yes'; s.modernChips.m4_neuro = ['epilepsy']; return s; }, (s, t, r, sum, issues) => {
  if (t.rcri.active || r.rcri.provisionalCount !== 0) issues.push('Epilepsy must not trigger/score RCRI');
});
addCase(19, '58M stroke/TIA', () => { const s = baseHealthy(58, 'male', 78, 176, 'P19'); s.modernAnswers.m4_neuro = 'yes'; s.modernChips.m4_neuro = ['stroke_tia']; return s; }, (s, t, r, sum, issues) => {
  if (!t.rcri.active || r.rcri.provisionalCount !== 1) issues.push('Stroke RCRI failed');
});
addCase(20, '52F <4 METs', () => { const s = baseHealthy(52, 'female', 66, 165, 'P20'); s.modernAnswers.m1_mets = 'no'; return s; }, (s, t, r, sum, issues) => {
  if (!t.rcri.active || !sum.verify.some(x => x.includes('METs'))) issues.push('<4 METs must be in Group 2 verify');
});
addCase(21, '62M ICD + stent', () => { const s = baseHealthy(62, 'male', 80, 176, 'P21'); s.modernAnswers.m2_cied = 'yes'; s.modernChips.m2_cied = ['icd', 'stent']; return s; }, (s, t, r, sum, issues) => {
  if (!t.rcri.active || !t.vte.active || !sum.immediate.some(x => x.includes('მოწყობილობა'))) issues.push('CIED failed');
});
addCase(22, '50M dialysis + AV fistula', () => { const s = baseHealthy(50, 'male', 74, 175, 'P22'); s.officialAnswers.q19 = 'yes'; s.modernAnswers.m_hemodialysis = 'yes'; return s; }, (s, t, r, sum, issues) => {
  if (!t.rcri.active || !sum.immediate.some(x => x.includes('ფისტულა'))) issues.push('Dialysis failed');
});
addCase(23, '48M myasthenia gravis', () => { const s = baseHealthy(48, 'male', 72, 176, 'P23'); s.modernAnswers.m4_neuro = 'yes'; s.modernChips.m4_neuro = ['neuromuscular']; return s; }, (s, t, r, sum, issues) => {
  if (!sum.immediate.some(x => x.includes('მიასთენია'))) issues.push('Myasthenia must be in Immediate');
});
addCase(24, '45M obese BMI 36 + snoring + HTN', () => { const s = baseHealthy(45, 'male', 115, 178, 'P24'); s.officialAnswers.q4 = 'yes'; s.modernAnswers.m5_osa = 'yes'; s.modernChips.m5_osa = ['snore', 'tired']; return s; }, (s, t, r, sum, issues) => {
  if (!t.stopBang.active || !t.obese.active || !t.vte.active || r.stopBang.status !== 'auto' || r.stopBang.score !== 5 || r.stopBang.provisionalCount !== 5 || !r.anthro.adjbw) issues.push('Obese OSA auto-score failed');
});
addCase(25, '55M HTN + >50 + male', () => { const s = baseHealthy(55, 'male', 76, 178, 'P25'); s.officialAnswers.q4 = 'yes'; return s; }, (s, t, r, sum, issues) => {
  if (!t.stopBang.active) issues.push('HTN+55+M must trigger STOP-Bang');
});
addCase(26, '42F partial denture', () => { const s = baseHealthy(42, 'female', 62, 166, 'P26'); s.officialAnswers.q9_c = 'yes'; return s; }, (s, t, r, sum, issues) => {
  if (!t.obese.active || r.obese.status !== 'incomplete') issues.push('Partial denture OBESE failed');
});
addCase(27, '40M limited neck/mouth', () => { const s = baseHealthy(40, 'male', 74, 176, 'P27'); s.modernAnswers.m_neck_mouth = 'yes'; return s; }, (s, t, r, sum, issues) => {
  if (!t.obese.active || !sum.immediate.some(x => x.includes('კისრის'))) issues.push('Limited neck/mouth must be in Immediate');
});
addCase(28, '35F prior difficult intubation', () => { const s = baseHealthy(35, 'female', 60, 165, 'P28'); s.modernAnswers.m11_prev_anesth = 'yes'; s.modernChips.m11_prev_anesth = ['difficult_intubation']; return s; }, (s, t, r, sum, issues) => {
  if (!t.obese.active || r.apfel.provisionalCount !== 2 || !sum.immediate.some(x => x.includes('ინტუბაცია'))) issues.push('Difficult intubation failed');
});
addCase(29, '35F PONV + motion sickness', () => { const s = baseHealthy(35, 'female', 60, 165, 'P29'); s.modernAnswers.m11_prev_anesth = 'yes'; s.modernChips.m11_prev_anesth = ['ponv', 'motion_sickness']; return s; }, (s, t, r, sum, issues) => {
  if (r.apfel.provisionalCount !== 3) issues.push('PONV+motion cap failed');
});
addCase(30, '44M super-obese BMI 52', () => baseHealthy(44, 'male', 165, 178, 'P30'), (s, t, r, sum, issues) => {
  if (!t.stopBang.active || !t.obese.active || !t.vte.active || r.anthro.ibw > 76 || r.anthro.ibw < 72) issues.push('Super-obese failed');
});
addCase(31, '55F Ozempic weight loss', () => { const s = baseHealthy(55, 'female', 84, 165, 'P31'); s.officialAnswers.q34 = 'yes'; s.modernAnswers.m10_diabetes_weight = 'yes'; s.modernChips.m10_diabetes_weight = ['glp1']; return s; }, (s, t, r, sum, issues) => {
  if (t.rcri.active || !sum.immediate.some(x => x.includes('GLP-1'))) issues.push('GLP-1 failed');
});
addCase(32, '58M SGLT-2 + diabetes', () => { const s = baseHealthy(58, 'male', 82, 176, 'P32'); s.officialAnswers.q26 = 'yes'; s.officialAnswers.q34 = 'yes'; s.modernAnswers.m10_diabetes_weight = 'yes'; s.modernChips.m10_diabetes_weight = ['sglt2']; return s; }, (s, t, r, sum, issues) => {
  if (!t.rcri.active || r.rcri.provisionalCount !== 0 || !sum.immediate.some(x => x.includes('SGLT-2'))) issues.push('SGLT-2 failed');
});
addCase(33, '52F Insulin diabetes', () => { const s = baseHealthy(52, 'female', 68, 165, 'P33'); s.officialAnswers.q26 = 'yes'; s.officialAnswers.q34 = 'yes'; s.modernAnswers.m10_diabetes_weight = 'yes'; s.modernChips.m10_diabetes_weight = ['insulin']; return s; }, (s, t, r, sum, issues) => {
  if (!t.rcri.active || r.rcri.provisionalCount !== 1 || !sum.immediate.some(x => x.includes('ინსულინ'))) issues.push('Insulin failed');
});
addCase(34, '64M Eliquis DOAC', () => { const s = baseHealthy(64, 'male', 78, 175, 'P34'); s.officialAnswers.q34 = 'yes'; s.modernAnswers.m9_anticoag = 'yes'; s.modernChips.m9_anticoag = ['doac']; s.modernLastDose.m9_anticoag = 'yesterday'; return s; }, (s, t, r, sum, issues) => {
  if (!sum.immediate.some(x => x.includes('ანტიკოაგულანტ'))) issues.push('DOAC failed');
});
addCase(35, '40F chronic steroids', () => { const s = baseHealthy(40, 'female', 62, 166, 'P35'); s.officialAnswers.q34 = 'yes'; s.modernAnswers.m10_diabetes_weight = 'yes'; s.modernChips.m10_diabetes_weight = ['steroids']; return s; }, (s, t, r, sum, issues) => {
  if (!sum.verify.some(x => x.includes('სტეროიდები'))) issues.push('Steroids must be in Group 2 verify');
});
addCase(36, '38F Penicillin + Latex', () => { const s = baseHealthy(38, 'female', 60, 165, 'P36'); s.officialAnswers.q31 = 'yes'; s.texts.q31 = 'პენიცილინი'; s.modernAnswers.m_allergy_extra = 'yes'; s.modernChips.m_allergy_extra = ['latex']; return s; }, (s, t, r, sum, issues) => {
  if (!sum.immediate.some(x => x.includes('ალერგია')) || !sum.immediate.some(x => x.includes('ლატექს'))) issues.push('Allergy failed');
});
addCase(37, '30M MH history', () => { const s = baseHealthy(30, 'male', 74, 178, 'P37'); s.modernAnswers.m11_prev_anesth = 'yes'; s.modernChips.m11_prev_anesth = ['mh_history']; return s; }, (s, t, r, sum, issues) => {
  if (!sum.immediate.some(x => x.includes('MH'))) issues.push('MH failed');
});
addCase(38, '45F Blood refusal', () => { const s = baseHealthy(45, 'female', 62, 166, 'P38'); s.modernAnswers.m13_blood_refuse = 'yes'; return s; }, (s, t, r, sum, issues) => {
  if (!sum.immediate.some(x => x.includes('სისხლის გადასხმა'))) issues.push('Blood refusal failed');
});
addCase(39, '78F frail + SNAQ 4', () => { const s = baseHealthy(78, 'female', 52, 160, 'P39'); s.snaqAnswers.snaq1 = 'yes'; s.snaqAnswers.snaq3 = 'yes'; return s; }, (s, t, r, sum, issues) => {
  if (!t.cfs.active || r.cfs.status !== 'incomplete' || r.snaq.score !== 4) issues.push('Frail 78F failed');
});
addCase(40, '58M SNAQ 5', () => { const s = baseHealthy(58, 'male', 54, 175, 'P40'); s.snaqAnswers.snaq1 = 'yes'; s.snaqAnswers.snaq2 = 'yes'; return s; }, (s, t, r, sum, issues) => {
  if (t.cfs.active || !r.snaq.label.includes('შეაფასეთ კვებითი სტატუსი')) issues.push('Under 65 a high SNAQ asks for the nutritional status, not for CFS');
});
addCase(41, '50M cirrhosis/liver', () => { const s = baseHealthy(50, 'male', 74, 176, 'P41'); s.modernAnswers.m_liver_chronic = 'yes'; return s; }, (s, t, r, sum, issues) => {
  if (!sum.verify.some(x => x.includes('ღვიძლის'))) issues.push('Liver disease must be in Group 2 verify');
});
addCase(42, '46M melena (q17)', () => { const s = baseHealthy(46, 'male', 74, 176, 'P42'); s.officialAnswers.q17 = 'yes'; return s; }, (s, t, r, sum, issues) => {
  if (!sum.immediate.some(x => x.includes('მელენა'))) issues.push('Melena must be in Immediate');
});
addCase(43, '66M full clinician completion', () => {
  const s = baseHealthy(66, 'male', 96, 175, 'P43');
  s.officialAnswers.q4 = 'yes'; s.officialAnswers.q13 = 'yes'; s.officialAnswers.q25 = 'yes';
  s.modernAnswers.m5_osa = 'yes'; s.modernChips.m5_osa = ['snore', 'tired'];
  s.clinician.confirmedIHD = true; s.clinician.confirmedHF = false; s.clinician.confirmedCVA = false; s.clinician.creatinineOver2 = false; s.clinician.highRiskSurgery = true;
  s.clinician.postopOpioids = true; s.clinician.neckOver40 = true; s.clinician.beard = false; s.clinician.edentulous = false;
  s.clinician.spo2Band = '91_95'; s.clinician.respInfection30d = false; s.clinician.preopHbUnder10 = false; s.clinician.incisionSite = 'upper_abd'; s.clinician.surgeryDuration = '2_3h'; s.clinician.emergency = false;
  s.clinician.vteSurgeryBand = 'major45'; s.clinician.cfsConfirmed = 4; s.clinician.asaConfirmed = 'III';
  return s;
}, (s, t, r, sum, issues) => {
  ['asa','apfel','rcri','ariscat','vte','stopBang','obese','cfs'].forEach(k => { if (r[k].status !== 'complete') issues.push(`${k} incomplete`); });
});
addCase(44, 'Contradiction q26 vs insulin', () => { const s = baseHealthy(44, 'male', 75, 178, 'P44'); s.modernAnswers.m10_diabetes_weight = 'yes'; s.modernChips.m10_diabetes_weight = ['insulin']; return s; }, (s, t, r, sum, issues) => {
  if (!sum.verify.some(x => x.includes('№26'))) issues.push('q26 contradiction failed');
});
addCase(45, 'Contradiction q34 vs anticoag', () => { const s = baseHealthy(45, 'female', 62, 166, 'P45'); s.modernAnswers.m9_anticoag = 'yes'; s.modernChips.m9_anticoag = ['aspirin']; return s; }, (s, t, r, sum, issues) => {
  if (!sum.verify.some(x => x.includes('№34'))) issues.push('q34 contradiction failed');
});
addCase(46, '4 unknowns', () => { const s = baseHealthy(50, 'male', 75, 178, 'P46'); s.modernAnswers.m2_cied = 'unknown'; s.modernAnswers.m3_vte = 'unknown'; s.modernAnswers.m5_osa = 'unknown'; s.modernAnswers.m11_prev_anesth = 'unknown'; return s; }, (s, t, r, sum, issues) => {
  if (sum.verify.length < 4 || r.apfel.status !== 'incomplete') issues.push('Unknowns failed');
});
addCase(47, 'Post-signature edit invalidation', () => { const s = baseHealthy(35, 'female', 60, 165, 'P47'); const h = s.signature.signedPayloadHash; s.officialAnswers.q31 = 'yes'; s.signature.valid = (api.computePayloadHash(s) === h); return s; }, (s, t, r, sum, issues) => {
  if (s.signature.valid || !sum.immediate.some(x => x.includes('ხელმოწერა'))) issues.push('Signature invalidation failed');
});
addCase(48, 'Empty form', () => api.defaultState(), (s, t, r, sum, issues) => {
  if (r.asa.score !== null || r.asa.status !== 'incomplete') issues.push('Empty form ASA failed');
});
addCase(49, 'v2 -> v3 migration', () => api.migrateV2toV3({ patient: { fullName: 'L', age: '64', sex: 'male', weight: '85', height: '175', cardNumber: '9', wardNumber: '2' }, answers: { q4: 'yes', q39: 'no', q43: 'yes', m_neuro: 'yes', m_onco: 'yes', m_insulin: 'yes', m_prev_anesth: 'yes' } }), (s, t, r, sum, issues) => {
  if (s.legacyUnverified.length !== 5 || r.rcri.provisionalCount !== 0) issues.push('Migration failed');
});
addCase(50, 'Yes with ZERO chips selected', () => { const s = baseHealthy(45, 'male', 78, 178, 'P50'); s.modernAnswers.m5_osa = 'yes'; s.modernChips.m5_osa = []; s.modernAnswers.m_lung_chronic = 'yes'; s.modernChips.m_lung_chronic = []; return s; }, (s, t, r, sum, issues) => {
  if (!sum.verify.some(x => x.includes('A5')) || !sum.verify.some(x => x.includes('A7'))) issues.push('Empty chips on yes must trigger Group 2 verify');
});
addCase(51, 'Rest dyspnea (q2_b=yes)', () => { const s = baseHealthy(52, 'male', 76, 176, 'P51'); s.officialAnswers.q2 = 'yes'; s.officialAnswers.q2_b = 'yes'; return s; }, (s, t, r, sum, issues) => {
  if (!t.rcri.active || !sum.immediate.some(x => x.includes('ქოშინი'))) issues.push('Rest dyspnea must be in Immediate');
});
addCase(52, '82M multi-morbid', () => {
  const s = baseHealthy(82, 'male', 92, 172, 'P52');
  s.officialAnswers.q4 = 'yes'; s.officialAnswers.q25 = 'yes'; s.officialAnswers.q26 = 'yes'; s.officialAnswers.q34 = 'yes';
  s.modernAnswers.m5_osa = 'yes'; s.modernChips.m5_osa = ['snore', 'cpap'];
  s.modernAnswers.m_lung_chronic = 'yes'; s.modernChips.m_lung_chronic = ['copd'];
  s.modernAnswers.m10_diabetes_weight = 'yes'; s.modernChips.m10_diabetes_weight = ['insulin'];
  return s;
}, (s, t, r, sum, issues) => {
  ['rcri','ariscat','vte','stopBang','obese','cfs'].forEach(k => { if (!t[k].active) issues.push(`82M multimorbid missed ${k}`); });
});
addCase(53, 'Manual override toggle on & off', () => { const s = baseHealthy(25, 'male', 70, 178, 'P53'); s.clinician.manualScales.ariscat = true; return s; }, (s, t, r, sum, issues) => {
  if (!t.ariscat.active) issues.push('Manual ARISCAT open failed');
  s.clinician.manualScales.ariscat = false;
  if (api.getScaleTriggers().ariscat.active) issues.push('Manual ARISCAT close failed');
});
addCase(54, 'Manual Caprini override for arthroplasty on healthy 30M', () => { const s = baseHealthy(30, 'male', 72, 178, 'P54'); s.clinician.manualScales.vte = true; s.clinician.vteSurgeryBand = 'arthroplasty'; return s; }, (s, t, r, sum, issues) => {
  if (!t.vte.active || r.vte.status !== 'complete' || r.vte.score !== 5) issues.push('Arthroplasty Caprini failed');
});
addCase(55, 'Thoracic incision opens ARISCAT on healthy 30M', () => { const s = baseHealthy(30, 'male', 72, 178, 'P55'); s.clinician.incisionSite = 'intrathoracic'; return s; }, (s, t, r, sum, issues) => {
  if (!t.ariscat.active) issues.push('Intrathoracic incision must open ARISCAT');
});
addCase(56, 'High-risk STOP-Bang complete (8/8)', () => {
  const s = baseHealthy(60, 'male', 120, 175, 'P56');
  s.officialAnswers.q4 = 'yes'; s.modernAnswers.m5_osa = 'yes'; s.modernChips.m5_osa = ['snore', 'tired', 'observed_apnea'];
  s.clinician.neckOver40 = true;
  return s;
}, (s, t, r, sum, issues) => {
  if (r.stopBang.status !== 'complete' || r.stopBang.score !== 8) issues.push('STOP-Bang 8/8 failed');
});
addCase(57, 'Zero-risk Apfel complete (0/4)', () => {
  const s = baseHealthy(35, 'male', 75, 178, 'P57');
  s.officialAnswers.q39 = 'yes'; s.clinician.postopOpioids = false;
  return s;
}, (s, t, r, sum, issues) => {
  if (r.apfel.status !== 'complete' || r.apfel.score !== 0) issues.push('Apfel 0/4 failed');
});
addCase(58, 'Max-risk Apfel complete (4/4)', () => {
  const s = baseHealthy(35, 'female', 60, 165, 'P58');
  s.officialAnswers.q39 = 'no'; s.modernAnswers.m11_prev_anesth = 'yes'; s.modernChips.m11_prev_anesth = ['ponv'];
  s.clinician.postopOpioids = true;
  return s;
}, (s, t, r, sum, issues) => {
  if (r.apfel.status !== 'complete' || r.apfel.score !== 4) issues.push('Apfel 4/4 failed');
});
addCase(59, 'OBESE complete (5/5)', () => {
  const s = baseHealthy(60, 'male', 95, 175, 'P59');
  s.modernAnswers.m5_osa = 'yes'; s.modernChips.m5_osa = ['snore'];
  s.clinician.beard = true; s.clinician.edentulous = true;
  return s;
}, (s, t, r, sum, issues) => {
  if (r.obese.status !== 'complete' || r.obese.score !== 5) issues.push('OBESE 5/5 failed');
});
addCase(60, 'Official Form sub-question non-fabrication check', () => {
  const s = baseHealthy(30, 'female', 60, 165, 'P60');
  s.officialAnswers.q1 = 'no';
  return s;
}, (s, t, r, sum, issues) => {
  if (s.officialAnswers.q1_a !== undefined || s.officialAnswers.q1_b !== undefined) issues.push('Conditional subs must NOT be auto-filled as no');
});

// ==================== v0.33 REGRESSION TESTS (61–80) ====================
addCase(61, '<20% completion still renders Immediate flags in Clinician Dashboard', () => {
  const s = api.defaultState();
  s.mode = 'clinician';
  s.officialAnswers.q1 = 'yes';
  s.officialAnswers.q1_b = 'yes';
  s.officialAnswers.q31 = 'yes';
  s.texts.q31 = 'ამოქსიცილინი';
  return s;
}, (s, t, r, sum, issues) => {
  const comp = api.computeCompletion();
  const dash = api.renderClinicianDashboard();
  if (comp.pct >= 20) issues.push(`Expected <20% completion, got ${comp.pct}%`);
  if (!dash.includes('არასრულია')) issues.push('Missing incomplete warning banner');
  if (!dash.includes('მოსვენებისას') || !dash.includes('ამოქსიცილინი')) issues.push('<20% dashboard hid Immediate red flags!');
});

addCase(62, 'Clinician confirmedCVA=false overrides patient stroke_tia in RCRI', () => {
  const s = baseHealthy(58, 'male', 78, 176, 'P62');
  s.modernAnswers.m4_neuro = 'yes'; s.modernChips.m4_neuro = ['stroke_tia'];
  s.clinician.confirmedIHD = false; s.clinician.confirmedHF = false; s.clinician.confirmedCVA = false;
  s.clinician.creatinineOver2 = false; s.clinician.highRiskSurgery = false;
  return s;
}, (s, t, r, sum, issues) => {
  if (r.rcri.status !== 'complete' || r.rcri.score !== 0) issues.push(`Expected RCRI 0 complete after clinician override, got ${r.rcri.status} / ${r.rcri.score}`);
});

addCase(63, 'Clinician respInfection30d=false overrides patient recent_uri in ARISCAT', () => {
  const s = baseHealthy(35, 'female', 58, 165, 'P63');
  s.modernAnswers.m_resp_infection = 'yes';
  s.clinician.spo2Band = 'ge96'; s.clinician.respInfection30d = false; s.clinician.preopHbUnder10 = false;
  s.clinician.incisionSite = 'peripheral'; s.clinician.surgeryDuration = 'lt2h'; s.clinician.emergency = false;
  return s;
}, (s, t, r, sum, issues) => {
  if (r.ariscat.status !== 'complete' || r.ariscat.score !== 0) issues.push(`Expected ARISCAT 0 complete after override, got ${r.ariscat.status} / ${r.ariscat.score}`);
});

addCase(64, 'Unknown patient answers resolved by clinician overrides complete all scales', () => {
  const s = baseHealthy(56, 'male', 96, 176, 'P64');
  s.modernAnswers.m3_vte = 'unknown';
  s.modernAnswers.m5_osa = 'unknown';
  s.modernAnswers.m10_diabetes_weight = 'unknown';
  s.modernAnswers.m11_prev_anesth = 'unknown';
  s.clinician.confirmedIHD = false; s.clinician.confirmedHF = false; s.clinician.confirmedCVA = false;
  s.clinician.confirmedInsulin = false; s.clinician.creatinineOver2 = false; s.clinician.highRiskSurgery = false;
  s.clinician.confirmedPonvMotion = true; s.clinician.postopOpioids = false;
  s.clinician.confirmedSnore = true; s.clinician.confirmedTired = false; s.clinician.confirmedApnea = false;
  s.clinician.neckOver40 = false; s.clinician.beard = false; s.clinician.edentulous = false;
  s.clinician.confirmedDvtPe = false; s.clinician.vteSurgeryBand = 'minor';
  return s;
}, (s, t, r, sum, issues) => {
  ['rcri', 'apfel', 'stopBang', 'obese', 'vte'].forEach(k => {
    if (r[k].status !== 'complete') issues.push(`${k} stayed incomplete despite clinician overrides`);
  });
});

addCase(65, 'Manual CFS override on healthy 30M returns incomplete (not not_indicated)', () => {
  const s = baseHealthy(30, 'male', 72, 178, 'P65');
  s.clinician.manualScales.cfs = true;
  return s;
}, (s, t, r, sum, issues) => {
  if (!t.cfs.active || r.cfs.status !== 'incomplete') issues.push(`Expected CFS active+incomplete, got active=${t.cfs.active} status=${r.cfs.status}`);
});

addCase(66, 'A14 reused med:ოზემპიკი chip triggers Immediate and strips med: prefix', () => {
  const s = baseHealthy(52, 'female', 82, 165, 'P66');
  s.officialAnswers.q34 = 'yes'; s.texts.q34 = 'ოზემპიკი 1მგ';
  s.modernAnswers.m10_diabetes_weight = 'yes';
  s.modernChips.m10_diabetes_weight = ['med:ოზემპიკი 1მგ'];
  return s;
}, (s, t, r, sum, issues) => {
  if (!sum.immediate.some(x => x.includes('ოზემპიკი 1მგ') && x.includes('კლასი დასაზუსტებელია'))) issues.push('Reused med chip without class failed to trigger Immediate');
  const joined = [...sum.immediate, ...sum.verify, ...sum.positives].join('\n');
  if (joined.includes('med:')) issues.push('Raw med: prefix leaked into clinician summary');
});

addCase(67, 'Per-chip last doses on A14 (glp1 + insulin) stay separate in summary & annex', () => {
  const s = baseHealthy(54, 'male', 86, 176, 'P67');
  s.officialAnswers.q26 = 'yes'; s.officialAnswers.q34 = 'yes';
  s.modernAnswers.m10_diabetes_weight = 'yes';
  s.modernChips.m10_diabetes_weight = ['glp1', 'insulin'];
  s.modernChipLastDose = { 'm10_diabetes_weight:glp1': '2_3_days', 'm10_diabetes_weight:insulin': 'today' };
  return s;
}, (s, t, r, sum, issues) => {
  const glpLine = sum.immediate.find(x => x.includes('GLP-1'));
  const insLine = sum.immediate.find(x => x.includes('ინსულინ'));
  if (!glpLine || !glpLine.includes('2–3 დღის წინ')) issues.push('GLP-1 per-chip last dose missing');
  if (!insLine || !insLine.includes('დღეს')) issues.push('Insulin per-chip last dose missing');
  api.buildPrintArea('full');
  const pHtml = els.printArea.innerHTML;
  if (!pHtml.includes('2–3 დღის წინ') || !pHtml.includes('დღეს')) issues.push('Annex missing per-chip last doses');
});

addCase(68, 'Dedicated A16 (m13_blood_refuse) triggers Immediate verification', () => {
  const s = baseHealthy(42, 'female', 62, 166, 'P68');
  s.modernAnswers.m13_blood_refuse = 'yes';
  s.texts.m13_blood_refuse = 'რელიგიური მიზეზი';
  return s;
}, (s, t, r, sum, issues) => {
  if (!sum.immediate.some(x => x.includes('სისხლის გადასხმაზე უარი') && x.includes('რელიგიური'))) issues.push('Dedicated m13_blood_refuse failed');
});

addCase(69, 'A1 (<4 METs) limitation reason chip & unknown ("ვერ ვცდი") option', () => {
  const s = baseHealthy(50, 'female', 66, 165, 'P69');
  s.modernAnswers.m1_mets = 'no';
  s.modernChips.m1_mets = ['joint_leg'];
  api.setState(s);
  const sum1 = api.buildClinicianSummary();
  if (!sum1.verify.some(x => x.includes('ფეხის ან სახსრის ტკივილი'))) issues.push('METs joint_leg reason missing in Group 2');
  s.modernAnswers.m1_mets = 'unknown';
  return s;
}, (s, t, r, sum, issues) => {
  if (!t.rcri.active || !sum.verify.some(x => x.includes('ვერ ვცდი'))) issues.push('m1_mets unknown ("ვერ ვცდი") failed');
});

addCase(70, 'home_o2 & recent_uri in Group 1; m3_vte in Group 2; Georgian allergy labels', () => {
  const s = baseHealthy(48, 'male', 76, 176, 'P70');
  s.modernAnswers.m_lung_chronic = 'yes'; s.modernChips.m_lung_chronic = ['home_o2']; s.modernAnswers.m_resp_infection = 'yes';
  s.modernAnswers.m3_vte = 'yes';
  s.modernAnswers.m_allergy_extra = 'yes'; s.modernChips.m_allergy_extra = ['latex', 'contrast'];
  return s;
}, (s, t, r, sum, issues) => {
  if (!sum.immediate.some(x => x.includes('ჟანგბად'))) issues.push('home_o2 missing from Immediate');
  if (!sum.immediate.some(x => x.includes('რესპირატორული ინფექცია'))) issues.push('recent_uri missing from Immediate');
  if (!sum.verify.some(x => x.includes('DVT / PE'))) issues.push('m3_vte missing from Group 2 verify');
  const allg = sum.immediate.find(x => x.includes('ლატექსი'));
  if (!allg || allg.includes('latex') || !allg.includes('საკონტრასტო')) issues.push('Allergy labels not Georgian');
});

addCase(71, 'Yes->No and sex flip cleanly delete dependent answers/chips/text/gyn', () => {
  const s = baseHealthy(34, 'female', 60, 165, 'P71');
  s.officialAnswers.q1 = 'yes'; s.officialAnswers.q1_b = 'yes';
  s.officialAnswers.q31 = 'yes'; s.texts.q31 = 'პენიცილინი';
  s.modernAnswers.m9_anticoag = 'yes'; s.modernChips.m9_anticoag = ['doac'];
  s.modernLastDose.m9_anticoag = 'yesterday';
  s.modernChipLastDose = { 'm9_anticoag:doac': 'yesterday' };
  s.gyn.pregnant = 'yes'; s.gyn.lastCycle = '01.12.2026';
  api.setState(s);
  s.officialAnswers.q1 = 'no'; api.clearDependentData('official', 'q1', 'no');
  s.officialAnswers.q31 = 'no'; api.clearDependentData('official', 'q31', 'no');
  s.modernAnswers.m9_anticoag = 'no'; api.clearDependentData('modern', 'm9_anticoag', 'no');
  s.patient.sex = 'male'; api.clearDependentData('sex', 'sex', 'male');
  return s;
}, (s, t, r, sum, issues) => {
  if (s.officialAnswers.q1_b !== undefined) issues.push('q1_b not cleared');
  if (s.texts.q31 !== undefined) issues.push('q31 text not cleared');
  if (s.modernChips.m9_anticoag !== undefined || s.modernLastDose.m9_anticoag !== undefined || Object.keys(s.modernChipLastDose).length !== 0) issues.push('m9_anticoag dependent data not cleared');
  if (s.gyn.pregnant !== '' || s.gyn.lastCycle !== '') issues.push('gyn not cleared on male switch');
  if (sum.immediate.some(x => x.includes('მოსვენებისას') || x.includes('პენიცილინი') || x.includes('ანტიკოაგულანტ') || x.includes('ორსულობა'))) issues.push('Stale alerts remained after Yes->No flip');
});

addCase(72, 'Official print includes legal notice, wraps q35 once, hides male gyn, blocks XSS sig', () => {
  const s = baseHealthy(45, 'male', 78, 178, 'P72');
  s.texts.q35 = 'გადატანილი ოპერაცია 2018 — აპენდექტომია და ქოლეცისტექტომია';
  s.signature.dataUrl = 'javascript:alert(1)';
  return s;
}, (s, t, r, sum, issues) => {
  api.buildPrintArea('official');
  const pHtml = els.printArea.innerHTML;
  if (!pHtml.includes('პაციენტის საყურადღებოდ') || !pHtml.includes('კონფიდენციალური')) issues.push('Official print missing warning/confidentiality notice');
  const q35Hits = pHtml.split('აპენდექტომია').length - 1;
  if (q35Hits !== 1) issues.push(`q35 printed ${q35Hits} times (expected 1)`);
  if (!pHtml.includes('მამრობითი სქესი — არ გამოიყენება')) issues.push('Male print should hide gyn answers');
  if (pHtml.includes('javascript:alert')) issues.push('XSS signature dataUrl was NOT blocked!');
});

addCase(73, 'Full print includes SNAQ ageNote for 70yo and hides stale chips when modern=no', () => {
  const s = baseHealthy(70, 'female', 64, 162, 'P73');
  s.modernAnswers.m9_anticoag = 'no';
  s.modernChips.m9_anticoag = ['warfarin']; // injected stale chip
  return s;
}, (s, t, r, sum, issues) => {
  api.buildPrintArea('full');
  const pHtml = els.printArea.innerHTML;
  if (!pHtml.includes('65 წლამდე პაციენტებში')) issues.push('Full print missing SNAQ ageNote for 70yo');
  const a9Row = pHtml.match(/<tr[^>]*>\s*<td[^>]*>A13<\/td>[\s\S]*?<\/tr>/);
  const a10Cells = a9Row ? a9Row[0].match(/<td[^>]*>([\s\S]*?)<\/td>/g) : [];
  const a9AnswerCell = a10Cells && a10Cells[2] ? a10Cells[2] : '';
  if (!a9AnswerCell || a9AnswerCell.includes('ვარფარინი')) issues.push('Stale chip leaked into A13 Annex answer cell when answer is no');
});

addCase(74, 'computeCompletion() matches getMissingItems() on female gyn.pregnant', () => {
  const s = baseHealthy(30, 'female', 60, 165, 'P74');
  s.gyn.pregnant = '';
  s.signature.signedPayloadHash = api.computePayloadHash(s);
  return s;
}, (s, t, r, sum, issues) => {
  const comp = api.computeCompletion();
  const miss = api.getMissingItems();
  if (comp.pct === 100 || !miss.some(m => m.id === 'card_gyn_pregnant')) issues.push('Female missing pregnancy reported 100% complete');
});

addCase(75, 'migrateV2toV3() preserves all critical v2 keys (zero silent drops)', () => {
  const migrated = api.migrateV2toV3({
    patient: { fullName: 'T', age: '55', sex: 'male', weight: '80', height: '175' },
    answers: {
      m_anticoag: 'yes', m_glp1: 'yes', m_sglt2: 'yes', m_latex: 'yes',
      m_blood_refuse: 'yes', m_airway: 'yes', m_dialysis: 'yes', m_steroids: 'yes'
    }
  });
  return migrated;
}, (s, t, r, sum, issues) => {
  if (s.modernAnswers.m13_blood_refuse !== 'yes') issues.push('v2 m_blood_refuse not mapped to m13_blood_refuse');
  const keys = (s.legacyUnverified || []).map(x => x.key);
  ['m_anticoag', 'm_glp1', 'm_sglt2', 'm_latex', 'm_airway', 'm_dialysis', 'm_steroids'].forEach(k => {
    if (!keys.includes(k)) issues.push(`v2 key dropped silently: ${k}`);
  });
});

addCase(76, 'migrateV2toV3() invalidates tampered v3 import signature', () => {
  const clean = baseHealthy(40, 'female', 62, 165, 'P76');
  clean.officialAnswers.q31 = 'yes'; // tampered after signing
  return api.migrateV2toV3(clean);
}, (s, t, r, sum, issues) => {
  if (s.signature.valid !== false) issues.push('Tampered v3 import kept valid signature!');
});

addCase(77, 'STOP-Bang empty chips on yes & VTE missing BMI/unknown stay incomplete', () => {
  const s = baseHealthy(55, 'male', 95, 175, 'P77');
  s.modernAnswers.m5_osa = 'yes'; s.modernChips.m5_osa = [];
  s.clinician.neckOver40 = true;
  s.patient.weight = '';
  s.modernAnswers.m3_vte = 'unknown';
  s.clinician.vteSurgeryBand = 'major45';
  return s;
}, (s, t, r, sum, issues) => {
  if (r.stopBang.status !== 'incomplete') issues.push('STOP-Bang with yes+0 chips must stay incomplete');
  if (r.vte.status !== 'incomplete') issues.push('VTE without BMI / unknown DVT must stay incomplete');
});

addCase(78, 'buildPlainTextReport() outputs Georgian EMR summary', () => {
  const s = baseHealthy(62, 'male', 92, 175, 'P78');
  s.officialAnswers.q31 = 'yes'; s.texts.q31 = 'კეფზოლი';
  s.officialAnswers.q34 = 'yes'; s.texts.q34 = 'ელიქვისი';
  return s;
}, (s, t, r, sum, issues) => {
  const rep = api.buildPlainTextReport();
  if (!rep.includes('v0.94') || !rep.includes('კეფზოლი') || !rep.includes('ელიქვისი') || !rep.includes('SNAQ') || !rep.includes('ASA-PS')) issues.push('EMR report missing key sections or v0.40');
});

addCase(79, 'Offline & accessibility audit on standalone HTML', () => baseHealthy(30, 'female', 60, 165, 'P79'), (s, t, r, sum, issues) => {
  if (/<script[^>]+src=["']https?:/i.test(html) || /<link[^>]+href=["']https?:/i.test(html)) issues.push('External CDN reference found in standalone HTML');
  if (/user-scalable\s*=\s*no/i.test(html)) issues.push('user-scalable=no still present');
  if (html.includes('ობ-გინეკოლოგ')) issues.push('Unrefined Georgian term ობ-გინეკოლოგ still present');
  const iconMatches = [...html.matchAll(/data-lucide="([^"]+)"/g)].map(m => m[1]);
  iconMatches.forEach(name => {
    if (!api.ICONS[name]) issues.push(`Icon missing from inline ICONS map: ${name}`);
  });
});

addCase(80, 'Source vs Standalone HTML sync verification', () => baseHealthy(30, 'female', 60, 165, 'P80'), (s, t, r, sum, issues) => {
  const meds = fs.readFileSync(path.join(__dirname, '../app/assets/meds_ge.tsv'), 'utf8').replace(/\r\n/g, '\n').trim();
  const srcNorm = srcHtml.replace(/\r\n/g, '\n').replace("'__MEDS_GE__'", () => JSON.stringify(meds)).replace(/assets\/[^"' ]+/g, 'ASSET_IMG');
  const stdNorm = html.replace(/\r\n/g, '\n').replace(/data:(?:image\/jpeg|font\/woff2);base64,[A-Za-z0-9+/=]+/g, 'ASSET_IMG');
  if (srcNorm !== stdNorm) issues.push('source HTML and standalone HTML are out of sync');
});

// ==================== v0.34 CLINICAL QA TESTS (81–100) ====================
addCase(81, 'S08 severe AS triad (syncope q7 + arrhythmia q3)', () => {
  const s = baseHealthy(74, 'female', 66, 160, 'P81');
  s.officialAnswers.q7 = 'yes'; s.officialAnswers.q3 = 'yes';
  s.officialAnswers.q1 = 'yes'; s.officialAnswers.q1_a = 'yes';
  s.officialAnswers.q2 = 'yes'; s.officialAnswers.q2_a = 'yes';
  return s;
}, (s, t, r, sum, issues) => {
  if (!sum.immediate.some(x => x.includes('სინკოპე'))) issues.push('Syncope (q7) missing from Group 1');
  if (!sum.verify.some(x => x.includes('არითმია'))) issues.push('Arrhythmia (q3) missing from Group 2');
});

addCase(82, 'S11 nocturnal dyspnea (q2_c) & nocturnal angina (q1_c) trigger Group 1', () => {
  const s = baseHealthy(72, 'female', 72, 162, 'P82');
  s.officialAnswers.q1 = 'yes'; s.officialAnswers.q1_b = 'no'; s.officialAnswers.q1_c = 'yes';
  s.officialAnswers.q2 = 'yes'; s.officialAnswers.q2_b = 'no'; s.officialAnswers.q2_c = 'yes';
  return s;
}, (s, t, r, sum, issues) => {
  if (!sum.immediate.some(x => x.startsWith('ღამის ტკივილი გულის არეში (№1გ), ღამის ქოშინი (№2გ)'))) issues.push('Nocturnal dyspnea/angina missing from Group 1');
});

addCase(83, 'S12 headache with vomiting (q6_b) triggers Group 1', () => {
  const s = baseHealthy(47, 'male', 86, 178, 'P83');
  s.officialAnswers.q4 = 'yes'; s.officialAnswers.q6 = 'yes'; s.officialAnswers.q6_b = 'yes';
  return s;
}, (s, t, r, sum, issues) => {
  if (!sum.immediate.some(x => x.includes('თავის ტკივილი ღებინებით'))) issues.push('q6_b missing from Group 1');
});

addCase(84, 'S13 <4 METs from chest_pain/dyspnea triggers Group 1 (joint_leg stays Group 2)', () => {
  const s1 = baseHealthy(61, 'male', 84, 174, 'P84a');
  s1.modernAnswers.m1_mets = 'no'; s1.modernChips.m1_mets = ['joint_leg'];
  api.setState(s1);
  if (api.buildClinicianSummary().immediate.some(x => x.includes('METs'))) throw new Error('joint_leg METs must NOT be in Group 1');
  const s2 = baseHealthy(61, 'male', 84, 174, 'P84b');
  s2.modernAnswers.m1_mets = 'no'; s2.modernChips.m1_mets = ['chest_pain', 'dyspnea'];
  return s2;
}, (s, t, r, sum, issues) => {
  if (!sum.immediate.some(x => x.includes('METs'))) issues.push('chest_pain/dyspnea METs missing from Group 1');
});

addCase(85, 'S03 dysphagia (q10) in Group 1; loose teeth (q9_a) & GERD (q18) in Group 2', () => {
  const s = baseHealthy(55, 'female', 68, 164, 'P85');
  s.officialAnswers.q10 = 'yes'; s.officialAnswers.q18 = 'yes'; s.officialAnswers.q9_a = 'yes';
  return s;
}, (s, t, r, sum, issues) => {
  if (!sum.immediate.some(x => x.includes('დისფაგია'))) issues.push('Dysphagia q10 missing from Group 1');
  if (!sum.verify.some(x => x.includes('მერყევი კბილები'))) issues.push('Loose teeth q9_a missing from Group 2');
  if (!sum.verify.some(x => x.includes('GERD'))) issues.push('GERD q18 missing from Group 2');
});

addCase(86, 'S04 confirmed OSA/CPAP appears in Group 2', () => {
  const s = baseHealthy(62, 'male', 138, 177, 'P86');
  s.modernAnswers.m5_osa = 'yes'; s.modernChips.m5_osa = ['cpap'];
  return s;
}, (s, t, r, sum, issues) => {
  if (!sum.verify.some(x => x.includes('CPAP'))) issues.push('CPAP reminder missing from Group 2');
});

addCase(87, 'S06 purulent sputum (q12_b) triggers Group 1', () => {
  const s = baseHealthy(51, 'female', 64, 165, 'P87');
  s.officialAnswers.q12 = 'yes'; s.officialAnswers.q12_b = 'yes';
  return s;
}, (s, t, r, sum, issues) => {
  if (!sum.immediate.some(x => x.includes('ჩირქოვანი ნახველი'))) issues.push('Purulent sputum q12_b missing from Group 1');
});

addCase(88, 'S50 implausible weight/height (500kg/30cm & 1.70m) return incomplete', () => {
  const s1 = baseHealthy(40, 'male', 75, 1.70, 'P88a');
  api.setState(s1);
  if (api.calcAnthropometrics().status !== 'incomplete') throw new Error('height=1.70m should be rejected');
  return baseHealthy(40, 'male', 500, 30, 'P88b');
}, (s, t, r, sum, issues) => {
  if (r.anthro.status !== 'incomplete' || r.anthro.score !== null) issues.push('Extreme 500kg/30cm must return incomplete');
});

addCase(89, 'S44 pediatric age=14 triggers pediatric warning in Group 2', () => {
  return baseHealthy(14, 'female', 45, 158, 'P89');
}, (s, t, r, sum, issues) => {
  if (!sum.verify.some(x => x.includes('პედიატრიული'))) issues.push('Pediatric age <18 warning missing from Group 2');
});

addCase(90, 'S46 severe cachexia (BMI 12.2) & S43 super-obesity (BMI 64.8) trigger Group 1 alerts', () => {
  const s1 = baseHealthy(22, 'female', 36, 172, 'P90a');
  api.setState(s1);
  const a1 = api.calcAnthropometrics();
  if (!a1.ibwNote.includes('BMI < 16') || !api.buildClinicianSummary().immediate.some(x => x.includes('კახექსია'))) {
    throw new Error('Cachexia BMI < 16 alert/note missing');
  }
  return baseHealthy(40, 'male', 210, 180, 'P90b');
}, (s, t, r, sum, issues) => {
  if (!sum.immediate.some(x => x.includes('მძიმე სიმსუქნე / BMI ≥ 40'))) issues.push('Super-obesity BMI >= 40 alert missing from Group 1');
});

addCase(91, 'S32 ESRD dialysis & S27 COPD+home_o2 prioritize ASA III over ASA II', () => {
  const s1 = baseHealthy(54, 'male', 76, 174, 'P91a');
  s1.officialAnswers.q4 = 'yes'; s1.modernAnswers.m_hemodialysis = 'yes';
  api.setState(s1);
  if (!api.calcASA().label.includes('ASA III')) throw new Error(`Dialysis ASA hint wrong: ${api.calcASA().label}`);
  const s2 = baseHealthy(71, 'male', 72, 174, 'P91b');
  s2.officialAnswers.q39 = 'yes'; s2.modernAnswers.m_lung_chronic = 'yes'; s2.modernChips.m_lung_chronic = ['copd', 'home_o2'];
  return s2;
}, (s, t, r, sum, issues) => {
  if (!r.asa.label.includes('ASA III')) issues.push(`COPD+home_o2 ASA hint wrong: ${r.asa.label}`);
});

addCase(92, 'S21 non-diabetic SGLT-2 shows neutral indication check (not contradiction)', () => {
  const s = baseHealthy(63, 'female', 68, 162, 'P92');
  s.officialAnswers.q26 = 'no'; s.officialAnswers.q34 = 'yes';
  s.modernAnswers.m10_diabetes_weight = 'yes'; s.modernChips.m10_diabetes_weight = ['sglt2'];
  return s;
}, (s, t, r, sum, issues) => {
  if (sum.verify.some(x => x.includes('წინააღმდეგობა'))) issues.push('Non-diabetic SGLT-2 should NOT say წინააღმდეგობა');
  if (!sum.verify.some(x => x.includes('SGLT-2 ჩვენება'))) issues.push('Neutral SGLT-2 indication check missing');
});

addCase(93, 'LAST_DOSE_OPTIONS includes 4–7d & >7d, legacy gt_3_days still renders', () => {
  const ids = api.LAST_DOSE_OPTIONS.map(o => o.id);
  if (!ids.includes('4_7_days') || !ids.includes('gt_7_days')) throw new Error('Missing 4_7_days or gt_7_days');
  const s = baseHealthy(50, 'female', 88, 165, 'P93');
  s.officialAnswers.q34 = 'yes';
  s.modernAnswers.m10_diabetes_weight = 'yes'; s.modernChips.m10_diabetes_weight = ['glp1'];
  s.modernChipLastDose = { 'm10_diabetes_weight:glp1': 'gt_3_days' };
  return s;
}, (s, t, r, sum, issues) => {
  if (!sum.immediate.some(x => x.includes('>3 დღის წინ'))) issues.push('Legacy gt_3_days dose failed to render');
});

addCase(94, 'A2 splits PM/ICD, stent (+text), and valve alerts specifically', () => {
  const s = baseHealthy(68, 'male', 84, 175, 'P94');
  s.modernAnswers.m2_cied = 'yes'; s.modernChips.m2_cied = ['pacemaker', 'stent', 'valve'];
  s.texts.m2_cied = '2 თვის წინ';
  return s;
}, (s, t, r, sum, issues) => {
  if (!sum.immediate.some(x => x.includes('მაგნიტის რეჟიმი'))) issues.push('PM/ICD magnet alert missing');
  if (!sum.immediate.some(x => x.includes('DAPT') && x.includes('2 თვის წინ'))) issues.push('Stent DAPT+text alert missing');
  if (!sum.immediate.some(x => x.includes('ენდოკარდიტის'))) issues.push('Valve bridging/endocarditis alert missing');
});

addCase(95, 'A10 dialysis alert includes K+, last dialysis, and patient text', () => {
  const s = baseHealthy(54, 'male', 76, 174, 'P95');
  s.modernAnswers.m_hemodialysis = 'yes';
  s.texts.m_hemodialysis = 'მარცხენა AV ფისტულა';
  return s;
}, (s, t, r, sum, issues) => {
  if (!sum.immediate.some(x => x.includes('K+') && x.includes('მარცხენა AV ფისტულა'))) issues.push('Dialysis K+/text missing');
});

addCase(96, 'v0.45 annex is A1–A17 without gaps (17 questions since v0.71); the official form is complete', () => baseHealthy(70, 'female', 72, 160, 'P96'), (s, t, r, sum, issues) => {
  const nums = api.MODERN_ITEMS.map(m => m.num).join();
  if (nums !== Array.from({ length: 17 }, (_, i) => 'A' + (i + 1)).join()) issues.push('Annex numbering: ' + nums);
  if (api.MODERN_ITEMS.some(m => ['m8_implants_iv', 'm12_peri_safety'].includes(m.id))) issues.push('Removed question is back');
  const drugChips = api.MODERN_ITEMS.find(m => m.id === 'm10_diabetes_weight').chips.map(c => c.id).join();
  if (drugChips !== 'insulin,glp1,sglt2,steroids,other_pills') issues.push('A14 chips: ' + drugChips);
  const officialNums = api.OFFICIAL_ITEMS.map(i => Number(i.num)).sort((a, b) => a - b).join();
  const subs = api.OFFICIAL_ITEMS.reduce((n, i) => n + (i.subs || []).length, 0);
  if (officialNums !== Array.from({ length: 43 }, (_, i) => i + 1).join() || subs !== 17 || api.SNAQ_ITEMS.length !== 4) issues.push('Official form changed');
  if (api.getMissingItems().length) issues.push('Fully answered form still has missing items');
});

addCase(97, 'S24 q41 (narcotics) in Group 1; q40 (alcohol) in Group 2', () => {
  const s = baseHealthy(38, 'male', 70, 178, 'P97');
  s.officialAnswers.q41 = 'yes'; s.officialAnswers.q40 = 'yes';
  return s;
}, (s, t, r, sum, issues) => {
  if (!sum.immediate.some(x => x.includes('ნარკოტიკული'))) issues.push('q41 narcotics missing from Group 1');
  if (!sum.verify.some(x => x.includes('ალკოჰოლის'))) issues.push('q40 alcohol missing from Group 2');
});

addCase(98, 'S45 m1_mets unknown ("ვერ ვცდი") appears only ONCE in Group 2', () => {
  const s = baseHealthy(81, 'male', 80, 172, 'P98');
  s.modernAnswers.m1_mets = 'unknown'; s.modernChips.m1_mets = ['joint_leg'];
  return s;
}, (s, t, r, sum, issues) => {
  const hits = sum.verify.filter(x => x.includes('ვერ ვცდი')).length;
  if (hits !== 1) issues.push(`Expected 1 "ვერ ვცდი" entry in Group 2, got ${hits}`);
});

addCase(99, 'S26/S42 thyroid (q27), glaucoma (q8_a) in Group 2', () => {
  const s = baseHealthy(86, 'female', 50, 155, 'P99');
  s.officialAnswers.q27 = 'yes'; s.officialAnswers.q8_a = 'yes';
  return s;
}, (s, t, r, sum, issues) => {
  if (!sum.verify.some(x => x.includes('ფარისებური'))) issues.push('q27 thyroid missing');
  if (!sum.verify.some(x => x.includes('გლაუკომა'))) issues.push('q8_a glaucoma missing');
});

addCase(100, 'S17 clinician thrombophiliaConfirmed=true keeps VTE trigger active', () => {
  const s = baseHealthy(36, 'female', 60, 166, 'P100');
  s.clinician.thrombophiliaConfirmed = true;
  return s;
}, (s, t, r, sum, issues) => {
  if (!t.vte.active || r.vte.provisionalCount !== 3) issues.push('Confirmed thrombophilia failed to activate VTE card');
});

// ==================== v0.35 HYBRID UI & SCANNABILITY TESTS (101–106) ====================
addCase(101, 'v0.35 lactation (gyn.lactating) in Group 2, EMR & Annex ONLY (not Official/completion), clears on male', () => {
  const s = baseHealthy(29, 'female', 58, 164, 'P101');
  s.gyn.lactating = 'yes';
  return s;
}, (s, t, r, sum, issues) => {
  if (!sum.verify.some(x => x.includes('ლაქტაცია'))) issues.push('Lactation missing from Group 2 verify');
  if (!sum.positives.some(x => x.includes('ლაქტაცია'))) issues.push('Lactation missing from Group 3 positives');
  const rep = api.buildPlainTextReport();
  if (!rep.includes('ლაქტაცია')) issues.push('Lactation missing from EMR report');
  api.buildPrintArea('official');
  if (els.printArea.innerHTML.includes('ლაქტაცია')) issues.push('Lactation MUST NOT appear on Official Form IV-300-7/a print');
  api.buildPrintArea('full');
  if (!els.printArea.innerHTML.includes('G3') || !els.printArea.innerHTML.includes('ლაქტაცია')) issues.push('Lactation G3 row missing from full Annex print');
  const compWith = api.computeCompletion().total;
  s.gyn.lactating = '';
  const compWithout = api.computeCompletion().total;
  if (compWith !== compWithout) issues.push('Lactation must be optional and not change completion total');
  s.gyn.lactating = 'yes';
  s.patient.sex = 'male';
  api.clearDependentData('sex', 'sex', 'male');
  if (s.gyn.lactating !== '') issues.push('gyn.lactating not cleared on sex->male');
});

addCase(102, 'v0.35 completed scales emit level + non-prescriptive rec; incomplete scales emit null/empty', () => {
  const s = baseHealthy(68, 'male', 96, 174, 'P102');
  s.officialAnswers.q4 = 'yes';
  s.officialAnswers.q39 = 'yes';
  s.modernAnswers.m5_osa = 'yes'; s.modernChips.m5_osa = ['snore', 'tired'];
  s.clinician.asaConfirmed = 'III';
  s.clinician.postopOpioids = true;
  s.clinician.confirmedIHD = true;
  s.clinician.confirmedHF = false;
  s.clinician.creatinineOver2 = false;
  s.clinician.highRiskSurgery = true;
  s.clinician.spo2Band = '91_95';
  s.clinician.preopHbUnder10 = false;
  s.clinician.incisionSite = 'upper_abd';
  s.clinician.surgeryDuration = '2_3h';
  s.clinician.emergency = false;
  s.clinician.vteSurgeryBand = 'major45';
  s.clinician.activeCancerConfirmed = false;
  s.clinician.thrombophiliaConfirmed = false;
  s.clinician.neckOver40 = true;
  s.clinician.beard = false;
  s.clinician.edentulous = false;
  s.clinician.cfsConfirmed = 5;
  return s;
}, (s, t, r, sum, issues) => {
  ['asa', 'apfel', 'rcri', 'ariscat', 'vte', 'stopBang', 'obese', 'cfs'].forEach(k => {
    const sc = r[k];
    if (sc.status !== 'complete') issues.push(`${k} expected complete`);
    if (!['low', 'moderate', 'high', 'critical'].includes(sc.level)) issues.push(`${k} missing valid level: ${sc.level}`);
    if (!sc.rec || sc.rec.length < 8) issues.push(`${k} missing non-prescriptive rec`);
    if (/შეწყვიტეთ|დოზა\s*\d/i.test(sc.rec)) issues.push(`${k} rec contains prescriptive command: ${sc.rec}`);
  });
  const inc = baseHealthy(68, 'male', 96, 174, 'P102_inc');
  inc.officialAnswers.q4 = 'yes';
  inc.modernAnswers.m5_osa = 'yes'; inc.modernChips.m5_osa = ['snore', 'tired'];
  api.setState(inc);
  [api.calcASA(), api.calcApfel(), api.calcStopBang(), api.calcOBESE()].forEach(sc => {
    if (sc.status !== 'auto' || sc.score === null || !['low', 'moderate', 'high', 'critical'].includes(sc.level) || !sc.rec) {
      issues.push(`${sc.model} with completed patient answers must auto-score (got ${sc.status}/${sc.score})`);
    }
  });
  [api.calcRCRI(), api.calcARISCAT(), api.calcVTEScreen(), api.calcCFS()].forEach(sc => {
    if (sc.score !== null || sc.level !== null || sc.rec !== '') {
      issues.push(`${sc.model} incomplete must have score=null, level=null, rec=''`);
    }
  });
  api.setState(api.defaultState());
  [api.calcASA(), api.calcApfel(), api.calcRCRI(), api.calcARISCAT(), api.calcVTEScreen(), api.calcStopBang(), api.calcOBESE(), api.calcCFS()].forEach(sc => {
    if (sc.status === 'auto' || sc.status === 'complete' || sc.score !== null || sc.level !== null || sc.rec !== '') {
      issues.push(`${sc.model} on empty form must stay incomplete with score=null`);
    }
  });
});

addCase(103, 'v0.35/v0.39 clinician dashboard renders metrics strip, weights strip, risk grid & icon alerts', () => {
  const s = baseHealthy(66, 'female', 82, 162, 'P103');
  s.officialAnswers.q31 = 'yes'; s.texts.q31 = 'პენიცილინი';
  s.modernAnswers.m3_vte = 'unknown';
  return s;
}, (s, t, r, sum, issues) => {
  const dHtml = api.renderClinicianDashboard();
  if (!dHtml.includes('id="clinCoreMetrics"') || !dHtml.includes('ფუნქციური METs')) issues.push('Core metrics strip missing');
  if (!dHtml.includes('id="clinWeightStrip"') || !dHtml.includes('class="strip grid')) issues.push('Dosing weights strip missing');
  if (!dHtml.includes('id="clinRiskGrid"')) issues.push('3-column risk summary grid missing');
  if (!dHtml.includes('data-lucide="alert-octagon"') || !dHtml.includes('data-lucide="alert-triangle"')) issues.push('Icon-badged Group 1/2 alert cards missing');
});

addCase(104, 'v0.35 patient Step 0, Step 5 & Step 6 visual upgrades stay calm & compliant', () => {
  const s = baseHealthy(32, 'female', 110, 165, 'P104');
  return s;
}, (s, t, r, sum, issues) => {
  const s0 = api.renderStep0();
  if (!s0.includes('პაციენტის საყურადღებოდ') || !s0.includes('data-lucide="shield-alert"')) issues.push('Step 0 official legal notice missing');
  if (s0.includes('BMI') || s0.includes('სიმსუქნე') || s0.includes('bg-red-50')) issues.push('Step 0 shows BMI to the patient or uses alarming red');
  const s5young = api.renderQuestionStep(5);
  if (!s5young.includes('border-dashed') || !s5young.includes('card_gyn_lactating') || /teal|emerald/.test(s5young)) {
    issues.push('Step 5 missing dashed SNAQ or lactation for 32F, or the old green is back');
  }
  s.patient.age = '60';
  api.setState(s);
  const s5older = api.renderQuestionStep(5);
  if (s5older.includes('card_gyn_lactating')) issues.push('Lactation should be hidden for age > 52');
  const s6 = api.renderNpoStep();
  if ((s6.match(/class="food-card"/g) || []).length !== 4 || (s6.match(/class="when">≥ /g) || []).length !== 3) issues.push('Step 8 needs 4 fasting rows, 3 of them with "≥"');
});

addCase(105, 'v0.35 full Annex print renders 3-column summary table with IBW & recommendations', () => {
  const s = baseHealthy(50, 'female', 64, 165, 'P105');
  s.clinician.asaConfirmed = 'II';
  s.clinician.postopOpioids = true;
  return s;
}, (s, t, r, sum, issues) => {
  api.buildPrintArea('full');
  const pHtml = els.printArea.innerHTML;
  if (!pHtml.includes('შკალა / პარამეტრი') || !pHtml.includes('ფაქტორები და კლინიკური მითითება')) {
    issues.push('Annex 3-column header missing');
  }
  if (!pHtml.includes('IBW / LBW / AdjBW</strong>') || !pHtml.includes('მითითება:')) {
    issues.push('Annex 3-column IBW row or recommendations missing');
  }
});

addCase(106, 'v0.35 zero-regression guardrail check on standalone HTML', () => baseHealthy(30, 'female', 60, 165, 'P106'), (s, t, r, sum, issues) => {
  if (/ყველა\s*„?არა“?/.test(html)) issues.push('Forbidden "ყველა არა" button found');
  if (/\blocalStorage\b/.test(html)) issues.push('Forbidden localStorage reference found');
  if (/\.yn-btn\[data-active="yes"\][\s\S]{0,120}#dc2626/i.test(html)) issues.push('Forbidden red #dc2626 on .yn-btn yes');
  const hIdx = html.indexOf('.hidden { display: none; }');
  const fIdx = html.indexOf('.flex { display: flex; }');
  const mIdx = html.indexOf('.w-sm .sm\\:block { display: block; }');
  if (hIdx === -1 || fIdx === -1 || mIdx === -1 || !(fIdx < hIdx && hIdx < mIdx)) {
    issues.push('.hidden CSS cascade order violated');
  }
  if (/<script[^>]+src=["']https?:/i.test(html) || /<link[^>]+href=["']https?:/i.test(html)) {
    issues.push('External CDN found in standalone HTML');
  }
});

// ==================== v0.36 CODE REVIEW REGRESSION TESTS (107–115, F1–F7) ====================
addCase(107, 'F1a: q34 free-text drugs cross-checked against A13/A14 without mutating state', () => {
  const s = baseHealthy(58, 'male', 82, 175, 'P107');
  s.officialAnswers.q34 = 'yes';
  s.texts.q34 = 'ვარფარინი 5მგ, ოზემპიკი 1მგ, ჯარდიანსი 10მგ, ლანტუსი, მედროლი 4მგ';
  s.modernAnswers.m9_anticoag = 'no';
  s.modernAnswers.m10_diabetes_weight = 'no';
  return s;
}, (s, t, r, sum, issues) => {
  ['ვარფარინი', 'ოზემპიკი', 'ჯარდიანსი', 'ლანტუსი', 'მედროლი'].forEach(drug => {
    if (!sum.immediate.some(x => x.includes(drug))) issues.push(`q34 drug missing from Group 1 alert: ${drug}`);
  });
  if (s.modernAnswers.m9_anticoag !== 'no' || s.modernAnswers.m10_diabetes_weight !== 'no') {
    issues.push('q34 cross-check must NOT auto-mutate A13/A14 answers');
  }
  if (r.rcri.provisionalCount !== 0) issues.push('q34 cross-check must NOT auto-score RCRI');
  s.modernAnswers.m9_anticoag = '';
  s.modernAnswers.m10_diabetes_weight = 'unknown';
  api.setState(s);
  const sum2 = api.buildClinicianSummary();
  if (!sum2.immediate.some(x => x.includes('ვარფარინი')) || !sum2.immediate.some(x => x.includes('ოზემპიკი'))) {
    issues.push('Unanswered/unknown A13/A14 still must alert for q34 drugs');
  }
});

addCase(108, 'F1b: A14 reused med: chip is NOT suppressed when insulin is also selected', () => {
  const s = baseHealthy(55, 'female', 84, 165, 'P108');
  s.officialAnswers.q26 = 'yes'; s.officialAnswers.q34 = 'yes';
  s.texts.q34 = 'ოზემპიკი 1მგ';
  s.modernAnswers.m10_diabetes_weight = 'yes';
  s.modernChips.m10_diabetes_weight = ['insulin', 'med:ოზემპიკი 1მგ'];
  return s;
}, (s, t, r, sum, issues) => {
  if (!sum.immediate.some(x => x.includes('ინსულინ'))) issues.push('Insulin alert missing');
  if (!sum.immediate.some(x => x.includes('ოზემპიკი 1მგ'))) issues.push('Reused med:ოზემპიკი 1მგ alert was suppressed by hasKnownClass');
  const joined = [...sum.immediate, ...sum.verify, ...sum.positives].join('\n');
  if (joined.includes('med:')) issues.push('Raw med: prefix leaked into summary');
});

addCase(109, 'F2: invalidateSignatureIfEdited() wipes old drawing so re-confirm requires new signature', () => {
  const s = baseHealthy(35, 'female', 60, 165, 'P109');
  return s;
}, (s, t, r, sum, issues) => {
  if (typeof api.invalidateSignatureIfEdited !== 'function' || typeof api.confirmSignature !== 'function') {
    issues.push('invalidateSignatureIfEdited / confirmSignature not exposed');
    return;
  }
  s.officialAnswers.q31 = 'yes';
  api.invalidateSignatureIfEdited();
  const sig = api.getState().signature;
  if (sig.valid !== false || sig.dataUrl !== '' || sig.strokeLengthPx !== 0 || sig.strokePoints !== 0 || sig.signedAt !== '' || sig.signedPayloadHash !== '') {
    issues.push(`Signature drawing/metadata not fully cleared on edit: ${JSON.stringify(sig)}`);
  }
  if (!sig.invalidatedReason) issues.push('invalidatedReason must remain populated');
  if (api.confirmSignature() !== false) issues.push('confirmSignature() must reject re-binding cleared signature');
});

addCase(110, 'F3: resetSession() clears #printArea DOM completely', () => {
  return baseHealthy(44, 'male', 80, 178, 'ივანე სატესტო');
}, (s, t, r, sum, issues) => {
  if (typeof api.resetSession !== 'function' || typeof api.clearPrintArea !== 'function') {
    issues.push('resetSession / clearPrintArea not exposed');
    return;
  }
  api.buildPrintArea('full');
  if (!els.printArea.innerHTML.includes('ივანე სატესტო')) issues.push('buildPrintArea failed to populate printArea');
  api.resetSession();
  if (els.printArea.innerHTML !== '') issues.push('#printArea retained previous patient data after resetSession()');
});

addCase(111, 'F4a: Caprini stays incomplete when patient items are unanswered (male & female)', () => {
  const s = api.defaultState();
  s.patient.age = '45'; s.patient.sex = 'male'; s.patient.weight = '70'; s.patient.height = '175';
  s.clinician.vteSurgeryBand = 'minor';
  return s;
}, (s, t, r, sum, issues) => {
  if (r.vte.status !== 'incomplete' || r.vte.score !== null) {
    issues.push(`Caprini must be incomplete on unanswered patient items, got ${r.vte.status}/${r.vte.score}`);
  }
  const mf = r.vte.missingFields.join(' | ');
  ['№25', 'COPD', 'A3', 'A7', 'A11'].forEach(tok => {
    if (!mf.includes(tok)) issues.push(`Caprini missingFields missing ${tok}: ${mf}`);
  });
  s.patient.sex = 'female';
  api.setState(s);
  const fMf = api.calcVTEScreen().missingFields.join(' | ');
  if (!fMf.includes('ორსულობის')) issues.push(`Female Caprini missingFields missing pregnancy: ${fMf}`);
  if (!fMf.includes('№34') || mf.includes('№34')) issues.push(`Hormones are asked about in women only: ${mf} / ${fMf}`);
});

addCase(112, 'F4b: Clinician overrides complete Caprini', () => {
  const s = api.defaultState();
  s.patient.age = '45'; s.patient.sex = 'female'; s.patient.weight = '60'; s.patient.height = '165';
  s.clinician.vteSurgeryBand = 'minor';
  s.clinician.confirmedVaricose = false;
  s.clinician.confirmedCopd = false;
  s.clinician.confirmedPregnant = false;
  s.clinician.confirmedEstrogen = false;
  s.clinician.confirmedDvtPe = false;
  s.clinician.activeCancerConfirmed = false;
  return s;
}, (s, t, r, sum, issues) => {
  if (r.vte.status !== 'complete' || r.vte.score !== 2) {
    issues.push(`Expected complete Caprini=2 after overrides, got ${r.vte.status}/${r.vte.score}`);
  }
});

addCase(113, 'F5: Full Annex print includes Group 2 verify; Official print omits it', () => {
  const s = baseHealthy(52, 'male', 78, 175, 'P113');
  s.modernAnswers.m9_anticoag = 'unknown';
  return s;
}, (s, t, r, sum, issues) => {
  api.buildPrintArea('official');
  if (els.printArea.innerHTML.includes('წინასაოპერაციოდ დასაზუსტებელი')) {
    issues.push('Official Form print MUST NOT contain Group 2 verify');
  }
  api.buildPrintArea('full');
  const fullHtml = els.printArea.innerHTML;
  if (!fullHtml.includes('წინასაოპერაციოდ დასაზუსტებელი') || !fullHtml.includes('A13')) {
    issues.push('Full Annex print missing Group 2 verify block / A13 unknown alert');
  }
});

addCase(114, 'F6: Implausible demographics rejected across completion/Caprini/UI + unbound v3 sig rejected', () => {
  const s = baseHealthy(450, 'male', 500, 1.70, 'P114');
  return s;
}, (s, t, r, sum, issues) => {
  const miss = api.getMissingItems().map(m => m.id);
  if (!miss.includes('p_age') || !miss.includes('p_weight') || !miss.includes('p_height')) {
    issues.push(`Implausible demographics missing from getMissingItems: ${miss.join(',')}`);
  }
  if (api.computeCompletion().pct === 100) issues.push('Implausible demographics must NOT yield 100% completion');
  if (r.vte.provisionalCount !== 0) issues.push(`Age 450 must NOT score Caprini +3, got ${r.vte.provisionalCount}`);
  const s0 = api.renderStep0();
  const weightOk = w => api.validateDemographics({ weight: w }).weightValid;
  const heightOk = h => api.validateDemographics({ height: h }).heightValid;
  const ageOk = a => api.validateDemographics({ age: a }).ageValid;
  if (weightOk('19.9') || !weightOk('20') || !weightOk('300') || weightOk('300.1') || heightOk('99') || !heightOk('100') || !heightOk('230') || heightOk('231') ||
      ageOk('0') || !ageOk('1') || !ageOk('120') || ageOk('121') || !['p_age', 'p_weight', 'p_height'].every(id => s0.includes(`id="${id}" type="text"`))) {
    issues.push('Step 0 age / weight / height limits are wrong');
  }
  if (!s0.includes('1–120') || !s0.includes('20–300') || !s0.includes('100–230')) {
    issues.push('Step 0 missing inline validation hints for implausible age/weight/height');
  }
  const unbound = baseHealthy(40, 'female', 62, 165, 'P114_sig');
  unbound.signature.signedPayloadHash = '';
  const m1 = api.migrateV2toV3(unbound);
  if (m1.signature.valid !== false || m1.signature.dataUrl !== '') {
    issues.push('v3 import with valid=true and empty signedPayloadHash must be invalidated & cleared');
  }
  const noImg = baseHealthy(40, 'female', 62, 165, 'P114_noimg');
  noImg.signature.dataUrl = '';
  const m2 = api.migrateV2toV3(noImg);
  if (m2.signature.valid !== false) {
    issues.push('v3 import with valid=true and empty signature PNG must be invalidated');
  }
});

addCase(115, 'F7: validateImportedPayload rejects invalid JSON + requestLoadDemo confirms before overwrite', () => {
  return baseHealthy(40, 'female', 62, 165, 'P115');
}, (s, t, r, sum, issues) => {
  if (typeof api.validateImportedPayload !== 'function' || typeof api.hasSessionData !== 'function' || typeof api.requestLoadDemo !== 'function') {
    issues.push('validateImportedPayload / hasSessionData / requestLoadDemo not exposed');
    return;
  }
  [{}, null, [], { foo: 1 }, { patient: {} }, { schemaVersion: 3 }].forEach(bad => {
    if (api.validateImportedPayload(bad).ok) issues.push(`Invalid payload accepted: ${JSON.stringify(bad)}`);
  });
  if (!api.validateImportedPayload({ patient: {}, answers: {} }).ok) issues.push('Valid v2 payload rejected');
  if (!api.validateImportedPayload({ schemaVersion: 3, patient: {}, officialAnswers: {} }).ok) issues.push('Valid v3 payload rejected');
  if (api.hasSessionData(api.defaultState()) !== false) issues.push('Empty defaultState should report hasSessionData=false');
  if (api.hasSessionData(s) !== true) issues.push('Populated patient should report hasSessionData=true');
  api.requestLoadDemo();
  if (api.getState().isDemo === true) issues.push('requestLoadDemo() overwrote populated session without confirmation');
});

// ==================== v0.37 FEEDBACK BUTTON & HOSTED REVIEW TESTS (116) ====================
addCase(116, 'v0.37 buildFeedbackUrl() pre-fills version & screen context + UI hooks present', () => {
  const s = baseHealthy(40, 'female', 62, 165, 'P116');
  s.mode = 'patient'; s.step = 3;
  return s;
}, (s, t, r, sum, issues) => {
  if (typeof api.buildFeedbackUrl !== 'function') { issues.push('buildFeedbackUrl not exposed'); return; }
  const pUrl = api.buildFeedbackUrl();
  if (!pUrl.startsWith('https://docs.google.com/forms/d/e/') || !pUrl.includes('entry.2019511861=')) {
    issues.push(`Invalid feedback form URL: ${pUrl}`);
  }
  const pDec = decodeURIComponent(pUrl);
  if (!pDec.includes('v0.94') || !pDec.includes('ნაბიჯი 4/8')) issues.push(`Patient feedback context wrong: ${pDec}`);
  s.mode = 'clinician';
  api.setState(s);
  const cDec = decodeURIComponent(api.buildFeedbackUrl());
  if (!cDec.includes('v0.94') || !cDec.includes('ანესთეზიოლოგის პანელი')) issues.push(`Clinician feedback context wrong: ${cDec}`);
  if (!html.includes('id="btnFeedback"') || !html.includes('id="reviewBanner"') || !html.includes('id="reviewBannerFeedback"')) {
    issues.push('Missing #btnFeedback or #reviewBanner in standalone HTML');
  }
  if (/<script[^>]+src=["']https?:/i.test(html) || /<link[^>]+href=["']https?:/i.test(html)) {
    issues.push('External CDN regression in v0.40');
  }
});

// ==================== v0.38 AUTO-SCORING WITH 1-CLICK OVERRIDE TESTS (117) ====================
addCase(117, 'v0.38 auto-computes ASA (I/II/III), Apfel, STOP-Bang & OBESE (>=2) without waiting for clicks', () => {
  return baseHealthy(30, 'female', 58, 165, 'P117_healthy');
}, (s, t, r, sum, issues) => {
  if (r.asa.status !== 'auto' || r.asa.score !== 'I' || !r.asa.label.includes('ავტო')) {
    issues.push(`Healthy 30F expected ASA I (ავტო), got ${r.asa.status}/${r.asa.score}/${r.asa.label}`);
  }
  if (r.apfel.status !== 'auto' || r.apfel.score !== 2) {
    issues.push(`Healthy 30F expected auto Apfel=2, got ${r.apfel.status}/${r.apfel.score}`);
  }
  const s2 = baseHealthy(67, 'male', 98, 174, 'P117_demo');
  s2.officialAnswers.q4 = 'yes'; s2.officialAnswers.q26 = 'yes';
  s2.modernAnswers.m5_osa = 'yes'; s2.modernChips.m5_osa = ['snore', 'tired'];
  api.setState(s2);
  const a2 = api.calcASA(), sb2 = api.calcStopBang(), ob2 = api.calcOBESE();
  if (a2.status !== 'auto' || a2.score !== 'II') issues.push(`Demo-like 67M expected ASA II (ავტო), got ${a2.status}/${a2.score}`);
  if (sb2.status !== 'auto' || sb2.score !== 5 || !sb2.label.includes('5 / 7')) issues.push(`Demo-like 67M expected STOP-Bang 5/7 (ავტო), got ${sb2.status}/${sb2.score}`);
  if (ob2.status !== 'auto' || ob2.score !== 3 || !ob2.label.includes('3+ / 5')) issues.push(`Demo-like 67M expected OBESE 3+/5 (ავტო), got ${ob2.status}/${ob2.score}`);
  const dash = api.renderClinicianDashboard();
  if (!dash.includes('ASA II (ავტო)') || !dash.includes('5 / 7 (ავტო)')) issues.push('Dashboard missing auto ASA / STOP-Bang badges');
  // 1-click clinician override promotes auto -> complete
  s2.clinician.asaConfirmed = 'III';
  api.setState(s2);
  if (api.calcASA().status !== 'complete' || api.calcASA().score !== 'III') issues.push('Clinician ASA override failed');
  // Severe patient auto-ASA III
  const s3 = baseHealthy(54, 'male', 76, 174, 'P117_severe');
  s3.modernAnswers.m_hemodialysis = 'yes';
  api.setState(s3);
  if (api.calcASA().status !== 'auto' || api.calcASA().score !== 'III') issues.push('Dialysis expected auto ASA III');
});

// ==================== v0.39 DRX BRAND IDENTITY & ATTRIBUTION TESTS (118) ====================
addCase(118, 'v0.39 DrX brand SVG logo, offline favicon, calm navy patient buttons & footer attribution', () => {
  return baseHealthy(42, 'female', 64, 165, 'P118_brand');
}, (s, t, r, sum, issues) => {
  const favMatch = html.match(/<link[^>]+rel="icon"[^>]+href="(data:image\/svg\+xml,[^"]+)"/i);
  if (!favMatch) issues.push('Missing offline data:image/svg+xml favicon');
  else {
    const favDec = decodeURIComponent(favMatch[1]);
    if (!favDec.includes('#C8102E') || !favDec.includes('#111111')) issues.push('Favicon missing DrX #111111 / #C8102E colors');
  }
  const badgeMatch = html.match(/id="modeBadge"[\s\S]*?<\/span>/);
  if (!badgeMatch || !badgeMatch[0].includes('id="drxMark"') || !badgeMatch[0].includes('M30 30 L60 60 L90 30') || !badgeMatch[0].includes('#C8102E')) {
    issues.push('Header #modeBadge needs the exact DrX sign');
  }
  if (/<rect|#111111/.test(badgeMatch ? badgeMatch[0] : '') || /\.drx-tile\s*\{[^}]*background/.test(html)) issues.push('The DrX sign has a background again');
  if (/modeBadge\.textContent\s*=/.test(html)) {
    issues.push('render() must NOT overwrite modeBadge.textContent and wipe DrX SVG');
  }
  const dash = api.renderClinicianDashboard();
  if (!dash.includes('M98 30 L128 60 L158 30') || !dash.includes('#C8102E') || !dash.includes('#FFFFFF')) {
    issues.push('Clinician toolbar missing inverted DrX lockup SVG');
  }
  const attrMatch = html.match(/id="brandAttribution"[\s\S]{0,900}<\/div>/);
  if (!attrMatch || !attrMatch[0].includes('Created By Dr.Vasil Khachiashvili ·') || !attrMatch[0].includes('v0.94')) {
    issues.push('Missing exact #brandAttribution text "Created By Dr.Vasil Khachiashvili · v0.94"');
  }
  const ynMatch = html.match(/\.yn-btn\[data-active="yes"\]\s*\{([^}]+)\}/);
  if (!ynMatch || !ynMatch[1].includes('var(--navy)') || /#dc2626|#C8102E/i.test(ynMatch[1])) {
    issues.push('Patient .yn-btn[data-active="yes"] must use calm navy (not red)');
  }
  api.buildPrintArea('official');
  if (els.printArea.innerHTML.includes('Created By Dr.Vasil Khachiashvili')) {
    issues.push('Official Form IV-300-7/a print MUST NOT contain DrX attribution line');
  }
  api.buildPrintArea('full');
  if (!els.printArea.innerHTML.includes('Created By Dr.Vasil Khachiashvili · v0.94')) {
    issues.push('Full Annex print missing subtle DrX attribution line');
  }
});

// ==================== v0.40 VISIT SCHEDULING, TRIAGE & CALENDAR QUEUE (119–121) ====================
addCase(119, 'v0.40 visit date/time fields, 15-min slots, ?visit= parser, hash binding & clean Official print', () => {
  const s = baseHealthy(38, 'female', 62, 165, 'P119_visit');
  s.patient.visitDate = '2026-12-22';
  s.patient.visitTime = '10:30';
  return s;
}, (s, t, r, sum, issues) => {
  if (!Array.isArray(api.VISIT_TIME_SLOTS) || api.VISIT_TIME_SLOTS.length !== 37 || api.VISIT_TIME_SLOTS[0] !== '09:00' || api.VISIT_TIME_SLOTS[36] !== '18:00') {
    issues.push(`Expected 37 15-min slots 09:00–18:00, got ${api.VISIT_TIME_SLOTS && api.VISIT_TIME_SLOTS.length}`);
  }
  const p1 = api.parseVisitParam('2026-12-22T10:30');
  const p2 = api.parseVisitParam('2026-12-22');
  const p3 = api.parseVisitParam('bad-value');
  if (p1.visitDate !== '2026-12-22' || p1.visitTime !== '10:30') issues.push(`parseVisitParam failed for ISO datetime: ${JSON.stringify(p1)}`);
  if (p2.visitDate !== '2026-12-22' || p2.visitTime !== '') issues.push(`parseVisitParam failed for date-only: ${JSON.stringify(p2)}`);
  if (p3.visitDate !== '' || p3.visitTime !== '') issues.push(`parseVisitParam accepted invalid string: ${JSON.stringify(p3)}`);
  const h1 = api.computePayloadHash(s);
  s.patient.visitTime = '11:00';
  const h2 = api.computePayloadHash(s);
  if (h1 === h2) issues.push('computePayloadHash() must bind patient.visitTime');
  const s0 = api.renderStep0();
  if (!s0.includes('id="p_visitDate"') || !s0.includes('id="p_visitTime"') || !s0.includes('კონსულტაციის (ვიზიტის) დრო')) {
    issues.push('Step 0 missing visit date/time controls');
  }
  const rep = api.buildPlainTextReport();
  if (!rep.includes('ვიზიტის დრო: 22.12.2026 • 11:00')) issues.push(`EMR report missing visit time: ${rep.slice(0, 300)}`);
  api.buildPrintArea('official');
  if (els.printArea.innerHTML.includes('ვიზიტი: 22.12.2026')) issues.push('Official Form IV-300-7/a print MUST NOT include Annex visit stamp');
  api.buildPrintArea('full');
  if (!els.printArea.innerHTML.includes('ვიზიტი: 22.12.2026 • 11:00')) issues.push('Full Annex print missing visit time');
});

addCase(120, 'v0.40 computeTriageSummary() stratifies low/moderate/high with DrX colors & short reason chips', () => {
  return baseHealthy(30, 'female', 58, 165, 'P120_low');
}, (s, t, r, sum, issues) => {
  const low = api.computeTriageSummary(s);
  if (low.level !== 'low' || !low.rowClass.includes('bg-white') || !low.rowClass.includes('border-emerald-500')) {
    issues.push(`Healthy 30F expected low/white/emerald, got ${low.level} / ${low.rowClass}`);
  }
  const unsigned = baseHealthy(30, 'female', 58, 165, 'P120_unsigned');
  unsigned.signature.valid = false;
  unsigned.signature.signedPayloadHash = '';
  unsigned.signature.dataUrl = '';
  const modUnsigned = api.computeTriageSummary(unsigned);
  if (modUnsigned.level !== 'moderate' || !modUnsigned.rowClass.includes('bg-amber-50') || !modUnsigned.reasons.includes('ხელმოწერა აკლია')) {
    issues.push(`Unsigned healthy patient must be moderate/amber (not high), got ${modUnsigned.level} / ${modUnsigned.reasons.join(',')}`);
  }
  const high = baseHealthy(67, 'male', 98, 174, 'P120_high');
  high.officialAnswers.q31 = 'yes'; high.texts.q31 = 'პენიცილინი';
  high.officialAnswers.q34 = 'yes'; high.texts.q34 = 'ელიქვისი 5მგ';
  high.modernAnswers.m9_anticoag = 'yes'; high.modernChips.m9_anticoag = ['apixaban'];
  high.modernAnswers.m5_osa = 'yes'; high.modernChips.m5_osa = ['snore', 'tired'];
  const hi = api.computeTriageSummary(high);
  if (hi.level !== 'high' || !hi.rowClass.includes('bg-[#FDF2F4]') || !hi.rowClass.includes('border-[#C8102E]')) {
    issues.push(`High-risk patient expected high/#FDF2F4/#C8102E, got ${hi.level} / ${hi.rowClass}`);
  }
  if (!hi.reasons.some(x => x.includes('ანტიკოაგულანტი')) || !hi.reasons.some(x => x.includes('ალერგია'))) {
    issues.push(`High-risk short triage chips missing expected tags: ${hi.reasons.join(' | ')}`);
  }
});

addCase(121, 'v0.40 buildDemoQueue() 9 patients, calendar queue UI, საყურადღებო column & upsert sync', () => {
  return baseHealthy(45, 'female', 68, 166, 'P121_sync');
}, (s, t, r, sum, issues) => {
  const demo = api.buildDemoQueue();
  if (!Array.isArray(demo) || demo.length !== 9) issues.push(`Expected 9 demo queue patients, got ${demo && demo.length}`);
  const dates = new Set(demo.map(x => x.data.patient.visitDate));
  if (dates.size < 3) issues.push(`Demo queue should span 3 days, got ${dates.size}`);
  api.setQueueRecords(demo);
  const qHtml = api.renderClinicianQueue();
  ['id="clinCalendarCard"', 'id="clinQueueList"', 'საყურადღებო', 'bg-[#FDF2F4]', 'bg-amber-50', 'border-emerald-500', 'გიორგი მაისურაძე', 'ნინო ბერიძე'].forEach(tok => {
    if (!qHtml.includes(tok)) issues.push(`Clinician queue missing ${tok}`);
  });
  s.patient.visitDate = demo[0].data.patient.visitDate;
  s.patient.visitTime = '15:45';
  api.setState(s);
  const addedId = api.upsertCurrentPatientIntoQueue();
  if (!addedId) issues.push('upsertCurrentPatientIntoQueue() failed to return ID');
  const qHtml2 = api.renderClinicianQueue();
  if (!qHtml2.includes('P121_sync') || !qHtml2.includes('15:45')) {
    issues.push('Newly upserted patient missing from clinician queue render');
  }
});

// ==================== v0.41 ANSWER -> CALCULATOR FIXES (122–127) ====================
addCase(122, 'v0.41 last dose never carries over to a different drug', () => baseHealthy(60, 'male', 80, 178, 'P122'), (s, t, r, sum, issues) => {
  s.modernAnswers.m9_anticoag = 'yes';
  s.modernChips.m9_anticoag = ['aspirin'];
  s.modernLastDose.m9_anticoag = 'yesterday';
  s.modernChipLastDose = { 'm9_anticoag:aspirin': 'yesterday' };
  api.setState(s);
  api.toggleChip('m9_anticoag', 'aspirin');
  api.toggleChip('m9_anticoag', 'warfarin');
  const line = api.buildClinicianSummary().immediate.find(x => x.includes('(A13'));
  if (!line || !line.includes('ბოლო მიღება უცნობია')) issues.push('Aspirin dose moved to warfarin: ' + line);
  s.modernAnswers.m10_diabetes_weight = 'yes';
  s.modernLastDose.m10_diabetes_weight = 'yesterday';
  api.toggleChip('m10_diabetes_weight', 'insulin');
  const ins = api.buildClinicianSummary().immediate.find(x => x.startsWith('ინსულინოთერაპია'));
  if (!ins || !ins.includes('ბოლო მიღება უცნობია')) issues.push('General A14 dose moved to insulin: ' + ins);
  // A record that only has the question-level dose keeps it on its own drug
  s.modernChips.m10_diabetes_weight = ['glp1']; s.modernChipLastDose = {}; s.modernLastDose.m10_diabetes_weight = 'yesterday';
  api.toggleChip('m10_diabetes_weight', 'insulin');
  if (s.modernChipLastDose['m10_diabetes_weight:glp1'] !== 'yesterday' || s.modernChipLastDose['m10_diabetes_weight:insulin']) issues.push('Legacy GLP-1 dose lost or copied');
});

addCase(123, 'v0.41 A14 yes without a drug class leaves RCRI insulin missing; Lantus from №34 counts', () => {
  const s = baseHealthy(50, 'male', 75, 178, 'P123');
  s.officialAnswers.q19 = 'yes'; s.modernAnswers.m10_diabetes_weight = 'yes';
  Object.assign(s.clinician, { confirmedIHD: false, confirmedHF: false, confirmedCVA: false, creatinineOver2: false, highRiskSurgery: false });
  return s;
}, (s, t, r, sum, issues) => {
  const missing = () => api.calcRCRI().missingFields.includes('ინსულინის სტატუსი');
  if (!missing() || !api.renderClinicianDashboard().includes('data-clin-bool="confirmedInsulin"')) issues.push('No chip: insulin not listed or no control');
  s.modernChips.m10_diabetes_weight = ['other_pills'];
  if (!missing()) issues.push('other_pills: insulin not listed as missing');
  s.modernChips.m10_diabetes_weight = ['glp1'];
  if (api.calcRCRI().status !== 'complete' || api.calcRCRI().score !== 0) issues.push('GLP-1 only must stay complete 0');
  s.officialAnswers.q34 = 'yes'; s.texts.q34 = 'ლანტუსი'; s.modernChips.m10_diabetes_weight = ['med:ლანტუსი'];
  if (api.calcRCRI().score !== 1 || api.calcASA().score !== 'III') issues.push('Ticked Lantus not counted as insulin');
});

addCase(124, 'v0.41 A15 yes without a detail leaves Apfel PONV missing', () => {
  const s = baseHealthy(40, 'female', 60, 165, 'P124');
  s.modernAnswers.m11_prev_anesth = 'yes'; s.clinician.postopOpioids = false;
  return s;
}, (s, t, r, sum, issues) => {
  if (r.apfel.status !== 'incomplete' || !api.renderClinicianDashboard().includes('data-clin-bool="confirmedPonvMotion"')) issues.push('Empty A15 yes scored as no');
  s.modernChips.m11_prev_anesth = ['difficult_intubation'];
  if (api.calcApfel().score !== 2) issues.push('Difficult intubation only must stay 2/4');
});

addCase(125, 'v0.41 drugs removed from №34 disappear from A13/A14', () => {
  const s = baseHealthy(50, 'male', 75, 178, 'P125');
  s.officialAnswers.q34 = 'yes'; s.texts.q34 = 'ლანტუსი, მეტფორმინი';
  s.modernAnswers.m10_diabetes_weight = 'yes'; s.modernChips.m10_diabetes_weight = ['steroids', 'med:ლანტუსი', 'med:მეტფორმინი'];
  return s;
}, (s, t, r, sum, issues) => {
  s.texts.q34 = 'მეტფორმინი'; api.pruneQ34MedChips();
  if (s.modernChips.m10_diabetes_weight.join() !== 'steroids,med:მეტფორმინი') issues.push('Edited №34 left a stale drug');
  s.officialAnswers.q34 = 'no'; api.clearDependentData('official', 'q34', 'no');
  if (s.modernChips.m10_diabetes_weight.join() !== 'steroids') issues.push('№34 = no left a stale drug');
});

addCase(126, 'v0.41 BMI thresholds use the unrounded value', () => baseHealthy(55, 'male', 111, 178, 'P126'), (s, t, r, sum, issues) => {
  if (r.anthro.bmi !== 35 || !r.stopBang.usedFactors.some(x => x.startsWith('B:'))) issues.push('BMI 35.03 not > 35');
  const at = (w, h) => { s.patient.weight = String(w); s.patient.height = String(h); };
  at(82, 181); s.patient.age = '30'; s.clinician.vteSurgeryBand = 'major45';
  if (!api.calcVTEScreen().usedFactors.some(x => x.startsWith('BMI'))) issues.push('Caprini BMI 25.03 not > 25');
  at(34, 146); if (api.calcASA().score !== 'III') issues.push('BMI 15.95 must be ASA III');
  at(72, 155); if (api.calcASA().score !== 'I') issues.push('BMI 29.97 must be ASA I');
  at(86.7, 170); if (api.calcASA().score !== 'II') issues.push('BMI exactly 30 must be ASA II');
});

addCase(127, 'v0.49 clinician data keeps STOP-Bang / OBESE open; ✕ only folds the card (v0.75)', () => {
  const s = baseHealthy(55, 'male', 75, 178, 'P127');
  Object.assign(s.clinician, { confirmedSnore: true, confirmedTired: true, confirmedApnea: true, neckOver40: true, beard: true, edentulous: true });
  return s;
}, (s, t, r, sum, issues) => {
  if (!t.stopBang.active || !t.obese.active) issues.push('Entered clinician data hidden');
  if (!api.computeTriageSummary(s).reasons.some(x => x.includes('STOP-Bang 6/8'))) issues.push('Shown STOP-Bang missing from calendar');
  s.clinician.manualScales = { stopBang: false, obese: false };
  const trig = api.getScaleTriggers();
  if (trig.stopBang.open || trig.obese.open) issues.push('✕ must close the card');
  const closed = api.computeTriageSummary(s);
  if (!closed.reasons.some(x => x.includes('STOP-Bang 6/8'))) issues.push('✕ took the score out of the calendar: ' + closed.reasons.join());
  s.modernAnswers.m5_osa = 'yes';
  const open = api.computeTriageSummary(s);
  if (open.level !== 'high' || !open.reasons.some(x => x.includes('STOP-Bang 6/8'))) issues.push('Open STOP-Bang missing from calendar');
});

// ==================== v0.42 CALENDAR QUEUE FIXES (128–130) ====================
addCase(128, 'v0.42 F11: same name on the same day stays two patients when personal IDs differ', () => baseHealthy(40, 'male', 80, 178, 'P128'), (s, t, r, sum, issues) => {
  const finish = (pid, card) => {
    api.resetSession();
    const p = baseHealthy(40, 'male', 80, 178, 'გიორგი ბერიძე');
    p.patient.personalId = pid; p.patient.visitDate = '2026-12-21'; p.patient.cardNumber = card;
    api.setState(p);
    return api.upsertCurrentPatientIntoQueue();
  };
  const cards = () => api.getQueueRecords().map(x => x.data.patient.cardNumber).sort().join();
  api.setQueueRecords([]);
  const first = finish('111', 'A'); finish('222', 'B');
  if (cards() !== 'A,B') issues.push('Different IDs merged: ' + cards());
  const reopened = JSON.parse(JSON.stringify(api.getQueueRecords().find(x => x.id === first).data));
  Object.assign(reopened.patient, { personalId: ' 111 ', cardNumber: 'A2' });
  api.setState(reopened); api.upsertCurrentPatientIntoQueue();
  if (cards() !== 'A2,B') issues.push('Reopened visit must update its own record: ' + cards());
  api.setQueueRecords([]);
  finish('', 'C'); finish('333', 'C2');
  if (cards() !== 'C,C2') issues.push('A new visit must not match on name + date: ' + cards());
  // No visit date given: the calendar shows today, the signed data stays as signed
  api.setQueueRecords([]); api.resetSession();
  const u = baseHealthy(40, 'male', 80, 178, 'უთარიღო პაციენტი');
  api.setState(u); api.upsertCurrentPatientIntoQueue();
  const d = api.getQueueRecords()[0].data;
  if (api.computePayloadHash(d) !== d.signature.signedPayloadHash || !api.migrateV2toV3(d).signature.valid) issues.push('Calendar changed signed data');
  if (!api.renderClinicianQueue().includes('უთარიღო პაციენტი')) issues.push('Undated patient missing from today');
});

addCase(129, 'v0.42 F12: loading a demo or JSON never replaces the open patient record', () => baseHealthy(40, 'male', 80, 178, 'P129'), (s, t, r, sum, issues) => {
  const names = () => api.getQueueRecords().map(x => x.data.patient.fullName);
  const openOriginal = () => {
    api.resetSession(); api.setQueueRecords([]);
    const p = baseHealthy(40, 'male', 80, 178, 'ORIGINAL');
    api.setState(p); api.upsertCurrentPatientIntoQueue();
    els.btnOpenClinicianFromDone.onclick();
    els.pinInput.value = '1234'; els.confirmPin.onclick();
  };
  openOriginal();
  api.applyImportedPayload(JSON.parse(JSON.stringify(baseHealthy(50, 'female', 60, 165, 'IMPORTED'))));
  els.btnOpenQueue.onclick();
  if (names().sort().join() !== 'IMPORTED,ORIGINAL') issues.push('Import: ' + names().join());
  openOriginal();
  api.requestLoadDemo(); els.confirmOverwrite.onclick();
  els.btnOpenQueue.onclick();
  if (names().length !== 2 || !names().includes('ORIGINAL') || !names().some(n => n.includes('სადემონსტრაციო'))) issues.push('Demo: ' + names().join());
  if (!api.getState().signature.valid || !api.migrateV2toV3(api.getState()).signature.valid) issues.push('Demo signature broken');
});

addCase(130, 'v0.42 F13: damaged JSON and damaged stored records never block the calendar', () => baseHealthy(40, 'male', 80, 178, 'P130'), (s, t, r, sum, issues) => {
  const base = () => JSON.parse(JSON.stringify(baseHealthy(40, 'male', 80, 178, 'DAMAGED')));
  const sections = ['snaqAnswers', 'modernAnswers', 'modernChips', 'modernLastDose', 'modernChipLastDose', 'texts', 'gyn', 'signature', 'clinician', 'legacyUnverified'];
  const files = [];
  sections.forEach(k => [null, 5, 'x', [null]].forEach(v => files.push([k, Object.assign(base(), { [k]: v })])));
  const num = base(); num.patient.visitDate = 20261221; num.patient.fullName = 5; num.patient.age = 40; files.push(['numeric patient', num]);
  const chip = base(); chip.modernAnswers.m9_anticoag = 'yes'; chip.modernChips = { m9_anticoag: 'aspirin', m5_osa: [null, 'snore'] }; files.push(['chips', chip]);
  const txt = base(); txt.officialAnswers.q34 = 'yes'; txt.texts = { q34: 7, q31: {} }; files.push(['texts', txt]);
  const key = 'todua_preop_queue_v1';
  files.forEach(([name, file]) => {
    try {
      // Already stored in a blocked tab
      storage[key] = JSON.stringify([{ id: 'bad', data: file }, { id: 'none', data: null }, null]);
      api.setQueueRecords(api.loadQueue());
      if (api.getQueueRecords().length !== 1) issues.push(name + ': stored record not recovered');
      api.renderClinicianQueue();
      // Fresh import
      api.applyImportedPayload(JSON.parse(JSON.stringify(file)));
      api.renderClinicianDashboard(); api.renderClinicianQueue(); api.renderStep0();
      [1, 2, 3, 4, 5].forEach(n => api.renderQuestionStep(n));
      api.renderDasiStep(); api.renderSignStep(); api.renderNpoStep(); api.buildPlainTextReport(); api.buildPrintArea('full');
    } catch (e) { issues.push(`${name}: ${e.message}`); }
  });
  // Valid records pass through the clean-up unchanged, signature included
  api.buildDemoQueue().map(x => x.data).concat([baseHealthy(33, 'female', 60, 165, 'OK')]).forEach(d => {
    const m = api.migrateV2toV3(JSON.parse(JSON.stringify(d)));
    let same = true;
    try { require('assert').deepStrictEqual(JSON.parse(JSON.stringify(m)), JSON.parse(JSON.stringify(d))); } catch (e) { same = false; }
    if (!same) issues.push('Valid record changed: ' + d.patient.fullName);
  });
  api.setQueueRecords([]); api.resetSession();
});

// ==================== v0.45 SHORTER FIRST PAGE (131–132) ====================
addCase(131, 'v0.45 card no., ward and department: staff fill them in, the signature stays valid, both prints show them', () => baseHealthy(40, 'male', 104, 178, 'P131'), (s, t, r, sum, issues) => {
  const fields = ['p_cardNumber', 'p_wardNumber', 'p_department'];
  const first = api.renderStep0(), panel = api.renderClinicianDashboard();
  if (fields.some(f => first.includes(f)) || first.includes('BMI')) issues.push('First page still asks for staff fields or shows BMI');
  if (fields.some(f => !panel.includes(`id="${f}"`))) issues.push('Clinician panel has no staff fields');
  Object.assign(s.patient, { cardNumber: 'ახალი-77', wardNumber: '512', department: 'ქირურგია-2' });
  api.invalidateSignatureIfEdited();
  if (!s.signature.valid || !api.migrateV2toV3(JSON.parse(JSON.stringify(s))).signature.valid) issues.push('Staff fields broke the signature');
  ['official', 'full'].forEach(mode => {
    api.buildPrintArea(mode);
    if (['ახალი-77', '512', 'ქირურგია-2'].some(x => !els.printArea.innerHTML.includes(x))) issues.push(mode + ' print misses a staff field');
  });
  s.patient.weight = '90'; api.invalidateSignatureIfEdited();
  if (s.signature.valid) issues.push('Patient data edit must still cancel the signature');
});

addCase(132, 'v0.45 visit time is hidden only when the link gives both date and time', () => api.defaultState(), (s, t, r, sum, issues) => {
  const shown = search => {
    s.patient.visitDate = ''; s.patient.visitTime = '';
    sandbox.window.location = { search };
    api.applyUrlParams();
    return api.renderStep0().includes('id="p_visitDate"');
  };
  if (shown('?visit=2026-12-24T10:30') || s.patient.visitDate !== '2026-12-24' || s.patient.visitTime !== '10:30') issues.push('Full link: still asked or not saved');
  if (shown('?visitDate=2026-12-24&visitTime=10:30') || s.patient.visitTime !== '10:30') issues.push('Two-parameter link: still asked or not saved');
  if (!shown('?visit=2026-12-24') || s.patient.visitDate !== '2026-12-24') issues.push('Date-only link must still ask');
  if (!shown('?visit=bad') || !shown('')) issues.push('No visit in the link must still ask');
  s.patient.visitDate = '2026-12-30'; s.patient.visitTime = '12:00';
  sandbox.window.location = { search: '?visit=2026-12-24T10:30' };
  if (!api.renderStep0().includes('id="p_visitDate"')) issues.push('A different saved visit must stay visible');
  delete sandbox.window.location;
});

// ==================== v0.46 CFS CHART & MINI-COG (133–136) ====================
const cogState = (age, clinician = {}, chips = []) => {
  const s = baseHealthy(age, 'female', 64, 165, 'P-COG' + age);
  if (chips.length) { s.modernAnswers.m4_neuro = 'yes'; s.modernChips.m4_neuro = chips; }
  Object.assign(s.clinician, clinician);
  api.setState(s);
  return s;
};

addCase(133, 'v0.46 CFS chart: nine pictures with texts, the chosen level is marked', () => { const s = baseHealthy(74, 'male', 76, 172, 'P133'); s.clinician.cfsConfirmed = 5; return s; }, (s, t, r, sum, issues) => {
  const panel = api.renderClinicianDashboard();
  const tiles = panel.match(/<button type="button" class="cfs-tile"[\s\S]*?<\/button>/g) || [];
  if (tiles.length !== 9 || tiles.some((x, i) => !x.includes(`data-val="${i + 1}"`) || !/<svg[^>]*><[\s\S]+<\/svg>/.test(x) || !/cfs-desc">[^<]{15,}</.test(x))) issues.push('CFS tiles incomplete: ' + tiles.length);
  if (tiles.filter(x => x.includes('aria-pressed="true"')).length !== 1 || !tiles[4].includes('aria-pressed="true"')) issues.push('Chosen level is not marked');
  // Records saved before v0.46 hold the level as text
  s.clinician.cfsConfirmed = '7'; api.setState(s);
  if (api.calcCFS().score !== 7 || !/data-val="7"[^>]*aria-pressed="true"/.test(api.renderClinicianDashboard())) issues.push('Old text value is not shown');
});

addCase(134, 'v0.46 Mini-Cog is recommended at 70+, or under 70 with CFS >= 5 or stroke/TIA', () => baseHealthy(70, 'female', 64, 165, 'P134'), (s, t, r, sum, issues) => {
  const active = (...args) => { cogState(...args); return api.getScaleTriggers().miniCog.active; };
  const expected = [
    [true, 70], [true, 85], [false, 69], [false, 40], [false, 69, { cfsConfirmed: 4 }], [true, 69, { cfsConfirmed: 5 }],
    [true, 50, {}, ['stroke_tia']], [false, 50, { confirmedCVA: false }, ['stroke_tia']], [true, 50, { confirmedCVA: true }],
    [false, 50, {}, ['epilepsy']], [true, 40, { manualScales: { miniCog: true } }]
  ];
  expected.forEach(([want, ...args]) => { if (active(...args) !== want) issues.push(`${JSON.stringify(args)} should be ${want}`); });
  cogState(40);
  if (api.calcMiniCog().status !== 'not_indicated' || api.renderClinicianDashboard().includes('class="mc-step"')) issues.push('Healthy 40F must not see Mini-Cog');
});

addCase(135, 'v0.46 Mini-Cog score: words 0-3 + clock 0/2, cut-off 2/3, zero is an answer', () => baseHealthy(72, 'male', 76, 172, 'P135'), (s, t, r, sum, issues) => {
  const run = (miniCogWords, miniCogClock) => { cogState(72, { miniCogWords, miniCogClock }); return api.calcMiniCog(); };
  for (const words of [0, 1, 2, 3]) for (const clock of [0, 2]) {
    const m = run(words, clock), total = words + clock;
    if (m.status !== 'complete' || m.score !== total || m.level !== (total <= 2 ? 'high' : 'low')) issues.push(`${words}+${clock} → ${JSON.stringify(m)}`);
  }
  for (const [w, c, missing] of [[null, null, 2], [0, null, 1], [null, 0, 1], [7, 2, 1], [3, 1, 1]]) {
    const m = run(w, c);
    if (m.status !== 'incomplete' || m.score !== null || m.missingFields.length !== missing) issues.push(`${w}/${c} must stay incomplete`);
  }
});

addCase(136, 'v0.46 Mini-Cog is in the report and full print, not in the official form; other scores and signature do not change', () => { const s = baseHealthy(76, 'female', 64, 165, 'P136'); s.clinician.cfsConfirmed = 6; return s; }, (s, t, r, sum, issues) => {
  const others = () => JSON.stringify([api.calcASA(), api.calcRCRI(), api.calcApfel(), api.calcARISCAT(), api.calcVTEScreen(), api.calcStopBang(), api.calcOBESE(), api.calcCFS(), api.calcSNAQ(), api.buildClinicianSummary()]);
  const before = others();
  Object.assign(s.clinician, { miniCogWords: 1, miniCogClock: 0 });
  api.setState(s);
  if (others() !== before) issues.push('Mini-Cog changed another score');
  api.invalidateSignatureIfEdited();
  if (!s.signature.valid) issues.push('Mini-Cog broke the signature');
  if (!api.buildPlainTextReport().includes('Mini-Cog 1 / 5')) issues.push('Report has no Mini-Cog');
  api.buildPrintArea('full');
  if (!els.printArea.innerHTML.includes('Mini-Cog 1 / 5')) issues.push('Full print has no Mini-Cog');
  api.buildPrintArea('official');
  if (els.printArea.innerHTML.includes('Mini-Cog')) issues.push('Official form must not show Mini-Cog');
  const back = api.migrateV2toV3(JSON.parse(JSON.stringify(s)));
  if (back.clinician.miniCogWords !== 1 || back.clinician.miniCogClock !== 0) issues.push('Import lost the Mini-Cog answers');
});

// ==================== v0.47 DASI FOR SELECTED PATIENTS (137–142) ====================
const dasiState = (age, answers = {}, extra = () => {}) => {
  const s = baseHealthy(age, 'female', 64, 165, 'P-DUKE' + age);
  s.modernAnswers.m1_mets = 'no';
  extra(s);
  s.dasiAnswers = answers;
  s.signature.signedPayloadHash = api.computePayloadHash(s);
  api.setState(s);
  return s;
};
const dasiAll = (yes) => Object.fromEntries(api.DASI_ITEMS.map((i, n) => [i.id, yes(n) ? 'yes' : 'no']));
const offered = () => api.visibleSteps().some(st => st.id === 6);

addCase(137, 'v0.47 DASI is offered only with a cardiac risk marker and A1 = no / could not try', () => baseHealthy(70, 'female', 64, 165, 'P137'), (s, t, r, sum, issues) => {
  const a1 = v => x => { x.modernAnswers.m1_mets = v; };
  const official = (...ids) => x => ids.forEach(id => { x.officialAnswers[id] = 'yes'; });
  const expected = [
    [true, 70, a1('no')], [true, 65, a1('unknown')], [false, 70, a1('yes')], [false, 64, a1('no')], [false, 40, a1('no')],
    ...['q1', 'q2', 'q3', 'q4', 'q5', 'q19', 'q26', 'q39'].map(q => [true, 40, official(q)]),
    [false, 40, official('q13', 'q25', 'q31')],
    [false, 40, x => { official('q4')(x); a1('yes')(x); }],
    [true, 40, x => { x.modernAnswers.m2_cied = 'yes'; }],
    [true, 40, x => { x.modernAnswers.m4_neuro = 'yes'; x.modernChips.m4_neuro = ['stroke_tia']; }],
    [false, 40, x => { x.modernAnswers.m4_neuro = 'yes'; x.modernChips.m4_neuro = ['epilepsy']; }],
    [true, 40, x => { x.modernAnswers.m10_diabetes_weight = 'yes'; x.modernChips.m10_diabetes_weight = ['insulin']; }]
  ];
  expected.forEach(([want, age, extra], n) => {
    dasiState(age, {}, extra);
    if (offered() !== want || api.getScaleTriggers().dasi.active !== want) issues.push(`row ${n} (${age}) should be ${want}`);
  });
  // The clinician can open it for anyone; the patient's page stays as it was
  dasiState(40, {}, x => { a1('yes')(x); x.clinician.manualScales.dasi = true; });
  if (!api.renderClinicianDashboard().includes('data-clin-dasi="dasi12"') || offered()) issues.push('Manual opening failed');
  dasiState(40, {}, a1('yes'));
  if (api.calcDASI().status !== 'not_indicated' || api.renderClinicianDashboard().includes('data-clin-dasi')) issues.push('Healthy 40F must not see DASI');
});

addCase(138, 'v0.47 DASI score: every one of the 4096 answer sets, cut-off 34 inclusive', () => baseHealthy(70, 'female', 64, 165, 'P138'), (s, t, r, sum, issues) => {
  const cents = [275, 175, 275, 550, 800, 270, 350, 800, 450, 525, 600, 750]; // the clinic's form
  let atCutoff = 0;
  const x = dasiState(70);
  for (let mask = 0; mask < 4096; mask++) {
    x.dasiAnswers = dasiAll(n => mask & (1 << n));
    const total = cents.reduce((a, c, n) => a + (mask & (1 << n) ? c : 0), 0);
    const d = api.calcDASI();
    if (total === 3400) atCutoff++;
    if (d.status !== 'complete' || Math.round(d.score * 100) !== total || d.level !== (total <= 3400 ? 'moderate' : 'low') || Boolean(d.rec) !== (total <= 3400)) { issues.push(`${mask}: ${JSON.stringify(d)}`); break; }
    if (total === 5820 && d.score !== 58.2) issues.push('Maximum must be 58.2');
    if (total > 3400 && /დაბალი/.test(d.label)) issues.push('Must not be called low risk');
  }
  if (!atCutoff) issues.push('No answer set gives exactly 34');
});

addCase(139, 'v0.47 DASI partial or skipped: no score, nothing missing, signing is not blocked', () => baseHealthy(70, 'female', 64, 165, 'P139'), (s, t, r, sum, issues) => {
  const x = dasiState(70);
  const pct = api.computeCompletion().pct;
  if (api.getMissingItems().length || pct !== 100) issues.push('An unanswered DASI must not count as missing');
  const card = api.renderDasiStep();
  if ((card.match(/data-yn-type="dasi"/g) || []).length !== 24 || /2\.75|58\.2/.test(card)) issues.push('12 yes/no questions without points expected');
  if (!card.includes('შევსება სასურველია.') || card.includes('სავალდებულო')) issues.push('Wording of the recommendation changed');
  if (api.visibleSteps().map(st => st.id).join() !== '0,1,2,3,4,5,6,7,8') issues.push('The questions must come right before the signature');
  x.dasiStatus = 'skipped';
  api.invalidateSignatureIfEdited();
  if (!x.signature.valid) issues.push('Skipping must not touch the signature');
  let d = api.calcDASI();
  if (d.status !== 'incomplete' || d.score !== null || d.label !== 'პაციენტმა გამოტოვა') issues.push('Skipped: ' + JSON.stringify(d));
  x.dasiAnswers = { dasi1: 'yes', dasi2: 'yes', dasi3: 'no', dasi4: 'no', dasi5: 'no' };
  d = api.calcDASI();
  if (d.status !== 'incomplete' || d.score !== null || !d.label.includes('5/12')) issues.push('Partial: ' + JSON.stringify(d));
  // A1 changed afterwards: the answers stay and the card stays reachable
  x.modernAnswers.m1_mets = 'yes';
  if (!offered() || !api.getScaleTriggers().dasi.active) issues.push('Given answers must not disappear');
});

addCase(140, 'v0.47 DASI: a patient answer is signed, a clinician answer is kept apart', () => baseHealthy(70, 'female', 64, 165, 'P140'), (s, t, r, sum, issues) => {
  let x = dasiState(70, dasiAll(n => n < 4)); // 12.75
  x.clinicianDasi.dasi12 = 'yes';
  api.invalidateSignatureIfEdited();
  if (!x.signature.valid) issues.push('A clinician answer must not break the signature');
  if (api.calcDASI().score !== 20.25 || x.dasiAnswers.dasi12 !== 'no') issues.push('Clinician answer not used: ' + api.calcDASI().score);
  if (!api.renderClinicianDashboard().includes('(პაციენტი: არა)')) issues.push('The patient answer must stay visible');
  api.buildPrintArea('full');
  if (!els.printArea.innerHTML.includes('(ექიმი; პაციენტი: არა)')) issues.push('Print must show both answers');
  x.dasiAnswers.dasi5 = 'yes';
  api.invalidateSignatureIfEdited();
  if (x.signature.valid) issues.push('A changed patient answer must cancel the signature');
  // Skipped by the patient, filled in by the clinician
  x = dasiState(70);
  x.dasiStatus = 'skipped';
  x.clinicianDasi = dasiAll(() => true);
  if (api.calcDASI().score !== 58.2 || Object.keys(x.dasiAnswers).length) issues.push('Clinician-only DASI failed');
});

addCase(141, 'v0.47 A record signed in v0.46 is read; damaged DASI data is repaired', () => baseHealthy(70, 'female', 64, 165, 'P141'), (s, t, r, sum, issues) => {
  s.patient.date = '2026-12-22T10:00';
  s.modernAnswers.m1_mets = 'no';
  const old = JSON.parse(JSON.stringify(s));
  ['dasiAnswers', 'dasiStatus', 'clinicianDasi'].forEach(k => delete old[k]);
  delete old.modernAnswers.m14_anemia; // A17 came in v0.62
  api.MODERN_ITEMS.filter(i => /^m_(neck|lung|resp|liver|hemo|cancer)/.test(i.id)).forEach(i => delete old.modernAnswers[i.id]);
  Object.assign(old.modernAnswers, { m6_pulm_airway: 'no', m7_organ_onco: 'no' }); // divided in v0.71
  old.signature.signedPayloadHash = 'AB123ABAB37397F7'; // made by the released v0.46 code
  old.signature.dataUrl = 'data:image/png;base64,AAAA';
  const back = api.migrateV2toV3(old);
  // The code of the signature still matches; it is cancelled only because the questions were divided
  if (back.signature.valid || !back.signature.invalidatedReason.startsWith('A6 და A7')) issues.push('v0.46 signature: ' + back.signature.invalidatedReason);
  api.setState(back);
  if (!offered()) issues.push('DASI must work on an old record');
  for (const bad of [null, 'x', [1], { dasi1: 5, dasi2: 'maybe', other: 'yes' }]) {
    const fixed = api.migrateV2toV3(Object.assign(JSON.parse(JSON.stringify(old)), { dasiAnswers: bad, clinicianDasi: bad, dasiStatus: 7 }));
    if (Object.keys(fixed.dasiAnswers).length || Object.keys(fixed.clinicianDasi).length || fixed.dasiStatus !== '') issues.push('Not repaired: ' + JSON.stringify(bad));
  }
});

addCase(142, 'v0.50 DASI is in the report and full print, not in the official form; of the other scores only ASA counts it', () => dasiState(76), (s, t, r, sum, issues) => {
  const others = () => JSON.stringify([api.calcRCRI(), api.getScaleTriggers().rcri, api.calcApfel(), api.calcARISCAT(), api.calcVTEScreen(), api.calcStopBang(), api.calcOBESE(), api.calcCFS(), api.calcMiniCog(), api.calcSNAQ(), api.buildClinicianSummary()]);
  const before = others(), asaBefore = api.calcASA();
  s.dasiAnswers = dasiAll(n => n < 4);
  s.signature.signedPayloadHash = api.computePayloadHash(s);
  api.setState(s);
  if (others() !== before) issues.push('DASI changed another score');
  const asaNow = api.calcASA();
  if (asaNow.score !== asaBefore.score || asaNow.usedFactors.filter(f => !f.startsWith('DASI')).join() !== asaBefore.usedFactors.join()) issues.push('DASI must only add its own ASA II factor');
  if (!api.buildPlainTextReport().includes('DASI 12.75 / 58.2')) issues.push('Report has no DASI');
  api.buildPrintArea('official');
  if (els.printArea.innerHTML.includes('DASI')) issues.push('Official form must not show DASI');
  api.buildPrintArea('full');
  if (!els.printArea.innerHTML.includes('DASI 12.75 / 58.2') || !els.printArea.innerHTML.includes(api.DASI_ITEMS[11].text)) issues.push('Full print has no DASI');
  s.signature.dataUrl = 'data:image/png;base64,AAAA';
  const back = api.migrateV2toV3(JSON.parse(JSON.stringify(s)));
  if (JSON.stringify(back.dasiAnswers) !== JSON.stringify(s.dasiAnswers) || !back.signature.valid) issues.push('Import lost the DASI answers or the signature');
});

addCase(143, 'v0.47 Signature first, fasting rules after it: the tick does not cancel the signature', () => baseHealthy(45, 'male', 80, 178, 'P143'), (s, t, r, sum, issues) => {
  if (api.visibleSteps().map(st => st.id).join() !== '0,1,2,3,4,5,7,8') issues.push('Steps without DASI: ' + api.visibleSteps().map(st => st.id).join());
  s.patient.npoAcknowledged = false;
  s.signature.signedPayloadHash = api.computePayloadHash(s);
  api.setState(s);
  const open = api.getMissingItems();
  if (open.length !== 1 || open[0].id !== 'card_npo' || open[0].step !== 8) issues.push('Fasting tick expected on step 8: ' + JSON.stringify(open));
  s.patient.npoAcknowledged = true;
  api.invalidateSignatureIfEdited();
  if (!s.signature.valid) issues.push('The fasting tick cancelled the signature');
  api.buildPrintArea('official');
  if (!els.printArea.innerHTML.includes('☑ დადასტურებულია')) issues.push('The official form must print the tick');
  s.officialAnswers.q3 = 'yes';
  api.invalidateSignatureIfEdited();
  if (s.signature.valid) issues.push('A changed answer must still cancel the signature');
  const sign = api.renderSignStep(), npo = api.renderNpoStep();
  if (!sign.includes('sigCanvas') || sign.includes('card_npo') || sign.includes('card_dasi')) issues.push('The signature screen must hold only the review and the signature');
  if (!npo.includes('chkNpo') || npo.includes('sigCanvas')) issues.push('The fasting screen must hold only the rules');
});

addCase(144, 'v0.48 Chest pain on exertion or dyspnea on stairs offers DASI whatever the answer to A1', () => baseHealthy(40, 'female', 64, 165, 'P144'), (s, t, r, sum, issues) => {
  const rows = [
    ['q1', 'q1_a', true], ['q1', 'q1_b', false], ['q1', 'q1_c', false],
    ['q2', 'q2_a', true], ['q2', 'q2_b', false], ['q2', 'q2_c', false], ['q4', 'q4', false], ['q7', 'q7', false]
  ];
  rows.forEach(([q, sub, want]) => {
    dasiState(40, {}, x => { x.modernAnswers.m1_mets = 'yes'; x.officialAnswers[q] = 'yes'; x.officialAnswers[sub] = 'yes'; });
    if (offered() !== want) issues.push(`A1 = yes, ${sub}: should be ${want}`);
  });
  // A detail left behind under a "no" does not count
  dasiState(40, {}, x => { x.modernAnswers.m1_mets = 'yes'; x.officialAnswers.q2 = 'no'; x.officialAnswers.q2_a = 'yes'; });
  if (offered()) issues.push('A detail under №2 = no must not offer DASI');
  // Each complaint is named once, and RCRI reasons stay as they were
  dasiState(40, {}, x => { ['q1', 'q1_a', 'q2', 'q2_a', 'q19'].forEach(k => { x.officialAnswers[k] = 'yes'; }); });
  const trig = api.getScaleTriggers();
  if (trig.dasi.reasons.map(x => x.split(' ')[0]).join() !== 'A1,№1,№2,№19') issues.push('DASI reasons: ' + trig.dasi.reasons.join(' | '));
  if (trig.rcri.reasons.map(x => x.split(' ')[0]).join() !== '№1,№2,№19,A1') issues.push('RCRI reasons: ' + trig.rcri.reasons.join(' | '));
  if (!api.renderQuestionStep(1).includes('შეგიძლიათ კიბით ორი სართულის ავლა შეუსვენებლად?')) issues.push('A1 wording');
  if (!api.renderDasiStep().includes('ექიმს დაეხმარება, შეაფასოს, როგორ იტანთ ფიზიკურ დატვირთვას. შევსება სასურველია.')) issues.push('DASI introduction');
});

// ==================== v0.49 AUDIT FIXES (145–153) ====================
const asaOf = (issues, label, expected, change) => {
  const s = baseHealthy(40, 'female', 64, 165, 'ASA');
  change(s, (id, ...chips) => { s.modernAnswers[id] = 'yes'; s.modernChips[id] = chips; });
  api.setState(s);
  const a = api.calcASA();
  if ((a.score || a.status) !== expected) issues.push(`${label}: expected ${expected}, got ${a.score || a.status}`);
  return a;
};

addCase(145, 'v0.49 ASA uses every systemic illness the patient names', () => baseHealthy(40, 'female', 64, 165, 'P145'), (s, t, r, sum, issues) => {
  asaOf(issues, 'healthy', 'I', () => {});
  asaOf(issues, '№5', 'III', x => { x.officialAnswers.q5 = 'yes'; });
  ['q1', 'q2'].forEach(q => asaOf(issues, q, 'II', x => {
    x.officialAnswers[q] = 'yes';
    api.OFFICIAL_ITEMS.find(i => i.id === q).subs.forEach(sub => { x.officialAnswers[sub.id] = 'no'; });
  }));
  asaOf(issues, 'epilepsy', 'II', (x, chip) => chip('m4_neuro', 'epilepsy'));
  asaOf(issues, '№36', 'II', x => { x.officialAnswers.q36 = 'yes'; });
  asaOf(issues, 'COPD', 'III', (x, chip) => chip('m_lung_chronic', 'copd'));
  asaOf(issues, 'inhaler only', 'I', (x, chip) => chip('m_lung_chronic', 'inhaler'));
  if (api.calcVTEScreen().usedFactors.some(f => f.includes('COPD') || f.includes('ფქოდ'))) issues.push('Inhaler scored as COPD in Caprini');
  if (!api.getScaleTriggers().ariscat.active) issues.push('Inhaler must open ARISCAT');
});

addCase(146, 'v0.49 the clinician\'s confirmation or refutation decides the ASA factor', () => baseHealthy(40, 'female', 64, 165, 'P146'), (s, t, r, sum, issues) => {
  const pairs = [
    ['confirmedCVA', 'm4_neuro', 'stroke_tia', 'III'], ['confirmedCopd', 'm_lung_chronic', 'copd', 'III'],
    ['confirmedInsulin', 'm10_diabetes_weight', 'insulin', 'III'], ['activeCancerConfirmed', 'm_cancer', 'active_cancer', 'II'],
    ['confirmedSnore', 'm5_osa', 'snore', 'II'], ['confirmedTired', 'm5_osa', 'tired', 'II'], ['confirmedApnea', 'm5_osa', 'observed_apnea', 'II']
  ];
  pairs.forEach(([field, item, chip, cls]) => {
    asaOf(issues, `${chip} reported`, cls, (x, tick) => tick(item, chip));
    asaOf(issues, `${chip} refuted`, 'I', (x, tick) => { tick(item, chip); x.clinician[field] = false; });
    asaOf(issues, `${field} confirmed`, cls, x => { x.clinician[field] = true; });
  });
  asaOf(issues, 'DVT refuted', 'I', x => { x.modernAnswers.m3_vte = 'yes'; x.clinician.confirmedDvtPe = false; });
  asaOf(issues, 'pregnancy confirmed', 'II', x => { x.clinician.confirmedPregnant = true; });
  asaOf(issues, 'IHD', 'III', x => { x.clinician.confirmedIHD = true; });
  asaOf(issues, 'HF', 'III', x => { x.clinician.confirmedHF = true; });
  asaOf(issues, 'creatinine', 'II', x => { x.clinician.creatinineOver2 = true; });
  asaOf(issues, 'A5 yes without details', 'II', x => { x.modernAnswers.m5_osa = 'yes'; });
  asaOf(issues, 'clinician ASA wins', 'IV', x => { x.clinician.asaConfirmed = 'IV'; });
});

addCase(147, 'v0.49 ASA I only when all health questions are answered; unanswered ones are named', () => baseHealthy(40, 'female', 64, 165, 'P147'), (s, t, r, sum, issues) => {
  const a = asaOf(issues, 'annex blank', 'incomplete', x => { x.modernAnswers = {}; });
  if (!a.missingFields.join().includes('A1, A2')) issues.push('ASA does not name open questions: ' + a.missingFields.join());
  asaOf(issues, 'SNAQ blank', 'I', x => { x.snaqAnswers = {}; });
  asaOf(issues, 'known disease with blanks', 'II', x => { x.modernAnswers = {}; x.officialAnswers.q4 = 'yes'; });
  const x = baseHealthy(40, 'female', 64, 165, 'P147b');
  delete x.officialAnswers.q3; delete x.officialAnswers.q9_b; delete x.modernAnswers.m9_anticoag;
  api.setState(x);
  const line = 'უპასუხო კითხვები (3): №3, №9ბ, A13';
  const dash = api.renderClinicianDashboard(), rep = api.buildPlainTextReport();
  api.buildPrintArea('full');
  const full = els.printArea.innerHTML;
  api.buildPrintArea('official');
  if (!dash.includes('უპასუხო კითხვები (3)') || !dash.includes('№3, №9ბ, A13')) issues.push('Panel does not name open questions');
  if (dash.includes('წითელი დროშა არ არის') || !dash.includes('უპასუხოა 3 კითხვა')) issues.push('Badge ignores open questions');
  if (!rep.includes(line)) issues.push('EMR does not name open questions');
  if (!full.includes('უპასუხო კითხვები (3):') || els.printArea.innerHTML.includes('უპასუხო კითხვები')) issues.push('Print: open questions belong to the full annex only');
  api.setState(s);
  if (!api.renderClinicianDashboard().includes('წითელი დროშა არ არის')) issues.push('Complete healthy form must stay clear');
});

addCase(148, 'v0.49 positive answers and №35 reach the panel and the EMR text', () => {
  const s = baseHealthy(40, 'female', 64, 165, 'P148');
  s.officialAnswers.q5 = 'yes'; s.officialAnswers.q37 = 'yes'; s.officialAnswers.q34 = 'yes'; s.texts.q34 = 'ბისოპროლოლი';
  s.texts.q35 = 'აპენდექტომია 2010'; s.modernAnswers.m4_neuro = 'yes'; s.modernChips.m4_neuro = ['epilepsy'];
  return s;
}, (s, t, r, sum, issues) => {
  const rep = api.buildPlainTextReport();
  ['№5:', '№37:', 'აპენდექტომია 2010', 'ეპილეფსია'].forEach(x => { if (!rep.includes(x)) issues.push('EMR lacks ' + x); });
  if (rep.split('წამლები ოპერაციამდე')[0].split('ბისოპროლოლი').length !== 2) issues.push('Medicines must be listed once in the EMR text');
  if (!api.renderClinicianDashboard().includes('აპენდექტომია 2010')) issues.push('Panel lacks №35');
  const only35 = txt => asaOf(issues, `№35 "${txt}"`, 'I', x => { x.texts.q35 = txt; }).usedFactors.join();
  if (only35('სარკოიდოზი') !== '№35: სარკოიდოზი') issues.push('ASA I hides №35: ' + only35('სარკოიდოზი'));
  if (!api.computeTriageSummary(api.getState()).reasons.includes('№35: სარკოიდოზი')) issues.push('Calendar hides №35');
  ['არა', '-', 'არაფერი', 'არ მქონია.', ''].forEach(x => { if (only35(x) !== 'სისტემური დაავადება არ ფიქსირდება') issues.push(`№35 "${x}" is not an illness`); });
});

addCase(149, 'v0.49 a calculator with entered clinician data stays open when its trigger goes away', () => baseHealthy(40, 'male', 74, 178, 'P149'), (s, t, r, sum, issues) => {
  const fields = { rcri: ['confirmedHF', false], ariscat: ['spo2Band', '91_95'], vte: ['confirmedVaricose', true], stopBang: ['neckOver40', false], obese: ['beard', true], cfs: ['cfsConfirmed', 3], miniCog: ['miniCogWords', 0] };
  Object.entries(fields).forEach(([key, [field, val]]) => {
    const x = baseHealthy(40, 'male', 74, 178, 'P149');
    api.setState(x);
    if (api.getScaleTriggers()[key].active) issues.push(key + ': precondition, must be closed');
    x.clinician[field] = val;
    if (!api.getScaleTriggers()[key].active) issues.push(key + ': entered data hidden');
    x.clinician.manualScales[key] = false;
    const shut = api.getScaleTriggers()[key];
    if (shut.open || !shut.active) issues.push(key + ': ✕ must fold the card and keep the data');
  });
  s.officialAnswers.q4 = 'yes'; s.clinician.manualScales.rcri = false; api.setState(s);
  if (!api.getScaleTriggers().rcri.open) issues.push('A new reason must open the card again');
});

addCase(150, 'v0.49 calendar records: second visit, mistyped ID, reviewed mark', () => baseHealthy(40, 'male', 80, 178, 'P150'), (s, t, r, sum, issues) => {
  const finish = (name, day, change) => {
    api.resetSession();
    const p = baseHealthy(40, 'male', 80, 178, name);
    p.patient.personalId = '01000000001'; p.patient.visitDate = day;
    if (change) change(p);
    p.signature.signedPayloadHash = api.computePayloadHash(p);
    api.setState(p);
    return api.upsertCurrentPatientIntoQueue();
  };
  const list = () => api.getQueueRecords().map(x => `${x.data.patient.fullName}/${x.data.patient.visitDate}`).sort().join();
  api.setQueueRecords([]);
  finish('გიორგი ბერიძე', '2026-12-21'); finish('გიორგი ბერიძე', '2027-01-15');
  if (list() !== 'გიორგი ბერიძე/2026-12-21,გიორგი ბერიძე/2027-01-15') issues.push('Second visit replaced the first: ' + list());
  finish('ნინო კაპანაძე', '2026-12-21');
  if (api.getQueueRecords().length !== 3) issues.push('Another name with the same ID replaced a patient: ' + list());
  const updateVisit = (day, change) => {
    const record = api.getQueueRecords().find(x => x.data.patient.visitDate === day && x.data.patient.fullName === 'გიორგი ბერიძე');
    const next = JSON.parse(JSON.stringify(record.data));
    change(next);
    next.signature.signedPayloadHash = api.computePayloadHash(next);
    api.setState(next);
    if (api.upsertCurrentPatientIntoQueue() !== record.id) issues.push('Lost the link to the reopened visit');
  };
  updateVisit('2026-12-21', p => { p.patient.fullName = ' გიორგი  ბერიძე '; });
  if (api.getQueueRecords().length !== 3) issues.push('Same visit was duplicated: ' + list());
  // Reviewed belongs to the reviewed answers
  const rec = () => api.getQueueRecords().find(x => x.data.patient.visitDate === '2027-01-15');
  rec().reviewStatus = 'reviewed';
  updateVisit('2027-01-15', p => { p.patient.wardNumber = 'W2'; });
  if (rec().reviewStatus !== 'reviewed') issues.push('Unchanged answers lost the reviewed mark');
  updateVisit('2027-01-15', p => { p.officialAnswers.q31 = 'yes'; });
  if (rec().reviewStatus !== 'new') issues.push('Changed answers still marked reviewed');
  api.setQueueRecords([]); api.resetSession();
});

addCase(151, 'v0.49 calendar labels name the real reason', () => baseHealthy(40, 'female', 64, 165, 'P151'), (s, t, r, sum, issues) => {
  const reasons = change => {
    const x = baseHealthy(40, 'female', 64, 165, 'P151');
    change(x, (id, ...chips) => { x.modernAnswers[id] = 'yes'; x.modernChips[id] = chips; });
    return api.computeTriageSummary(x).reasons;
  };
  const expect = (label, list, wanted) => { if (!wanted.every(w => list.includes(w))) issues.push(`${label}: ${list.join(' | ')}`); };
  expect('unknown tablet', reasons((x, c) => c('m10_diabetes_weight', 'med:რაღაცუცი')), ['დიაბეტის პრეპარატი']);
  if (reasons((x, c) => c('m10_diabetes_weight', 'med:მეტფორმინი')).includes('დიაბეტის პრეპარატი')) issues.push('Metformin is known: nothing to clarify');
  if (reasons((x, c) => c('m10_diabetes_weight', 'med:მეტფორმინი')).includes('GLP-1')) issues.push('Metformin labelled GLP-1');
  expect('GLP-1', reasons((x, c) => c('m10_diabetes_weight', 'glp1')), ['GLP-1']);
  expect('allergy', reasons(x => { x.officialAnswers.q31 = 'yes'; x.texts.q31 = 'პენიცილინი (ციება)'; }), ['ალერგია: პენიცილინი (ციება)']);
  expect('allergy without drug', reasons(x => { x.officialAnswers.q31 = 'yes'; }), ['მედიკამენტური ალერგია']);
  expect('latex', reasons((x, c) => c('m_allergy_extra', 'latex')), ['ალერგია: ' + api.MODERN_ITEMS.find(i => i.id === 'm_allergy_extra').chips.find(c => c.id === 'latex').label]);
  expect('MH', reasons((x, c) => c('m11_prev_anesth', 'mh_history')), ['MH']);
  expect('intubation', reasons((x, c) => c('m11_prev_anesth', 'difficult_intubation')), ['რთული ინტუბაცია']);
  expect('№5 alone', reasons(x => { x.officialAnswers.q5 = 'yes'; }), ['გულ-სისხლძარღვთა დაავადება №5']);
  const unsigned = reasons((x, c) => {
    c('m9_anticoag', 'aspirin'); c('m2_cied', 'stent'); x.modernAnswers.m_hemodialysis = 'yes'; c('m4_neuro', 'neuromuscular');
    x.signature.valid = false;
  });
  if (!unsigned.slice(0, 3).includes('ხელმოწერა აკლია')) issues.push('High-risk row hides the missing signature: ' + unsigned.join(' | '));
  const partial = reasons((x, c) => { c('m9_anticoag', 'aspirin'); delete x.officialAnswers.q3; });
  if (!partial.slice(0, 3).some(x => x.startsWith('არასრული'))) issues.push('High-risk row hides open questions: ' + partial.join(' | '));
  if (reasons(x => { x.modernAnswers.m11_prev_anesth = 'unknown'; }).some(x => x.includes('კონფლიქტი'))) issues.push('Unknown answer called a conflict');
});

addCase(152, 'v0.49 №34 drugs are compared with A13 group by group', () => baseHealthy(60, 'male', 80, 178, 'P152'), (s, t, r, sum, issues) => {
  const alert = (q34, chips, text) => {
    const x = baseHealthy(60, 'male', 80, 178, 'P152');
    x.officialAnswers.q34 = 'yes'; x.texts.q34 = q34;
    x.modernAnswers.m9_anticoag = 'yes'; x.modernChips.m9_anticoag = chips; if (text) x.texts.m9_anticoag = text;
    api.setState(x);
    return api.buildClinicianSummary().immediate.find(m => m.startsWith('№34-ში ამოიცნო')) || '';
  };
  const both = alert('ვარფარინი, ასპირინი', ['aspirin']);
  if (!both.includes('ვარფარინი') || both.includes('ასპირინი')) issues.push('Warfarin missing from A13 not reported: ' + both);
  [['ვარფარინი', ['warfarin']], ['ელიქვისი', ['doac']], ['ვარფარინი', ['med:ვარფარინი']], ['ვარფარინი', ['aspirin'], 'ვარფარინი 3მგ'], ['კლექსანი', ['lmwh']]]
    .forEach(a => { if (alert(...a)) issues.push('False alert: ' + alert(...a)); });
  const found = txt => api.detectHighRiskMedsInQ34(txt);
  ['აცეტილსალიცილის მჟავა', 'Zyllt 75', 'კურანტილი'].forEach(d => { if (found(d).anticoag.length !== 1) issues.push('Not recognised: ' + d); });
  ['კალიუმის ასპარტატი', 'Magnesium aspartate', 'ასპარტამი'].forEach(d => { if (found(d).insulin.length) issues.push('Not insulin: ' + d); });
  if (found('ინსულინი ასპარტი').insulin.length !== 1 || found('Aspart').insulin.length !== 1) issues.push('Insulin aspart lost');
});

addCase(153, 'v0.49 AdjBW at BMI 30, lactation by age, Caprini 3–4 text, interim counts', () => baseHealthy(48, 'female', 76.8, 160, 'P153'), (s, t, r, sum, issues) => {
  if (r.anthro.bmi !== 30 || r.anthro.adjbw === null) issues.push('AdjBW missing at BMI exactly 30');
  s.gyn.lactating = 'yes';
  const shown = () => [api.buildClinicianSummary().verify.join(), api.buildClinicianSummary().positives.join(), api.buildPlainTextReport()].filter(x => x.includes('ლაქტაცია')).length;
  if (shown() !== 3) issues.push('Lactation missing at 48');
  s.patient.age = '60';
  api.buildPrintArea('full');
  if (shown() !== 0 || els.printArea.innerHTML.includes('ლაქტაცია')) issues.push('Hidden lactation answer still shown at 60');
  const v = baseHealthy(50, 'male', 70, 178, 'P153v'); v.clinician.vteSurgeryBand = 'major45'; api.setState(v);
  const cap = api.calcVTEScreen();
  if (cap.score !== 3 || cap.rec.includes('კომბინირებულ') || !cap.rec.includes('ან მექანიკური')) issues.push(`Caprini ${cap.score}: ${cap.rec}`);
  const i = baseHealthy(50, 'male', 70, 178, 'P153i');
  delete i.officialAnswers.q39; delete i.modernAnswers.m5_osa; delete i.modernAnswers.m11_prev_anesth;
  Object.assign(i.clinician, { neckOver40: true, postopOpioids: true }); api.setState(i);
  if (!api.calcStopBang().usedFactors.some(x => x.startsWith('N:'))) issues.push('Interim STOP-Bang drops the neck');
  if (!api.calcApfel().usedFactors.some(x => x.includes('ოპიოიდები'))) issues.push('Interim Apfel drops the opioids');
});

// ==================== v0.50 SECOND REVIEW (154–158) ====================
const caseOf = (change, p = {}) => {
  const s = baseHealthy(p.age || 40, p.sex || 'female', p.w || 64, p.h || 165, 'P50');
  change(s, (id, ...chips) => { s.modernAnswers[id] = 'yes'; s.modernChips[id] = chips; });
  api.setState(s);
  return s;
};
const lowDasi = s => { for (let i = 1; i <= 12; i++) s.dasiAnswers['dasi' + i] = i < 3 ? 'yes' : 'no'; };

addCase(154, 'v0.50 pregnancy and lactation of an older record without a sex still reach the clinician', () => baseHealthy(30, 'female', 60, 165, 'P154'), (s, t, r, sum, issues) => {
  const x = caseOf(y => { y.patient.sex = ''; y.gyn.pregnant = 'yes'; y.gyn.lactating = 'yes'; y.clinician.vteSurgeryBand = 'minor'; });
  const now = api.buildClinicianSummary();
  if (!now.immediate.some(m => m.startsWith('ორსულობა'))) issues.push('Pregnancy alert missing');
  if (!now.verify.some(m => m.startsWith('ლაქტაცია'))) issues.push('Lactation missing');
  if (api.computeTriageSummary(x).level !== 'high') issues.push('Calendar misses the pregnancy');
  if (!api.calcVTEScreen().usedFactors.includes('ორსულობა (+1)')) issues.push('Caprini misses the pregnancy');
  if (api.calcASA().score !== 'II') issues.push('ASA misses the pregnancy');
  x.patient.sex = 'male';
  if (api.buildClinicianSummary().immediate.some(m => m.startsWith('ორსულობა')) || api.calcASA().usedFactors.join().includes('ორსულობა')) issues.push('Male patient reported pregnant');
});

addCase(155, 'v0.50 the clinician can refute every scored patient answer in its card', () => baseHealthy(50, 'female', 64, 165, 'P155'), (s, t, r, sum, issues) => {
  const rows = [
    ['confirmedCopd', (x, c) => c('m_lung_chronic', 'copd'), () => api.calcVTEScreen()],
    ['confirmedDvtPe', x => { x.modernAnswers.m3_vte = 'yes'; }, () => api.calcVTEScreen()],
    ['confirmedPregnant', x => { x.gyn.pregnant = 'yes'; }, () => api.calcVTEScreen()],
    ['confirmedVaricose', x => { x.officialAnswers.q25 = 'yes'; }, () => api.calcVTEScreen()],
    ['confirmedEstrogen', x => { x.officialAnswers.q34 = 'yes'; x.texts.q34 = 'იარინა'; }, () => api.calcVTEScreen()],
    ['confirmedSnore', (x, c) => c('m5_osa', 'snore'), () => api.calcStopBang()],
    ['confirmedTired', (x, c) => c('m5_osa', 'tired'), () => api.calcStopBang()],
    ['confirmedApnea', (x, c) => c('m5_osa', 'cpap'), () => api.calcStopBang()],
    ['confirmedPonvMotion', (x, c) => c('m11_prev_anesth', 'ponv'), () => api.calcApfel()]
  ];
  rows.forEach(([field, change, calc]) => {
    const x = caseOf((y, c) => { change(y, c); y.clinician.vteSurgeryBand = 'minor'; y.clinician.manualScales.stopBang = true; });
    if (!api.renderClinicianDashboard().includes(`data-clin-bool="${field}"`)) issues.push(field + ': no button');
    const before = calc().score;
    x.clinician[field] = false;
    if (!(calc().score < before)) issues.push(`${field}: refuted, but the score stays ${before}`);
  });
  caseOf(y => { y.clinician.vteSurgeryBand = 'minor'; y.clinician.manualScales.stopBang = true; });
  const clean = api.renderClinicianDashboard();
  rows.forEach(([field]) => { if (clean.includes(`data-clin-bool="${field}" data-val="false"`)) issues.push(field + ': extra button when the patient said no'); });
});

addCase(156, 'v0.50 STOP-Bang two-step rule and known OSA (CPAP)', () => baseHealthy(40, 'male', 80, 180, 'P156'), (s, t, r, sum, issues) => {
  const sb = (label, level, score, change, p) => {
    const x = caseOf((y, c) => { change(y, c); y.clinician.manualScales.stopBang = true; }, p);
    const b = api.calcStopBang();
    if (b.level !== level || b.score !== score) issues.push(`${label}: expected ${level} ${score}, got ${b.level} ${b.score}`);
    return [b, api.computeTriageSummary(x)];
  };
  const man = { sex: 'male', w: 80, h: 180 }, woman = { sex: 'female' };
  const [, red] = sb('2 STOP + male', 'high', 3, (x, c) => c('m5_osa', 'snore', 'tired'), man);
  if (red.level !== 'high' || !red.reasons.includes('STOP-Bang 3/7')) issues.push('Calendar disagrees with the card: ' + red.reasons.join());
  sb('1 STOP + male + age', 'moderate', 3, (x, c) => c('m5_osa', 'snore'), { sex: 'male', w: 80, h: 180, age: 55 });
  sb('2 STOP, no more', 'low', 2, (x, c) => c('m5_osa', 'snore', 'tired'), woman);
  sb('2 STOP + age only', 'moderate', 3, (x, c) => c('m5_osa', 'snore', 'tired'), { sex: 'female', age: 55 });
  sb('2 STOP + neck', 'high', 3, (x, c) => { c('m5_osa', 'snore', 'tired'); x.clinician.neckOver40 = true; }, woman);
  sb('2 STOP + BMI > 35', 'high', 3, (x, c) => c('m5_osa', 'snore', 'tired'), { sex: 'female', w: 100, h: 165 });
  const [cpap, row] = sb('CPAP only', 'moderate', 1, (x, c) => c('m5_osa', 'cpap'), woman);
  if (cpap.label.includes('დაბალი') || !cpap.label.includes('OSA უკვე დადგენილია') || !row.reasons.includes('OSA (CPAP)')) issues.push('CPAP: ' + cpap.label + ' / ' + row.reasons.join());
  sb('CPAP refuted', 'low', 0, (x, c) => { c('m5_osa', 'cpap'); x.clinician.confirmedApnea = false; }, woman);
});

addCase(157, 'v0.50 no automatic ASA I with these answers', () => baseHealthy(40, 'female', 64, 165, 'P157'), (s, t, r, sum, issues) => {
  const list = {
    'q40': x => { x.officialAnswers.q40 = 'yes'; }, 'q41': x => { x.officialAnswers.q41 = 'yes'; },
    'q10': x => { x.officialAnswers.q10 = 'yes'; }, 'q17': x => { x.officialAnswers.q17 = 'yes'; },
    'q12a': x => { Object.assign(x.officialAnswers, { q12: 'yes', q12_a: 'yes', q12_b: 'no' }); },
    'steroids': (x, c) => c('m10_diabetes_weight', 'steroids'), 'glp1': (x, c) => c('m10_diabetes_weight', 'glp1'), 'sglt2': (x, c) => c('m10_diabetes_weight', 'sglt2'),
    'CFS 5': x => { x.clinician.cfsConfirmed = 5; }, 'DASI': lowDasi
  };
  Object.entries(list).forEach(([k, change]) => { caseOf(change); if (api.calcASA().score !== 'II') issues.push(`${k}: ${api.calcASA().label}`); });
  const still = {
    'cough without blood': x => { Object.assign(x.officialAnswers, { q12: 'yes', q12_a: 'no', q12_b: 'no' }); },
    'CFS 4': x => { x.clinician.cfsConfirmed = 4; }, 'DASI 58.2': x => { for (let i = 1; i <= 12; i++) x.dasiAnswers['dasi' + i] = 'yes'; }
  };
  Object.entries(still).forEach(([k, change]) => { caseOf(change); if (api.calcASA().score !== 'I') issues.push(`${k}: ${api.calcASA().label}`); });
});

addCase(158, 'v0.50 high calculator results are named in the calendar and make the row at least yellow', () => baseHealthy(40, 'female', 64, 165, 'P158'), (s, t, r, sum, issues) => {
  const row = change => api.computeTriageSummary(caseOf(change));
  const ariscat50 = { spo2Band: '91_95', respInfection30d: false, preopHbUnder10: true, incisionSite: 'upper_abd', surgeryDuration: '2_3h', emergency: false };
  const rows = [
    ['ARISCAT 50', x => { Object.assign(x.clinician, ariscat50); }],
    ['Caprini 6', x => { x.clinician.vteSurgeryBand = 'arthroplasty'; x.clinician.confirmedVaricose = true; }],
    ['RCRI 2/6', x => { Object.assign(x.clinician, { confirmedIHD: false, confirmedHF: false, creatinineOver2: true, highRiskSurgery: true, confirmedCVA: false, confirmedInsulin: false }); }],
    ['CFS 5/9', x => { x.clinician.cfsConfirmed = 5; }],
    ['Mini-Cog 1/5', x => { x.clinician.miniCogWords = 1; x.clinician.miniCogClock = 0; }],
    ['DASI 4.5', lowDasi]
  ];
  rows.forEach(([label, change]) => {
    const x = row(change);
    if (x.level !== 'moderate' || !x.reasons.some(y => label.startsWith('DASI') ? /^DASI \d/.test(y) : y === label)) issues.push(`${label}: ${x.level} / ${x.reasons.join(' | ')}`);
  });
  const closed = row(x => { x.clinician.miniCogWords = 1; x.clinician.miniCogClock = 0; x.clinician.manualScales.miniCog = false; });
  if (closed.level !== 'moderate' || closed.reasons.join() !== 'Mini-Cog 1/5') issues.push('✕ took the result out of the calendar: ' + closed.reasons.join());
  const both = row((x, c) => { c('m_lung_chronic', 'copd'); x.clinician.vteSurgeryBand = 'arthroplasty'; });
  if (both.level !== 'high' || !both.reasons[0].startsWith('ფქოდ') || both.reasons[1] !== 'Caprini 6') issues.push('A red row must first name its ASA III cause: ' + both.reasons.join(' | '));
  const good = row(x => { x.clinician.vteSurgeryBand = 'major45'; x.clinician.cfsConfirmed = 4; });
  if (good.level !== 'low' || good.reasons.length) issues.push('Moderate results must not colour the row: ' + good.reasons.join());
  // Smaller fixes
  caseOf(x => { x.modernAnswers.m_neck_mouth = 'yes'; });
  if (api.getScaleTriggers().ariscat.active) issues.push('Neck limitation alone opens ARISCAT');
  caseOf(x => { x.modernAnswers.m_lung_chronic = 'yes'; });
  if (!api.getScaleTriggers().ariscat.active) issues.push('A7 yes without details must open ARISCAT');
  caseOf(() => {}, { sex: 'male', w: 45, h: 120 });
  if (api.calcAnthropometrics().adjbw !== null) issues.push('AdjBW above the real weight');
});

addCase(159, 'v0.51 the gynecology part is asked only when the chosen sex is female', () => baseHealthy(30, 'female', 60, 165, 'P159'), (s, t, r, sum, issues) => {
  const view = sex => { s.patient.sex = sex; api.setState(s); return api.renderQuestionStep(5); };
  const parts = ['data-gyn="lastCycle"', 'card_gyn_pregnant', 'card_gyn_lactating', 'გინეკოლოგი'];
  const woman = view('female');
  parts.forEach(x => { if (!woman.includes(x)) issues.push('Female: missing ' + x); });
  ['male', ''].forEach(sex => {
    const html = view(sex);
    parts.forEach(x => { if (html.includes(x)) issues.push(`Sex "${sex}": shows ${x}`); });
    if (!html.includes('კვება (SNAQ) და ჩვევები')) issues.push(`Sex "${sex}": wrong step title`);
    if (api.getMissingItems().some(m => m.id === 'card_gyn_pregnant')) issues.push(`Sex "${sex}": a hidden question counts as missing`);
  });
  // Choosing "female" later brings the question back and it must be answered
  s.gyn.pregnant = '';
  view('female');
  if (!api.getMissingItems().some(m => m.id === 'card_gyn_pregnant')) issues.push('Female: unanswered pregnancy is not reported');
});

addCase(160, 'v0.52 the font is inside the standalone file in all four weights', () => baseHealthy(30, 'female', 60, 165, 'P160'), (s, t, r, sum, issues) => {
  const faces = [...html.matchAll(/@font-face \{ font-family: "Preop Sans"; font-weight: (\d+); src: url\("data:font\/woff2;base64,([A-Za-z0-9+/=]+)"\)/g)];
  if (faces.map(f => f[1]).join() !== '400,500,600,700') issues.push('Weights: ' + faces.map(f => f[1]).join());
  faces.forEach(f => { if (Buffer.from(f[2], 'base64').toString('latin1', 0, 4) !== 'wOF2') issues.push(f[1] + ' is not a font'); });
  if (new Set(faces.map(f => f[2])).size !== faces.length) issues.push('The same font in two weights');
  if (/url\((?!["']?data:)/.test(html.match(/<style>[\s\S]*?<\/style>/)[0])) issues.push('A style still needs an outside file');
});

addCase(161, 'v0.53 nothing on the page can hold the mouse wheel', () => baseHealthy(67, 'male', 98, 174, 'P161'), (s, t, r, sum, issues) => {
  if (/type="number"/.test(html)) issues.push('A number field changes its value when the wheel turns over it');
  if (/behavior:\s*'smooth'/.test(html)) issues.push('The browser ignores the wheel during a slow scroll');
  const panel = api.renderClinicianDashboard ? api.renderClinicianDashboard() : '';
  if (/overflow-y-auto/.test(panel + api.renderStep0())) issues.push('A list with its own scroll inside the page');
});

addCase(162, 'v0.54 step 8 and the patient sheet give the same preparation rules', () => baseHealthy(52, 'female', 70, 165, 'P162'), (s, t, r, sum, issues) => {
  const plain = h => h.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
  const step = api.renderNpoStep();
  s.patient.visitDate = '2027-01-15'; s.patient.visitTime = '09:30';
  s.officialAnswers.q3 = 'yes'; s.texts.q3 = 'საიდუმლო დიაგნოზი';
  api.setState(s);
  api.buildPrintArea('sheet');
  const sheet = els.printArea.innerHTML;
  // Every rule of the old clinic leaflet that is kept, and the four additions chosen by the owner
  ['ვადები კლინიკაში მოსვლის დროიდან ითვლება', '8 საათით ადრე', '6 საათით ადრე', '2 საათით ადრე', 'მძიმე საკვები 00:00-მდე, მსუბუქი 02:00-მდე, წყალი 06:00-მდე',
    'საღეჭი რეზინი', 'ოპერაცია შეიძლება გადაიდოს', 'მოწევა', '4 კვირით ადრე', 'ალკოჰოლი', '1 კვირით ადრე', 'შხაპი', 'ჭიპი', 'ნუ გაიპარსავთ', 'სიცხე, ხველა, ღებინება ან გამონაყარი',
    'სამკაულები სახლში', 'პირსინგი (ენაზეც)', 'ფრჩხილის ლაქი', 'კონტაქტური ლინზები', 'მოსახსნელი პროთეზი', 'თანმხლები',
    'რეგულარულად იღებთ', 'კვლევები და ფირები', 'ხალათი, ღამის პერანგი', 'CPAP', 'ანტითრომბული წინდები, თუ ექიმმა დაგინიშნათ'].forEach(x => {
    if (!plain(step).includes(x)) issues.push('Step 8 has no: ' + x);
    if (!plain(sheet).includes(x)) issues.push('The sheet has no: ' + x);
  });
  if (/21:00/.test(step + sheet)) issues.push('The old 21:00 rule must not come back next to 8–6–2');
  if (/\*/.test(plain(step) + plain(sheet))) issues.push('A bold mark is printed as a star');
  ['დანიშნულება:', 'თარიღი', 'დრო', 'ექიმი ანესთეზიოლოგი', 'ტელ.', s.patient.fullName].forEach(x => { if (!sheet.includes(x)) issues.push('The sheet has no field: ' + x); });
  // Taken home by the patient: no medical answers, and the visit to the anesthesiologist is not printed as the day of surgery
  if (sheet.includes('საიდუმლო') || sheet.includes('№IV-300-7') || sheet.includes('2027') || sheet.includes('15 იან')) issues.push('The sheet must not print answers or the visit date');
  // The other two prints stay as they were
  api.buildPrintArea('official');
  if (!els.printArea.innerHTML.includes('№IV-300-7/ა') || els.printArea.innerHTML.includes('დანიშნულება:')) issues.push('The official form changed');
  if (!api.renderClinicianDashboard().includes('btnPrintSheet')) issues.push('No button for the sheet');
});

addCase(163, 'v0.56 a second tap takes an answer back, "fill in again" keeps the first page', () => baseHealthy(52, 'female', 70, 165, 'P163'), (s, t, r, sum, issues) => {
  const st = () => api.getState();
  let clock = 1000;
  const tap = (type, id, val, wait) => { clock += wait === undefined ? 5000 : wait; return api.answerTap(type, id, val, clock); };
  // Every kind of question: answer, quick double tap (stays), later tap (taken back)
  const sub = api.OFFICIAL_ITEMS.find(i => i.subs && i.subs.length);
  [['official', 'q3', 'officialAnswers'], ['official', sub.subs[0].id, 'officialAnswers'], ['snaq', api.SNAQ_ITEMS[0].id, 'snaqAnswers'],
    ['dasi', api.DASI_ITEMS[0].id, 'dasiAnswers'], ['modern', api.MODERN_ITEMS[0].id, 'modernAnswers'], ['gyn', 'pregnant', 'gyn']].forEach(([type, id, map]) => {
    if (st()[map][id] === 'yes') tap(type, id, 'no');
    tap(type, id, 'yes');
    if (tap(type, id, 'yes', 200) !== false || st()[map][id] !== 'yes') issues.push(type + ' ' + id + ': a double tap must keep the answer');
    tap(type, id, 'yes');
    if (st()[map][id]) issues.push(type + ' ' + id + ': the second tap must take the answer back');
  });
  if (st().gyn.pregnant !== '') issues.push('The pregnancy field must become empty, not disappear');
  // A question without an answer is missing again, and the signature does not cover it
  if (!api.getMissingItems().some(m => m.id === 'card_q3')) issues.push('A question taken back must be counted as open');
  api.invalidateSignatureIfEdited();
  if (st().signature.valid) issues.push('The signature must not stay valid after an answer is taken back');
  // The text below an answer goes away with it and returns with the same answer only
  tap('official', 'q34', 'yes'); st().texts.q34 = 'ელიქვისი 5 მგ';
  tap('official', 'q34', 'yes');
  if (st().texts.q34) issues.push('The text of an answer that was taken back must not stay in the form');
  tap('official', 'q34', 'yes');
  if (st().texts.q34 !== 'ელიქვისი 5 მგ') issues.push('The text must return with the same answer');
  tap('official', 'q34', 'yes'); tap('official', 'q34', 'no');
  if (st().texts.q34 || st().officialAnswers.q34 !== 'no') issues.push('Another answer must not bring the text back');

  // Fill in again: no answers, no signature; the first page and the clinician's entries stay
  api.setState(Object.assign(baseHealthy(52, 'female', 70, 165, 'P163'), { step: 5, patientCompleted: true, dasiStatus: 'skipped' }));
  Object.assign(st().patient, { personalId: '01001000163', visitDate: '2027-01-15', visitTime: '09:30' });
  st().texts.q3 = 'ტექსტი'; st().modernChips.a9 = ['x']; st().clinician.asaOverride = '2';
  const before = JSON.parse(JSON.stringify(st()));
  if (!els.stepContainer.innerHTML.includes('btnBackToEdit')) issues.push('The final screen is expected here');
  api.restartAnswers();
  const now = JSON.parse(JSON.stringify(st())), blank = JSON.parse(JSON.stringify(api.defaultState()));
  ['officialAnswers', 'snaqAnswers', 'dasiAnswers', 'dasiStatus', 'modernAnswers', 'modernChips', 'texts', 'gyn', 'signature', 'step', 'patientCompleted'].forEach(k => {
    if (JSON.stringify(now[k]) !== JSON.stringify(blank[k])) issues.push('Not empty after "fill in again": ' + k);
  });
  before.patient.npoAcknowledged = false;
  if (JSON.stringify(now.patient) !== JSON.stringify(before.patient)) issues.push('The first page must stay as it was');
  if (JSON.stringify(now.clinician) !== JSON.stringify(before.clinician)) issues.push('The entries of the clinician must stay');
  if (els.stepContainer.innerHTML.includes('btnRestart')) issues.push('Nothing to clear: no button');
  tap('official', 'q3', 'yes');
  if (st().texts.q3) issues.push('Old text must not return after "fill in again"');
  api.setState(st());
  if (!els.stepContainer.innerHTML.includes('btnRestart')) issues.push('No button "fill in again" after an answer');
  // The same visit keeps one calendar record
  const queue = api.getQueueRecords().slice();
  api.setQueueRecords([]);
  const full = baseHealthy(52, 'female', 70, 165, 'P163');
  Object.assign(full.patient, { personalId: '01001000163', visitDate: '2027-01-15' });
  api.setState(full); api.upsertCurrentPatientIntoQueue();
  api.restartAnswers();
  api.answerTap('official', 'q3', 'yes', clock + 9000); api.upsertCurrentPatientIntoQueue();
  if (api.getQueueRecords().length !== 1 || api.getQueueRecords()[0].data.officialAnswers.q3 !== 'yes') issues.push('Filling in again must update the same calendar record: ' + api.getQueueRecords().length);
  api.setQueueRecords(queue);
});

addCase(164, 'v0.56 rules to take home: QR code, own page and picture', () => baseHealthy(52, 'female', 70, 165, 'P164'), (s, t, r, sum, issues) => {
  // Every QR code is read back module by module: format bits, mask, zigzag, bytes (one block, up to version 6)
  api.SUPPORTED_LANGS.forEach(lang => {
  const qr = api.PREP_QR[lang];
  const n = qr.size - 8, m = Array.from({ length: n }, () => Array(n).fill(0));
  qr.path.replace(/M(\d+) (\d+)h(\d+)v1h-(\d+)z/g, (_, x, y, w) => { for (let i = 0; i < +w; i++) m[y - 4][x - 4 + i] = 1; return ''; });
  let format = 0;
  for (let i = 0; i <= 5; i++) format |= m[i][8] << i;
  format |= m[7][8] << 6 | m[8][8] << 7 | m[8][7] << 8;
  for (let i = 9; i < 15; i++) format |= m[8][14 - i] << i;
  format ^= 0x5412;
  const masked = [(y, x) => (y + x) % 2 === 0, y => y % 2 === 0, (y, x) => x % 3 === 0, (y, x) => (y + x) % 3 === 0, (y, x) => ((y >> 1) + Math.floor(x / 3)) % 2 === 0,
    (y, x) => (y * x) % 2 + (y * x) % 3 === 0, (y, x) => ((y * x) % 2 + (y * x) % 3) % 2 === 0, (y, x) => ((y + x) % 2 + (y * x) % 3) % 2 === 0][(format >> 10) & 7];
  const service = (y, x) => (y < 9 && x < 9) || (y < 9 && x >= n - 8) || (y >= n - 8 && x < 9) || y === 6 || x === 6 || (Math.abs(y - n + 7) <= 2 && Math.abs(x - n + 7) <= 2);
  const bits = [];
  let up = true;
  for (let x = n - 1; x > 0; x -= 2) {
    if (x === 6) x--;
    for (let i = 0; i < n; i++) {
      const y = up ? n - 1 - i : i;
      [x, x - 1].forEach(k => { if (!service(y, k)) bits.push(m[y][k] ^ (masked(y, k) ? 1 : 0)); });
    }
    up = !up;
  }
  const num = (at, len) => parseInt(bits.slice(at, at + len).join(''), 2);
  const read = Array.from({ length: num(4, 8) }, (_, i) => String.fromCharCode(num(12 + 8 * i, 8))).join('');
  if (read !== 'https://preop.drx.ge/#prep' + (lang === 'ka' ? '' : '-' + lang) || qr.url !== read) issues.push('The QR code says: ' + read);
  api.setLang(lang);
  if (!api.renderPatientCompletedScreen().includes(qr.path)) issues.push('The final screen has a wrong QR code: ' + lang);
  });
  api.setLang('ka');

  // The final screen offers both ways; the code carries nothing about the patient
  const done = api.renderPatientCompletedScreen();
  if (!done.includes(api.PREP_QR.ka.path) || !done.includes('btnSavePrep')) issues.push('The final screen has no QR code or no picture button');
  if (!api.renderNpoStep().includes('btnSavePrep')) issues.push('Step 8 has no picture button');

  // The page behind the code: the rules alone, whatever is stored on the device
  const saved = sandbox.window.location;
  sandbox.window.location = { hash: '#prep', search: '' };
  try {
    [{ step: 0 }, { step: 7 }, { patientCompleted: true }, { mode: 'clinician' }].forEach(x => {
      api.setState(Object.assign(baseHealthy(52, 'female', 70, 165, 'P164'), x));
      const page = els.stepContainer.innerHTML;
      if ((page.match(/<li>/g) || []).length !== 16 || !page.includes('btnSavePrep')) issues.push('The rules page is not complete: ' + JSON.stringify(x));
      if (/chkNpo|btnRestart|data-yn-type|data-p=|P164/.test(page)) issues.push('The rules page must hold the rules only: ' + JSON.stringify(x));
    });
  } finally {
    sandbox.window.location = saved;
  }

  // The picture has every word of step 8, and both passes give the same height
  const drawn = [];
  let images = 0;
  const pen = new Proxy({ measureText: w => ({ width: w.length * 20 }), fillText: w => drawn.push(w), drawImage: () => { images++; } }, { get: (o, k) => o[k] || (() => {}), set: () => true });
  const height = api.paintPrepPicture(pen, [1, 2, 3, 4]);
  const words = h => h.replace(/<button[\s\S]*?<\/button>|<label[\s\S]*?<\/label>|<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').split(/\s+/).filter(Boolean);
  const picture = drawn.join(' ');
  const lost = words(api.renderNpoStep()).filter(w => /[\wა-ჰ]/.test(w) && !picture.includes(w));
  if (lost.length) issues.push('The picture lost these words: ' + lost.join(' '));
  if (drawn.some(w => w.includes('*'))) issues.push('A bold mark is drawn as a star');
  if (images !== 4 || height < 2500 || api.paintPrepPicture(pen, [1, 2, 3, 4]) !== height) issues.push('The picture: ' + images + ' images, height ' + height);
});

addCase(165, 'v0.57 Russian (RU) complete coverage, passport ID & hash invariance', () => baseHealthy(45, 'female', 65, 165, 'P165'), (s, t, r, sum, issues) => {
  const ru = api.TRANSLATIONS && api.TRANSLATIONS.ru;
  if (!ru) { issues.push('Missing TRANSLATIONS.ru'); return; }
  for (let i = 0; i <= 8; i++) {
    if (!ru.steps || !ru.steps[i] || !ru.steps[i].short || !ru.steps[i].title) issues.push(`RU missing step ${i}`);
  }
  api.OFFICIAL_ITEMS.forEach(item => {
    const off = ru.official && ru.official[item.id];
    if (!off || !off.text) issues.push(`RU missing official ${item.id}`);
    (item.subs || []).forEach(sub => {
      if (!off || !off.subs || !off.subs[sub.id]) issues.push(`RU missing official sub ${sub.id}`);
    });
  });
  api.SNAQ_ITEMS.forEach(item => {
    if (!ru.snaq || !ru.snaq[item.id]) issues.push(`RU missing snaq ${item.id}`);
  });
  api.DASI_ITEMS.forEach(item => {
    if (!ru.dasi || !ru.dasi[item.id]) issues.push(`RU missing dasi ${item.id}`);
  });
  api.MODERN_ITEMS.forEach(item => {
    const m = ru.modern && ru.modern[item.id];
    if (!m || !m.text) issues.push(`RU missing modern ${item.id}`);
    (item.chips || []).forEach(ch => {
      if (!m || !m.chips || !m.chips[ch.id]) issues.push(`RU missing modern chip ${item.id}.${ch.id}`);
    });
  });
  api.LAST_DOSE_OPTIONS.forEach(opt => {
    if (!ru.lastDose || !ru.lastDose[opt.id]) issues.push(`RU missing lastDose ${opt.id}`);
  });
  if (!ru.prep || !Array.isArray(ru.prep.fasting) || ru.prep.fasting.length !== 4) issues.push('RU missing 4 prep fasting items');
  ['before', 'day', 'bring'].forEach(k => {
    if (!ru.prep || !ru.prep.sections || !ru.prep.sections[k] || !ru.prep.sections[k].items.length) issues.push(`RU missing prep section ${k}`);
  });

  const hashKa = api.computePayloadHash(api.getState());
  api.setLang('ru');
  if (api.curLang() !== 'ru') issues.push('setLang("ru") failed');
  if (api.computePayloadHash(api.getState()) !== hashKa) issues.push('setLang("ru") MUST NOT change signature payload hash');

  const s0 = api.renderStep0();
  if (!s0.includes('Личный номер (11 цифр) / номер паспорта')) issues.push('RU Step 0 missing passport label');
  if (!s0.includes('inputmode="text"') || !s0.includes('maxlength="20"')) issues.push('RU Step 0 personalId must allow up to 20 alphanumeric chars');
  const s8 = api.renderPrepRules();
  if (!s8.includes('Еда и напитки') || !s8.includes('(8–6–2)') || !s8.includes('Сохранить как картинку')) issues.push('RU Step 8 missing Russian prep text');
  const sheet = api.buildPatientSheet();
  if (!sheet.includes('Как подготовиться к операции') || !sheet.includes('Клиника «Преоп»')) issues.push('RU buildPatientSheet() not translated');
  api.setLang('ka');
});

addCase(166, 'v0.57 Russian patient keeps official print, EMR & clinician panel Georgian with badges', () => {
  const s = baseHealthy(52, 'male', 80, 175, 'P166');
  s.lang = 'ru';
  s.mode = 'clinician';
  s.officialAnswers.q4 = 'yes';
  return s;
}, (s, t, r, sum, issues) => {
  api.buildPrintArea('official');
  const off = els.printArea.innerHTML;
  if (!off.includes('ფორმა №IV-300-7/ა') || !off.includes('☑ დიახ')) issues.push('Official Form IV-300-7/a MUST remain 100% Georgian when state.lang=ru');
  if (off.includes('Предоперационная анкета') || off.includes('☑ Да')) issues.push('Official Form leaked Russian strings');

  const rep = api.buildPlainTextReport();
  if (!rep.includes('პრეოპ კლინიკა') && !rep.includes('პაციენტი')) issues.push('EMR plain text report must stay Georgian');
  if (rep.includes('Предоперационная')) issues.push('EMR plain text report leaked Russian');

  const dash = api.renderClinicianDashboard();
  if (!dash.includes('ენა: РУ')) issues.push('Clinician dashboard missing "ენა: РУ" badge for Russian patient');
  if (!dash.includes('ბეჭდვა: პაციენტის ფურცელი')) issues.push('Clinician dashboard must stay Georgian');

  api.buildPrintArea('full');
  const full = els.printArea.innerHTML;
  if (!full.includes('შევსების ენა: რუსული')) issues.push('Full Annex print missing "შევსების ენა: რუსული" note');

  api.buildPrintArea('sheet');
  const sheet = els.printArea.innerHTML;
  if (!sheet.includes('Как подготовиться к операции') || !sheet.includes('Прибытие в клинику:')) issues.push('Patient sheet print should use patient language (RU)');
});

addCase(167, 'v0.57 Cyrillic drug detection in №34 (with aspartate/aspartame false-positive guard)', () => {
  const s = baseHealthy(60, 'female', 70, 165, 'P167');
  s.lang = 'ru';
  s.officialAnswers.q34 = 'yes';
  s.texts.q34 = 'варфарин 5мг, оземпик 1мг, джардинс 10мг, лантус, медрол 4мг';
  return s;
}, (s, t, r, sum, issues) => {
  const hits = api.detectHighRiskMedsInQ34(s.texts.q34);
  ['anticoag', 'glp1', 'sglt2', 'insulin', 'steroids'].forEach(k => {
    if (!Array.isArray(hits[k]) || hits[k].length === 0) issues.push(`Cyrillic №34 detection missed ${k}`);
  });
  if (!hits.anticoag.some(m => /варфарин/i.test(m))) issues.push('Cyrillic anticoag match did not capture варфарин');

  // Warfarin must remain flagged when only aspirin chip is checked in A13, and clear when warfarin is checked
  s.modernAnswers.m9_anticoag = 'yes';
  s.modernChips.m9_anticoag = ['aspirin'];
  api.setState(s);
  const sumAsp = api.buildClinicianSummary();
  const immAsp = (sumAsp.immediate || []).map(x => (typeof x === 'string' ? x : (x.title + ' ' + (x.detail || '')))).join(' ');
  if (!/варфарин/i.test(immAsp)) issues.push('Cyrillic warfarin not flagged when only aspirin chip checked in A13');

  s.modernChips.m9_anticoag = ['warfarin'];
  api.setState(s);
  const sumWar = api.buildClinicianSummary();
  const immWar = (sumWar.immediate || []).map(x => (typeof x === 'string' ? x : (x.title + ' ' + (x.detail || '')))).join(' ');
  if (/№34.*варфарин/i.test(immWar)) issues.push('Cyrillic warfarin still flagged as uncovered after warfarin chip checked in A13');

  const falseHits = api.detectHighRiskMedsInQ34('аспартат калия, аспартам');
  const anyFalse = Object.keys(falseHits).some(k => falseHits[k].length > 0);
  if (anyFalse) issues.push(`Cyrillic false-positive detected: ${JSON.stringify(falseHits)}`);
});

addCase(168, 'v0.58 English (EN) complete coverage, passport ID, deep links, picture & hash invariance', () => baseHealthy(45, 'female', 65, 165, 'P168'), (s, t, r, sum, issues) => {
  const ru = api.TRANSLATIONS && api.TRANSLATIONS.ru;
  const en = api.TRANSLATIONS && api.TRANSLATIONS.en;
  if (!en) { issues.push('Missing TRANSLATIONS.en'); return; }
  if (!api.SUPPORTED_LANGS.includes('en')) issues.push('SUPPORTED_LANGS missing "en"');
  if (ru && ru.ui) {
    Object.keys(ru.ui).forEach(k => {
      if (en.ui[k] === undefined || en.ui[k] === '') issues.push(`EN missing ui.${k}`);
    });
  }
  if (/not mandatory/i.test(en.ui.dasiIntro || '')) issues.push('EN dasiIntro must not say "not mandatory"');
  if (!(en.ui.dasiIntro || '').includes('Completion is recommended.')) issues.push('EN dasiIntro must end with "Completion is recommended."');
  for (let i = 0; i <= 8; i++) {
    if (!en.steps || !en.steps[i] || !en.steps[i].short || !en.steps[i].title) issues.push(`EN missing step ${i}`);
  }
  if (!en.steps[5] || !en.steps[5].titleFemale) issues.push('EN missing steps[5].titleFemale');
  api.OFFICIAL_ITEMS.forEach(item => {
    const off = en.official && en.official[item.id];
    if (!off || !off.text) issues.push(`EN missing official ${item.id}`);
    (item.subs || []).forEach(sub => {
      if (!off || !off.subs || !off.subs[sub.id]) issues.push(`EN missing official sub ${sub.id}`);
    });
  });
  api.SNAQ_ITEMS.forEach(item => {
    if (!en.snaq || !en.snaq[item.id]) issues.push(`EN missing snaq ${item.id}`);
  });
  api.DASI_ITEMS.forEach(item => {
    if (!en.dasi || !en.dasi[item.id]) issues.push(`EN missing dasi ${item.id}`);
  });
  api.MODERN_ITEMS.forEach(item => {
    const m = en.modern && en.modern[item.id];
    if (!m || !m.text) issues.push(`EN missing modern ${item.id}`);
    (item.chips || []).forEach(ch => {
      if (!m || !m.chips || !m.chips[ch.id]) issues.push(`EN missing modern chip ${item.id}.${ch.id}`);
    });
  });
  api.LAST_DOSE_OPTIONS.forEach(opt => {
    if (!en.lastDose || !en.lastDose[opt.id]) issues.push(`EN missing lastDose ${opt.id}`);
  });
  if (!en.prep || !Array.isArray(en.prep.fasting) || en.prep.fasting.length !== 4) issues.push('EN missing 4 prep fasting items');
  let prepItemCount = 0;
  ['before', 'day', 'bring'].forEach(k => {
    const items = en.prep && en.prep.sections && en.prep.sections[k] && en.prep.sections[k].items;
    if (!items || !items.length) issues.push(`EN missing prep section ${k}`);
    else prepItemCount += items.length;
  });
  if (prepItemCount !== 16) issues.push(`EN prep total list items = ${prepItemCount}, expected 16`);

  const hashKa = api.computePayloadHash(api.getState());
  api.setLang('en');
  if (api.curLang() !== 'en') issues.push('setLang("en") failed');
  if (api.computePayloadHash(api.getState()) !== hashKa) issues.push('setLang("en") MUST NOT change signature payload hash');

  const s0 = api.renderStep0();
  if (!s0.includes('Personal ID (11 digits) / Passport No.')) issues.push('EN Step 0 missing passport label');
  if (!s0.includes('inputmode="text"') || !s0.includes('maxlength="20"')) issues.push('EN Step 0 personalId must allow up to 20 alphanumeric chars');

  // Verify paintPrepPicture() in EN preserves all words and strips bold markers
  const drawn = [];
  let images = 0;
  const pen = new Proxy({ measureText: w => ({ width: w.length * 20 }), fillText: w => drawn.push(w), drawImage: () => { images++; } }, { get: (o, k) => o[k] || (() => {}), set: () => true });
  const height = api.paintPrepPicture(pen, [1, 2, 3, 4]);
  const words = h => h.replace(/<button[\s\S]*?<\/button>|<label[\s\S]*?<\/label>|<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').split(/\s+/).filter(Boolean);
  const picture = drawn.join(' ');
  const lost = words(api.renderNpoStep()).filter(w => /[A-Za-z0-9]/.test(w) && !picture.includes(w));
  if (lost.length) issues.push('EN picture lost words: ' + lost.join(' '));
  if (drawn.some(w => w.includes('*'))) issues.push('EN picture drew raw * marker');
  if (images !== 4 || height < 2500) issues.push('EN picture invalid: ' + images + ' images, height ' + height);

  // Verify ?lang=en and #prep-en via applyUrlParams()
  const savedLoc = sandbox.window.location;
  try {
    api.setLang('ka');
    sandbox.window.location = { protocol: 'https:', search: '?lang=en', hash: '' };
    api.applyUrlParams();
    if (api.curLang() !== 'en') issues.push('?lang=en did not switch language to EN');

    api.setLang('ka');
    sandbox.window.location = { protocol: 'https:', search: '', hash: '#prep-en' };
    api.applyUrlParams();
    if (api.curLang() !== 'en') issues.push('#prep-en did not switch language to EN');
  } finally {
    sandbox.window.location = savedLoc;
  }
  api.setLang('ka');
});

addCase(169, 'v0.58 English patient keeps official print, EMR & clinician panel Georgian with badges', () => {
  const s = baseHealthy(52, 'male', 80, 175, 'P169');
  s.lang = 'en';
  s.mode = 'clinician';
  s.officialAnswers.q4 = 'yes';
  return s;
}, (s, t, r, sum, issues) => {
  api.buildPrintArea('official');
  const off = els.printArea.innerHTML;
  if (!off.includes('ფორმა №IV-300-7/ა') || !off.includes('☑ დიახ')) issues.push('Official Form IV-300-7/a MUST remain 100% Georgian when state.lang=en');
  if (off.includes('Preoperative Questionnaire') || off.includes('☑ Yes')) issues.push('Official Form leaked English strings');

  const rep = api.buildPlainTextReport();
  if (!rep.includes('პრეოპ კლინიკა') && !rep.includes('პაციენტი')) issues.push('EMR plain text report must stay Georgian');
  if (rep.includes('Preoperative Questionnaire')) issues.push('EMR plain text report leaked English');

  const dash = api.renderClinicianDashboard();
  if (!dash.includes('ენა: EN')) issues.push('Clinician dashboard missing "ენა: EN" badge for English patient');
  if (!dash.includes('ბეჭდვა: პაციენტის ფურცელი')) issues.push('Clinician dashboard must stay Georgian');

  api.buildPrintArea('full');
  const full = els.printArea.innerHTML;
  if (!full.includes('შევსების ენა: ინგლისური')) issues.push('Full Annex print missing "შევსების ენა: ინგლისური" note');

  api.buildPrintArea('sheet');
  const sheet = els.printArea.innerHTML;
  if (!sheet.includes('How to Prepare for Surgery') || !sheet.includes('Preop Clinic')) issues.push('Patient sheet print should use patient language (EN)');
});

addCase(170, 'v0.59 patient texts in the chosen language: open items, bold words, question marks', () => {
  const s = baseHealthy(45, 'female', 65, 165, 'P170');
  s.patient.sex = '';
  s.patient.height = '17';
  s.officialAnswers = {};
  return s;
}, (s, t, r, sum, issues) => {
  const georgian = /[ა-ჰ]/;
  const listOf = html => (html.match(/<div class="open-list">([^<]*)</) || [])[1] || '';
  const shown = {};
  ['ka', 'ru', 'en'].forEach(lang => {
    api.setLang(lang);
    shown[lang] = listOf(api.renderSignStep());
    if (!shown[lang] || georgian.test(shown[lang]) !== (lang === 'ka')) issues.push(`Open items in ${lang}: ${shown[lang]}`);
    if (!api.getMissingItems().some(m => m.label === 'სქესი')) issues.push('The clinician list must stay Georgian: ' + lang);
    if (api.getMissingItems(undefined, true).some(m => georgian.test(m.label)) !== (lang === 'ka')) issues.push('A Georgian label for the patient: ' + lang);

    // The picture shows in bold exactly the words that step 8 shows in bold
    const drawn = [];
    let font = '';
    const pen = new Proxy({ measureText: w => ({ width: w.length * 20 }), fillText: w => drawn.push([w, font.startsWith('700')]) }, { get: (o, k) => o[k] || (() => {}), set: (o, k, v) => { if (k === 'font') font = v; return true; } });
    api.paintPrepPicture(pen, [1, 2, 3, 4]);
    const intro = api.renderPrepRules().match(/<p class="prep-p">([\s\S]*?)<\/p>/)[1];
    const plain = intro.replace(/<strong>[\s\S]*?<\/strong>[.,]?/g, ' ').replace(/<[^>]+>/g, '').split(/\s+/).filter(Boolean);
    const at = drawn.findIndex(([w]) => w === plain[0]);
    const bold = drawn.slice(at, at + intro.replace(/<[^>]+>/g, '').split(/\s+/).length).filter(([, b]) => b).map(([w]) => w);
    const marked = intro.match(/<strong>([\s\S]*?)<\/strong>/)[1].split(/\s+/);
    if (at < 0 || bold.join(' ').replace(/[.,]$/, '') !== marked.join(' ')) issues.push(`Bold words in the ${lang} picture: ${bold.join(' ')}`);
  });
  if (shown.ka !== 'სქესი, სიმაღლე (არასწორი მნიშვნელობა), №1, №2, №3, №4 და სხვ.') issues.push('The Georgian list changed: ' + shown.ka);
  api.setLang('ka');

  const { ru, en } = api.TRANSLATIONS;
  api.OFFICIAL_ITEMS.filter(i => !i.textOnly).forEach(i => [ru, en].forEach(p => { if (!p.official[i.id].text.includes('?')) issues.push('No question mark: ' + p.official[i.id].text); }));
  Object.values(ru.snaq).concat(Object.values(en.snaq)).forEach(x => { if (!x.endsWith('?')) issues.push('No question mark: ' + x); });
  if (/plenty/.test(JSON.stringify(en.prep)) || /^Не /.test(ru.snaq.snaq1 + ru.snaq.snaq2)) issues.push('Old wording is back');
});

addCase(171, 'v0.60 look of the brochure: colours, capitals, signs, no question lost', () => baseHealthy(45, 'female', 65, 165, 'P171'), (s, t, r, sum, issues) => {
  const css = html.match(/<style>([\s\S]*?)<\/style>/)[1];
  if (/[\u1C90-\u1CBF]/.test(html)) issues.push('Capitals must come from the font feature, not from other characters');
  if (!css.includes('"case"')) issues.push('The font feature for capitals is missing');

  // Every question of every step is there, and each answer group has a name and says what is chosen
  const shown = [1, 2, 3, 4, 5].map(i => api.renderQuestionStep(i)).join('');
  api.OFFICIAL_ITEMS.forEach(i => { if (!shown.includes(`id="card_${i.id}"`)) issues.push('Question lost: ' + i.id); });
  api.MODERN_ITEMS.forEach(i => { if (!shown.includes(`id="card_${i.id}"`) && !api.renderDasiStep().includes(i.id)) issues.push('Question lost: ' + i.id); });
  const groups = shown.match(/<div[^>]*class="yn-group[^>]*>/g) || [];
  if (!groups.length || groups.some(g => !g.includes('role="group"') || !/aria-labelledby="[^"]+"/.test(g))) issues.push('An answer group without a name');
  if ((shown.match(/data-yn-val="/g) || []).length !== (shown.match(/data-yn-val="[^>]*aria-pressed="(true|false)"|aria-pressed="(true|false)"[^>]*data-yn-val="/g) || []).length) issues.push('An answer does not say whether it is chosen');

  // Yellow stands for the brochure on navy; for the doctor it would look like a risk
  api.setState(Object.assign(api.getState(), { mode: 'clinician' }));
  if (/--yellow|#FFC234/i.test(api.renderClinicianDashboard() + api.renderClinicianQueue())) issues.push('Brochure yellow in the clinician panel');
  if (!api.renderClinicianDashboard().includes('#C8102E')) issues.push('DrX logo lost');
  api.buildPrintArea('sheet');
  if (!els.printArea.innerHTML.includes('#drxMark')) issues.push('The sheet has no DrX sign');
  if (/clinicMark/.test(html)) issues.push('The clinic has not agreed to the use of its sign yet');
});

// ==================== v0.62 MEDICINES, TESTS, A4 / A15 / A17 (172–176) ====================
addCase(172, 'v0.62 medicines of №34: every name finds its own group only', () => baseHealthy(50, 'male', 80, 178, 'P172'), (s, t, r, sum, issues) => {
  const groupsOf = txt => [...new Set(api.recognizeMeds(txt).found.map(f => f.group))].join();
  const actions = ['blood', 'before', 'morning', 'decide', 'keep'];
  Object.entries(api.MED_GUIDE).forEach(([id, g]) => {
    if (!actions.includes(g.action) || !g.label) issues.push('Group without an action or a name: ' + id);
    if (/\d\s*(მგ|მკგ|ერთეულ)/.test(g.text.join())) issues.push('A dose is written: ' + id);
    // One format of time: "შეწყდეს 24 სთ-ით ადრე"; hours up to 96, days from 5 on
    g.text.forEach(line => {
      if (/შეწყვიტ|გააგრძელ|საათ|\d+ კვირ|მე-\d/.test(line)) issues.push(`Another wording (${id}): ${line}`);
      (line.match(/\d+(–\d+)? (სთ|დღ)\S*/g) || []).forEach(t => {
        const n = parseInt(t, 10), hours = t.includes('სთ');
        if (t.includes('დღე') || t.endsWith('სთ-ში') || line === 'ბოლო 24 სთ: მხოლოდ თხევადი დიეტა') return;
        if (!/ (სთ-ით|დღით)\)?$/.test(t) || (hours ? n > 96 : n < 5)) issues.push(`Time (${id}): ${t}`);
      });
    });
    // Georgian names in the nominative, as patients write them; Latin and Russian as they are
    g.stems.forEach(st => {
      const word = st + (/[ა-ჰ]$/.test(st) ? 'ი' : '');
      const got = groupsOf(word);
      const pill = api.MED_COMBOS.find(c => c.groups.join() === got);
      if (got !== id && !(pill && pill.groups.includes(id))) issues.push(`${word}: ${got || 'not recognised'}, expected ${id}`);
    });
  });
  api.MED_COMBOS.forEach(c => c.stems.forEach(st => { if (groupsOf(st) !== c.groups.join()) issues.push(`${st}: ${groupsOf(st)}, expected ${c.groups.join()}`); }));
  // Every drug the alerts know is in the table too
  const cls = { anticoag: ['blood'], glp1: ['before', 'morning'], sglt2: ['before'], insulin: ['decide'], steroids: ['keep'] };
  Object.entries(api.HIGH_RISK_Q34_DRUGS).forEach(([k, d]) => d.patterns.forEach(p => {
    const g = groupsOf(p).split(',')[0];
    if (!g || !cls[k].includes(api.MED_GUIDE[g].action)) issues.push(`${p} (${k}) has no place in the table`);
  }));

  const expect = (txt, want, unknown = '') => {
    const res = api.recognizeMeds(txt);
    const got = res.found.map(f => `${f.drug}=${f.group}`).join('|');
    if (got !== want || res.unknown.join('|') !== unknown) issues.push(`"${txt}": ${got} / ${res.unknown.join('|')}`);
  };
  expect('კონკორი 5მგ, ელიქვისი 5 მგ', 'კონკორი 5მგ=beta|ელიქვისი 5 მგ=xa');
  expect('მეტფორმინი 850მგ დილით და საღამოს', 'მეტფორმინი 850მგ დილით და საღამოს=antidiab');
  expect('კონკორი 2,5 მგ ლოზაპი 50 მგ', 'კონკორი 2,5 მგ=beta|ლოზაპი 50 მგ=acei');
  expect('ქონქორი და დიროთონი', 'ქონქორი=beta|დიროთონი=acei');
  expect('ლოზაპი პლუსი; კონკორ ამლოდიპინი', 'ლოზაპი პლუსი=acei|ლოზაპი პლუსი=diuretic|კონკორ=beta|ამლოდიპინი=ccb');
  expect('Энап на ночь, L-тироксин 50', 'Энап на ночь=acei|L-тироксин 50=thyroid');
  expect('ინსულინი ლანტუსი', 'ინსულინი ლანტუსი=insulin');
  expect('კალიუმის ასპარტატი, ყავა, დილით 1 აბი', '', 'კალიუმის ასპარტატი|ყავა');
  const many = ['კონკორი', 'ლოზაპი', 'კრესტორი', 'ომეზი', 'ლაზიქსი', 'ნუროფენი', 'გინკგო', 'ვარფარინი', 'ამარილი', 'ლირიკა'];
  if (api.recognizeMeds(many.join(', ')).found.length !== 10) issues.push('A long list is cut');
});

addCase(173, 'v0.62 medicines table: panel, text report and annex; the patient does not see it', () => {
  const s = baseHealthy(66, 'male', 80, 178, 'P173');
  s.officialAnswers.q34 = 'yes'; s.texts.q34 = 'კონკორი 5მგ, ნუროფენი, ლაზიქსი, ექსფორჟი, კარდიომაგნილი, <b>რაღაც';
  s.modernAnswers.m9_anticoag = 'yes'; s.modernChips.m9_anticoag = ['aspirin', 'doac'];
  s.modernAnswers.m10_diabetes_weight = 'yes'; s.modernChips.m10_diabetes_weight = ['glp1', 'other_pills'];
  return s;
}, (s, t, r, sum, issues) => {
  const rows = () => api.medicationGuide().rows.map(x => `${x.drug}=${x.group}`);
  if (rows().join('|') !== 'კონკორი 5მგ=beta|ნუროფენი=ibuprofen|ლაზიქსი=diuretic|ექსფორჟი=acei|ექსფორჟი=ccb|კარდიომაგნილი=aspirin|ქსარელტო / ელიქვისი / პრადაქსა (A13)=doac|GLP-1 (A14)=glp1') issues.push('Rows: ' + rows().join('|'));
  api.buildPrintArea('full');
  const annex = els.printArea.innerHTML;
  api.buildPrintArea('official');
  if (/წამლები ოპერაციამდე|კვლევები პასუხების/.test(els.printArea.innerHTML)) issues.push('The official form changed');
  const views = { panel: api.renderClinicianDashboard(), annex, report: api.buildPlainTextReport() };
  Object.entries(views).forEach(([name, v]) => {
    ['ადრე შეწყდეს', 'ოპერაციის დილით გამოტოვოს', 'გაგრძელდეს, ოპერაციის დილითაც', 'შეწყდეს 24 სთ-ით ადრე', 'კომბინირებული აბი', 'ჯგუფი ვერ ამოიცნო', 'გადაწყვეტს ექიმი'].forEach(x => { if (!v.replace(/&nbsp;/g, ' ').includes(x)) issues.push(`${name} lacks: ${x}`); });
  });
  if (views.panel.includes('<b>რაღაც') || annex.includes('<b>რაღაც')) issues.push('The text of the patient is not escaped');
  ['ka', 'ru', 'en'].forEach(l => {
    api.setLang(l);
    if ([1, 2, 3, 4, 5].some(i => /clinMedGuide|clinTests|ბეტა-ბლოკერი/.test(api.renderQuestionStep(i)))) issues.push('The patient sees the table: ' + l);
  });
  api.setLang('ka');
  // Each drug shows its own time only
  const lines = txt => { s.texts.q34 = txt; return api.medicationSections().sections.flatMap(x => x.rows).map(x => x.text.join('; ')).join(' | '); };
  s.modernAnswers.m9_anticoag = 'no'; s.modernAnswers.m10_diabetes_weight = 'no';
  [['ელიქვისი 5მგ', 'შეწყდეს 48 სთ-ით ადრე; სისხლდენის მაღალი რისკი ან ნეიროაქსიალური ბლოკი: შეწყდეს 72 სთ-ით ადრე'],
    ['ბრილინტა', 'შეწყდეს 72 სთ-ით ადრე; ნეიროაქსიალური ბლოკი: შეწყდეს 5–7 დღით ადრე; სტენტი: არ შეწყდეს კარდიოლოგის გარეშე'],
    ['დაბალმოლეკულური ჰეპარინი', 'პროფილაქტიკური დოზა: შეწყდეს 12 სთ-ით ადრე; სამკურნალო დოზა: შეწყდეს 24 სთ-ით ადრე'],
    ['ჰეპარინი', 'შეწყდეს 6 სთ-ით ადრე'],
    ['ოზემპიკი', 'დაბალი რისკი (დოზა სტაბილურია; არ აქვს გულისრევა, ღებინება, შებერილობა, გასტროპარეზი): შეიძლება გაგრძელდეს; განიხილეთ შეჩერება 7 დღით ადრე; დიაბეტი: ენდოკრინოლოგთან შეთანხმებით; ბოლო 24 სთ: მხოლოდ თხევადი დიეტა; კუჭის ულტრაბგერითი შეფასება'],
    ['ვიქტოზა', 'ბოლო 24 სთ: მხოლოდ თხევადი დიეტა; კუჭის ულტრაბგერითი შეფასება']].forEach(([drug, want]) => { if (lines(drug) !== want) issues.push(`${drug}: ${lines(drug)}`); });
  s.modernAnswers.m9_anticoag = 'yes'; s.modernChips.m9_anticoag = ['clopidogrel'];
  if (!lines('კონკორი').includes('პლავიქსი: შეწყდეს 5 დღით ადრე; ბრილინტა: შეწყდეს 72 სთ-ით ადრე') || rows().length !== 2 || lines('ბრილინტა').includes('პლავიქსი')) issues.push('The chip of A13: ' + rows().join('|'));
  s.officialAnswers.q34 = 'no'; s.modernAnswers.m9_anticoag = 'no'; s.modernAnswers.m10_diabetes_weight = 'no';
  if (rows().length || api.renderClinicianDashboard().includes('clinMedGuide') || api.buildPlainTextReport().includes('წამლები ოპერაციამდე')) issues.push('An empty table is shown');
});

addCase(174, 'v0.62 tests this patient needs: each with its reason, nothing for a healthy patient', () => baseHealthy(40, 'male', 74, 178, 'P174'), (s, t, r, sum, issues) => {
  const names = () => api.suggestedTests().map(x => x.name).join('|');
  if (names() || !api.renderClinicianDashboard().includes('დამატებითი კვლევა არ სჭირდება')) issues.push('A healthy man needs nothing: ' + names());
  const check = (what, want, fn, age = 40, sex = 'male') => {
    const x = baseHealthy(age, sex, 74, 178, 'P174');
    fn(x, x.officialAnswers, x.modernAnswers, x.modernChips, x.clinician);
    api.setState(x);
    if (names() !== want) issues.push(`${what}: ${names() || 'nothing'}, expected ${want || 'nothing'}`);
  };
  const HB = 'ჰემოგლობინი', CR = 'კრეატინინი', EL = 'ელექტროლიტები', GL = 'გლუკოზა', GLH = 'გლუკოზა, HbA1c', CO = 'INR, aPTT, თრომბოციტები', TS = 'სისხლის ჯგუფი და ანტისხეულები', ECG = 'ეკგ', CARD = 'კარდიოლოგის კონსულტაცია', ECHO = 'ექოკარდიოგრაფია', TROP = 'ტროპონინი (განიხილეთ)', PT = 'ორსულობის ტესტი';
  const NP = 'BNP ან NT-proBNP';
  const meds = txt => (x, o) => { o.q34 = 'yes'; x.texts.q34 = txt; };
  check('kidney', [HB, CR, EL].join('|'), (x, o) => { o.q19 = 'yes'; });
  check('melena', HB, (x, o) => { o.q17 = 'yes'; });
  check('anemia', HB, (x, o, m, ch) => { m.m14_anemia = 'yes'; ch.m14_anemia = ['anemia']; });
  check('transfusion', TS, (x, o, m, ch) => { m.m14_anemia = 'yes'; ch.m14_anemia = ['transfusion']; });
  check('A17 without a detail', [HB, TS].join('|'), (x, o, m) => { m.m14_anemia = 'yes'; });
  check('A17 unknown', '', (x, o, m) => { m.m14_anemia = 'unknown'; });
  check('high-risk surgery', [HB, TS].join('|'), (x, o, m, ch, c) => { c.highRiskSurgery = true; });
  check('age 70', [HB, CR, NP].join('|'), () => {}, 70);
  check('age 70, minor surgery', '', (x, o, m, ch, c) => { c.vteSurgeryBand = 'minor'; }, 70);
  check('ACE inhibitor', EL, meds('ენაპი 10მგ'));
  check('lithium', [CR, EL].join('|'), meds('ლითიუმი'));
  check('diabetes', GLH, (x, o) => { o.q26 = 'yes'; });
  check('metformin without №26', GLH, meds('სიოფორი'));
  check('steroid', GL, (x, o, m, ch) => { m.m10_diabetes_weight = 'yes'; ch.m10_diabetes_weight = ['steroids']; });
  check('warfarin', CO, (x, o, m, ch) => { m.m9_anticoag = 'yes'; ch.m9_anticoag = ['warfarin']; });
  check('aspirin', '', (x, o, m, ch) => { m.m9_anticoag = 'yes'; ch.m9_anticoag = ['aspirin']; });
  check('liver', CO, (x, o, m) => { m.m_liver_chronic = 'yes'; });
  check('arrhythmia', [CARD, ECG].join('|'), (x, o) => { o.q3 = 'yes'; });
  check('tricyclic', ECG, meds('ამიტრიპტილინი'));
  check('hypertension alone', '', (x, o) => { o.q4 = 'yes'; });
  check('woman of 30', PT, () => {}, 30, 'female');
  check('pregnant woman', '', x => { x.gyn.pregnant = 'yes'; }, 30, 'female');
  check('woman of 60', '', () => {}, 60, 'female');
  // BNP: known cardiovascular disease, 65 and older, 45 and older with symptoms; not before minor surgery, not for a child
  check('past cardiovascular disease', [ECG, NP].join('|'), (x, o) => { o.q5 = 'yes'; });
  check('stent', [CARD, ECG, NP].join('|'), (x, o, m, ch) => { m.m2_cied = 'yes'; ch.m2_cied = ['stent']; });
  check('stent, the clinician says no IHD', CARD, (x, o, m, ch, c) => { m.m2_cied = 'yes'; ch.m2_cied = ['stent']; c.confirmedIHD = false; });
  check('confirmed heart failure', [ECG, NP].join('|'), (x, o, m, ch, c) => { c.confirmedHF = true; });
  check('stroke', [ECG, NP].join('|'), (x, o, m, ch) => { m.m4_neuro = 'yes'; ch.m4_neuro = ['stroke_tia']; });
  check('dyspnea at 45', [ECG, NP].join('|'), (x, o) => { o.q2 = 'yes'; }, 45);
  check('dyspnea at 44', ECG, (x, o) => { o.q2 = 'yes'; }, 44);
  check('dyspnea at 45, minor surgery', ECG, (x, o, m, ch, c) => { o.q2 = 'yes'; c.vteSurgeryBand = 'minor'; }, 45);
  check('heart disease of a child', '', (x, o) => { o.q5 = 'yes'; }, 14);
  check('hypertension and diabetes at 50', GLH, (x, o) => { o.q4 = 'yes'; o.q26 = 'yes'; }, 50);
  check('Pradaxa', CR, meds('პრადაქსა 150 მგ'));
  check('Eliquis', '', meds('ელიქვისი 5 მგ'));
  check('RCRI 2 and DASI 34 or less', [CARD, ECHO, ECG, NP, TROP].join('|'), (x, o, m, ch, c) => { Object.assign(c, { confirmedIHD: true, confirmedHF: true }); api.DASI_ITEMS.forEach((i, n) => { x.dasiAnswers[i.id] = n < 3 ? 'yes' : 'no'; }); });
  api.setState(api.defaultState());
  if (names() || api.renderClinicianDashboard().includes('კვლევა არ სჭირდება')) issues.push('An empty form must not say that nothing is needed');
});

addCase(175, 'v0.62 recent stroke scores as any stroke in RCRI; A15 asks about relatives; hint of №34; A17 in three languages', () => {
  const s = baseHealthy(60, 'male', 80, 178, 'P175');
  s.modernAnswers.m4_neuro = 'yes'; s.modernChips.m4_neuro = ['stroke_recent'];
  return s;
}, (s, t, r, sum, issues) => {
  if (!sum.immediate.some(x => x.startsWith('ინსულტი / TIA ბოლო 3 თვეში (A4)') && x.includes('90 დღით'))) issues.push('No line about the recent stroke');
  if (!api.computeTriageSummary(api.getState()).reasons.includes('ინსულტი < 3 თვე')) issues.push('Calendar: ' + api.computeTriageSummary(api.getState()).reasons.join());
  const scores = chips => { s.modernChips.m4_neuro = chips; api.setState(s); return JSON.stringify([api.calcRCRI(), api.getScaleTriggers()]).replace(/ASA I[IV]+/g, 'ASA'); };
  const usual = scores(['stroke_tia']);
  if (api.buildClinicianSummary().immediate.some(x => x.startsWith('ინსულტი'))) issues.push('An old stroke must not give the line');
  if (scores(['stroke_recent']) !== usual || scores(['stroke_tia', 'stroke_recent']) !== usual) issues.push('A recent stroke changed the scores');

  const a11 = api.MODERN_ITEMS.find(m => m.id === 'm11_prev_anesth'), a13 = api.MODERN_ITEMS.find(m => m.id === 'm14_anemia');
  if (!a11.text.includes('სისხლით ნათესავს')) issues.push('A15 does not ask about relatives');
  const words = { ka: ['იბუპროფენი', 'სისხლით ნათესავს', 'ანემია', 'ბოლო 3 თვეში', 'მცენარეული'], ru: ['ибупрофен', 'кровных родственников', 'малокровие', 'последние 3 месяца', 'Растительные'], en: ['ibuprofen', 'blood relative', 'anemia', 'last 3 months', 'herbal'] };
  Object.entries(words).forEach(([l, w]) => {
    api.setLang(l);
    const shown = [1, 2, 3, 4, 5].map(i => api.renderQuestionStep(i)).join('') + api.renderNpoStep();
    w.forEach(x => { if (!shown.includes(x)) issues.push(`${l} lacks: ${x}`); });
    if (l !== 'ka' && /[ა-ჰ]/.test(api.tModern(a13).text + Object.values(api.tModern(a13).chips).join(''))) issues.push('A17 is not translated: ' + l);
  });
  api.setLang('ka');
  // The hint is for the screen; the official form keeps its text
  s.signature.signedPayloadHash = api.computePayloadHash(s); // Sign the final set of stroke answers.
  api.buildPrintArea('official');
  if (els.printArea.innerHTML.includes('იბუპროფენი')) issues.push('The hint is in the official form');
  if (api.getMissingItems().length) issues.push('Unanswered: ' + JSON.stringify(api.getMissingItems()));
  delete s.modernAnswers.m14_anemia;
  if (!JSON.stringify(api.getMissingItems()).includes('A17')) issues.push('An unanswered A17 is not named');
});

addCase(176, 'v0.77 a stent (A2) is IHD in RCRI, a defibrillator is not; the clinician can change it', () => {
  const s = baseHealthy(77, 'male', 90, 172, 'P176');
  s.modernAnswers.m2_cied = 'yes';
  return s;
}, (s, t, r, sum, issues) => {
  const yesLit = f => new RegExp(`data-clin-bool="${f}" data-val="true" data-active="true"`).test(api.renderClinicianDashboard());
  const has = () => api.calcRCRI().usedFactors.some(x => x.includes('IHD'));
  [['stent', true], ['icd', false], ['pacemaker', false], ['valve', false]].forEach(([chip, want]) => {
    s.modernChips.m2_cied = [chip]; s.clinician.confirmedIHD = null;
    if (has() !== want || yesLit('confirmedIHD') !== want) issues.push(`${chip}: ${has()} ${yesLit('confirmedIHD')}`);
    if (api.calcRCRI().missingFields.some(x => x.includes('IHD')) === want) issues.push(`${chip}: missing field`);
  });
  s.modernChips.m2_cied = ['stent']; s.clinician.confirmedIHD = false;
  if (has() || yesLit('confirmedIHD')) issues.push('No of the clinician is ignored');
  s.clinician.confirmedIHD = null; s.modernAnswers.m2_cied = 'no';
  if (has()) issues.push('Counted after the answer became no');
  s.modernAnswers.m4_neuro = 'yes'; s.modernChips.m4_neuro = ['stroke_tia'];
  s.modernAnswers.m10_diabetes_weight = 'yes'; s.modernChips.m10_diabetes_weight = ['insulin'];
  if (!yesLit('confirmedCVA') || !yesLit('confirmedInsulin')) issues.push('Stroke or insulin of the patient is not shown as chosen');
});

addCase(177, 'v0.65 registered medicines: Georgian names find their groups, unknown names stay unknown', () => baseHealthy(60, 'male', 80, 175, 'P177'), (s, t, r, sum, issues) => {
  const groups = name => [...new Set(api.recognizeMeds(name).found.map(x => x.group))].sort().join('+');
  const want = {
    'კარდიოასპირინი': 'aspirin', 'ასპირინი კარდიო 100 მგ': 'aspirin', 'თრომბო ASS': 'aspirin', 'ასეკლორი': 'aspirin+clopidogrel', 'ასმადა': 'aspirin', 'თრომბოგარდი': 'aspirin', 'კლოპიდ-ასი': 'aspirin+clopidogrel',
    'კლოპიგამა': 'clopidogrel', 'კორბისი 5 მგ': 'beta', 'ბისოგამა': 'beta', 'ემკორი H': 'beta+diuretic', 'ლერდაპრილი': 'acei+ccb', 'ელიქუისი 2,5 მგ': 'xa',
    kardiomagnili: 'aspirin', konkori: 'beta', eliqvisi: 'xa', 'Конкор': 'beta', 'მეტფორმინი': 'antidiab', 'ციტრამონი': 'aspirin'
  };
  Object.keys(want).forEach(n => { if (groups(n) !== want[n]) issues.push(`${n}: ${groups(n)}, expected ${want[n]}`); });
  const other = api.recognizeMeds('ამოქსიცილინი 500 მგ, რაღაცუცი, 5 მგ');
  if (other.found.length || other.other.map(x => x.drug).join() !== 'ამოქსიცილინი 500 მგ' || other.unknown.join() !== 'რაღაცუცი') issues.push('Other / unknown: ' + JSON.stringify(other));
  // The register never takes a group away from the clinic's own list, and every group exists
  const idx = api.getMedsIndex();
  if (idx.names.length < 2000) issues.push('The list is short: ' + idx.names.length);
  idx.names.forEach(n => {
    n.sub.groups.forEach(g => { if (!api.MED_GUIDE[g]) issues.push(`${n.ka}: no such group ${g}`); });
    const got = api.recognizeMeds(n.ka);
    if (got.unknown.length) issues.push('A registered name is not recognised: ' + n.ka);
    const missed = n.sub.groups.filter(g => !got.found.some(x => x.group === g));
    if (missed.length) issues.push(`${n.ka} (${n.sub.ka}): no ${missed.join()}, but ${got.found.map(x => x.group).join() || '-'}`);
    if (/[,;+]/.test(n.ka + n.lat)) issues.push('A name that would be divided: ' + n.ka);
  });
});

addCase(178, 'v0.65 suggestions while typing: Georgian, Latin, Russian, a wrong letter', () => baseHealthy(60, 'male', 80, 175, 'P178'), (s, t, r, sum, issues) => {
  const names = q => api.suggestMeds(q).map(x => x.ka);
  if (names('კ').length) issues.push('One letter already gives offers');
  [['კონკ', 'კონკორი'], ['konk', 'კონკორი'], ['conc', 'კონკორი'], ['конк', 'კონკორი'], ['კარდიოას', 'ასპირინი კარდიო'], ['კორპისი', 'კორბისი'], ['ელიქვ', 'ელიქვისი'], ['ელიქუ', 'ელიქვისი'], ['ბისოპრ', 'ბისოპროლოლი']].forEach(([q, want]) => {
    if (!names(q).includes(want)) issues.push(`${q}: ${names(q).join(', ')}`);
  });
  ['კა', 'as', 'მე', 'პარაცეტ', 'ვიტამინი'].forEach(q => {
    const got = names(q);
    if (!got.length || got.length > 6 || new Set(got).size !== got.length) issues.push(`${q}: ${got.join(', ')}`);
  });
  if (names('ჟჟჟჟჟჟ').length) issues.push('Offers for nonsense');
});

addCase(179, 'v0.65 rows of №34: the text stays the record, old records open as rows', () => baseHealthy(60, 'male', 80, 175, 'P179'), (s, t, r, sum, issues) => {
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  s.officialAnswers.q34 = 'yes';
  s.texts.q34 = 'კარდიომაგნილი 75მგ, მეტფორმინი 500 მგ დილით; ოზემპიკი, კონკორი 2,5 მგ, მაგნე B6';
  if (!same(api.medRows(), [{ name: 'კარდიომაგნილი', dose: '75მგ' }, { name: 'მეტფორმინი', dose: '500 მგ დილით' }, { name: 'ოზემპიკი', dose: '' }, { name: 'კონკორი', dose: '2,5 მგ' }, { name: 'მაგნე B6', dose: '' }])) issues.push('Old text: ' + JSON.stringify(api.medRows()));
  if (!same(api.parseQ34Meds(), ['კარდიომაგნილი 75მგ', 'მეტფორმინი 500 მგ დილით', 'ოზემპიკი', 'კონკორი 2,5 მგ', 'მაგნე B6'])) issues.push('Buttons: ' + api.parseQ34Meds().join(' | '));
  const hash = api.computePayloadHash(s);
  api.medRows();
  if (api.computePayloadHash(s) !== hash || s.medRows.length) issues.push('Reading the rows changed the record');
  api.setMedRows([{ name: 'კონკორი', dose: '2,5 მგ' }, { name: '', dose: '' }, { name: 'ახალი, წამალი', dose: '' }]);
  if (s.texts.q34 !== 'კონკორი 2,5 მგ, ახალი წამალი' || !same(api.medRows(), [{ name: 'კონკორი', dose: '2,5 მგ' }, { name: 'ახალი წამალი', dose: '' }])) issues.push('Rows to text: ' + s.texts.q34);
  // A row whose name ends with a number keeps its division after a reload
  api.setMedRows([{ name: 'რაღაც 5 მგ', dose: 'დილით' }]);
  const back = api.sanitizeV3State(JSON.parse(JSON.stringify(s)));
  if (!same(back.medRows, [{ name: 'რაღაც 5 მგ', dose: 'დილით' }])) issues.push('Reload: ' + JSON.stringify(back.medRows));
  if (api.sanitizeV3State({ ...JSON.parse(JSON.stringify(s)), medRows: 'x' }).medRows.length || api.sanitizeV3State({ ...JSON.parse(JSON.stringify(s)), medRows: [null, { name: 5, dose: {} }] }).medRows.length > 1) issues.push('Damaged rows are kept');
  // Panel: another medicine is named with its substance; A13 knows a registered blood thinner
  api.setMedRows([{ name: 'ასმადა', dose: '75 მგ' }, { name: 'ამოქსიცილინი', dose: '500 მგ' }, { name: 'რაღაცუცი', dose: '' }]);
  const panel = api.renderClinicianDashboard();
  if (!panel.includes('სხვა წამლები:') || !/ჯგუფი ვერ ამოიცნო:<\/span> რაღაცუცი</.test(panel)) issues.push('Panel: other or unknown medicines');
  if (!api.buildPlainTextReport().includes('სხვა წამლები: ამოქსიცილინი 500 მგ') || (api.buildPrintArea('full'), !els.printArea.innerHTML.includes('სხვა წამლები:'))) issues.push('Report or annex: other medicines');
  s.modernAnswers.m9_anticoag = 'no';
  if (!api.buildClinicianSummary().immediate.some(x => x.includes('№34') && x.includes('ასმადა'))) issues.push('A13 "no" against ასმადა is not noticed');
  s.modernAnswers.m9_anticoag = 'yes'; s.modernChips.m9_anticoag = ['aspirin'];
  if (api.buildClinicianSummary().immediate.some(x => x.includes('№34') && x.includes('ასმადა'))) issues.push('ასმადა is asked about although aspirin is ticked');
  s.officialAnswers.q34 = 'no';
  api.clearDependentData('official', 'q34', 'no');
  if (s.texts.q34 || s.medRows.length) issues.push('Rows stay after "no"');
});

addCase(180, 'v0.67 the official questions follow the numbers of the paper form through the steps', () => baseHealthy(50, 'male', 80, 175, 'P180'), (s, t, r, sum, issues) => {
  const nums = api.OFFICIAL_ITEMS.map(i => Number(i.num));
  if (nums.join() !== Array.from({ length: 43 }, (_, i) => i + 1).join()) issues.push('Order of the questions: ' + nums.join());
  const steps = api.OFFICIAL_ITEMS.map(i => i.step);
  if (steps.some((x, i) => i && x < steps[i - 1])) issues.push('A later question stands on an earlier step: ' + steps.join());
});

addCase(181, 'v0.68 A13 / A14: a recognised medicine of №34 is not asked about again', () => baseHealthy(60, 'female', 80, 165, 'P181'), (s, t, r, sum, issues) => {
  const item = id => api.MODERN_ITEMS.find(m => m.id === id);
  const start = list => {
    const x = baseHealthy(60, 'female', 80, 165, 'P181');
    x.officialAnswers.q34 = 'yes'; x.texts.q34 = list;
    delete x.modernAnswers.m9_anticoag; delete x.modernAnswers.m10_diabetes_weight;
    api.setState(x);
    return x;
  };
  let clock = 1000;
  const yes = id => api.answerTap('modern', id, 'yes', clock += 5000);
  const chips = (x, id) => (x.modernChips[id] || []).join();
  const asked = id => [...api.renderModernCard(item(id)).matchAll(/data-chip-id="med:([^"]+)"/g)].map(m => m[1]).join();

  // The owner's example: nothing to ask in A13, two groups are known in A14
  let x = start('ბისეპტოლი 480x2, როზულიპი, უპერიო, მოუნჯარო 5 მგ, მაგნეროტი, იარინა, ფორქსიგა, კარბამაზეპინი');
  if (chips(x, 'm10_diabetes_weight')) issues.push('Ticked before the patient answered');
  yes('m10_diabetes_weight'); yes('m9_anticoag');
  if (chips(x, 'm10_diabetes_weight') !== 'glp1,sglt2' || chips(x, 'm9_anticoag')) issues.push('A14: ' + chips(x, 'm10_diabetes_weight') + ' | A13: ' + chips(x, 'm9_anticoag'));
  if (asked('m9_anticoag') || asked('m10_diabetes_weight')) issues.push('Recognised medicines are asked about: ' + asked('m9_anticoag') + ' | ' + asked('m10_diabetes_weight'));
  if (!api.renderModernCard(item('m10_diabetes_weight')).includes('GLP-1 (მოუნჯარო):') || !api.renderModernCard(item('m10_diabetes_weight')).includes('SGLT-2 აბები (ფორქსიგა):')) issues.push('The last dose does not name the medicine');

  // The patient takes a button off: it does not come back by itself
  api.toggleChip('m10_diabetes_weight', 'sglt2'); api.syncQ34Chips();
  if (chips(x, 'm10_diabetes_weight') !== 'glp1') issues.push('A button taken off came back');
  // The medicine leaves №34: its button and last dose leave too, the patient's own buttons stay
  api.toggleChip('m10_diabetes_weight', 'steroids');
  x.modernChipLastDose['m10_diabetes_weight:glp1'] = 'yesterday';
  x.texts.q34 = 'ფორქსიგა'; api.syncQ34Chips();
  if (chips(x, 'm10_diabetes_weight') !== 'steroids' || x.modernChipLastDose['m10_diabetes_weight:glp1']) issues.push('After removal: ' + chips(x, 'm10_diabetes_weight') + ' ' + JSON.stringify(x.modernChipLastDose));
  // "No" clears, "yes" again finds the same
  api.answerTap('modern', 'm10_diabetes_weight', 'no', clock += 5000);
  if (x.modernChips.m10_diabetes_weight) issues.push('Buttons stay after "no"');
  yes('m10_diabetes_weight');
  if (chips(x, 'm10_diabetes_weight') !== 'sglt2') issues.push('Second "yes": ' + chips(x, 'm10_diabetes_weight'));

  // Unknown names are still asked about; medicines without a button are ticked by name; ointments, eye drops and painkillers do not count
  x = start('რაღაცუცი, კლოპიდ-ასი, კურანტილი, მეტფორმინი 500 მგ, ჰიდროკორტიზონის მალამო, ჰეპარინის მალამო, ციტრამონი, სოლიქვა');
  yes('m9_anticoag'); yes('m10_diabetes_weight');
  if (chips(x, 'm9_anticoag') !== 'aspirin,clopidogrel,med:კურანტილი' || asked('m9_anticoag') !== 'რაღაცუცი,კურანტილი') issues.push('A13: ' + chips(x, 'm9_anticoag') + ' | ' + asked('m9_anticoag'));
  if (chips(x, 'm10_diabetes_weight') !== 'insulin,glp1,med:მეტფორმინი 500 მგ' || asked('m10_diabetes_weight') !== 'რაღაცუცი,მეტფორმინი 500 მგ') issues.push('A14: ' + chips(x, 'm10_diabetes_weight') + ' | ' + asked('m10_diabetes_weight'));
  const now = api.buildClinicianSummary().immediate.join(' | ');
  if (now.includes('კლასი დასაზუსტებელია') || /მალამო|ციტრამონი/.test(now)) issues.push('Clinician: ' + now);

  // More than eight medicines: the ninth is known too
  x = start('ა1, ბ2, გ3, დ4, ე5, ვ6, ზ7, თ8, ქსარელტო 20 მგ'); yes('m9_anticoag');
  if (chips(x, 'm9_anticoag') !== 'doac') issues.push('Ninth medicine: ' + chips(x, 'm9_anticoag'));

  // Metformin alone: insulin is not left open
  x = start('მეტფორმინი'); yes('m10_diabetes_weight');
  if (api.calcRCRI().missingFields && api.calcRCRI().missingFields.some(m => m.includes('ინსულინ'))) issues.push('Metformin leaves insulin open');
  // Contradiction is still shown to the clinician, but not for a painkiller that only sounds like a steroid
  x = start('მოუნჯარო, მედროლგინი'); x.modernAnswers.m10_diabetes_weight = 'no'; x.modernAnswers.m9_anticoag = 'no';
  const lines = api.buildClinicianSummary().immediate.join(' | ');
  if (!lines.includes('მოუნჯარო') || lines.includes('მედროლგინი')) issues.push('Contradiction: ' + lines);

  // The memory of what was ticked is not part of the signed answers, and a damaged one does no harm
  const h = api.computePayloadHash(x); x.q34Ticked = { m9_anticoag: { doac: true } };
  if (api.computePayloadHash(x) !== h) issues.push('q34Ticked changes the signature code');
  if (JSON.stringify(api.sanitizeV3State({ ...JSON.parse(JSON.stringify(x)), q34Ticked: { a: 5, b: { c: 'x', d: true } } }).q34Ticked) !== '{"b":{"d":true}}') issues.push('q34Ticked is not cleaned');
});

addCase(182, 'v0.68 contraceptives: with estrogen and without', () => baseHealthy(30, 'female', 60, 165, 'P182'), (s, t, r, sum, issues) => {
  s.officialAnswers.q34 = 'yes'; s.texts.q34 = 'იარინა, ლაქტინეტი, მირენა, რეგულონი, ფემოსტონი';
  const rows = api.medicationSections().sections.flatMap(x => x.rows);
  const text = drug => (rows.find(x => x.drug === drug) || { text: [] }).text.join(' | ');
  ['იარინა', 'რეგულონი'].forEach(d => { if (!/VTE-ს მაღალი რისკი: განიხილეთ შეჩერება 28 დღით ადრე/.test(text(d)) || !text(d).includes('სუგამადექსის შემდეგ: 7 დღე')) issues.push(d + ': ' + text(d)); });
  ['ლაქტინეტი', 'მირენა'].forEach(d => { if (text(d).includes('VTE') || !text(d).includes('სუგამადექსის შემდეგ: 7 დღე')) issues.push(d + ': ' + text(d)); });
  if (!text('ფემოსტონი').includes('14 დღით ადრე')) issues.push('ფემოსტონი: ' + text('ფემოსტონი'));
});

addCase(183, 'v0.68 Caprini counts estrogen and the drugs its authors name with it (+1, women only)', () => baseHealthy(30, 'female', 60, 165, 'P183'), (s, t, r, sum, issues) => {
  s.clinician.vteSurgeryBand = 'minor'; s.officialAnswers.q34 = 'yes';
  const score = list => { s.texts.q34 = list; api.setState(s); return api.calcVTEScreen(); };
  const none = score('ომეპრაზოლი').score;
  if (none !== 1 || api.getScaleTriggers().vte.reasons.length) issues.push('Without hormones: ' + none);
  ['იარინა', 'Yarina 1 ტაბ', 'რეგულონი', 'ფემოსტონი 2/10', 'ნუვარინგი', 'ტამოქსიფენი 20 მგ', 'ევისტა', 'ფემარა', 'არიმიდექსი', 'ჩასახვის საწინააღმდეგო აბი'].forEach(m => { if (score(m).score !== none + 1) issues.push(m + ' is not counted'); });
  ['ლაქტინეტი', 'მირენა', 'ექსემესტანი', 'ნებიდო', 'რაღაცუცი'].forEach(m => { if (score(m).score !== none) issues.push(m + ' is counted'); });
  const two = score('იარინა, ტამოქსიფენი 20 მგ');
  if (two.score !== none + 1 || !two.usedFactors.includes('ჰორმონული პრეპარატი: იარინა, ტამოქსიფენი (+1)')) issues.push('Two hormones: ' + two.usedFactors.join(' | '));
  if (!api.getScaleTriggers().vte.reasons.some(x => x.includes('იარინა'))) issues.push('The card does not open');
  if (!/data-clin-bool="confirmedEstrogen" data-val="true" data-active="true"/.test(api.renderClinicianDashboard())) issues.push('"დიახ" is not shown as chosen');
  s.officialAnswers.q34 = 'no'; if (api.calcVTEScreen().score !== none) issues.push('Counted although №34 is "no"');
  s.officialAnswers.q34 = 'yes'; s.patient.sex = 'male';
  if (api.calcVTEScreen().score !== none || api.renderClinicianDashboard().includes('confirmedEstrogen')) issues.push('Counted in a man');
});

addCase(184, 'v0.68 two medicines in one row, sound-alike names, second substances', () => baseHealthy(50, 'male', 80, 178, 'P184'), (s, t, r, sum, issues) => {
  const groups = (text, want) => { const got = [...new Set(api.recognizeMeds(text).found.map(x => x.group))].sort().join('+'); if (got !== want) issues.push(`${text}: ${got || '-'}, not ${want || '-'}`); };
  const left = (text, want) => { const got = api.recognizeMeds(text).unknown.join('|'); if (got !== want) issues.push(`${text}: unknown "${got}", not "${want}"`); };
  const item = id => api.MODERN_ITEMS.find(i => i.id === id);
  const ask = (text, id) => { s.officialAnswers.q34 = 'yes'; s.texts.q34 = text; api.setState(s); const q = api.q34For(item(id)); return [...Object.keys(q.buttons), ...q.own].join() + '/' + q.unknown.join(); };
  // An unknown name beside a known medicine is not lost
  [['კონკორი და უცნობოლი', 'უცნობოლი'], ['კონკორი უცნობოლი', 'უცნობოლი'], ['კონკორი (უცნობოლი)', 'უცნობოლი'], ['ასპირინი + უცნობოლი 5 მგ', 'უცნობოლი 5 მგ'], ['Конкор и неизвестин', 'неизвестин']].forEach(x => left(...x));
  // The dose, the form, the time, the reason and the maker are not a medicine
  ['კონკორი 5 მგ დილით და საღამოს', 'ბისოპროლოლი-ტევა 5 მგ ტაბლეტი', 'ლოზაპი 50 მგ წნევის გამო ყოველდღე', 'ტრულისიტი 1.5 მგ კვირაში ერთხელ', 'Энап 10 мг утром и вечером', 'Concor 5 mg tablet every morning', 'ვოლტარენის ემულგელი', 'დეპო-მედროლი'].forEach(x => left(x, ''));
  if (ask('ასპირინი და უცნობოლი', 'm9_anticoag') !== 'aspirin/med:უცნობოლი') issues.push('A13: ' + ask('ასპირინი და უცნობოლი', 'm9_anticoag'));
  // Drops or an ointment in the same row do not hide the tablets, alone they still do not count
  if (ask('ქსარელტო და თვალის წვეთები', 'm9_anticoag') !== 'doac/') issues.push('Drops hide Xarelto');
  if (ask('პრედნიზოლონი და კრემი', 'm10_diabetes_weight') !== 'steroids/') issues.push('A cream hides prednisolone');
  if (ask('ჰიდროკორტიზონის ლოსიონი, ჰიდროკორტიზონის მალამო', 'm10_diabetes_weight') !== '/') issues.push('A lotion counts as a steroid');
  if (ask('ვესელ დუე', 'm9_anticoag') !== 'med:ვესელ დუე/') issues.push('Vessel Due: ' + ask('ვესელ დუე', 'm9_anticoag'));
  if (ask('მეტფორმინი ინსულინრეზისტენტობის გამო', 'm10_diabetes_weight').startsWith('insulin')) issues.push('Insulin resistance is taken for insulin');
  [['კუმადინი', 'warfarin'], ['კორასპინი', 'aspirin'], ['დისგრენი', 'antithrombotic'], ['ტიკლიდი', 'ticlopidine'], ['დეკორტი', 'steroids'], ['მაქსაირი', 'asthma'], ['ფარქსიგა', 'sglt2'], ['ტელმისტა ტრიო', 'acei+ccb+diuretic'], ['ტელმისტა', 'acei'],
    ['ენალაპრილი H', 'acei+diuretic'], ['Diovan HCT', 'acei+diuretic'], ['კონკორ AM', 'beta+ccb'], ['ემპაფლომინი 5/1000', 'antidiab+sglt2'], ['ემპაფლომინი', 'sglt2'], ['დეკო 2000', ''], ['ნიაცინამიდი', ''], ['დიანეალი', ''], ['დიანე', 'contraceptive'],
    ['ნიაცინი', 'fibrate'], ['ზემო წნევა 140', ''], ['დიკლოფენაკ ნატრიუმი', 'nsaid'], ['ეტაციზინი', 'cardiac'], ['T3', 'thyroid']].forEach(x => groups(...x));
});

addCase(185, 'v0.69 a misspelled medicine is shown with the nearest registered name, a combined pill has one line', () => baseHealthy(50, 'male', 80, 178, 'P185'), (s, t, r, sum, issues) => {
  s.officialAnswers.q34 = 'yes';
  const report = text => { s.texts.q34 = text; api.setState(s); return api.buildPlainTextReport(); };
  const unknown = text => (report(text).match(/ჯგუფი ვერ ამოიცნო: (.*)/) || [, ''])[1];
  [['ვარფრინი 5 მგ', 'ვარფარინი'], ['ქსარეტო', 'ქსარელტო'], ['ელიკვიზი', 'ელიქვისი'], ['კონკრი', 'კონკორი'], ['აუგმენტნი', 'აუგმენტინი'], ['ვარფრინი და კონკორი', 'ვარფარინი']].forEach(([text, want]) => {
    if (!unknown(text).includes(`იქნებ „${want}“`)) issues.push(`${text}: ${unknown(text)}`);
  });
  ['რაღაცუცი', 'უცნობოლი', 'წითელი აბები', 'გულის წამალი'].forEach(text => { if (unknown(text) !== text) issues.push(`Guess for nothing: ${unknown(text)}`); });
  // It is only shown: no advice, no answer of A13 changes
  if (report('ვარფრინი').includes('შეწყდეს 5 დღით') || api.recognizeMeds('ვარფრინი').found.length) issues.push('A guess counts as warfarin');
  api.buildPrintArea('full');
  if (!api.renderClinicianDashboard().includes('იქნებ „ვარფარინი“') || !els.printArea.innerHTML.includes('იქნებ „ვარფარინი“')) issues.push('Panel or annex without the nearest name');
  const lines = report('სინჯარდი 5/1000, მეტფორმინი').split('\n').filter(x => /ადრე შეწყდეს|დილით გამოტოვოს/.test(x));
  if (lines.length !== 2 || !/ადრე შეწყდეს: სინჯარდი/.test(lines[0]) || !/დილით გამოტოვოს: მეტფორმინი/.test(lines[1])) issues.push('Synjardy: ' + lines.join(' | '));
});

addCase(186, 'v0.69 the BMI of a child is not measured by the limit of an adult', () => baseHealthy(8, 'male', 26, 128, 'P186'), (s, t, r, sum, issues) => {
  const cachexia = () => /კახექსია/.test(JSON.stringify([api.calcAnthropometrics(), api.calcASA(), api.buildClinicianSummary().immediate]));
  if (r.anthro.bmi !== 15.9 || cachexia() || r.asa.score === 'III') issues.push('A child of 8, BMI 15.9: ' + r.asa.score);
  s.patient.age = '17'; api.setState(s);
  if (cachexia()) issues.push('17 years');
  s.patient.age = '18'; api.setState(s);
  if (!cachexia() || api.calcASA().score !== 'III') issues.push('18 years: the limit must stay');
});

addCase(187, 'v0.69 the same name on the same day without a personal ID: age and sex tell patients apart; BMI once in the calendar', () => baseHealthy(40, 'male', 80, 178, 'P187'), (s, t, r, sum, issues) => {
  const finish = (pid, card, age, sex) => {
    api.resetSession();
    const p = baseHealthy(40, 'male', 80, 178, 'გიორგი ბერიძე');
    Object.assign(p.patient, { personalId: pid, visitDate: '2026-12-21', cardNumber: card, age, sex });
    api.setState(p);
    api.upsertCurrentPatientIntoQueue();
  };
  const cards = () => api.getQueueRecords().map(x => x.data.patient.cardNumber).sort().join();
  const expect = (what, want, list) => { api.setQueueRecords([]); list.forEach(x => finish(...x)); if (cards() !== want) issues.push(`${what}: ${cards()}`); };
  expect('other age, no ID', 'A,B', [['', 'A', '40', 'male'], ['', 'B', '71', 'male']]);
  expect('other age, one ID', 'A,B', [['111', 'A', '40', 'male'], ['', 'B', '71', 'male']]);
  expect('other sex', 'A,B', [['', 'A', '40', 'male'], ['222', 'B', '40', 'female']]);
  expect('new visit with identical demographics', 'A,B', [['', 'A', '40', 'male'], ['333', 'B', '40', 'male']]);
  expect('age was empty', 'A,B', [['', 'A', '', 'male'], ['', 'B', '40', 'male']]);
  api.setQueueRecords([]); api.resetSession();
  const heavy = baseHealthy(40, 'male', 100, 178, 'მძიმე პაციენტი');
  api.setState(heavy); api.upsertCurrentPatientIntoQueue();
  if ((api.renderClinicianQueue().match(/BMI 31\.6/g) || []).length !== 1) issues.push('BMI in the calendar: ' + (api.renderClinicianQueue().match(/BMI 31\.6/g) || []).length);
});

addCase(188, 'v0.70 ASA: an ill patient is not class I, a recent stroke is IV, a painful joint alone is not III', () => baseHealthy(40, 'male', 74, 178, 'P188'), (s, t, r, sum, issues) => {
  const check = (what, want, fn, factor = '') => {
    const x = baseHealthy(40, 'male', 74, 178, 'P188');
    fn(x, x.officialAnswers, x.modernAnswers, x.modernChips, x.clinician);
    api.setState(x);
    const a = api.calcASA();
    if (a.score !== want) issues.push(`${what}: ${a.score} (${a.label}), expected ${want}`);
    if (factor && ![...a.usedFactors, a.label].join('; ').includes(factor)) issues.push(`${what}: no "${factor}" in ${a.usedFactors.join('; ')} ${a.label}`);
  };
  const meds = txt => (x, o) => { o.q34 = 'yes'; x.texts.q34 = txt; };
  const modern = (id, ans, ...chips) => (x, o, m, ch) => { m[id] = ans; ch[id] = chips; };
  check('healthy', 'I', () => {});
  check('hemophilia', 'II', (x, o) => { o.q43 = 'yes'; }, '№43');
  check('anemia', 'II', modern('m14_anemia', 'yes', 'anemia'), 'ანემია A17');
  check('transfusion long ago', 'I', modern('m14_anemia', 'yes', 'transfusion'));
  ['ენალაპრილი 10 მგ', 'ციპრალექსი, ქსანაქსი', 'აზილექტი', 'აურორიქსი', 'მადოპარი', 'Humira', 'Azathioprine', 'Letrozole', 'Мемантин', 'Lyrica', 'Oxycodone 20 mg'].forEach(x => check(x, 'II', meds(x), 'მუდმივი წამალი'));
  ['იბუპროფენი', 'ციტრამონი', 'ომეპრაზოლი', 'Yasmin', 'ვიტამინი C', 'აუგმენტინი', 'ნოშპა', 'რაღაცუცი'].forEach(x => check(x, 'I', meds(x)));
  check('a medicine beside a named disease is not repeated', 'II', (x, o) => { o.q4 = 'yes'; o.q34 = 'yes'; x.texts.q34 = 'ენალაპრილი'; });
  if (api.calcASA().usedFactors.some(x => x.includes('მუდმივი'))) issues.push('The medicine is repeated beside the disease');
  // "I do not know": no class until it is clear; what does not raise the class does not matter
  ['m1_mets', 'm2_cied', 'm3_vte', 'm4_neuro', 'm5_osa', 'm_lung_chronic', 'm_cancer', 'm9_anticoag', 'm10_diabetes_weight', 'm14_anemia'].forEach(id => check(id + ' unknown', null, modern(id, 'unknown'), api.MODERN_ITEMS.find(i => i.id === id).num));
  ['m_allergy_extra', 'm11_prev_anesth'].forEach(id => check(id + ' unknown', 'I', modern(id, 'unknown')));
  check('A7 yes without a detail', null, modern('m_lung_chronic', 'yes'), 'A7');
  check('A11 yes without a detail', null, modern('m_cancer', 'yes'), 'A11');
  check('unknown beside hypertension', 'II', (x, o, m) => { o.q4 = 'yes'; m.m3_vte = 'unknown'; });
  check('A3 cleared by the clinician', 'I', (x, o, m, ch, c) => { m.m3_vte = 'unknown'; c.confirmedDvtPe = false; });
  check('recent stroke', 'IV', modern('m4_neuro', 'yes', 'stroke_recent'), 'ბოლო 3 თვეში');
  if (api.computeTriageSummary(api.getState()).level !== 'high') issues.push('A recent stroke is not red in the calendar');
  check('old stroke', 'III', modern('m4_neuro', 'yes', 'stroke_tia'));
  check('recent stroke refuted', 'I', (x, o, m, ch, c) => { m.m4_neuro = 'yes'; ch.m4_neuro = ['stroke_recent']; c.confirmedCVA = false; });
  check('stairs: joint only', 'II', modern('m1_mets', 'no', 'joint_leg'), 'სახსრის');
  check('stairs: joint and dyspnea', 'III', modern('m1_mets', 'no', 'joint_leg', 'dyspnea'));
  check('stairs: no reason', 'III', modern('m1_mets', 'no'));
});

addCase(189, 'v0.70 ECG beside BNP, exertional symptoms, past cancer in Caprini, menopause, plain tablets in A14', () => baseHealthy(50, 'female', 64, 165, 'P189'), (s, t, r, sum, issues) => {
  const make = (fn, age = 50, sex = 'female') => { const x = baseHealthy(age, sex, 64, 165, 'P189'); fn(x, x.officialAnswers, x.modernAnswers, x.modernChips, x.clinician); api.setState(x); return x; };
  const test = name => (api.suggestedTests().find(x => x.name.startsWith(name)) || { reasons: [] }).reasons.join(', ');
  const later = 'თუ ოპერაცია საშუალო ან მაღალი რისკისაა';
  make((x, o, m, ch) => { m.m2_cied = 'yes'; ch.m2_cied = ['stent']; });
  if (test('ეკგ') !== `იშემიური დაავადება; ${later}`) issues.push('Stent, ECG: ' + test('ეკგ'));
  make((x, o, m, ch) => { m.m2_cied = 'yes'; ch.m2_cied = ['pacemaker']; });
  if (!test('ეკგ').startsWith('კარდიოსტიმულატორი')) issues.push('Pacemaker, ECG: ' + test('ეკგ'));
  make((x, o, m, ch, c) => { m.m2_cied = 'yes'; ch.m2_cied = ['stent']; c.vteSurgeryBand = 'minor'; });
  if (test('ეკგ')) issues.push('Stent, minor surgery, ECG: ' + test('ეკგ'));
  make(() => {}, 70);
  if (test('ეკგ')) issues.push('Age alone, ECG: ' + test('ეკგ'));
  make((x, o) => { o.q1 = 'yes'; o.q5 = 'yes'; });
  if (!test('ეკგ').includes('№1') || test('ეკგ').includes(later)) issues.push('Chest pain and heart disease, ECG: ' + test('ეკგ'));

  const line = () => api.buildClinicianSummary().verify.filter(x => x.includes('კარდიოლოგის კონსულტაცია')).join('|');
  make((x, o) => { Object.assign(o, { q1: 'yes', q1_a: 'yes', q1_b: 'no', q1_c: 'no', q2: 'yes', q2_a: 'yes', q2_b: 'no', q2_c: 'no' }); });
  if (line() !== 'გულის ტკივილი დატვირთვისას (№1ა), ქოშინი კიბეზე ასვლისას (№2ა): კარდიოლოგის კონსულტაცია.') issues.push('Exertion: ' + line());
  make((x, o) => { Object.assign(o, { q1: 'yes', q1_a: 'yes', q1_b: 'yes', q1_c: 'no' }); });
  if (line()) issues.push('Pain at rest has its own line: ' + line());
  make((x, o, m, ch) => { Object.assign(o, { q2: 'yes', q2_a: 'yes', q2_b: 'no', q2_c: 'no' }); m.m1_mets = 'no'; ch.m1_mets = ['dyspnea']; });
  if (line()) issues.push('A1 already says it: ' + line());

  const caprini = () => { const v = api.calcVTEScreen(); return v.usedFactors.filter(x => x.includes('ონკოლოგია')).join('|'); };
  const onco = (...chips) => (x, o, m, ch) => { m.m_cancer = 'yes'; ch.m_cancer = chips; };
  make(onco('mastectomy'));
  if (caprini() !== 'გადატანილი ონკოლოგია (+2)' || !api.getScaleTriggers().vte.active) issues.push('Mastectomy: ' + caprini());
  if (test('ჰემოგლობინი')) issues.push('Past cancer is taken for active: ' + test('ჰემოგლობინი'));
  api.getState().clinician.activeCancerConfirmed = false;
  if (caprini()) issues.push('Refuted cancer: ' + caprini());
  make(onco('mastectomy', 'active_cancer'));
  if (caprini() !== 'აქტიური ონკოლოგია (+2)' || !test('ჰემოგლობინი').includes('ონკოლოგია')) issues.push('Active cancer: ' + caprini());
  make((x, o, m) => { m.m_liver_chronic = 'yes'; });
  if (caprini()) issues.push('Liver disease is no cancer: ' + caprini());

  const cycle = txt => make(x => { x.gyn.lastCycle = txt; }, 48);
  ['მენოპაუზა', 'პოსტმენოპაუზა', 'მენოპაუზა 3 წელია', 'Менопауза', 'menopause', 'Postmenopausal'].forEach(x => {
    cycle(x);
    if (test('ორსულობის') || api.renderQuestionStep(5).includes('card_gyn_lactating')) issues.push('Menopause not read: ' + x);
  });
  ['', '10.12.2026', 'პერიმენოპაუზა', 'perimenopause', 'არ მაქვს მენოპაუზა', 'no menopause'].forEach(x => {
    cycle(x);
    if (!test('ორსულობის') || !api.renderQuestionStep(5).includes('card_gyn_lactating')) issues.push('Taken for menopause: ' + x);
  });

  const red = (txt, ...chips) => { make((x, o, m, ch) => { o.q26 = 'yes'; o.q34 = txt ? 'yes' : 'no'; x.texts.q34 = txt; m.m10_diabetes_weight = 'yes'; ch.m10_diabetes_weight = chips; }); return api.buildClinicianSummary().immediate.some(x => x.includes('კლასი დასაზუსტებელია')); };
  if (red('მეტფორმინი, დიაბეტონი', 'other_pills', 'med:მეტფორმინი', 'med:დიაბეტონი')) issues.push('Metformin is still "class to be clarified"');
  if (!red('', 'other_pills') || !red('უცნობოლი', 'other_pills')) issues.push('An unnamed tablet lost its line');
});

addCase(190, 'v0.70 medicines: rasagiline, nearest name, words that are no medicine; no Spanish endings; Russian count', () => baseHealthy(60, 'male', 80, 178, 'P190'), (s, t, r, sum, issues) => {
  const sections = txt => { const x = baseHealthy(60, 'male', 80, 178, 'P190'); x.officialAnswers.q34 = 'yes'; x.texts.q34 = txt; api.setState(x); return api.medicationSections(); };
  const text = txt => sections(txt).sections.flatMap(x => x.rows).map(x => x.text.join(' ')).join(' ');
  ['აზილექტი', 'რასაგილინი', 'Selegiline'].forEach(x => { if (!text(x).includes('ნევროლოგთან') || text(x).includes('ფსიქიატრ')) issues.push(`${x}: ${text(x)}`); });
  if (!text('აურორიქსი').includes('ფსიქიატრთან')) issues.push('Moclobemide: ' + text('აურორიქსი'));
  const near = sections('ამლადიპინი 5 მგ').unknown.join();
  if (!near.includes('ამლოდიპინი')) issues.push('ამლადიპინი: ' + near);
  ['Конкор 2 дозы', 'инсулин помпа', 'Спирива 2 вдоха', 'insulin pump', 'Ventolin 2 puffs'].forEach(x => { const u = sections(x).unknown; if (u.length) issues.push(`${x}: unknown ${u.join()}`); });
  if (!/Пропущено пунктов в анкете: <strong/.test(html) || /пунктов\. Вернуться/.test(html)) issues.push('Russian count of missing answers');
});

addCase(191, 'v0.71 A6 and A7 divided into six questions; older records are read without loss', () => baseHealthy(50, 'female', 64, 165, 'P191'), (s, t, r, sum, issues) => {
  const ids = ['m_neck_mouth', 'm_lung_chronic', 'm_resp_infection', 'm_liver_chronic', 'm_hemodialysis', 'm_cancer'];
  const nums = ids.map(id => api.MODERN_ITEMS.find(i => i.id === id).num).join();
  if (nums !== 'A6,A7,A8,A9,A10,A11') issues.push('Numbers: ' + nums);
  const set = fn => { const x = baseHealthy(50, 'female', 64, 165, 'P191'); fn(x.modernAnswers, x.modernChips, x); api.setState(x); return x; };
  const cancer = () => api.calcVTEScreen().usedFactors.filter(x => x.includes('ონკოლოგია')).join();
  // Each answer reaches the clinician under its own number, and only that one
  const lines = () => { const b = api.buildClinicianSummary(); return [...b.immediate, ...b.verify].map(x => (/\((A\d+)/.exec(x) || [])[1]).filter(Boolean).join(); };
  [['m_neck_mouth', 'A6', 'I'], ['m_resp_infection', 'A8', 'I'], ['m_liver_chronic', 'A9', 'III'], ['m_hemodialysis', 'A10', 'III']].forEach(([id, num, cls]) => {
    set(m => { m[id] = 'yes'; });
    if (lines() !== num || api.calcASA().score !== cls) issues.push(`${id}: ${lines()} / ${api.calcASA().score}`);
  });
  // Newly found cancer, no treatment yet, no detail chosen: counted, and to be clarified
  set(m => { m.m_cancer = 'yes'; });
  if (cancer() !== 'ონკოლოგია (+2)' || lines() !== 'A11' || !api.getScaleTriggers().vte.active) issues.push('Cancer without a detail: ' + cancer() + ' / ' + lines());
  set((m, ch) => { m.m_cancer = 'yes'; ch.m_cancer = ['past_cancer']; });
  if (cancer() !== 'გადატანილი ონკოლოგია (+2)' || api.calcASA().score !== 'I') issues.push('Past cancer: ' + cancer() + ' / ' + api.calcASA().score);
  // Unanswered: named with the new numbers
  const blank = set(m => { ids.forEach(id => delete m[id]); });
  if (api.getMissingItems().map(x => x.label).join() !== 'A6,A7,A8,A9,A10,A11') issues.push('Open: ' + api.getMissingItems().map(x => x.label).join());
  blank.clinician.manualScales.ariscat = true;
  if (!api.calcARISCAT().missingFields.some(x => x.includes('A8'))) issues.push('ARISCAT does not ask for A8');
  // Three languages
  ['ka', 'ru', 'en'].forEach(l => {
    api.setLang(l);
    ids.map(id => api.tModern(api.MODERN_ITEMS.find(i => i.id === id))).forEach(x => { if (!x.text || (l !== 'ka' && /[ა-ჰ]/.test(JSON.stringify(x)))) issues.push(`${l}: ${JSON.stringify(x)}`); });
  });
  api.setLang('ka');
  // Older records
  const old = (a6, c6, a7, c7, texts = {}) => {
    const x = JSON.parse(JSON.stringify(blank));
    Object.assign(x.modernAnswers, { m6_pulm_airway: a6, m7_organ_onco: a7 });
    Object.assign(x.modernChips, { m6_pulm_airway: c6, m7_organ_onco: c7 });
    Object.assign(x.texts, texts);
    const y = api.migrateV2toV3(x);
    if (y.modernAnswers.m6_pulm_airway || y.modernAnswers.m7_organ_onco) issues.push('The old answer is still there');
    return [ids.map(id => (y.modernAnswers[id] || '-')[0]).join(''), y];
  };
  let [a, y] = old('no', [], 'no', []);
  if (a !== 'nnnnn-') issues.push('Old "no": ' + a);
  [a, y] = old('yes', ['copd', 'home_o2', 'recent_uri'], 'yes', ['dialysis', 'mastectomy'], { m7_organ_onco: 'მარცხენა' });
  if (a !== '-yy-yy' || y.modernChips.m_lung_chronic.join() !== 'copd,home_o2' || y.modernChips.m_cancer.join() !== 'mastectomy' || y.modernChips.m_hemodialysis || y.texts.m_hemodialysis !== 'მარცხენა' || y.texts.m_cancer !== 'მარცხენა' || y.legacyUnverified.length) issues.push('Old "yes": ' + a + JSON.stringify([y.modernChips, y.texts, y.legacyUnverified]));
  [a, y] = old('yes', [], 'yes', ['portacath']);
  if (a !== '------' || y.legacyUnverified.length !== 2 || y.legacyUnverified[1].text !== 'Port-a-Cath') issues.push('Old "yes" without a detail: ' + a + JSON.stringify(y.legacyUnverified));
  const again = JSON.stringify(api.migrateV2toV3(JSON.parse(JSON.stringify(y))));
  if (again !== JSON.stringify(y)) issues.push('Read twice, the record changes');
});

addCase(192, 'v0.72 hemodialysis (A10) opens RCRI and DASI as №19 does, without a point of its own', () => baseHealthy(40, 'male', 74, 178, 'P192'), (s, t, r, sum, issues) => {
  const cards = (kidney, stairs) => {
    const x = baseHealthy(40, 'male', 74, 178, 'P192');
    x.modernAnswers.m_hemodialysis = kidney === 'A10' ? 'yes' : 'no';
    x.officialAnswers.q19 = kidney === '№19' ? 'yes' : 'no';
    x.modernAnswers.m1_mets = stairs;
    api.setState(x);
    const y = api.getScaleTriggers();
    return Object.keys(y).filter(k => y[k].active && !y[k].alwaysOn).join();
  };
  for (const [stairs, want] of [['yes', 'rcri'], ['no', 'rcri,dasi'], ['unknown', 'rcri,dasi']]) {
    for (const k of ['A10', '№19']) if (cards(k, stairs) !== want) issues.push(`${k}, stairs ${stairs}: ${cards(k, stairs)}`);
  }
  if (cards('', 'yes')) issues.push('Opened without a kidney disease');
  cards('A10', 'yes');
  if (!api.getScaleTriggers().rcri.reasons.includes('A10 ჰემოდიალიზი') || api.calcRCRI().provisionalCount !== 0) issues.push('Reason or points: ' + JSON.stringify(api.calcRCRI()));
});

// Every run starts like a new tab, or a reload if the same session storage is supplied.
function visitTab(saved = {}) {
  let now = 10000;
  const elements = {};
  const tab = {
    ...sandbox, window: { scrollTo(){}, devicePixelRatio: 1 },
    document: { ...sandbox.document, getElementById: id => elements[id] ||= makeEl(id) },
    Date: class extends Date { static now() { return now += 1000; } },
    sessionStorage: {
      getItem: k => saved[k] || null,
      setItem(k, v) { if (k === this.blocked) throw new Error('QuotaExceededError'); saved[k] = v; },
      removeItem: k => { delete saved[k]; }
    }
  };
  vm.runInNewContext(scriptMatch[1], tab);
  return { app: tab.window.__TODUA_PREOP_V3__, elements, store: tab.sessionStorage, saved };
}

addCase(193, 'New patient and PIN cannot overwrite a signed namesake, even with an identical or missing ID', () => baseHealthy(40, 'male', 72, 170, 'P193'), (s, t, r, sum, issues) => {
  const { app, elements, saved } = visitTab();
  app.setQueueRecords([]);
  s.patient.personalId = 'TEST193';
  s.signature.signedPayloadHash = app.computePayloadHash(s);
  app.setState(s);
  const first = app.upsertCurrentPatientIntoQueue();
  for (const pid of ['', 'TEST193']) {
    app.resetSession();
    const other = app.defaultState();
    Object.assign(other.patient, { fullName: 'P193', personalId: pid, age: '40', sex: 'male', weight: '95', height: '180' });
    app.setState(other);
    elements.pinInput.value = '1234';
    elements.confirmPin.onclick();
  }
  const rows = app.loadQueue();
  const original = rows.find(x => x.id === first)?.data;
  if (new Set(rows.map(x => x.id)).size !== 3 || !original?.signature.valid || original.patient.weight !== '72') issues.push('A new draft replaced a visit');
  const reloaded = visitTab(saved).app;
  reloaded.getState().patient.weight = '96';
  reloaded.upsertCurrentPatientIntoQueue();
  if (reloaded.loadQueue().length !== 3 || reloaded.loadQueue()[0].data.patient.weight !== '96') issues.push('Reload lost the active visit');
});

addCase(194, 'Failed signing or final save stays retryable, without a completed session or calendar row', () => baseHealthy(40, 'male', 72, 170, 'P194'), (s, t, r, sum, issues) => {
  for (const key of ['todua_preop_iv300_7a_v3', 'todua_preop_queue_v1']) {
    const { app, elements, store, saved } = visitTab();
    app.setQueueRecords([]);
    const draft = JSON.parse(JSON.stringify(s));
    draft.step = 7;
    draft.patient.npoAcknowledged = false;
    Object.assign(draft.signature, { valid: false, signedPayloadHash: '', signedAt: '' });
    app.setState(draft);
    store.blocked = key;
    elements.btnNext.onclick();
    if (draft.step !== 7 || !draft.signature.dataUrl || app.loadQueue().length || !elements.visitSaveError.textContent) issues.push(key + ': signing advanced or lost the drawing');
    store.blocked = null;
    elements.btnNext.onclick();
    if (draft.step !== 8 || !draft.signature.valid || app.loadQueue().length !== 1 || elements.visitSaveError.textContent) issues.push(key + ': signing retry failed');
    elements.chkNpo.checked = true;
    elements.chkNpo.onchange();
    store.blocked = key;
    elements.btnNext.onclick();
    const current = app.getState();
    if (current.patientCompleted || !current.signature.valid || current.step !== 8 || elements.stepContainer.innerHTML.includes('btnBackToEdit')) issues.push(key + ': false success or lost signature');
    const back = visitTab({ ...saved }).app;
    if (back.getState().patientCompleted || back.loadQueue().length !== 1 || back.loadQueue().some(x => x.data.patientCompleted || !x.data.signature.valid)) issues.push(key + ': incomplete save changed the signed record');
    store.blocked = null;
    elements.btnNext.onclick();
    const after = visitTab(saved).app;
    if (!after.getState().patientCompleted || after.loadQueue().length !== 1 || !after.loadQueue()[0].data.patientCompleted) issues.push(key + ': retry did not persist both copies exactly once');
  }
});

addCase(195, 'Visit links only prefill a fresh form, language remains independent', () => baseHealthy(40, 'male', 72, 170, 'P195'), (s, t, r, sum, issues) => {
  sandbox.window.location = { search: '?visit=2030-05-06T10:30&lang=en' };
  try {
    s.patientCompleted = true;
    const draft = api.defaultState();
    draft.patient.fullName = 'P195 draft';
    for (const record of [s, draft]) {
      api.setState(record);
      const before = api.computePayloadHash(record);
      api.applyUrlParams();
      if (record.lang !== 'en' || api.computePayloadHash(record) !== before || record.patient.visitDate || record.patient.visitTime) issues.push('Link changed existing form: ' + record.patient.fullName);
    }
    api.setState(api.defaultState());
    api.applyUrlParams();
    if (api.getState().patient.visitTime !== '10:30') issues.push('New form lost visit prefill');
  } finally { delete sandbox.window.location; }
});

addCase(196, 'Stale signed data cannot print as valid, complete or reopen as completed', () => baseHealthy(40, 'male', 72, 170, 'P196'), (s, t, r, sum, issues) => {
  s.patientCompleted = true;
  s.patient.visitTime = '10:30';
  const copy = () => JSON.parse(JSON.stringify(s));
  const imported = api.migrateV2toV3(copy());
  if (imported.signature.valid || imported.patientCompleted) issues.push('Invalid signature kept completion on load');
  api.setQueueRecords([{ id: 'old', data: copy() }]);
  const queued = api.loadQueue()[0].data;
  if (queued.signature.valid || queued.patientCompleted) issues.push('Calendar trusted stale signature');
  for (const mode of ['official', 'full']) {
    api.setState(copy());
    api.buildPrintArea(mode);
    if (els.printArea.innerHTML.includes('alt="ხელმოწერა"') || els.printArea.innerHTML.includes('ვალიდური (')) issues.push(mode + ': printed stale signature');
  }
  const { app, elements } = visitTab();
  app.setState({ ...copy(), step: 8, patientCompleted: false });
  elements.btnNext.onclick();
  if (app.getState().patientCompleted || app.getState().signature.valid) issues.push('Completed a stale signature');
});

addCase(197, 'Whole-field demographic validation, including comma decimals and translated errors', () => baseHealthy(45, 'male', 72, 170, 'P197'), (s, t, r, sum, issues) => {
  const bad = {
    age: ['45.5', '45,0', '65years', '7e1', '-45', '+45', '4 5', 'abc', [65], true],
    weight: ['72.5.8', '72,5.8', '-72', '72kg', '72.', '.72', '72,', '1e2', '7 2', '72 5', 'NaN', [72]],
    height: ['1.75', '170.1.5', '170cm', '1e2', '-170', '170,', '+170', '1 70', 'Infinity']
  };
  for (const [field, values] of Object.entries(bad)) {
    for (const value of values) {
      const v = api.validateDemographics({ [field]: value });
      if (v[field] !== null || v[field + 'Valid'] || !v[field + 'Error']) issues.push(field + ' accepted ' + JSON.stringify(value));
    }
    const messages = ['ka', 'ru', 'en'].map(lang => api.validateDemographics({ [field]: 'abc' }, lang)[field + 'Error']);
    if (new Set(messages).size !== 3 || messages.some(m => !m)) issues.push('Missing translated error: ' + field);
    const blank = api.validateDemographics({ [field]: '' });
    if (blank[field + 'Valid'] || blank[field + 'Error']) issues.push('Blank must remain missing: ' + field);
  }
  const ok = api.validateDemographics({ age: 45, weight: '72,5', height: '170.5' });
  if (ok.age !== 45 || ok.weight !== 72.5 || ok.height !== 170.5) issues.push('Valid numeric or decimal input lost');
});

addCase(198, 'Malformed values do not score, advance, sign or complete', () => baseHealthy(45, 'male', 72, 170, 'P198'), (s, t, r, sum, issues) => {
  const { app, elements } = visitTab();
  Object.assign(s.patient, { age: '80.5', weight: '72.5.8', height: '170cm' });
  s.signature.signedPayloadHash = app.computePayloadHash(s);
  app.setState(s);
  if (app.calcAnthropometrics().bmi != null || app.calcVTEScreen().provisionalCount || app.getScaleTriggers().cfs.active) issues.push('Invalid input scored');
  if (app.getMissingItems(0).length !== 3 || app.computeCompletion().pct === 100) issues.push('Malformed fields counted as filled');
  elements.btnNext.onclick();
  if (app.getState().step !== 0) issues.push('Next ignored bad fields');
  s.step = 8;
  elements.btnNext.onclick();
  if (s.patientCompleted || s.step !== 0) issues.push('Finish ignored bad fields');
  s.signature.valid = false;
  if (app.confirmSignature()) issues.push('Signed malformed input');
  const legacy = baseHealthy(45, 'male', 72, 170, 'old');
  legacy.patient.weight = '72.5.8';
  legacy.signature.signedPayloadHash = app.computePayloadHash(legacy);
  legacy.patientCompleted = true;
  const back = app.migrateV2toV3(legacy);
  if (back.patientCompleted || back.signature.valid) issues.push('Restored malformed form as complete');
});

addCase(199, 'Invalid v2/v3 imports leave the current form and calendar untouched', () => baseHealthy(45, 'male', 72, 170, 'P199'), (s, t, r, sum, issues) => {
  const { app } = visitTab();
  app.setState(s);
  app.setQueueRecords([]);
  for (const data of [{ answers: {} }, { schemaVersion: 3, officialAnswers: {} }]) {
    const good = { ...data, patient: { age: 42, weight: '75,5', height: '171.5' } };
    if (!app.validateImportedPayload(good).ok) issues.push('Valid import rejected');
    for (const patient of [{ age: '60.5' }, { weight: '-72' }, { weight: 0 }, { height: '171 cm' }, { age: [70] }]) {
      const file = { ...data, patient };
      const result = app.validateImportedPayload(file);
      if (result.ok || !result.reason) issues.push('Accepted ' + JSON.stringify(patient));
      app.applyImportedPayload(file);
    }
  }
  if (app.getState() !== s || app.getQueueRecords().length) issues.push('Bad import changed a visit');
});

function deletionTab() {
  const tab = visitTab();
  const { app, elements } = tab;
  app.setQueueRecords([]);
  for (const name of ['Keep', 'Remove']) {
    app.resetSession();
    const data = baseHealthy(45, 'male', 72, 170, name);
    data.clinician.notes = name + ' note';
    app.setState(data);
    app.upsertCurrentPatientIntoQueue();
  }
  elements.btnOpenClinicianFromDone.onclick();
  elements.pinInput.value = '1234';
  elements.confirmPin.onclick();
  app.buildPrintArea('official');
  return tab;
}

addCase(200, 'New patient clears the active form only and explains calendar retention in all languages', () => api.defaultState(), (s, t, r, sum, issues) => {
  const { app, elements, store, saved } = deletionTab();
  elements.btnReturnPatient.onclick();
  for (const [lang, word] of [['ka', 'კალენდარ'], ['ru', 'календар'], ['en', 'calendar']]) {
    app.setLang(lang);
    elements.btnNewPatient.onclick();
    if (!elements.resetText.textContent.toLowerCase().includes(word)) issues.push(lang + ': calendar retention missing');
    elements.cancelReset.onclick();
  }
  if (!app.getState().signature.valid) issues.push('Cancel changed the form');
  elements.btnNewPatient.onclick();
  store.blocked = 'todua_preop_iv300_7a_v3';
  elements.confirmReset.onclick();
  if (!app.getState().signature.valid) issues.push('Failed reset discarded current form');
  store.blocked = null;
  elements.confirmReset.onclick();
  const back = visitTab(saved).app;
  if (back.getState().patient.fullName || back.getState().encounterId || back.getQueueRecords().length !== 2 || elements.printArea.innerHTML) issues.push('Reset did not preserve only the calendar');
});

addCase(201, 'Confirmed clinician deletion removes only the selected visit, including local copies', () => api.defaultState(), (s, t, r, sum, issues) => {
  const { app, elements, store, saved } = deletionTab();
  if (!elements.btnDeleteVisit?.onclick || !app.renderClinicianDashboard().includes('id="btnDeleteVisit"')) return issues.push('Missing visit deletion');
  const id = app.getState().encounterId;
  elements.btnDeleteVisit.onclick();
  if (!elements.resetText.textContent.includes('Remove')) issues.push('Visit not identified');
  elements.cancelReset.onclick();
  if (app.getQueueRecords().length !== 2 || app.getState().encounterId !== id) issues.push('Cancel deleted a visit');
  elements.btnDeleteVisit.onclick();
  store.blocked = 'todua_preop_queue_v1';
  elements.confirmReset.onclick();
  if (app.loadQueue().length !== 2 || app.getState().encounterId !== id || !elements.resetError.textContent) issues.push('Delete error ignored');
  store.blocked = null;
  elements.confirmReset.onclick();
  const back = visitTab(saved).app;
  const records = back.getQueueRecords();
  if (records.length !== 1 || records[0].data.patient.fullName !== 'Keep' || !records[0].data.signature.valid) issues.push('Wrong record deleted');
  if (back.getState().encounterId || elements.printArea.innerHTML || elements.resetText.textContent.includes('Remove') || JSON.stringify(saved).includes('Remove')) issues.push('Deleted data survived');
});

addCase(202, 'Clear session removes all visits, preserves unrelated storage and returns to patient mode', () => api.defaultState(), (s, t, r, sum, issues) => {
  const { app, elements, store, saved } = deletionTab();
  elements.btnOpenQueue.onclick();
  if (!elements.btnClearSession?.onclick || !app.renderClinicianQueue().includes('id="btnClearSession"')) return issues.push('Missing session deletion');
  saved.unrelated = 'untouched';
  elements.btnClearSession.onclick();
  elements.cancelReset.onclick();
  if (app.getQueueRecords().length !== 2) issues.push('Cancel erased the calendar');
  elements.btnClearSession.onclick();
  store.blocked = 'todua_preop_iv300_7a_v3';
  elements.confirmReset.onclick();
  if (app.loadQueue().length !== 2 || app.getState().patient.fullName !== 'Remove' || !elements.resetError.textContent) issues.push('Failed wipe discarded data');
  store.blocked = null;
  elements.confirmReset.onclick();
  const back = visitTab(saved).app;
  if (saved.unrelated !== 'untouched' || back.getQueueRecords().length || back.getState().mode !== 'patient' || elements.printArea.innerHTML || /Keep|Remove/.test(JSON.stringify(saved))) issues.push('Wipe incomplete or affected another app');
});

// ==================== v0.75 AFTER THE v0.74 CLINICAL AUDIT (203–208) ====================
addCase(203, 'v0.75 ✕ folds a card: score, ASA, calendar, EMR and print stay the same, also after a reload', () => baseHealthy(35, 'male', 70, 175, 'P203'), (s, t, r, sum, issues) => {
  const cases = {
    ariscat: c => Object.assign(c, { spo2Band: 'le90', preopHbUnder10: true, surgeryDuration: 'gt3h', incisionSite: 'peripheral', emergency: false, respInfection30d: false }),
    miniCog: c => Object.assign(c, { miniCogWords: 0, miniCogClock: 0 }),
    vte: c => Object.assign(c, { vteSurgeryBand: 'arthroplasty' }),
    obese: c => Object.assign(c, { beard: true, edentulous: true }),
    rcri: c => Object.assign(c, { confirmedHF: true, highRiskSurgery: true, confirmedIHD: false, creatinineOver2: false }),
    cfs: c => Object.assign(c, { cfsConfirmed: 6 }),
    stopBang: c => Object.assign(c, { neckOver40: true }),
    dasi: (c, x) => { for (let i = 1; i <= 12; i++) x.clinicianDasi['dasi' + i] = 'no'; }
  };
  const seen = x => {
    api.setState(x);
    const row = api.computeTriageSummary(x);
    api.buildPrintArea('full');
    return JSON.stringify([row.level, row.reasons, row.asaLabel, api.buildPlainTextReport(), els.printArea.innerHTML]);
  };
  Object.entries(cases).forEach(([key, fill]) => {
    const x = baseHealthy(35, 'male', 70, 175, 'P203');
    x.clinician.manualScales[key] = true;
    fill(x.clinician, x);
    const before = seen(x);
    if (!api.renderClinicianDashboard().includes(`id="calc_${key}"`)) issues.push(key + ': card not shown');
    x.clinician.manualScales[key] = false;
    if (seen(x) !== before) issues.push(key + ': ✕ changed the results');
    const panel = api.renderClinicianDashboard();
    if (panel.includes(`id="calc_${key}"`) || !panel.includes(`data-toggle-scale="${key}"`)) issues.push(key + ': not folded, or no "+" to open it');
    if (seen(api.migrateV2toV3(JSON.parse(JSON.stringify(x)))) !== before) issues.push(key + ': changed after a reload');
  });
  const empty = baseHealthy(35, 'male', 70, 175, 'P203');
  empty.clinician.manualScales.ariscat = false; api.setState(empty);
  if (api.getScaleTriggers().ariscat.active) issues.push('A card without data must leave the results when closed');
});

addCase(204, 'v0.75 no tidal volume anywhere', () => baseHealthy(35, 'female', 45, 140, 'P204'), (s, t, r, sum, issues) => {
  Object.assign(s.clinician, { spo2Band: 'le90', preopHbUnder10: true, surgeryDuration: 'gt3h', incisionSite: 'peripheral', emergency: false });
  api.buildPrintArea('full');
  const all = [api.renderClinicianDashboard(), api.buildPlainTextReport(), els.printArea.innerHTML, JSON.stringify(api.calcAnthropometrics()), api.calcARISCAT().rec].join('\n');
  if (/(^|[^A-Z])VT([^A-Z]|$)|vtRange|მლ\/კგ/m.test(all)) issues.push('Tidal volume is still shown');
  if (r.anthro.ibw !== 45.5 || !all.includes('IBW 45.5')) issues.push('IBW must stay');
});

addCase(205, 'v0.75 Caprini 2005 in full: every factor adds its own points', () => baseHealthy(30, 'female', 60, 165, 'P205'), (s, t, r, sum, issues) => {
  const points = {
    capPriorSurgery: 1, capSwollenLegs: 1, capIbd: 1, capMi: 1, capChf: 1, capSepsis: 1, capLung: 1, capBedrest: 1, capPostpartum: 1, capObstetric: 1,
    confirmedVaricose: 1, confirmedCopd: 1, confirmedPregnant: 1, confirmedEstrogen: 1,
    capBed72: 2, capCast: 2, capCentralLine: 2, activeCancerConfirmed: 2,
    capFamily: 3, capFvl: 3, capProthrombin: 3, capLupus: 3, capCardiolipin: 3, capHomocysteine: 3, capHit: 3, thrombophiliaConfirmed: 3, confirmedDvtPe: 3,
    capStroke: 5, capFracture: 5, capTrauma: 5, capSpinal: 5
  };
  const score = (fields, sex = 'female', band = 'minor') => {
    const x = baseHealthy(30, sex, 60, 165, 'P205');
    x.clinician.vteSurgeryBand = band;
    fields.forEach(f => { x.clinician[f] = true; });
    api.setState(x);
    return api.calcVTEScreen().score;
  };
  if (score([]) !== 1 || score([], 'female', 'major45') !== 2 || score([], 'female', 'arthroplasty') !== 5) issues.push('Points of the surgery');
  Object.entries(points).forEach(([f, p]) => { if (score([f]) !== 1 + p) issues.push(`${f}: ${score([f])}, expected ${1 + p}`); });
  if (score(['capPostpartum', 'capObstetric'], 'male') !== 1) issues.push('Obstetric factors counted in a man');
  if (score(['capBedrest', 'capBed72']) !== 3) issues.push('Bed rest counted twice');
  if (score(['confirmedPregnant', 'capPostpartum']) !== 2) issues.push('Pregnancy and birth counted twice');
  if (score(['capFracture'], 'female', 'major45') !== 7) issues.push('A fracture and its operation are two factors');
  const shown = sex => { const x = baseHealthy(30, sex, 60, 165, 'P205'); x.clinician.manualScales.vte = true; api.setState(x); return api.renderClinicianDashboard(); };
  const [woman, man] = [shown('female'), shown('male')];
  Object.keys(points).forEach(f => { if (!woman.includes(`data-clin-bool="${f}"`) && !['confirmedPregnant', 'confirmedEstrogen'].includes(f)) issues.push(f + ': no button'); });
  if (man.includes('capPostpartum') || man.includes('capObstetric')) issues.push('Obstetric buttons shown for a man');
  // An answer of the patient is never asked twice
  const hist = baseHealthy(30, 'female', 60, 165, 'P205'); hist.modernAnswers.m3_vte = 'yes'; api.setState(hist);
  if ((api.renderClinicianDashboard().match(/data-clin-bool="confirmedDvtPe" data-val="true"/g) || []).length !== 1) issues.push('DVT/PE asked twice');
  const old = api.migrateV2toV3({ schemaVersion: 3, patient: {}, officialAnswers: {}, clinician: { thrombophiliaConfirmed: true, vteSurgeryBand: 'arthroplasty' } });
  if (old.clinician.capFvl !== null || old.clinician.thrombophiliaConfirmed !== true) issues.push('An older record lost or gained factors');
});

addCase(206, 'v0.75 stroke in A4: Caprini asks if it was within a month; the clinician\'s "no" clears the alerts', () => baseHealthy(50, 'female', 64, 165, 'P206'), (s, t, r, sum, issues) => {
  const x = caseOf((y, c) => { c('m4_neuro', 'stroke_recent'); y.clinician.vteSurgeryBand = 'minor'; });
  let v = api.calcVTEScreen();
  if (v.score !== null || !v.missingFields.some(m => m.startsWith('ინსულტი ბოლო 1 თვეში'))) issues.push('The time of the stroke must be asked');
  x.clinician.capStroke = false; if (api.calcVTEScreen().score === null) issues.push('"No" must complete the score');
  const without = api.calcVTEScreen().score;
  x.clinician.capStroke = true; if (api.calcVTEScreen().score !== without + 5) issues.push('"Yes" must add 5');
  const alert = () => api.buildClinicianSummary().immediate.some(m => m.startsWith('ინსულტი'));
  if (!alert()) issues.push('Stroke alert missing');
  x.clinician.capStroke = null; x.clinician.confirmedCVA = false;
  if (alert() || api.computeTriageSummary(x).level === 'high' || api.calcVTEScreen().score === null) issues.push('A refuted stroke still raises alerts');
  const preg = caseOf(y => { y.gyn.pregnant = 'yes'; y.clinician.confirmedPregnant = false; });
  if (api.buildClinicianSummary().immediate.some(m => m.startsWith('ორსულობა')) || api.computeTriageSummary(preg).level === 'high') issues.push('A refuted pregnancy still raises alerts');
  caseOf(y => { y.gyn.pregnant = ''; y.clinician.confirmedPregnant = true; });
  if (!api.buildClinicianSummary().immediate.some(m => m.startsWith('ორსულობა')) || api.suggestedTests().some(m => m.name === 'ორსულობის ტესტი')) issues.push('A pregnancy confirmed by the clinician is not in the alerts');
});

addCase(207, 'v0.75 calendar names the symptom and the group of the medicine as they are', () => baseHealthy(50, 'female', 64, 165, 'P207'), (s, t, r, sum, issues) => {
  const first = change => api.computeTriageSummary(caseOf(change)).reasons[0];
  const o = (...ids) => x => ids.forEach(id => { x.officialAnswers[id] = 'yes'; });
  [
    ['night pain', 'ღამის ტკივილი', o('q1', 'q1_c')], ['night dyspnea', 'ღამის ქოშინი', o('q2', 'q2_c')], ['both at night', 'ღამის ტკივილი/ქოშინი', o('q1', 'q1_c', 'q2', 'q2_c')],
    ['pain at rest', 'ტკივილი მოსვენებისას', o('q1', 'q1_b')], ['dyspnea at rest', 'ქოშინი მოსვენებისას', o('q2', 'q2_b')],
    ['aspirin', 'ანტიაგრეგანტი', (x, c) => c('m9_anticoag', 'aspirin')], ['clopidogrel', 'ანტიაგრეგანტი', (x, c) => c('m9_anticoag', 'clopidogrel')],
    ['aspirin and warfarin', 'ანტიკოაგულანტი', (x, c) => c('m9_anticoag', 'aspirin', 'warfarin')], ['no name', 'სისხლის გამათხელებელი', (x, c) => c('m9_anticoag')],
    ['aspirin in №34 only', 'ანტიაგრეგანტი', x => { x.officialAnswers.q34 = 'yes'; x.texts.q34 = 'კარდიომაგნილი'; }],
    ['Xarelto in №34 only', 'ანტიკოაგულანტი', x => { x.officialAnswers.q34 = 'yes'; x.texts.q34 = 'ქსარელტო'; }]
  ].forEach(([label, want, change]) => { const got = first(change); if (got !== want) issues.push(`${label}: ${got}`); });
  const asa = chip => { caseOf((x, c) => c('m5_osa', chip)); return api.calcASA().usedFactors.join(); };
  if (asa('snore').includes('OSA') || !asa('cpap').includes('OSA')) issues.push('Snoring alone is not OSA');
});

addCase(208, 'v0.75 a known high minimum is in the calendar, no BNP before minor surgery, insulin of №34 is settled by the clinician', () => baseHealthy(40, 'female', 64, 165, 'P208'), (s, t, r, sum, issues) => {
  const row = change => api.computeTriageSummary(caseOf(change));
  const part = row(x => Object.assign(x.clinician, { spo2Band: 'le90', surgeryDuration: 'gt3h' }));
  if (part.level !== 'moderate' || part.reasons.join() !== 'ARISCAT ≥47') issues.push('Partial ARISCAT: ' + part.level + part.reasons.join());
  if (api.calcARISCAT().score !== null || !api.calcARISCAT().label.includes('მინიმუმ 47')) issues.push('An unfinished score must stay unfinished');
  const cap = row(x => { x.clinician.capFracture = true; });
  if (!cap.reasons.includes('Caprini ≥5')) issues.push('Partial Caprini: ' + cap.reasons.join());
  if (row(x => { x.clinician.spo2Band = '91_95'; }).level !== 'low') issues.push('A small partial score must not colour the row');
  const bnp = (band, age) => { caseOf(x => { lowDasi(x); x.clinician.vteSurgeryBand = band; Object.assign(x.clinician, { creatinineOver2: true, confirmedInsulin: true }); }, { age }); return api.suggestedTests().some(x => x.name.startsWith('BNP')); };
  if (bnp('minor', 60) || bnp('major45', 10) || !bnp('major45', 60)) issues.push('BNP: ' + [bnp('minor', 60), bnp('major45', 10), bnp('major45', 60)]);
  const x = caseOf(y => { y.officialAnswers.q34 = 'yes'; y.texts.q34 = 'ლანტუსი'; Object.assign(y.clinician, { confirmedIHD: false, confirmedHF: false, creatinineOver2: false, highRiskSurgery: false }); });
  if (api.calcRCRI().score !== null || !api.renderClinicianDashboard().includes('data-clin-bool="confirmedInsulin"')) issues.push('Insulin of №34 counted as "no" in RCRI');
  x.clinician.confirmedInsulin = true; if (api.calcRCRI().score !== 1) issues.push('Confirmed insulin');
  x.clinician.confirmedInsulin = false; if (api.calcRCRI().score !== 0) issues.push('Refuted insulin');
});

// ==================== v0.76 STENT OR DEFIBRILLATOR OPENS DASI (209) ====================
addCase(209, 'v0.77 a coronary stent or a defibrillator (A2) opens RCRI and DASI whatever the answer to A1; only the stent is IHD', () => baseHealthy(50, 'female', 64, 165, 'P209'), (s, t, r, sum, issues) => {
  [[['stent'], 'A2 კორონარული სტენტი'], [['icd'], 'A2 დეფიბრილატორი'], [['stent', 'icd'], 'A2 კორონარული სტენტი, დეფიბრილატორი']].forEach(([chips, reason]) => ['yes', 'no', 'unknown'].forEach(a1 => {
    dasiState(50, {}, x => { x.modernAnswers.m1_mets = a1; x.modernAnswers.m2_cied = 'yes'; x.modernChips.m2_cied = chips; });
    const trig = api.getScaleTriggers();
    if (!offered() || !trig.dasi.open) issues.push(`A1 ${a1}: DASI is not offered`);
    if (trig.dasi.reasons.filter(x => x.startsWith('A2')).join() !== reason) issues.push(`A1 ${a1}: ${trig.dasi.reasons.join(' | ')}`);
    if (!trig.rcri.open || api.calcRCRI().usedFactors.some(x => x.includes('IHD')) !== chips.includes('stent')) issues.push(`${chips} A1 ${a1}: RCRI`);
  }));
  [['yes', []], ['yes', ['pacemaker']], ['yes', ['valve']], ['no', ['stent']]].forEach(([a2, chips]) => {
    dasiState(50, {}, x => { x.modernAnswers.m1_mets = 'yes'; x.modernAnswers.m2_cied = a2; x.modernChips.m2_cied = chips; });
    if (offered()) issues.push(`A2 ${a2} ${chips}: DASI must not be offered`);
  });
});

// ==================== v0.77 AFTER THE AUDIT OF 100 INVENTED PATIENTS (210–215) ====================
const guideText = () => api.medicationSections().sections.flatMap(x => x.rows.map(r => `${r.drug}: ${r.text.join('; ')}`)).join(' | ');
const listMeds = (x, ...rows) => { x.officialAnswers.q34 = 'yes'; api.setState(x); api.setMedRows(rows.map(([name, dose]) => ({ name, dose: dose || '' }))); };

addCase(210, 'v0.77 defibrillator: the clinician answers about IHD, ECG and BNP name the device', () => baseHealthy(52, 'male', 80, 178, 'P210'), (s, t, r, sum, issues) => {
  const x = caseOf((y, c) => c('m2_cied', 'icd'), { age: 52, sex: 'male' });
  if (!api.calcRCRI().missingFields.some(f => f.includes('IHD'))) issues.push('IHD must wait for the clinician');
  const tests = () => api.suggestedTests().map(y => `${y.name}: ${y.reasons.join(', ')}`).join(' | ');
  if (/იშემიური/.test(tests()) || (tests().match(/დეფიბრილატორი \(A2\)/g) || []).length !== 3) issues.push('Tests: ' + tests());
  x.clinician.confirmedIHD = true;
  if (!api.calcRCRI().usedFactors.some(f => f.includes('IHD')) || !tests().includes('იშემიური დაავადება')) issues.push('Confirmed IHD is not counted');
});

addCase(211, 'v0.77 aspirin with a stent says only "continue"; Pradaxa with eGFR < 30: no neuraxial block', () => baseHealthy(61, 'male', 80, 178, 'P211'), (s, t, r, sum, issues) => {
  const withStent = caseOf((y, c) => { c('m2_cied', 'stent'); c('m9_anticoag', 'aspirin'); });
  if (!guideText().includes('სტენტი (A2): გაგრძელდეს') || guideText().includes('72 სთ')) issues.push('Chip only: ' + guideText());
  listMeds(withStent, ['კარდიომაგნილი', '75 მგ'], ['პლავიქსი', '75 მგ']);
  if (!guideText().includes('კარდიომაგნილი 75 მგ: სტენტი (A2): გაგრძელდეს |') || !guideText().includes('პლავიქსი 75 მგ: სტენტი: არ შეწყდეს კარდიოლოგის გარეშე; შეწყდეს 5 დღით ადრე')) issues.push('Stent: ' + guideText());
  if (!api.buildPlainTextReport().includes('სტენტი (A2): გაგრძელდეს')) issues.push('Text report');
  listMeds(caseOf(() => {}), ['კარდიომაგნილი', '75 მგ']);
  if (!guideText().includes('შეწყდეს 72 სთ-ით ადრე')) issues.push('No stent: ' + guideText());
  listMeds(caseOf((y, c) => c('m2_cied', 'icd')), ['კარდიომაგნილი', '75 მგ']);
  if (!guideText().includes('შეწყდეს 72 სთ-ით ადრე')) issues.push('A defibrillator is not a stent: ' + guideText());
  listMeds(caseOf(() => {}), ['პრადაქსა', '150 მგ']);
  if (!guideText().includes('eGFR < 30: ნეიროაქსიალური ბლოკი რეკომენდებული არ არის')) issues.push('Pradaxa: ' + guideText());
  listMeds(caseOf(() => {}), ['ელიქვისი', '5 მგ']);
  if (guideText().includes('eGFR')) issues.push('Eliquis: ' + guideText());
});

addCase(212, 'v0.77 malignant hyperthermia says what to prepare and is apart from a difficult intubation', () => baseHealthy(25, 'male', 74, 178, 'P212'), (s, t, r, sum, issues) => {
  const alerts = (...chips) => { const x = caseOf((y, c) => { c('m11_prev_anesth', ...chips); y.texts.m11_prev_anesth = 'ძმას'; }); return [api.buildClinicianSummary().immediate, api.computeTriageSummary(x)]; };
  const [mh, mhRow] = alerts('mh_history');
  if (mh.length !== 1 || !/MH.*\(ძმას\).*სუქცინილქოლინი.*დანტროლენი/.test(mh[0]) || mhRow.reasons[0] !== 'MH' || mhRow.level !== 'high') issues.push('MH: ' + mh.join(' | ') + mhRow.reasons.join());
  const [both, bothRow] = alerts('mh_history', 'difficult_intubation');
  if (both.length !== 2 || bothRow.reasons.slice(0, 2).join() !== 'MH,რთული ინტუბაცია') issues.push('Both: ' + bothRow.reasons.join());
  const [tube] = alerts('difficult_intubation');
  if (tube.length !== 1 || tube[0].includes('დანტროლენი')) issues.push('Intubation: ' + tube.join());
});

addCase(213, 'v0.77 Apfel: two medicines from the first risk factor on', () => baseHealthy(40, 'male', 80, 178, 'P213'), (s, t, r, sum, issues) => {
  [[null, 0], [false, 0], [true, 1]].forEach(([opioids, add]) => [0, 1, 2, 3].forEach(n => {
    caseOf((x, c) => { x.officialAnswers.q39 = n ? 'no' : 'yes'; if (n > 1) c('m11_prev_anesth', 'ponv'); x.patient.sex = n > 2 ? 'female' : 'male'; x.clinician.postopOpioids = opioids; });
    const a = api.calcApfel(), want = ['low', 'moderate', 'moderate', 'high', 'high'][n + add];
    if (a.score !== n + add || a.level !== want || a.rec.includes('2-პრეპარატიანი') !== (want === 'moderate')) issues.push(`${n} opioids ${opioids}: ${a.score} ${a.level} ${a.rec}`);
  }));
});

addCase(214, 'v0.77 notes in the dose field are not unknown medicines; an unknown or misspelled name still is', () => baseHealthy(50, 'female', 64, 165, 'P214'), (s, t, r, sum, issues) => {
  const unknown = (...rows) => { listMeds(caseOf(() => {}, { age: 50 }), ...rows); return api.medicationSections().unknown.join(' | '); };
  const quiet = unknown(['ეუთიროქსი', '50 მკგ, უზმოზე'], ['ომეპრაზოლი', '20 მგ, ჭამამდე'], ['კონკორი', '5 მგ, დოზა გაზარდეს გასულ კვირას'], ['ოზემპიკი', 'სტაბილური დოზა'], ['semaglutide', 'weekly, recent dose escalation']);
  if (quiet) issues.push('Notes: ' + quiet);
  if (!unknown(['აბრაკადაბრინი', '5 მგ უზმოზე']).startsWith('აბრაკადაბრინი')) issues.push('An unknown name must stay');
  if (!unknown(['კონკორი', '5 მგ და ვარფრინი']).includes('ვარფრინი')) issues.push('A misspelled medicine in the dose field must stay');
  listMeds(caseOf(() => {}), ['კონკორი', '5 მგ და ელიქვისი']);
  if (!guideText().includes('ელიქვისი')) issues.push('A medicine in the dose field must be found: ' + guideText());
  const again = api.migrateV2toV3(JSON.parse(JSON.stringify(caseOf(x => { listMeds(x, ['ეუთიროქსი', '50 მკგ, უზმოზე']); }))));
  api.setState(again);
  if (api.medicationSections().unknown.length) issues.push('After loading: ' + api.medicationSections().unknown.join());
});

addCase(215, 'v0.77 under 18 no IBW / LBW / AdjBW; under 65 SNAQ does not open CFS; purulent sputum is ASA II', () => baseHealthy(12, 'male', 40, 150, 'P215'), (s, t, r, sum, issues) => {
  const everywhere = () => { api.buildPrintArea('full'); return [api.renderClinicianDashboard(), api.buildPlainTextReport(), els.printArea.innerHTML]; };
  caseOf(() => {}, { age: 12, sex: 'male', w: 40, h: 150 });
  if (api.calcAnthropometrics().ibw !== null || api.calcAnthropometrics().bmi !== 17.8) issues.push('Weights of a child');
  everywhere().forEach((x, n) => { if (/IBW (null|\d)|null კგ|Devine/.test(x) || (n !== 1 && !x.includes('18 წლამდე არ ითვლება'))) issues.push('Child, output ' + n); });
  caseOf(() => {}, { age: 17, sex: 'male', w: 130, h: 170 });
  if (api.buildClinicianSummary().immediate.some(x => x.includes('AdjBW'))) issues.push('AdjBW is advised to a child');
  caseOf(() => {}, { age: 18, sex: 'male', w: 70, h: 175 });
  if (api.calcAnthropometrics().ibw !== 70.5 || everywhere().some(x => x.includes('18 წლამდე არ ითვლება'))) issues.push('18 is an adult');
  [[64, false], [65, true]].forEach(([age, open]) => { caseOf(x => { x.snaqAnswers.snaq1 = 'yes'; }, { age }); if (api.getScaleTriggers().cfs.open !== open) issues.push(`CFS at ${age}`); });
  const asa = (a, b) => { caseOf(x => Object.assign(x.officialAnswers, { q12: 'yes', q12_a: a, q12_b: b })); return api.calcASA().score; };
  if (asa('no', 'yes') !== 'II' || asa('no', 'no') !== 'I' || asa('yes', 'no') !== 'II') issues.push('ASA with sputum: ' + [asa('no', 'yes'), asa('no', 'no'), asa('yes', 'no')]);
  caseOf(x => { x.modernAnswers.m_resp_infection = 'yes'; });
  if (api.calcASA().score !== 'I') issues.push('A cold within a month sets no class');
});

// ==================== v0.78 AFTER THE SECOND AUDIT OF 100 INVENTED PATIENTS (216–221) ====================
const redList = () => api.buildClinicianSummary().immediate.filter(x => !x.startsWith('ხელმოწერა'));

addCase(216, 'v0.78 surgery type at the top of the panel opens Caprini; without a choice nothing changes', () => baseHealthy(39, 'male', 80, 178, 'P216'), (s, t, r, sum, issues) => {
  const x = caseOf(() => {}, { age: 39, sex: 'male' });
  const selects = () => (api.renderClinicianDashboard().match(/data-clin-select="vteSurgeryBand"/g) || []).length;
  if (selects() !== 1 || !api.renderClinicianDashboard().includes('id="clinSurgeryBand"') || api.getScaleTriggers().vte.open) issues.push('Before the choice: ' + selects());
  x.clinician.vteSurgeryBand = 'major45';
  if (!api.getScaleTriggers().vte.open || selects() !== 2) issues.push('The choice must open Caprini');
  if ((api.renderClinicianDashboard().match(/value="major45" selected/g) || []).length !== 2) issues.push('Both fields must show the same choice');
  Object.assign(x.clinician, { capFracture: true, capCast: true });
  const vte = api.calcVTEScreen();
  if ((vte.score ?? vte.provisionalCount) !== 9) issues.push('Fracture: ' + JSON.stringify(api.calcVTEScreen()));
  caseOf(() => {}, { age: 12, sex: 'male', w: 40, h: 150 });
  if (selects()) issues.push('Under 18 there is no such field');
});

addCase(217, 'v0.78 a misspelled blood thinner is in the red list, a misspelled other medicine is not', () => baseHealthy(70, 'male', 80, 178, 'P217'), (s, t, r, sum, issues) => {
  const red = (name, change = () => {}) => { const x = caseOf(change, { age: 70, sex: 'male' }); listMeds(x, [name, '5 მგ']); return [redList(), api.computeTriageSummary(x), api.calcASA().score]; };
  [['ვარფრინი', 'ვარფარინი'], ['ელიქვსი', 'ელიქვისი'], ['პლავქსი', 'პლავიქსი'], ['კარდიომანგილი', 'კარდიომაგნილი']].forEach(([typed, real]) => {
    const [list, row, asa] = red(typed);
    if (list.length !== 1 || !list[0].includes(`„${typed} 5 მგ“, შესაძლოა ${real} (`)) issues.push(`${typed}: ${list.join(' | ')}`);
    if (row.level !== 'high' || row.reasons[0] !== `შესაძლოა ${real}`) issues.push(`${typed}, calendar: ${row.level} ${row.reasons.join()}`);
    if (asa !== 'I') issues.push(`${typed}: the class must not change, ${asa}`);
  });
  if (red('ვარფრინი', (x, c) => c('m9_anticoag', 'warfarin'))[0].some(x => x.includes('შესაძლოა'))) issues.push('Already ticked in A13');
  if (!red('ვარფრინი', (x, c) => c('m9_anticoag', 'aspirin'))[0].some(x => x.includes('შესაძლოა ვარფარინი'))) issues.push('Another medicine is ticked in A13');
  ['ჯეს პლიუსი', 'აბრაკადაბრინი', 'ამლადიპინი', 'ვარფარინი'].forEach(name => { if (red(name)[0].some(x => x.includes('შესაძლოა'))) issues.push('Not expected for ' + name); });
});

addCase(218, 'v0.78 stent: both waiting times; what concerns the stent is first for P2Y12 medicines', () => baseHealthy(64, 'male', 80, 178, 'P218'), (s, t, r, sum, issues) => {
  const x = caseOf((y, c) => c('m2_cied', 'stent'), { age: 64, sex: 'male' });
  if (!redList().some(y => /6 თვის.*1 თვე.*12 თვის.*3 თვე/.test(y)) || api.computeTriageSummary(x).reasons[0] !== 'სტენტი / DAPT') issues.push('Alert: ' + redList().join(' | '));
  listMeds(x, ['ბრილინტა', '90 მგ'], ['ეფიენტი', '10 მგ']);
  api.medicationSections().sections[0].rows.forEach(y => { if (!y.text[0].startsWith('სტენტი:') || y.text.length !== 3) issues.push(`${y.drug}: ${y.text.join('; ')}`); });
  listMeds(caseOf(() => {}), ['ბრილინტა', '90 მგ']);
  if (!guideText().startsWith('ბრილინტა 90 მგ: შეწყდეს 72 სთ-ით ადრე')) issues.push('No stent: ' + guideText());
  caseOf((y, c) => c('m2_cied', 'icd'));
  if (redList().some(y => y.includes('6 თვის'))) issues.push('A defibrillator is not a stent');
});

addCase(219, 'v0.78 stenosis of a heart valve in the text of №5', () => baseHealthy(55, 'female', 70, 165, 'P219'), (s, t, r, sum, issues) => {
  const red = (text, answer = 'yes') => { const x = caseOf(y => { y.officialAnswers.q5 = answer; y.texts.q5 = text; }, { age: 55 }); return redList().some(y => y.startsWith('სარქვლის სტენოზი (№5)')) && api.computeTriageSummary(x).reasons.includes('სარქვლის სტენოზი'); };
  ['აორტული სარქვლის მძიმე სტენოზი, ჩივილები არ მაქვს', 'აორტის სტენოზი', 'მიტრალური სტენოზი', 'სტენოზი აორტული სარქვლის', 'Стеноз аортального клапана', 'Severe aortic stenosis', 'ჰიპერტენზია; მიტრალური სარქვლის სტენოზი']
    .forEach(x => { if (!red(x)) issues.push('Missed: ' + x); });
  ['საძილე არტერიის სტენოზი', 'კორონარული სტენოზი', 'აორტოკორონარული შუნტირება სტენოზის გამო', 'აორტული სტენოზი არ მაქვს', 'აორტის ანევრიზმა', 'თირკმლის არტერიის სტენოზი', 'სარქვლის პროთეზი', 'стеноз сонной артерии', 'coronary stenosis']
    .forEach(x => { if (red(x)) issues.push('Not a valve: ' + x); });
  if (red('აორტული სტენოზი', 'no')) issues.push('№5 = no');
});

addCase(220, 'v0.78 GLP-1: who may go on is said first; the daily forms are as before', () => baseHealthy(50, 'female', 90, 165, 'P220'), (s, t, r, sum, issues) => {
  const text = name => { listMeds(caseOf(() => {}), [name]); return api.medicationSections().sections[0].rows[0].text; };
  ['ოზემპიკი', 'მოუნჯარო', 'semaglutide'].forEach(x => { const y = text(x); if (!/^დაბალი რისკი \(დოზა სტაბილურია.*შეიძლება გაგრძელდეს$/.test(y[0]) || !/7 დღით/.test(y[1]) || !y.includes('ბოლო 24 სთ: მხოლოდ თხევადი დიეტა')) issues.push(`${x}: ${y.join('; ')}`); });
  if (text('ვიქტოზა').some(x => x.includes('დაბალი რისკი'))) issues.push('Victoza is taken daily');
});

addCase(221, 'v0.78 Medrol, Fiasp, Subutex, Contrave, levodopa are known; a visit without a time stays without it', () => baseHealthy(50, 'male', 80, 178, 'P221'), (s, t, r, sum, issues) => {
  [['მედროლ', 'მედროლი'], ['medrol', 'მედროლი'], ['ფიასპ', 'ფიასპი']].forEach(([typed, want]) => { if (api.suggestMeds(typed)[0]?.ka !== want) issues.push(`${typed}: ${api.suggestMeds(typed).map(x => x.ka).join()}`); });
  [['სუბუტექსი', 'opioid'], ['Subutex', 'opioid'], ['კონტრავი', 'naltrexone'], ['Contrave', 'naltrexone'], ['მედროლი', 'steroids'], ['ფიასპი', 'insulin'], ['მედროლგინი', 'nsaid']].forEach(([name, group]) => {
    listMeds(caseOf(() => {}), [name, '8 მგ']);
    if (!api.medicationGuide().rows.some(x => x.group === group) || api.medicationSections().unknown.length) issues.push(`${name}: ${JSON.stringify(api.medicationGuide())}`);
  });
  listMeds(caseOf(() => {}), ['ლევოდოპა', '100 მგ']);
  if (api.medicationSections().others !== 'ლევოდოპა 100 მგ' || api.medicationSections().unknown.length) issues.push('Levodopa: ' + api.medicationSections().others);
  api.setQueueRecords([]);
  caseOf(x => { x.patient.visitDate = ''; x.patient.visitTime = ''; });
  api.upsertCurrentPatientIntoQueue();
  const saved = api.getQueueRecords()[0];
  if (!saved || api.recordVisit(saved).visitTime !== '' || !api.recordVisit(saved).visitDate) issues.push('Visit without a time: ' + JSON.stringify(saved && api.recordVisit(saved)));
  if (/<title>[^<]*v\d/.test(html)) issues.push('The page title must not hold a version');
});

// ==================== v0.79 AFTER GEMINI'S AUDIT (222–224) ====================
addCase(222, 'v0.79 a combined pill is taken or left out as a whole: one row, one advice', () => baseHealthy(60, 'male', 80, 178, 'P222'), (s, t, r, sum, issues) => {
  const rows = name => { listMeds(caseOf(() => {}), [name, '1 აბი']); return api.medicationSections().sections.flatMap(x => x.rows.map(y => ({ section: x.id, ...y }))); };
  const weigh = '; გულის უკმარისობა ან ცუდად კონტროლირებადი წნევა: გადაწყვიტოს ექიმმა';
  [
    ['ექსფორჟი', 'morning', 'მთლიანად' + weigh], ['კო-პრენესა', 'morning', 'მთლიანად' + weigh], ['ნოლიპრელი', 'morning', 'მთლიანად' + weigh], ['ტრიპლიქსამი', 'morning', 'მთლიანად' + weigh],
    ['ეკვამერი', 'morning', 'მთლიანად' + weigh], ['რავალსიო', 'morning', 'მთლიანად' + weigh], ['არიფამი', 'morning', 'მთლიანად' + weigh], ['ეზევასტინი', 'morning', 'მთლიანად'],
    ['ლოდოზი', 'keep', 'მთლიანად, უეცრად არ შეწყდეს'], ['ნებილეტი პლუსი', 'keep', 'მთლიანად, უეცრად არ შეწყდეს'], ['კონკორ AM', 'keep', 'მთლიანად, უეცრად არ შეწყდეს'],
    ['პრესტილოლი', 'decide', 'აბი დილით გამოტოვოს, ბეტა-ბლოკერი დაინიშნოს ცალკე აბად'],
    ['კონტრავი', 'decide', 'შეწყდეს 48–72 სთ-ით ადრე; დაიგეგმოს მულტიმოდალური ანალგეზია'],
    ['ტრინომია', 'blood', 'ექიმმა შეცვალოს ცალკე აბებით; ასპირინი: შეწყდეს 72 სთ-ით ადრე; ასპირინი: სტენტი, გიდ-ის მძიმე ფორმა ან ცერებროვასკულური დაავადება: გაგრძელდეს']
  ].forEach(([name, section, want]) => {
    const x = rows(name);
    if (x.length !== 1 || x[0].section !== section || x[0].text.join('; ') !== want) issues.push(`${name}: ${JSON.stringify(x)}`);
  });
  listMeds(caseOf((y, c) => c('m2_cied', 'stent')), ['ტრინომია', '1 აბი']);
  if (!guideText().includes('ექიმმა შეცვალოს ცალკე აბებით; ასპირინი: სტენტი (A2): გაგრძელდეს') || guideText().includes('72 სთ')) issues.push('Trinomia with a stent: ' + guideText());
  if (rows('გლიდაპ-M').map(x => x.section).join() !== 'before') issues.push('SGLT-2 with metformin');
  if (rows('ლოზაპი').map(x => x.section + x.text.length).join() !== 'decide2') issues.push('A pill of one substance');
  // No registered pill stands in two lists; a blood thinner stays among the blood thinners
  fs.readFileSync(path.join(__dirname, '../app/assets/meds_ge.tsv'), 'utf8').replace(/\r/g, '').trim().split('\n').map(l => l.split('\t')).filter(l => l[0].includes('+')).forEach(l => {
    const name = l[3].split('|')[0], x = rows(name);
    if (new Set(x.map(y => y.section)).size !== 1) issues.push(`${name}: ${x.map(y => y.section).join()}`);
    if (/aspirin(?!!)|clopidogrel/.test(l[0]) && x[0].section !== 'blood') issues.push(`${name} is not among the blood thinners`);
  });
});

addCase(223, 'v0.79 metamizole need not be stopped; NSAIDs as before; supplements are known by name', () => baseHealthy(50, 'female', 64, 165, 'P223'), (s, t, r, sum, issues) => {
  const see = name => { listMeds(caseOf(() => {}), [name]); return api.medicationSections(); };
  ['ანალგინი', 'სპაზმალგონი', 'Baralgin', 'анальгин'].forEach(x => { const y = see(x).sections; if (y.length !== 1 || y[0].id !== 'keep' || y[0].rows[0].text.join() !== 'შეწყვეტა საჭირო არ არის') issues.push(`${x}: ${JSON.stringify(y)}`); if (api.calcASA().score !== 'I') issues.push(x + ' raises the class'); });
  if (!see('დიკლოფენაკი').sections[0].rows[0].text.join().includes('72 სთ')) issues.push('Diclofenac');
  const ginkgo = see('გინკგო ბილობა');
  if (ginkgo.unknown.length || ginkgo.sections[0].id !== 'before') issues.push('Ginkgo: ' + JSON.stringify(ginkgo));
  ['ომეგა-3', 'ომეგა 3', 'Omega-3', 'თევზის ქონი', 'კალცი D3', 'ვიტრუმი', 'ცენტრუმი'].forEach(x => { const y = see(x); if (y.unknown.length || y.sections.length || !y.others.startsWith(x)) issues.push(`${x}: ${JSON.stringify(y)}`); });
});

addCase(224, 'v0.79 electrolytes with BMI < 16 in adults only', () => baseHealthy(42, 'female', 38, 161, 'P224'), (s, t, r, sum, issues) => {
  const asked = p => { caseOf(() => {}, p); return api.suggestedTests().find(x => x.name === 'ელექტროლიტები'); };
  if (asked({ age: 42, w: 38, h: 161 })?.reasons.join() !== 'BMI 14.7') issues.push('BMI 14.7');
  if (asked({ age: 42, w: 45, h: 161 }) || asked({ age: 8, w: 22, h: 125 })) issues.push('Not expected at BMI 17 or in a child');
});

addCase(225, 'v0.80 aspirin with clopidogrel or dipyridamole in one pill: one time', () => baseHealthy(60, 'male', 80, 178, 'P225'), (s, t, r, sum, issues) => {
  const see = (names, stent) => { listMeds(caseOf((y, c) => { if (stent) c('m2_cied', 'stent'); }), ...names.map(x => [x])); return api.medicationSections().sections.flatMap(x => x.rows.map(y => `${x.id} ${y.drug}: ${y.text.join('; ')}`)); };
  const five = 'შეწყდეს 5 დღით ადრე; ნეიროაქსიალური ბლოკი: შეწყდეს 5–7 დღით ადრე', heart = 'სტენტი: არ შეწყდეს კარდიოლოგის გარეშე', ten = 'შეწყდეს 7–10 დღით ადრე, თუ ექიმი შეწყვეტას გადაწყვეტს';
  ['ასეკლორი', 'დუოპლავინი', 'კლოპიდ-ასი'].forEach(x => {
    if (see([x]).join(' | ') !== `blood ${x}: ${five}; ${heart}`) issues.push(see([x]).join(' | '));
    if (see([x], true).join(' | ') !== `blood ${x}: ${heart}; ${five}`) issues.push('Stent: ' + see([x], true).join(' | '));
  });
  if (see(['აგრენოქსი']).join(' | ') !== `blood აგრენოქსი: ${ten}`) issues.push(see(['აგრენოქსი']).join(' | '));
  if (see(['აგრენოქსი'], true).join(' | ') !== `blood აგრენოქსი: ${heart}; ${ten}`) issues.push('Stent: ' + see(['აგრენოქსი'], true).join(' | '));
  if (see(['კარდიომაგნილი', 'პლავიქსი']).length !== 2) issues.push('Two separate pills keep two rows');
  // Every registered combined pill has one row
  fs.readFileSync(path.join(__dirname, '../app/assets/meds_ge.tsv'), 'utf8').replace(/\r/g, '').trim().split('\n').map(l => l.split('\t')).filter(l => l[0].includes('+'))
    .forEach(l => l.slice(3).forEach(x => { const name = x.split('|')[0]; if (see([name]).length !== 1) issues.push(`${name}: ${see([name]).join(' | ')}`); }));
});

addCase(226, 'v0.81 a major operation opens ARISCAT, a minor one or age alone does not', () => baseHealthy(69, 'male', 70, 178, 'P226'), (s, t, r, sum, issues) => {
  const open = (band, age = 69) => { const x = baseHealthy(age, 'male', 70, 178, 'P226a'); x.clinician.vteSurgeryBand = band; api.setState(x); const y = api.getScaleTriggers().ariscat; return { open: y.open, why: y.reasons.join(), label: api.calcARISCAT() }; };
  if (open(null).open || open('minor').open) issues.push('Opened without a major operation');
  if (!open('major45', 30).open || open('major45').why !== 'დიდი ოპერაცია >45 წთ') issues.push('major45: ' + open('major45').why);
  if (!open('arthroplasty').open || open('arthroplasty').why !== 'ბარძაყის / მუხლის ართროპლასტიკა') issues.push('arthroplasty: ' + open('arthroplasty').why);
  if (open('major45').label.status !== 'incomplete' || open('major45').label.provisionalCount !== 3) issues.push('The surgery type adds no ARISCAT point');
});

addCase(227, 'v0.81 ASA IV: pain at rest with ischemic heart disease; sepsis, infarction and stroke ticked in Caprini', () => baseHealthy(50, 'male', 75, 178, 'P227'), (s, t, r, sum, issues) => {
  const make = f => { const x = baseHealthy(50, 'male', 75, 178, 'P227a'); f(x); api.setState(x); return { asa: api.calcASA(), red: api.buildClinicianSummary().immediate.join(' | '), x }; };
  const pain = (sub, f = () => {}) => make(x => { x.officialAnswers.q1 = 'yes'; ['a', 'b', 'c'].forEach(y => { x.officialAnswers['q1_' + y] = y === sub ? 'yes' : 'no'; }); f(x); }).asa.score;
  const stent = x => { x.modernAnswers.m2_cied = 'yes'; x.modernChips.m2_cied = ['stent']; };
  const said = {
    alone: pain('b'), ihd: pain('b', x => { x.clinician.confirmedIHD = true; }), stent: pain('b', stent),
    stentNo: pain('b', x => { stent(x); x.clinician.confirmedIHD = false; }), effort: pain('a', x => { x.clinician.confirmedIHD = true; }), night: pain('c', x => { x.clinician.confirmedIHD = true; })
  };
  if (JSON.stringify(said) !== JSON.stringify({ alone: 'III', ihd: 'IV', stent: 'IV', stentNo: 'III', effort: 'III', night: 'III' })) issues.push(JSON.stringify(said));
  [['capSepsis', 'სეფსისი'], ['capMi', 'ინფარქტი'], ['capStroke', 'ინსულტი']].forEach(([f, name]) => {
    const y = make(x => { x.clinician[f] = true; });
    if (y.asa.score !== 'IV' || !y.asa.usedFactors[0].startsWith(name)) issues.push(`${f}: ${y.asa.label} ${y.asa.usedFactors}`);
    if (make(x => { x.clinician[f] = false; }).asa.score !== 'I') issues.push(`${f} = no`);
    if (make(x => { x.clinician[f] = true; x.clinician.asaConfirmed = 'III'; }).asa.score !== 'III') issues.push(`${f}: the class confirmed by the clinician wins`);
  });
  if (!make(x => { x.clinician.capSepsis = true; }).red.includes('სეფსისი <1 თვე') || make(() => {}).red.includes('სეფსისი')) issues.push('Red list: sepsis');
  if (make(x => { x.clinician.capFracture = true; }).asa.score !== 'I') issues.push('Another Caprini factor changes no class');
});

addCase(228, 'v0.81 vitamin D in three languages, Nycomed is a maker; spelling of the magnet mode', () => baseHealthy(50, 'female', 64, 165, 'P228'), (s, t, r, sum, issues) => {
  ['Vitamin D3', 'Vitamin D', 'Витамин Д3', 'Витамин Д', 'ვიტამინი D', 'ვიტამინი D3', 'Calcium D3 Nycomed', 'Кальций Д3 Никомед', 'კალცი D3 ნიკომედი'].forEach(x => {
    const y = api.recognizeMeds(x);
    if (y.unknown.length || y.found.length || y.other.length !== 1 || !y.other[0].substance.includes('ვიტამინი D3')) issues.push(`${x}: ${JSON.stringify(y)}`);
  });
  if (!fs.readFileSync(htmlPath, 'utf8').includes('მაგნიტის რეჟიმი')) issues.push('Magnet mode');
});

const capTick = (x, field, value = true) => { api.setState(x); api.setClinicianBool(field, value); return api.getState(); };

addCase(229, 'v0.82 infarction, heart failure and stroke ticked in Caprini count in RCRI, ASA and the red list', () => baseHealthy(45, 'male', 75, 178, 'P229'), (s, t, r, sum, issues) => {
  const no = ['confirmedIHD', 'confirmedHF', 'creatinineOver2', 'highRiskSurgery'];
  const see = () => ({ rcri: api.calcRCRI(), open: api.getScaleTriggers().rcri.open, asa: api.calcASA().score, red: api.buildClinicianSummary().immediate.join(' | ') });
  [['capMi', 'confirmedIHD', 'IV'], ['capChf', 'confirmedHF', 'III'], ['capStroke', 'confirmedCVA', 'IV']].forEach(([cap, same, asa]) => {
    const fresh = () => baseHealthy(45, 'male', 75, 178, 'P229a');
    let x = capTick(fresh(), cap);
    if (!see().open || see().rcri.provisionalCount !== 1 || see().asa !== asa) issues.push(`${cap}: ${see().rcri.label} ${see().asa}`);
    if (see().red.includes('ინსულტი <1 თვე') !== (cap === 'capStroke')) issues.push(`${cap} red: ${see().red}`);
    // The last word counts in both cards: a tick takes away an earlier "no", a later "no" takes away the tick (owner's rule, v0.83)
    x = fresh(); no.forEach(f => { x.clinician[f] = false; }); x.clinician[same] = false;
    if (api.setState(x), see().rcri.score !== 0) issues.push(`${cap}: all denied`);
    x = capTick(x, cap);
    if (x.clinician[same] !== null || see().rcri.score !== 1) issues.push(`${cap} after no: ${see().rcri.label}`);
    x = capTick(x, same, false);
    if (x.clinician[cap] !== null || see().rcri.score !== 0 || see().asa !== 'I' || /ინფარქტი|უკმარისობა|ინსულტი/.test(api.calcVTEScreen().usedFactors) || see().red.includes('ინსულტი')) issues.push(`${cap}, then no: ${see().rcri.label}`);
    // A "no" taken back, or changed to "yes", returns the tick; a tick the clinician took off stays off
    api.setClinicianBool(same, false);
    if (x.clinician[cap] !== true || see().rcri.usedFactors.length !== 1) issues.push(`${cap}: "no" taken back`);
    api.setClinicianBool(same, false); api.setClinicianBool(same, true);
    if (x.clinician[cap] !== true || see().rcri.score !== 1) issues.push(`${cap}: "no" changed to "yes"`);
    api.setClinicianBool(cap, true); api.setClinicianBool(same, false); api.setClinicianBool(same, false);
    if (x.clinician[cap] !== null) issues.push(`${cap}: came back by itself`);
    // Never twice
    x = fresh(); no.forEach(f => { x.clinician[f] = false; }); x.clinician[same] = true;
    if (capTick(x, cap), see().rcri.score !== 1) issues.push(`${cap} counted twice`);
  });
  capTick(baseHealthy(45, 'male', 75, 178, 'P229b'), 'capSepsis');
  if (see().open) issues.push('Sepsis opens RCRI');
  const y = baseHealthy(45, 'male', 75, 178, 'P229c'); y.modernAnswers.m4_neuro = 'yes'; y.modernChips.m4_neuro = ['stroke_recent']; capTick(y, 'capStroke');
  if ((see().red.match(/90 დღით/g) || []).length !== 1) issues.push('A4 and Caprini: one line about the stroke');
});

addCase(230, 'v0.82 insulin, GLP-1 and SGLT-2 written in the text of A14 beside another button', () => baseHealthy(45, 'male', 75, 178, 'P230'), (s, t, r, sum, issues) => {
  const make = (chip, text, f = () => {}) => {
    const x = baseHealthy(45, 'male', 75, 178, 'P230a');
    x.modernAnswers.m10_diabetes_weight = 'yes'; x.modernChips.m10_diabetes_weight = [chip]; x.texts.m10_diabetes_weight = text;
    ['confirmedIHD', 'confirmedHF', 'creatinineOver2', 'highRiskSurgery'].forEach(c => { x.clinician[c] = false; }); f(x); api.setState(x);
    return { rcri: api.calcRCRI(), red: api.buildClinicianSummary().immediate.filter(y => y.startsWith('A14-ის ტექსტში')) };
  };
  let y = make('sglt2', 'Lantus');
  if (y.rcri.status !== 'incomplete' || !y.rcri.missingFields.includes('ინსულინის სტატუსი') || y.red.length !== 1 || !y.red[0].includes('Lantus')) issues.push('Lantus: ' + JSON.stringify(y));
  if (make('sglt2', 'Lantus', x => { x.clinician.confirmedInsulin = true; }).rcri.score !== 1 || make('sglt2', 'Lantus', x => { x.clinician.confirmedInsulin = false; }).rcri.score !== 0) issues.push('Settled by the clinician');
  if (make('insulin', 'Jardiance').red.length !== 1 || make('insulin', 'Ozempic').red.length !== 1) issues.push('Jardiance / Ozempic');
  y = make('sglt2', 'მეტფორმინი');
  if (y.red.length || y.rcri.score !== 0) issues.push('Metformin: ' + JSON.stringify(y));
  if (make('insulin', 'ლანტუსი').red.length) issues.push('Said by the button already');
  if (make('sglt2', 'Lantus', x => { x.officialAnswers.q34 = 'yes'; x.texts.q34 = 'Lantus'; }).red.length) issues.push('Twice: №34 and A14');
});

addCase(231, 'v0.82 the last dose stays with its medicine; A13 is read with the names of №34', () => baseHealthy(60, 'male', 75, 178, 'P231'), (s, t, r, sum, issues) => {
  const change = (item, chip, from, to) => {
    const x = baseHealthy(60, 'male', 75, 178, 'P231a');
    x.officialAnswers.q34 = 'yes'; x.texts.q34 = from; x.modernAnswers[item] = 'yes'; x.modernChips[item] = [];
    api.setState(x); api.syncQ34Chips();
    x.modernChipLastDose[`${item}:${chip}`] = 'yesterday';
    if (item === 'm9_anticoag') x.modernLastDose[item] = 'yesterday';
    x.texts.q34 = to; api.syncQ34Chips();
    return api.buildClinicianSummary().immediate.some(y => y.includes('გუშინ'));
  };
  [['m9_anticoag', 'doac', 'Eliquis', 'Pradaxa'], ['m9_anticoag', 'doac', 'Eliquis', 'ქსარელტო'], ['m9_anticoag', 'clopidogrel', 'Plavix', 'Brilinta'], ['m9_anticoag', 'lmwh', 'Clexane', 'Heparin'], ['m9_anticoag', 'doac', 'Eliquis', 'Warfarin'],
    ['m9_anticoag', 'doac', 'Eliquis', 'ომეპრაზოლი'], ['m10_diabetes_weight', 'glp1', 'Ozempic', 'Trulicity'], ['m10_diabetes_weight', 'glp1', 'Ozempic', 'Rybelsus'], ['m10_diabetes_weight', 'insulin', 'Lantus', 'NovoRapid']].forEach(a => { if (change(...a)) issues.push('Old time: ' + a.slice(2)); });
  [['m9_anticoag', 'doac', 'Eliquis', 'Eliquis 5 mg'], ['m9_anticoag', 'doac', 'Eliquis', 'ელიქვისი'], ['m9_anticoag', 'doac', 'Eliquis', 'ომეპრაზოლი, Eliquis'], ['m10_diabetes_weight', 'insulin', 'Lantus', 'ლანტუსი 20 ერთ.']].forEach(a => { if (!change(...a)) issues.push('Time lost: ' + a.slice(2)); });
  const a13 = q34 => { const x = baseHealthy(60, 'male', 75, 178, 'P231b'); x.officialAnswers.q34 = 'yes'; x.texts.q34 = q34; x.modernAnswers.m9_anticoag = 'yes'; x.modernChips.m9_anticoag = []; api.setState(x); api.syncQ34Chips();
    x.modernChipLastDose['m9_anticoag:lmwh'] = 'yesterday'; const y = api.buildClinicianSummary(); return [y.immediate.find(z => z.includes('(A13')), y.positives.find(z => z.startsWith('A13'))].join(' | '); };
  ['Arixtra', 'ჰეპარინი', 'Prasugrel'].forEach(n => { const y = a13(n); if (y.split(n).length < 3 || /კლექსანი|პლავიქსი \/ ბრილინტა/.test(y)) issues.push(`${n}: ${y}`); });
  if (a13('დუოპლავინი').split('დუოპლავინი').length !== 3) issues.push('One pill twice: ' + a13('დუოპლავინი'));
  const x = baseHealthy(60, 'male', 75, 178, 'P231c'); x.modernAnswers.m9_anticoag = 'yes'; x.modernChips.m9_anticoag = ['lmwh']; api.setState(x);
  if (!api.buildClinicianSummary().immediate.join().includes('კლექსანი / ფრაქსიპარინი')) issues.push('Ticked without a name in №34');
  const h = api.computePayloadHash(x); x.q34Drugs = { m9_anticoag: { doac: ['Apixaban'] } };
  if (api.computePayloadHash(x) !== h) issues.push('q34Drugs changes the signature code');
  if (JSON.stringify(api.sanitizeV3State({ ...JSON.parse(JSON.stringify(x)), q34Drugs: { a: 5, b: { c: 'x', d: ['y'], e: [1] } } }).q34Drugs) !== '{"b":{"d":["y"]}}') issues.push('q34Drugs is not cleaned');
});

addCase(232, 'v0.82 a gel, an ointment or eye drops of heparin, NSAID and steroid get no advice', () => baseHealthy(50, 'male', 75, 178, 'P232'), (s, t, r, sum, issues) => {
  const see = q34 => { const x = baseHealthy(50, 'male', 75, 178, 'P232a'); x.officialAnswers.q34 = 'yes'; x.texts.q34 = q34; api.setState(x); const m = api.medicationSections();
    return { text: m.sections.flatMap(a => a.rows).flatMap(y => y.text).join(), rows: m.sections.flatMap(a => a.rows).map(y => y.drug).join(), others: m.others, unknown: m.unknown.join(), asa: api.calcASA().score, tests: api.suggestedTests().map(y => y.name).join() }; };
  ['ჰეპარინის გელი', 'Heparin gel', 'гепариновая мазь', 'Diclofenac gel', 'დიკლოფენაკი (გელი)', 'ვოლტარენ ემულგელი', 'ჰიდროკორტიზონის მალამო', 'Dexamethasone eye drops', 'Prednisolone drops'].forEach(n => {
    const y = see(n);
    if (y.text || y.unknown || y.asa !== 'I' || y.tests || !(y.rows + y.others).includes(n)) issues.push(`${n}: ${JSON.stringify(y)}`);
  });
  ['Heparin', 'Diclofenac', 'Dexamethasone', 'Advil Liqui-Gels', 'Ibuprofen gel capsules', 'დიკლოფენაკის სანთელი'].forEach(n => { if (!see(n).text) issues.push(n + ': advice lost'); });
  const both = see('Eliquis და დექსამეთაზონის წვეთები');
  if (!both.text.includes('48 სთ') || both.text.includes('სტრეს')) issues.push('Eliquis and drops: ' + JSON.stringify(both));
  if (see('ელიქვისი და ჰეპარინის გელი').text.includes('6 სთ')) issues.push('ელიქვისი and heparin gel');
  if (!see('Dexamethasone და თვალის წვეთები').text.includes('სტრეს')) issues.push('Tablets beside drops');
});

addCase(233, 'v0.82 anemia by Hb, cancer known to the clinician only, exact BMI 16, what the clinician denied', () => baseHealthy(50, 'male', 75, 178, 'P233'), (s, t, r, sum, issues) => {
  const make = (f, h = 178, w = 75) => { const x = baseHealthy(50, 'male', w, h, 'P233a'); f(x); api.setState(x); const y = api.buildClinicianSummary(); return { asa: api.calcASA(), said: [...y.immediate, ...y.verify].join(' | '), tests: JSON.stringify(api.suggestedTests()) }; };
  let y = make(x => { x.clinician.preopHbUnder10 = true; });
  if (y.asa.score !== 'II' || !y.asa.usedFactors.join().includes('Hb ≤10')) issues.push('Hb: ' + y.asa.label);
  if (make(x => { x.clinician.preopHbUnder10 = false; }).asa.score !== 'I') issues.push('Hb = no');
  y = make(x => { x.clinician.activeCancerConfirmed = true; });
  if (/აქტიური ონკოლოგია/.test(y.asa.usedFactors + y.tests) || !y.asa.usedFactors.join().includes('აქტიური ან გადატანილი')) issues.push('Cancer: ' + y.asa.usedFactors);
  [[155, 38.44, 'I'], [160, 40.96, 'I'], [185, 54.76, 'I'], [175, 49, 'I'], [160, 40.95, 'III'], [160, 40.97, 'I']].forEach(([h, w, asa]) => {
    y = make(() => {}, h, w);
    if (y.asa.score !== asa || y.said.includes('BMI < 16') !== (asa === 'III')) issues.push(`${h} / ${w}: ${y.asa.label}`);
  });
  [['m5_osa', ['cpap'], 'confirmedApnea', 'CPAP'], ['m_resp_infection', [], 'respInfection30d', 'რესპირატორული ინფექცია'], ['m3_vte', [], 'confirmedDvtPe', 'DVT / PE']].forEach(([id, chips, field, word]) => {
    const said = v => make(x => { x.modernAnswers[id] = 'yes'; x.modernChips[id] = chips; x.clinician[field] = v; }).said.includes(word);
    if (!said(null) || !said(true) || said(false)) issues.push(`${id}: ${[null, true, false].map(said)}`);
  });
});

addCase(234, 'v0.82 "peri-menopause" with a hyphen or a space; a denied valve stenosis in three languages', () => baseHealthy(44, 'female', 64, 165, 'P234'), (s, t, r, sum, issues) => {
  const test = cycle => { const x = baseHealthy(44, 'female', 64, 165, 'P234a'); x.gyn.lastCycle = cycle; api.setState(x); return JSON.stringify(api.suggestedTests()).includes('ორსულობის'); };
  ['peri-menopause', 'peri menopause', 'პერი-მენოპაუზა', 'პერი მენოპაუზა', 'пери-менопауза', 'pre-menopause', 'პრე – მენოპაუზა'].forEach(x => { if (!test(x)) issues.push('Taken for menopause: ' + x); });
  ['menopause', 'post-menopause', 'postmenopause', 'პოსტ-მენოპაუზა', 'მენოპაუზა', 'постменопауза'].forEach(x => { if (test(x)) issues.push('Menopause not read: ' + x); });
  const stenosis = text => { const x = baseHealthy(60, 'male', 75, 178, 'P234b'); x.officialAnswers.q5 = 'yes'; x.texts.q5 = text; api.setState(x); return api.buildClinicianSummary().immediate.some(y => y.startsWith('სარქვლის სტენოზი')); };
  ['no aortic stenosis', 'without aortic stenosis', 'aortic stenosis excluded', 'aortic stenosis was ruled out', 'aortic valve: no stenosis', 'no evidence of aortic stenosis', 'არ მაქვს აორტის სტენოზი', 'აორტის სტენოზი არ დადასტურდა', 'აორტის სტენოზი გამოირიცხა', 'აორტის სტენოზი გამორიცხულია',
    'აორტის სტენოზი უარყოფილია', 'გამორიცხულია მიტრალური სტენოზი', 'სარქვლის სტენოზის გარეშე', 'митральный стеноз исключен', 'нет аортального стеноза', 'аортального стеноза нет'].forEach(x => { if (stenosis(x)) issues.push('Denied: ' + x); });
  ['aortic stenosis', 'no severe aortic stenosis', 'moderate aortic stenosis, no symptoms', 'aortic stenosis no symptoms', 'aortic stenosis not excluded', 'აორტის სტენოზი არ არის გამორიცხული', 'არ არის გამორიცხული აორტის სტენოზი', 'არ მახსოვს, აორტის სტენოზი', 'აორტის სტენოზი არ მაწუხებს',
    'აორტის სტენოზი გამოირიცხოს', 'ინფარქტი არ მქონია, აორტის სტენოზი', 'аортальный стеноз не исключен', 'аортальный стеноз не оперирован', 'არ მაქვს დიაბეტი; აორტის სტენოზი'].forEach(x => { if (!stenosis(x)) issues.push('Missed: ' + x); });
});

const A13_ITEM = api.modernItem('m9_anticoag');
const q34Patient = (id, q34, item) => { const x = baseHealthy(60, 'male', 75, 178, id); x.officialAnswers.q34 = 'yes'; x.texts.q34 = q34; if (item) { x.modernAnswers[item] = 'yes'; x.modernChips[item] = []; } api.setState(x); if (item) api.syncQ34Chips(); return x; };

addCase(235, 'v0.83 a medicine added under the same button: the time of the last dose is asked again', () => baseHealthy(60, 'male', 75, 178, 'P235'), (s, t, r, sum, issues) => {
  const kept = (item, chip, from, to) => { const x = q34Patient('P235a', from, item); api.setChipDose(item, chip, 'yesterday'); x.texts.q34 = to; api.syncQ34Chips(); return api.buildClinicianSummary().immediate.some(y => y.includes('გუშინ')); };
  [['m9_anticoag', 'doac', 'Eliquis', 'Eliquis, Xarelto'], ['m10_diabetes_weight', 'insulin', 'Lantus', 'Lantus, NovoRapid'], ['m10_diabetes_weight', 'insulin', 'Lantus, NovoRapid', 'Lantus, Humalog']].forEach(a => { if (kept(...a)) issues.push('Old time: ' + a.slice(2)); });
  [['m9_anticoag', 'doac', 'Eliquis', 'Eliquis, ომეპრაზოლი'], ['m9_anticoag', 'doac', 'Eliquis', 'ელიქვისი 5 მგ'], ['m10_diabetes_weight', 'insulin', 'Lantus, NovoRapid', 'Lantus']].forEach(a => { if (!kept(...a)) issues.push('Time lost: ' + a.slice(2)); });
});

addCase(236, 'v0.83 one combined pill has one question and one time of the last dose', () => baseHealthy(60, 'male', 75, 178, 'P236'), (s, t, r, sum, issues) => {
  const card = () => api.renderModernCard(A13_ITEM);
  const asked = () => new Set((card().match(/data-chip-dose-key="[^"]+"/g) || [])).size;
  ['DuoPlavin', 'CoPlavix', 'დუოპლავინი', 'Aseklor'].forEach(n => {
    const x = q34Patient('P236a', n, 'm9_anticoag');
    if (asked() !== 1 || !card().includes(`ბოლო მიღება — ${n}:`)) issues.push(`${n}: ${asked()} questions`);
    api.setChipDose('m9_anticoag', 'aspirin', 'today');
    if (x.modernChipLastDose['m9_anticoag:aspirin'] !== 'today' || x.modernChipLastDose['m9_anticoag:clopidogrel'] !== 'today') issues.push(n + ': ' + JSON.stringify(x.modernChipLastDose));
    if ((api.buildClinicianSummary().immediate.join().match(/დღეს/g) || []).length !== 1) issues.push(n + ': the time is not said once');
    api.setChipDose('m9_anticoag', 'aspirin', 'today');
    if (Object.values(x.modernChipLastDose).some(Boolean)) issues.push(n + ': a second tap does not clear it');
  });
  ['Aspirin, Plavix', 'Aspirin and Plavix', 'DuoPlavin, Aspirin'].forEach(n => {
    const x = q34Patient('P236b', n, 'm9_anticoag');
    api.setChipDose('m9_anticoag', 'aspirin', 'today'); api.setChipDose('m9_anticoag', 'clopidogrel', 'yesterday');
    if (asked() !== 2 || x.modernChipLastDose['m9_anticoag:aspirin'] !== 'today' || x.modernChipLastDose['m9_anticoag:clopidogrel'] !== 'yesterday') issues.push(`${n}: ${asked()} ${JSON.stringify(x.modernChipLastDose)}`);
  });
});

addCase(237, 'v0.83 a gel and tablets in one row; the form in brackets; capsules of another medicine', () => baseHealthy(50, 'male', 75, 178, 'P237'), (s, t, r, sum, issues) => {
  const groups = n => { const y = api.recognizeMeds(n); if (y.unknown.length) issues.push(`${n}: unknown ${y.unknown}`); return y.found.filter(x => x.group !== 'eye').map(x => x.group).join(); };
  const want = {
    'Prednisolone drops and Prednisolone tablets': 'steroids', 'Prednisolone tablets and Prednisolone drops': 'steroids', 'Heparin gel and Heparin IV': 'heparin', 'Diclofenac gel and Diclofenac tablets': 'nsaid',
    'დექსამეთაზონის წვეთები და მედროლი': 'steroids', 'ინსულინი ლანტუსი': 'insulin',
    'Dexamethasone (eye drops)': '', 'დექსამეთაზონი (თვალის წვეთები)': '', 'Дексаметазон (глазные капли)': '', 'Heparin (topical gel)': '', 'Diclofenac (1% gel)': '', 'Prednisolone ophthalmic drops': '',
    'Heparin gel and Gabapentin capsules': 'antiepileptic', 'Omeprazole capsules და ჰეპარინის გელი': 'gastric', 'Diclofenac gel and Omeprazole capsules': 'gastric', 'Ibuprofen gel capsules': 'ibuprofen'
  };
  Object.entries(want).forEach(([n, g]) => { const got = groups(n); if (g === 'antiepileptic' ? /heparin/.test(got) : got !== g) issues.push(`${n}: ${got || '-'}`); });
  q34Patient('P237a', 'Prednisolone drops and Prednisolone tablets');
  const m = api.medicationSections();
  if (m.sections.flatMap(a => a.rows).map(x => x.drug).join() !== 'Prednisolone tablets' || !m.others.includes('Prednisolone drops')) issues.push('Rows: ' + JSON.stringify(m));
});

addCase(238, 'v0.83 valve stenosis that is not treated, operated or felt is still a stenosis', () => baseHealthy(60, 'male', 75, 178, 'P238'), (s, t, r, sum, issues) => {
  const stenosis = text => { const x = baseHealthy(60, 'male', 75, 178, 'P238a'); x.officialAnswers.q5 = 'yes'; x.texts.q5 = text; api.setState(x); return api.buildClinicianSummary().immediate.some(y => y.startsWith('სარქვლის სტენოზი')); };
  ['Severe aortic stenosis not treated', 'aortic stenosis not yet operated', 'mitral stenosis not corrected', 'aortic stenosis not causing symptoms', 'aortic stenosis no intervention yet', 'აორტის მძიმე სტენოზი არ არის ნამკურნალები', 'აორტის სტენოზი არ მკურნალობს',
    'მიტრალური სტენოზი არ არის ოპერირებული', 'აორტის სტენოზი არ მაქვს ნამკურნალები', 'არ მაქვს აორტის სტენოზი ნამკურნალები', 'аортальный стеноз не лечили', 'митральный стеноз не устранён', 'no aortic stenosis, moderate mitral stenosis', 'aortic stenosis not confirmed yet'].forEach(x => { if (!stenosis(x)) issues.push('Missed: ' + x); });
  ['აორტის სტენოზი არ მაქვს', 'აორტის სტენოზი არ მაქვს, წნევა მაქვს', 'აორტის სტენოზი არ არის', 'აორტის სტენოზი არ არის დადასტურებული', 'აორტის სტენოზი არ აღენიშნება', 'aortic stenosis: no', 'aortic stenosis not found', 'aortic stenosis was not confirmed', 'aortic stenosis denied', 'No signs of aortic stenosis',
    'aortic valve without stenosis', 'аортальный стеноз не выявлен', 'аортальный стеноз - нет', 'нет признаков аортального стеноза'].forEach(x => { if (stenosis(x)) issues.push('Denied: ' + x); });
});

addCase(239, 'v0.83 a name written only in the text of A13 is in the red list', () => baseHealthy(60, 'male', 75, 178, 'P239'), (s, t, r, sum, issues) => {
  const red = (chips, text, q34) => { const x = baseHealthy(60, 'male', 75, 178, 'P239a'); if (q34) { x.officialAnswers.q34 = 'yes'; x.texts.q34 = q34; } x.modernAnswers.m9_anticoag = 'yes'; x.modernChips.m9_anticoag = chips; x.texts.m9_anticoag = text; chips.forEach(c => { x.modernChipLastDose['m9_anticoag:' + c] = 'today'; }); api.setState(x);
    return api.buildClinicianSummary().immediate.find(y => y.includes('(A13')); };
  [[['lmwh'], 'Arixtra', undefined, '(A13: Arixtra)', '(Arixtra: დღეს)'], [['clopidogrel'], 'Prasugrel', undefined, '(A13: Prasugrel)', '(Prasugrel: დღეს)'], [['doac'], 'ელიქვისი', 'Eliquis', '(A13: Eliquis)', '(Eliquis: დღეს)'],
    [[], 'Eliquis', undefined, '(A13: Eliquis)', 'უცნობია'], [['lmwh'], 'არ მახსოვს', undefined, '(A13: კლექსანი / ფრაქსიპარინი)', 'დღეს']].forEach(([chips, text, q34, ...want]) => {
    const y = red(chips, text, q34);
    if (want.some(w => !y.includes(w))) issues.push(`${text}: ${y}`);
  });
});

addCase(240, 'v0.83 a doubtful menopause is not menopause', () => baseHealthy(46, 'female', 64, 165, 'P240'), (s, t, r, sum, issues) => {
  const said = cycle => { const x = baseHealthy(46, 'female', 64, 165, 'P240a'); x.gyn.lastCycle = cycle; api.setState(x); return api.menopauseReported(); };
  ['possible menopause', 'მენოპაუზა?', 'менопауза?', 'menopause uncertain', 'ალბათ მენოპაუზა', 'მგონი მენოპაუზა მაქვს', 'возможно менопауза', 'მენოპაუზა ჯერ არა'].forEach(x => { if (said(x)) issues.push('Taken for certain: ' + x); });
  ['მენოპაუზა', 'მენოპაუზა 2 წელია', 'menopause since 2020', 'постменопауза', 'კლიმაქსი'].forEach(x => { if (!said(x)) issues.push('Not read: ' + x); });
});

addCase(241, 'v0.84 outside preop.drx.ge a finished form is sent nowhere; the texts of sending in three languages', () => baseHealthy(50, 'male', 75, 178, 'P241'), (s, t, r, sum, issues) => {
  const id = api.upsertCurrentPatientIntoQueue({ patientCompleted: true });
  if (!id || api.sendState() !== '') issues.push('Sending outside the site: ' + api.sendState());
  if ((html.match(/\bfetch\(/g) || []).length !== 1 || !html.includes("window.location.hostname === 'preop.drx.ge' ? 'https://preop-api.drx.ge' : ''")) issues.push('Only callServer may use the network, only on the site');
  ['doneThanks', 'sendNow', 'sendDone', 'sendFail', 'sendAgain', 'reviewServer'].forEach(k => { if ((html.match(new RegExp(`^\\s+${k}: '`, 'gm')) || []).length !== 2) issues.push('Not in Russian and English: ' + k); });
});

// ==================== v0.85 THE CLINIC'S OWN CARDIAC ALGORITHM (242–246) ====================
const cardiac = () => {
  const list = api.suggestedTests();
  const of = name => { const x = list.find(y => y.name.startsWith(name)); return x ? x.reasons.join(', ') : ''; };
  return { card: of('კარდიოლოგის კონსულტაცია'), echo: of('ექოკარდიოგრაფია'), bnp: of('BNP'), trop: of('ტროპონინი'), then: (list.find(y => y.name.startsWith('BNP')) || {}).then || '' };
};
const LATER = 'თუ ოპერაცია საშუალო ან მაღალი რისკისაა';
const highDasi = s => { for (let i = 1; i <= 12; i++) s.dasiAnswers['dasi' + i] = 'yes'; };

addCase(242, 'v0.85 step 1: RCRI 3; RCRI 2 with a heart disease or from 65; any other RCRI 2 by the risk of surgery', () => baseHealthy(50, 'male', 75, 178, 'P242'), (s, t, r, sum, issues) => {
  const kidneyInsulin = { creatinineOver2: true, confirmedInsulin: true };
  const say = (what, p, clinician, want, dasiOpen) => {
    caseOf(y => { y.modernAnswers.m1_mets = 'yes'; Object.assign(y.clinician, clinician); }, p);
    const got = cardiac().card;
    if (got !== want) issues.push(`${what}: ${got || '-'}`);
    if (api.getScaleTriggers().dasi.triggered !== dasiOpen) issues.push(`${what}: DASI ${api.getScaleTriggers().dasi.reasons}`);
  };
  say('RCRI 3', { age: 50 }, { ...kidneyInsulin, highRiskSurgery: true }, 'RCRI 3+', true);
  say('RCRI 2, IHD', { age: 50 }, { confirmedIHD: true, confirmedInsulin: true }, `RCRI 2+; ${LATER}`, true);
  say('RCRI 2 at 65', { age: 65 }, kidneyInsulin, `RCRI 2+; ${LATER}`, true);
  say('RCRI 2 at 64, surgery unknown', { age: 64 }, kidneyInsulin, 'RCRI 2+, თუ ოპერაცია მაღალი რისკისაა', false);
  say('RCRI 2 at 64, not high risk', { age: 64 }, { ...kidneyInsulin, highRiskSurgery: false }, '', false);
  say('RCRI 2 with high-risk surgery', { age: 64 }, { confirmedInsulin: true, highRiskSurgery: true }, 'RCRI 2+', true);
  say('RCRI 1, IHD', { age: 64 }, { confirmedIHD: true }, '', false);
  say('healthy at 70', { age: 70 }, {}, '', false);
  say('RCRI 3, minor surgery', { age: 70 }, { ...kidneyInsulin, confirmedIHD: true, vteSurgeryBand: 'minor' }, '', false);
  say('RCRI 3, a child', { age: 14 }, { ...kidneyInsulin, confirmedIHD: true }, '', false);
  const none = { confirmedIHD: false, confirmedHF: false, confirmedCVA: false, highRiskSurgery: false };
  caseOf(y => Object.assign(y.clinician, none, kidneyInsulin), { age: 50 });
  if (api.calcRCRI().score !== 2 || api.calcRCRI().rec.includes('კარდიოლოგის კონსულტაცია')) issues.push('Card, RCRI 2 outside step 1: ' + api.calcRCRI().rec);
  caseOf(y => Object.assign(y.clinician, none, kidneyInsulin), { age: 70 });
  if (!api.calcRCRI().rec.includes('კარდიოლოგის კონსულტაცია და DASI')) issues.push('Card, RCRI 2 at 70: ' + api.calcRCRI().rec);
});

addCase(243, 'v0.85 low DASI: cardiologist, echo, BNP and troponin whatever RCRI is; an empty DASI is asked for', () => baseHealthy(50, 'male', 75, 178, 'P243'), (s, t, r, sum, issues) => {
  const at = (p, change) => { caseOf(change, p); return cardiac(); };
  let x = at({ age: 70 }, lowDasi);
  if (x.card !== `DASI 4.5; ${LATER}` || x.echo !== x.card || !x.bnp.startsWith('DASI 4.5') || x.trop !== x.card) issues.push('RCRI 0, low DASI: ' + JSON.stringify(x));
  if (!api.calcDASI().rec.includes('კარდიოლოგის კონსულტაცია, ექო, BNP')) issues.push('DASI card: ' + api.calcDASI().rec);
  x = at({ age: 40 }, lowDasi);
  if (!x.card || !x.echo || !x.bnp || !x.trop) issues.push('Low DASI at 40: ' + JSON.stringify(x));
  x = at({ age: 70 }, highDasi);
  if (x.card || x.echo || x.trop || !x.bnp) issues.push('High DASI at 70: ' + JSON.stringify(x));
  const exact = (...ids) => at({ age: 70 }, y => { for (let i = 1; i <= 12; i++) y.dasiAnswers['dasi' + i] = ids.includes(i) ? 'yes' : 'no'; });
  if (!exact(5, 8, 9, 11, 12).echo || api.calcDASI().score !== 34) issues.push('DASI 34 is low: ' + api.calcDASI().score);
  if (exact(5, 8, 10, 11, 12).echo || api.calcDASI().score !== 34.75) issues.push('DASI 34.75 is not low: ' + api.calcDASI().score);
  [y => { y.clinician.vteSurgeryBand = 'minor'; }, y => { y.patient.age = '14'; }].forEach((f, i) => {
    x = at({ age: 70 }, y => { lowDasi(y); f(y); });
    if (x.card || x.echo || x.bnp || x.trop || api.calcDASI().rec) issues.push(`Minor surgery / child ${i}: ` + JSON.stringify(x));
  });
  const step = y => Object.assign(y.clinician, { confirmedIHD: true, confirmedHF: true, highRiskSurgery: true });
  x = at({ age: 60 }, step);
  if (!x.echo.includes('შეავსეთ DASI (RCRI 3+)') || x.trop) issues.push('Empty DASI: ' + JSON.stringify(x));
  x = at({ age: 60 }, y => { step(y); highDasi(y); });
  if (x.echo || x.trop || x.card !== 'RCRI 3+') issues.push('RCRI 3, high DASI: ' + JSON.stringify(x));
  if (!x.then.includes('კარდიოლოგი, ექო, მკურნალობის ოპტიმიზაცია ± ტროპონინი ოპერაციიდან 24 და 48 სთ-ში')) issues.push('High BNP: ' + x.then);
});

addCase(244, 'v0.85 cardiologist: symptoms and valve stenosis before any surgery, stent, valve and devices not before a minor one', () => baseHealthy(50, 'male', 75, 178, 'P244'), (s, t, r, sum, issues) => {
  const card = (band, change) => { caseOf((y, c) => { change(y, c, y.officialAnswers); y.clinician.vteSurgeryBand = band; }, { age: 50 }); return cardiac().card; };
  const symptoms = [
    ['heart pain', (y, c, o) => { o.q1 = 'yes'; o.q1_a = 'yes'; }, 'გულის ტკივილი (№1)'], ['at night', (y, c, o) => { o.q1 = 'yes'; o.q1_c = 'yes'; }, 'გულის ტკივილი (№1)'],
    ['dyspnea', (y, c, o) => { o.q2 = 'yes'; o.q2_a = 'yes'; }, 'ქოშინი (№2)'], ['arrhythmia', (y, c, o) => { o.q3 = 'yes'; }, 'არითმია (№3)'],
    ['A1 pain', y => { y.modernAnswers.m1_mets = 'no'; y.modernChips.m1_mets = ['chest_pain']; }, 'გულმკერდის ტკივილი დატვირთვისას (A1)'],
    ['stenosis', (y, c, o) => { o.q5 = 'yes'; y.texts.q5 = 'აორტის სტენოზი'; }, 'სარქვლის სტენოზი (№5)']
  ];
  symptoms.forEach(([what, f, want]) => [null, 'minor', 'major45'].forEach(band => { const got = card(band, f); if (got !== want) issues.push(`${what}, ${band}: ${got || '-'}`); }));
  [['stent', 'კორონარული სტენტი (A2)'], ['valve', 'ხელოვნური სარქველი (A2)'], ['pacemaker', 'კარდიოსტიმულატორი (A2)'], ['icd', 'დეფიბრილატორი (A2)']].forEach(([chip, label]) => {
    const f = (y, c) => c('m2_cied', chip);
    if (card('minor', f)) issues.push(`${chip}, minor surgery: ${card('minor', f)}`);
    if (card('major45', f) !== `${label}; ${LATER}` || card('arthroplasty', f) !== label) issues.push(`${chip}: ${card('major45', f)} / ${card('arthroplasty', f)}`);
  });
  if (!card(null, (y, c) => c('m2_cied')).startsWith('გულის მოწყობილობა')) issues.push('A2 without a detail');
  if (card(null, (y, c, o) => { o.q4 = 'yes'; o.q5 = 'yes'; }) || card(null, (y, c, o) => { o.q7 = 'yes'; })) issues.push('Hypertension, №5 or №7 alone must not send to the cardiologist');
  caseOf((y, c) => { y.officialAnswers.q5 = 'yes'; y.texts.q5 = 'აორტის სტენოზი'; y.clinician.vteSurgeryBand = 'minor'; });
  if (cardiac().echo !== 'სარქვლის სტენოზი (№5)') issues.push('Stenosis, echo: ' + cardiac().echo);
});

addCase(245, 'v0.85 the patient is offered DASI when the own answers already give step 1', () => baseHealthy(50, 'male', 75, 178, 'P245'), (s, t, r, sum, issues) => {
  const see = (age, change) => { dasiState(age, {}, x => { x.modernAnswers.m1_mets = 'yes'; change(x); }); return offered(); };
  const stroke = x => { x.modernAnswers.m4_neuro = 'yes'; x.modernChips.m4_neuro = ['stroke_tia']; };
  const insulin = x => { x.modernAnswers.m10_diabetes_weight = 'yes'; x.modernChips.m10_diabetes_weight = ['insulin']; };
  if (!see(50, x => { stroke(x); insulin(x); }) || see(50, stroke) || see(50, insulin) || see(70, () => {})) issues.push('Offered to the wrong patients');
});

addCase(246, 'v0.85 the same list is on the screen, in the text report and in print', () => baseHealthy(50, 'male', 75, 178, 'P246'), (s, t, r, sum, issues) => {
  caseOf(lowDasi, { age: 70 });
  api.buildPrintArea('full');
  const places = { screen: api.renderClinicianDashboard(), text: api.buildPlainTextReport(), print: els.printArea.innerHTML };
  ['კონსულტაცია და კვლევები', 'კარდიოლოგის კონსულტაცია', 'ექოკარდიოგრაფია', 'თუ მაღალია: კარდიოლოგი, ექო', 'ტროპონინი (განიხილეთ)'].forEach(w => Object.entries(places).forEach(([k, v]) => { if (!String(v || '').includes(w)) issues.push(`${k}: ${w}`); }));
  if (!places.screen.includes('ბოლო 12 თვის დასკვნა')) issues.push('No note about 12 months');
});

addCase(247, 'v0.86 the operation at the top of the panel is in plain words, the points of Caprini only in its card', () => baseHealthy(50, 'male', 75, 178, 'P247'), (s, t, r, sum, issues) => {
  caseOf(y => { y.clinician.vteSurgeryBand = 'major45'; });
  const [top, card] = (api.renderClinicianDashboard().match(/<select[^>]*data-clin-select="vteSurgeryBand"[\s\S]*?<\/select>/g) || []);
  const words = x => [...String(x).matchAll(/<option[^>]*>([^<]*)</g)].map(y => y[1]).join('|');
  if (words(top) !== '— აირჩიეთ —|მცირე, 45 წთ-მდე|დიდი, 45 წთ-ზე მეტი|ართროსკოპია|ბარძაყის ან მუხლის ართროპლასტიკა') issues.push('Top: ' + words(top));
  if (words(card) !== '— აირჩიეთ —|+1: მცირე, 45 წთ-მდე|+2: დიდი, 45 წთ-ზე მეტი|+2: ართროსკოპია|+5: ბარძაყის ან მუხლის ართროპლასტიკა') issues.push('Caprini: ' + words(card));
});

addCase(248, 'v0.86 an arthroscopy is a choice of its own: +2 in Caprini, as minor surgery for the heart, ARISCAT stays closed', () => baseHealthy(50, 'male', 75, 178, 'P248'), (s, t, r, sum, issues) => {
  const look = (band, f = () => {}, age = 70) => {
    caseOf((y, c) => { y.patient.age = String(age); y.clinician.vteSurgeryBand = band; f(y, c); });
    return { tests: api.suggestedTests().map(x => x.name).join('|'), vte: api.calcVTEScreen(), ariscat: api.getScaleTriggers().ariscat.open };
  };
  const stent = (y, c) => { c('m2_cied', 'stent'); api.DASI_ITEMS.forEach(q => { y.dasiAnswers[q.id] = 'no'; }); };
  const a = look('arthroscopy', stent), minor = look('minor', stent), major = look('major45', stent);
  if (/კარდიოლოგ|ექო|BNP|ტროპონინ|ეკგ/.test(a.tests) || a.tests !== minor.tests) issues.push('Stent, low DASI, 70: ' + a.tests + ' / minor: ' + minor.tests);
  if (!/კარდიოლოგ.*ექო.*BNP.*ტროპონინ/.test(major.tests)) issues.push('Major: ' + major.tests);
  if (!a.vte.usedFactors.includes('ართროსკოპია (+2)') || a.vte.usedFactors.some(x => /დიდი ოპერაცია >45|მცირე ოპერაცია/.test(x))) issues.push('Caprini: ' + a.vte.usedFactors);
  if (a.vte.missingFields.some(x => /ოპერაციის/.test(x))) issues.push('Caprini still asks for the surgery');
  if (a.ariscat || !major.ariscat) issues.push('ARISCAT: ' + [a.ariscat, major.ariscat]);
  const dyspnea = look('arthroscopy', y => { y.officialAnswers.q2 = 'yes'; y.officialAnswers.q2_a = 'yes'; }).tests;
  if (!/კარდიოლოგ/.test(dyspnea) || !/ეკგ/.test(dyspnea)) issues.push('Dyspnea: ' + dyspnea);
  const back = api.migrateV2toV3(JSON.parse(JSON.stringify(Object.assign(api.defaultState(), { clinician: { ...api.defaultState().clinician, vteSurgeryBand: 'arthroscopy' } }))));
  if (back.clinician.vteSurgeryBand !== 'arthroscopy') issues.push('Not kept in the saved form');
});

// ==================== v0.87 AFTER THE AUDIT OF v0.86 BY CODEX (249–251) ====================
addCase(249, 'v0.87 №1 or №2 "yes" and three times "no" below: the question is to be cleared up', () => baseHealthy(50, 'male', 75, 178, 'P249'), (s, t, r, sum, issues) => {
  const say = (id, main, ...subs) => {
    caseOf(y => { y.officialAnswers[id] = main; ['_a', '_b', '_c'].forEach((x, i) => { if (subs[i]) y.officialAnswers[id + x] = subs[i]; else delete y.officialAnswers[id + x]; }); }, { age: 50 });
    return api.buildClinicianSummary().verify.filter(x => x.startsWith('კითხვა დასაზუსტებელია')).join('|');
  };
  [['q1', '№1', 'ტკივილი'], ['q2', '№2', 'ქოშინი']].forEach(([id, num, word]) => {
    const got = say(id, 'yes', 'no', 'no', 'no');
    if (!got.includes(`(${num})`) || !got.toLowerCase().includes(word) || got.includes('|')) issues.push(`${id}: ${got || '-'}`);
    const tests = api.suggestedTests().map(x => x.name).join('|');
    if (/კარდიოლოგ/.test(tests) || !/ეკგ/.test(tests)) issues.push(`${id}, the tests stay as they were: ${tests}`);
    api.buildPrintArea('full');
    [api.renderClinicianDashboard(), api.buildPlainTextReport(), els.printArea.innerHTML].forEach((place, i) => { if (!place.includes(`კითხვა დასაზუსტებელია (${num})`)) issues.push(`${id} not shown in place ${i}`); });
    [['yes', 'yes', 'no', 'no'], ['yes', 'no', 'no', 'yes'], ['no'], ['yes', 'no', 'no']].forEach(a => { if (say(id, ...a)) issues.push(`${id} ${a}: ${say(id, ...a)}`); });
  });
});

addCase(250, 'v0.87 the RCRI card names no test that the list does not have', () => baseHealthy(50, 'male', 75, 178, 'P250'), (s, t, r, sum, issues) => {
  const fields = ['confirmedIHD', 'confirmedHF', 'confirmedCVA', 'confirmedInsulin', 'creatinineOver2', 'highRiskSurgery'];
  [50, 70].forEach(age => { for (let mask = 0; mask < 64; mask++) {
    caseOf(y => { fields.forEach((f, i) => { y.clinician[f] = Boolean(mask & (1 << i)); }); y.clinician.vteSurgeryBand = 'major45'; }, { age });
    const rec = api.calcRCRI().rec, list = api.suggestedTests().map(x => x.name).join('|');
    if (/ეკგ|BNP|ექო/.test(rec) || rec.includes('კონსულტაცია') !== list.includes('კარდიოლოგის კონსულტაცია')) issues.push(`${age}, ${mask}: ${rec} / ${list}`);
  } });
});

addCase(251, 'v0.87 test server: only changed entries are sent, a review belongs to one version, a newer DASI answer of the patient counts', () => baseHealthy(50, 'male', 75, 178, 'P251'), (s, t, r, sum, issues) => {
  const same = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) issues.push(`${what}: ${JSON.stringify(got)}`); };
  const before = { clinician: { confirmedIHD: null, notes: '', manualScales: {} }, clinicianDasi: { dasi1: 'yes' }, cardNumber: 'A', wardNumber: '' };
  same('one field', api.changedNotes(before, { ...before, wardNumber: '7' }), { clinician: { manualScales: {} }, clinicianDasi: {}, wardNumber: '7' });
  same('an answer taken back', api.changedNotes(before, { ...before, clinicianDasi: {} }).clinicianDasi, { dasi1: null });
  same('back to empty', api.changedNotes({ ...before, clinician: { confirmedIHD: true } }, before).clinician.confirmedIHD, null);
  same('nothing sent yet', api.changedNotes({}, before), before);
  const form = () => ({ patient: { cardNumber: 'A' }, clinician: { vteSurgeryBand: 'minor', confirmedIHD: null }, dasiAnswers: { dasi5: 'no', dasi6: 'no' }, clinicianDasi: {} });
  const put = notes => { const f = form(); api.putNotes(f, notes); return f; };
  same('over the form', [put({ clinician: { confirmedIHD: true }, wardNumber: '7' }).clinician, put({ clinician: {}, wardNumber: '7' }).patient], [{ vteSurgeryBand: 'minor', confirmedIHD: true }, { cardNumber: 'A', wardNumber: '7' }]);
  same('cleared by the clinician', put({ clinician: { vteSurgeryBand: null } }).clinician.vteSurgeryBand, null);
  const dasi = seen => put({ clinician: {}, clinicianDasi: { dasi5: 'yes', dasi7: 'yes', dasi8: null }, ...(seen ? { dasiSeen: seen } : {}) }).clinicianDasi;
  same('DASI: the patient answered later', dasi({ dasi5: '', dasi7: '' }), { dasi7: 'yes' });
  same('DASI: the patient answered the same as before', dasi({ dasi5: 'no', dasi7: 'no' }), { dasi5: 'yes', dasi7: 'yes' });
  same('DASI: saved before v0.87', dasi(), { dasi5: 'yes', dasi7: 'yes' });
  const row = { savedAt: '2026-12-30T10:00:00.000Z', notesAt: '2026-12-30T11:00:00.000Z' };
  same('review', [{ reviewStatus: 'reviewed', reviewedOf: row.savedAt }, { reviewStatus: 'reviewed', reviewedOf: '2026-12-30T09:00:00.000Z' }, { reviewStatus: 'new', reviewedOf: '' }, { reviewStatus: 'reviewed' }].map(n => api.reviewedNow(n, row)), [true, false, false, true]);
  // On one device: the patient answers after the clinician
  caseOf(y => { y.clinicianDasi = { dasi5: 'yes', dasi6: 'yes' }; });
  api.answerTap('dasi', 'dasi5', 'no', 1000);
  same('one device', api.getState().clinicianDasi, { dasi6: 'yes' });
});

// ==================== v0.88 AFTER THE CHECK OF 1000 INVENTED PATIENTS WITH HEART DISEASE (252–254) ====================
addCase(252, 'v0.88 a recent infarction is in the red list; the clinician\'s yes / no about insulin counts everywhere', () => baseHealthy(50, 'male', 75, 178, 'P252'), (s, t, r, sum, issues) => {
  const red = () => api.buildClinicianSummary().immediate.join(' | ');
  const row = () => api.computeTriageSummary(api.getState()).reasons.join(' | ');
  const sugar = () => (api.suggestedTests().find(x => x.name.startsWith('გლუკოზა')) || { name: '', reasons: [] });
  caseOf(y => { y.clinician.capMi = true; });
  if (!red().includes('ინფარქტი <1 თვე (მონიშნა ექიმმა, Caprini)') || !row().includes('ინფარქტი < 1 თვე')) issues.push(`Infarction: ${red()} / ${row()}`);
  if (!api.buildPlainTextReport().includes('ინფარქტი <1 თვე (მონიშნა')) issues.push('Infarction: not in the text report');
  caseOf(() => {});
  if (/ინფარქტი/.test(red())) issues.push('Infarction: nothing is ticked');

  // The clinician says yes: №26 is "no", the patient does not know
  caseOf(y => { y.modernAnswers.m10_diabetes_weight = 'unknown'; y.clinician.confirmedInsulin = true; });
  if (sugar().name !== 'გლუკოზა, HbA1c' || sugar().reasons.join() !== 'ინსულინოთერაპია (ექიმი)') issues.push('Clinician yes: ' + JSON.stringify(sugar()));
  // The clinician says no: ticked in A14, written in №34, both
  [[y => { y.modernAnswers.m10_diabetes_weight = 'yes'; y.modernChips.m10_diabetes_weight = ['insulin']; }, 'A14'],
    [y => { y.officialAnswers.q34 = 'yes'; y.texts.q34 = 'ლანტუსი 20'; }, '№34'],
    [y => { y.officialAnswers.q34 = 'yes'; y.texts.q34 = 'ლანტუსი 20'; y.modernAnswers.m10_diabetes_weight = 'yes'; y.modernChips.m10_diabetes_weight = ['med:ლანტუსი 20']; }, 'A14 and №34']].forEach(([put, name]) => {
    caseOf(put);
    if (!/ინსულინ/.test(red()) || !sugar().name.includes('HbA1c')) issues.push(`${name}, not answered by the clinician: ${red()} / ${sugar().name}`);
    caseOf(y => { put(y); y.clinician.confirmedInsulin = false; });
    if (/ინსულინ/.test(red() + api.buildClinicianSummary().verify) || /ინსულინ/.test(row()) || sugar().name) issues.push(`${name}, clinician no: ${red()} / ${row()} / ${sugar().name}`);
  });
  caseOf(y => { y.officialAnswers.q26 = 'yes'; y.modernAnswers.m10_diabetes_weight = 'yes'; y.modernChips.m10_diabetes_weight = ['insulin']; y.clinician.confirmedInsulin = false; });
  if (sugar().reasons.join() !== 'დიაბეტი (№26)' || api.medicationGuide().rows.length) issues.push('Diabetes without insulin: ' + JSON.stringify(sugar()));

  // A tick made by mistake in Caprini and taken back returns the earlier "no"
  [['capMi', 'confirmedIHD'], ['capChf', 'confirmedHF'], ['capStroke', 'confirmedCVA']].forEach(([cap, same]) => {
    const x = caseOf(y => { y.clinician[same] = false; });
    api.setClinicianBool(cap, true); api.setClinicianBool(cap, true);
    if (x.clinician[cap] !== null || x.clinician[same] !== false) issues.push(`${cap} taken back: ${x.clinician[cap]}, ${x.clinician[same]}`);
    api.setClinicianBool(cap, true); api.setClinicianBool(same, true); api.setClinicianBool(cap, true);
    if (x.clinician[same] !== true) issues.push(`${cap} taken back after "yes": ${x.clinician[same]}`);
    const z = caseOf(() => {});
    api.setClinicianBool(cap, true); api.setClinicianBool(cap, true);
    if (z.clinician[same] !== null) issues.push(`${cap}: a "no" nobody said`);
  });
  caseOf(y => { y.patient.height = '152'; });
  if (!api.buildPlainTextReport().includes('სიმაღლე < 152.4 სმ')) issues.push('Height');
});

addCase(253, 'v0.88 valve stenosis beside another diagnosis, more ways to deny it', () => baseHealthy(50, 'male', 75, 178, 'P253'), (s, t, r, sum, issues) => {
  const seen = text => { caseOf(y => { y.officialAnswers.q5 = 'yes'; y.texts.q5 = text; }); return api.buildClinicianSummary().immediate.some(x => x.startsWith('სარქვლის სტენოზი')); };
  const all = (want, list) => list.trim().split('\n').map(x => x.trim()).forEach(x => { if (seen(x) !== want) issues.push(`${want ? 'missed' : 'false alarm'}: ${x}`); });
  all(true, `tricuspid stenosis
    трикуспидальный стеноз
    стеноз сонной артерии и аортальный стеноз
    stenosis of the carotid artery and aortic stenosis
    სტენოზი კორონარულ არტერიაში და აორტის სტენოზი
    საძილე არტერიის სტენოზი და აორტის სტენოზი
    აორტის სტენოზი და კორონარული სტენოზი
    აორტის და მიტრალური სარქვლის სტენოზი
    აორტის სარქვლის ნაკლოვანება და სტენოზი
    стеноз и недостаточность аортального клапана
    არტერიული ჰიპერტენზია და აორტის სტენოზი
    no carotid stenosis and severe aortic stenosis
    აორტის სტენოზი ჯერ არ დადგენილა
    aortic stenosis was never treated`);
  all(false, `კორონარული არტერიის სტენოზი და აორტის სარქვლის ნაკლოვანება
    საძილე არტერიის სტენოზი და აორტის ანევრიზმა
    ხერხემლის არხის სტენოზი და აორტის ანევრიზმა
    carotid stenosis and aortic aneurysm
    аневризма аорты и стеноз сонной артерии
    აორტის სტენოზი არასოდეს მქონია
    არასოდეს მქონია აორტის სტენოზი
    აორტის სტენოზი არ დამიდგინდა
    აორტის სტენოზი არ აღმოაჩინეს
    I don't have aortic stenosis
    I do not have aortic stenosis
    never had aortic stenosis
    patient denies aortic stenosis
    нет стеноза сонной артерии и аортального стеноза`);
});

addCase(254, 'v0.88 names of medicines: a misspelled blood thinner, a dose written on to the name', () => baseHealthy(50, 'male', 75, 178, 'P254'), (s, t, r, sum, issues) => {
  const write = text => { caseOf(y => { y.officialAnswers.q34 = 'yes'; y.texts.q34 = text; }); return { red: api.buildClinicianSummary().immediate.join(' | '), unknown: api.medicationSections().unknown.join(' | '), tests: api.suggestedTests().map(x => x.name).join('|') }; };
  [['ვაფარინი 5 მგ', 'ვარფარინი'], ['ვალფარინი', 'ვარფარინი'], ['Вафарин', 'ვარფარინი'], ['ვაფარინი5მგ', 'ვარფარინი'], ['სინგუმარი', 'სინკუმარი'], ['ილიქვისი', 'ელიქვისი']].forEach(([text, name]) => {
    const { red, unknown } = write(text);
    if (!red.includes(`შესაძლოა ${name}`) || !unknown.includes(`იქნებ „${name}“`)) issues.push(`${text}: ${red} / ${unknown}`);
  });
  if (!write('აზემპიკი').unknown.includes('ოზემპიკი')) issues.push('Another vowel at the beginning');
  ['კუმადინი5მგ', 'კუმადინი 5 მგ', 'ვსვამ კუმადინს'].forEach(text => {
    const { red, unknown, tests } = write(text);
    if (!red.includes(text) || unknown || !tests.includes('INR')) issues.push(`${text}: ${red} / ${unknown} / ${tests}`);
  });
  if (!api.recognizeMeds('დუოპლავინი75').found.some(x => x.group === 'clopidogrel')) issues.push('A combined pill with its dose');
  if (write('ბეტალოკ ზოკი 50').unknown) issues.push('Betaloc ZOK is one medicine: ' + write('ბეტალოკ ზოკი 50').unknown);
  if (!write('კონკორი და ზოკორი').unknown.includes('ზოკორი')) issues.push('Another name stays in the list');
});

// ==================== v0.90 AFTER CODEX'S AUDIT OF v0.88 (255–256) ====================
addCase(255, 'v0.90 a newer answer of the patient counts over an older "no" of the clinician; a tick in Caprini and a "no" in RCRI from two devices', () => baseHealthy(50, 'female', 75, 178, 'P255'), (s, t, r, sum, issues) => {
  const NO = { confirmedIHD: false, confirmedHF: false, confirmedCVA: false, confirmedInsulin: false, creatinineOver2: false, highRiskSurgery: false };
  const form = change => { const y = baseHealthy(50, 'female', 75, 178, 'P255a'); change(y, (id, ...chips) => { y.modernAnswers[id] = 'yes'; y.modernChips[id] = chips; }); return y; };
  const notes = data => JSON.parse(api.notesOf({ id: 'x', data, reviewStatus: 'new', savedAt: '1' }));
  // The clinician denies it over the first form, the patient then sends the second one
  const later = (field, first, second) => { const a = form(first); a.clinician[field] = false; const b = form(second); api.putNotes(b, notes(a)); return b.clinician[field]; };
  const nothing = () => {};
  const SAID = {
    confirmedIHD: (y, yes) => yes('m2_cied', 'stent'),
    confirmedCVA: (y, yes) => yes('m4_neuro', 'stroke_tia'),
    confirmedInsulin: (y, yes) => yes('m10_diabetes_weight', 'insulin'),
    confirmedPonvMotion: (y, yes) => yes('m11_prev_anesth', 'ponv'),
    confirmedSnore: (y, yes) => yes('m5_osa', 'snore'),
    confirmedTired: (y, yes) => yes('m5_osa', 'tired'),
    confirmedApnea: (y, yes) => yes('m5_osa', 'cpap'),
    confirmedDvtPe: (y, yes) => yes('m3_vte'),
    confirmedVaricose: y => { y.officialAnswers.q25 = 'yes'; },
    confirmedCopd: (y, yes) => yes('m_lung_chronic', 'copd'),
    confirmedPregnant: y => { y.gyn.pregnant = 'yes'; },
    confirmedEstrogen: y => { y.officialAnswers.q34 = 'yes'; y.texts.q34 = 'იარინა'; },
    activeCancerConfirmed: (y, yes) => yes('m_cancer', 'past_cancer')
  };
  Object.keys(SAID).forEach(f => {
    if (later(f, nothing, SAID[f]) !== null) issues.push(f + ': the newer answer does not count');
    if (later(f, SAID[f], SAID[f]) !== false) issues.push(f + ': a "no" said over the same answer is lost');
    if (later(f, SAID[f], nothing) !== false || later(f, nothing, nothing) !== false) issues.push(f + ': a "no" nobody contradicts is lost');
  });
  const lantus = y => { y.officialAnswers.q34 = 'yes'; y.texts.q34 = 'ლანტუსი 20'; };
  if (later('confirmedInsulin', nothing, lantus) !== null) issues.push('Insulin written in №34');
  if (later('confirmedCVA', SAID.confirmedCVA, (y, yes) => yes('m4_neuro', 'stroke_recent')) !== null) issues.push('A stroke in the last 3 months after an older one');
  const before90 = form(SAID.confirmedInsulin); api.putNotes(before90, { clinician: { confirmedInsulin: false }, dasiSeen: {} });
  if (before90.clinician.confirmedInsulin !== false) issues.push('Entries saved before v0.90 changed');

  // The audit's case: "I do not know", the clinician denies insulin, then the patient names it
  const first = form(y => { y.modernAnswers.m10_diabetes_weight = 'unknown'; }); Object.assign(first.clinician, NO);
  const second = form(SAID.confirmedInsulin); api.putNotes(second, notes(first)); api.setState(second);
  if (api.calcRCRI().score !== 1 || !api.buildClinicianSummary().immediate.some(x => x.includes('ინსულინ')) || !api.suggestedTests().some(x => x.name.includes('HbA1c'))) issues.push('Insulin: RCRI ' + api.calcRCRI().score);

  // The same on one device: the patient corrects the form after the clinician has seen it
  api.setQueueRecords([]); api.resetSession();
  api.setState(form(y => { Object.assign(y.clinician, NO, { confirmedSnore: false }); }));
  api.upsertCurrentPatientIntoQueue();
  const open = api.getState(); open.modernAnswers.m2_cied = 'yes'; open.modernChips.m2_cied = ['stent'];
  api.upsertCurrentPatientIntoQueue();
  [api.getState(), api.getQueueRecords()[0].data].forEach((x, i) => { if (x.clinician.confirmedIHD !== null || x.clinician.confirmedInsulin !== false || x.clinician.confirmedSnore !== false) issues.push('One device ' + i + ': ' + JSON.stringify(x.clinician)); });
  api.setQueueRecords([]); api.resetSession();

  // Two devices: the tick in Caprini counts, whatever comes first
  [['capMi', 'confirmedIHD'], ['capChf', 'confirmedHF'], ['capStroke', 'confirmedCVA']].forEach(([tick, same]) => {
    const y = form(nothing); api.putNotes(y, { clinician: { ...NO, [tick]: true } });
    if (y.clinician[tick] !== true || y.clinician[same] !== null) issues.push(tick + ' and "no": ' + y.clinician[same]);
    api.setState(y);
    if (api.calcRCRI().score !== 1) issues.push(tick + ': RCRI ' + api.calcRCRI().score);
    if (tick === 'capMi' && (!api.buildClinicianSummary().immediate.some(x => x.startsWith('ინფარქტი <1 თვე')) || !api.suggestedTests().some(x => x.name === 'ეკგ'))) issues.push('Infarction: the red line or ECG is missing');
    const z = form(nothing); api.putNotes(z, { clinician: { [tick]: true, [same]: true } });
    if (z.clinician[same] !== true) issues.push(same + ': a "yes" is lost');
  });
});

addCase(256, 'v0.90 valve stenosis: the denial of another stenosis before it, more ways to deny it', () => baseHealthy(50, 'male', 75, 178, 'P256'), (s, t, r, sum, issues) => {
  const seen = text => { caseOf(y => { y.officialAnswers.q5 = 'yes'; y.texts.q5 = text; }); return api.buildClinicianSummary().immediate.some(x => x.startsWith('სარქვლის სტენოზი')); };
  const all = (want, list) => list.trim().split('\n').map(x => x.trim()).forEach(x => { if (seen(x) !== want) issues.push(`${want ? 'missed' : 'false alarm'}: ${x}`); });
  all(true, `არ მაქვს საძილე არტერიის სტენოზი და აორტის სტენოზი დამიდგინდა
    არ მაქვს კორონარული სტენოზი და აორტის სტენოზი დამიდასტურდა
    არ მაქვს საძილე არტერიის სტენოზი მაგრამ აორტის სტენოზი მაქვს
    нет стеноза почечной артерии и аортальный стеноз подтверждён
    отрицает стеноз сонной артерии но аортальный стеноз есть
    no carotid stenosis and aortic stenosis confirmed by echo
    აორტის სტენოზი აღინიშნება
    აორტის სტენოზს არ უარყოფს
    не отрицает аортальный стеноз
    стеноз аортального клапана не лечили
    ბარძაყის მოტეხილობა და აორტის სტენოზი
    arterial hypertension and aortic stenosis
    артериальная гипертензия и аортальный стеноз`);
  all(false, `არ მაქვს საძილე არტერიის სტენოზი და აორტის სტენოზი
    არ მაქვს საძილე არტერიის სტენოზი და აორტის სტენოზი არ დამიდგინდა
    აორტის სტენოზი არ მაქვს მაგრამ საძილე არტერიის სტენოზი მაქვს
    აორტის სტენოზი არ აღინიშნება
    არ აღინიშნება აორტის სტენოზი
    უარყოფს აორტის სტენოზს
    стеноза аортального клапана нет
    стеноз аортального клапана не выявлен
    отрицает аортальный стеноз
    denies any aortic stenosis
    stenosis of the aortic valve not found
    aortic aneurysm and iliac stenosis
    aortic regurgitation and arterial stenosis
    mitral regurgitation and subclavian stenosis`);
});

// ==================== v0.91 AFTER THE AUDITS OF v0.90 (257) ====================
addCase(257, 'v0.91 a refresh renews the visit opened last; a "no" returns after a tick of another device; valve stenosis beside another denial; the name of the clinic', () => baseHealthy(50, 'male', 75, 178, 'P257'), (s, t, r, sum, issues) => {
  // The clinician has looked at the form, the patient corrects it, the list is refreshed, then the patient mode and back
  const row = (savedAt, age, stent) => {
    const data = baseHealthy(age, 'male', 75, 178, 'P257a');
    if (stent) { data.modernAnswers.m2_cied = 'yes'; data.modernChips.m2_cied = ['stent']; }
    return { id: 'srv257', savedAt, data, notes: null, notesAt: '' };
  };
  api.setQueueRecords([]); api.resetSession();
  api.setState(Object.assign(api.getState(), { mode: 'clinician' }));
  api.showServerRecords([row('2026-12-30T08:00:00.000Z', 66, false)], true);
  const rec = api.getQueueRecords()[0];
  api.setState(Object.assign(JSON.parse(JSON.stringify(rec.data)), { encounterId: rec.id, mode: 'clinician' }));
  api.showServerRecords([row('2026-12-30T09:00:00.000Z', 67, true)], true);
  api.upsertCurrentPatientIntoQueue(); // what the return from the patient mode does
  [api.getState(), api.getQueueRecords()[0].data].forEach((x, i) => { if (String(x.patient.age) !== '67' || !(x.modernChips.m2_cied || []).includes('stent')) issues.push('Old answers after a refresh ' + i + ': ' + x.patient.age); });
  if (api.getState().mode !== 'clinician' || api.getState().encounterId !== rec.id) issues.push('The visit opened last lost its link');
  api.setQueueRecords([]); api.resetSession();

  // Two devices: "no" in RCRI on one, a tick in Caprini on the other; the tick is taken off after a refresh and a reload
  const copy = x => JSON.parse(JSON.stringify(x));
  const sent = data => JSON.parse(api.notesOf({ id: 'x', data, reviewStatus: 'new', savedAt: '1' })).clinician;
  [['capMi', 'confirmedIHD'], ['capChf', 'confirmedHF'], ['capStroke', 'confirmedCVA']].forEach(([tick, same]) => {
    const server = { clinician: { [tick]: true, [same]: false } };
    const open = () => { const y = baseHealthy(50, 'male', 75, 178, 'P257b'); api.putNotes(y, server); return copy(y); };
    let y = open(); api.setState(y);
    if (y.clinician[same] !== null || 'takenAway' in sent(y)) issues.push(tick + ': the tick does not count, or the mark is sent');
    api.setClinicianBool(tick, true);
    if (y.clinician[tick] !== null || y.clinician[same] !== false || y.clinician.takenAway) issues.push(`${tick} taken off: ${y.clinician[same]}`);
    y = open(); api.setState(y); api.setClinicianBool(same, true);
    y = copy(y); api.setState(y); api.setClinicianBool(tick, true);
    if (y.clinician[same] !== true) issues.push(same + ': a later "yes" is lost');
    // Taken off on this device before the "no" of the other one was seen here
    y = open(); api.putNotes(y, { clinician: { [tick]: null } });
    if (y.clinician[same] !== false || y.clinician.takenAway) issues.push(tick + ': taken off, not sent yet');
  });

  const seen = text => { caseOf(y => { y.officialAnswers.q5 = 'yes'; y.texts.q5 = text; }); return api.buildClinicianSummary().immediate.some(x => x.startsWith('სარქვლის სტენოზი')); };
  const all = (want, list) => list.trim().split('\n').map(x => x.trim()).forEach(x => { if (seen(x) !== want) issues.push(`${want ? 'missed' : 'false alarm'}: ${x}`); });
  all(true, `პაციენტი აორტის სტენოზით უარყოფს ქოშინს
    პაციენტი მიტრალური სტენოზით უარყოფს ტკივილს
    Пациент с аортальным стенозом отрицает боль в груди
    Пациент с аортальным стенозом отрицает одышку
    Patient with aortic stenosis denies chest pain
    Patient with aortic stenosis denies any chest pain
    нет стеноза сонной артерии и выявлен аортальный стеноз
    нет стеноза сонной артерии и обнаружен митральный стеноз
    არა საძილე არტერიის სტენოზი და დამიდგინდა აორტის სტენოზი
    without carotid stenosis and evidence of aortic stenosis
    no carotid stenosis and history of aortic stenosis`);
  all(false, `აორტის სტენოზს უარყოფს
    აორტის სტენოზს უარყოფს, ქოშინი აქვს
    аортальный стеноз отрицает
    aortic stenosis denies
    აორტის სტენოზი უარყოფილია ექოთი
    aortic stenosis excluded by echo
    нет стеноза сонной артерии и не выявлен аортальный стеноз
    нет стеноза сонной артерии и признаков аортального стеноза
    არ მაქვს საძილე არტერიის სტენოზი და არ დამიდგინდა აორტის სტენოზი
    no carotid stenosis and no evidence of aortic stenosis`);

  // The storage keys and file names keep the old word: records already saved would be lost otherwise
  if (/თოდუა|Тодуа|Todua/.test(html)) issues.push('The old name of the clinic is still shown');
  if (!html.includes('<h1 id="headerTitle" class="hdr-title">პრეოპ კლინიკა</h1>') || !html.includes('Клиника «Преоп»') || !html.includes("clinicName: 'Preop Clinic'")) issues.push('The new name of the clinic is missing');
});

// ==================== v0.92 AFTER THE REGRESSION TEST OF v0.91 (258) ====================
addCase(258, 'v0.92 a visit deleted on another device leaves the calendar; "no" and tick return after the visit was opened again; the time of signing for the server', () => baseHealthy(50, 'male', 75, 178, 'P258'), (s, t, r, sum, issues) => {
  const copy = x => JSON.parse(JSON.stringify(x));
  const record = (id, more) => Object.assign({ id, reviewStatus: 'new', visitDate: '2026-12-31', data: Object.assign(baseHealthy(50, 'male', 75, 178, id), { encounterId: id }) }, more);
  const ids = () => api.getQueueRecords().map(x => x.id).sort().join();

  // Another device deleted the visit while its entries were being saved here: saveNotes() empties serverId
  [true, false].forEach(all => {
    api.setQueueRecords([record('gone', { serverId: '', savedAt: '2026-12-31T08:00:00.000Z' }), record('notSent', { savedAt: '' }), record('imported')]);
    api.showServerRecords([], all);
    if (ids() !== 'imported,notSent') issues.push(`Deleted on another device (${all}): ${ids()}`);
  });
  api.setQueueRecords([]); api.resetSession();

  const open = () => { const y = api.migrateV2toV3(copy(api.getState())); api.setState(y); return y.clinician; }; // closed, the page loaded again, opened
  [['capMi', 'confirmedIHD'], ['capChf', 'confirmedHF'], ['capStroke', 'confirmedCVA']].forEach(([tick, same]) => {
    caseOf(y => { y.clinician[same] = false; });
    api.setClinicianBool(tick, true); open();
    api.setClinicianBool(tick, true);
    let c = open();
    if (c[tick] !== null || c[same] !== false || c.takenAway) issues.push(`${tick} taken off after opening: ${c[same]}`);
    caseOf(y => { y.clinician[tick] = true; });
    api.setClinicianBool(same, false); open();
    api.setClinicianBool(same, false);
    c = open();
    if (c[tick] !== true || c[same] !== null || c.takenAway) issues.push(`"no" to ${same} taken back after opening: ${c[tick]}`);
    caseOf(y => { y.clinician[same] = false; });
    api.setClinicianBool(tick, true); open();
    api.setClinicianBool(same, true); open();
    api.setClinicianBool(tick, true);
    if (api.getState().clinician[same] !== true) issues.push(`${same}: a later "yes" is lost after opening`);
  });

  // The patient corrects the form after that: the old "no" does not come back over the new answer
  const rec = record('corrected');
  rec.data.clinician.confirmedIHD = false;
  api.setQueueRecords([rec]); api.setState(copy(rec.data));
  api.setClinicianBool('capMi', true);
  api.upsertCurrentPatientIntoQueue();
  if (!api.getState().clinician.takenAway) issues.push('An unchanged form drops the "no"');
  const y = api.getState();
  y.modernAnswers.m2_cied = 'yes'; y.modernChips.m2_cied = ['stent'];
  api.upsertCurrentPatientIntoQueue();
  api.setClinicianBool('capMi', true);
  if (api.getState().clinician.confirmedIHD !== null) issues.push('The old "no" is back over a newer answer of the patient');
  api.setQueueRecords([]); api.resetSession();

  const z = baseHealthy(50, 'male', 75, 178, 'P258');
  z.signature = { dataUrl: s.signature.dataUrl, strokeLengthPx: 200, strokePoints: 50, signedAt: '', signedPayloadHash: '', valid: false, invalidatedReason: '' };
  api.setState(z);
  if (!api.confirmSignature() || Math.abs(Date.now() - Date.parse(api.getState().signature.signedUtc)) > 60000) issues.push('No time of signing: ' + api.getState().signature.signedUtc);
  z.patient.age = '51'; api.invalidateSignatureIfEdited();
  if (api.getState().signature.signedUtc) issues.push('The time stays after the signature is gone');
});

// ==================== v0.93 AFTER 1000 NEW INVENTED PATIENTS AND AN INDEPENDENT CHECK (259) ====================
addCase(259, 'v0.93 infection confirmed by the clinician, a small child, HIT, MAO inhibitor with tramadol, misspelled warfarin, epilepsy alone, one line for low capacity, Soliqua', () => baseHealthy(50, 'male', 75, 178, 'P259'), (s, t, r, sum, issues) => {
  const run = (change, base = baseHealthy(50, 'male', 75, 178, 'P259x')) => {
    change(base); api.setState(base);
    const b = api.buildClinicianSummary(), m = api.medicationSections();
    return {
      red: b.immediate, verify: b.verify, level: api.computeTriageSummary(base).level, reasons: api.computeTriageSummary(base).reasons,
      tests: Object.fromEntries(api.suggestedTests().map(x => [x.name, x.reasons.join('; ')])), report: api.buildPlainTextReport(),
      med: name => { for (const a of m.sections) { const row = a.rows.find(x => x.drug.includes(name)); if (row) return `${a.title}: ${row.label}: ${row.text.join('; ')}`; } return ''; }
    };
  };
  const names = (x, text) => { x.officialAnswers.q34 = 'yes'; x.texts.q34 = text; };
  const has = (list, word) => list.some(x => x.includes(word));

  // The clinician's "yes" about an infection stands in the red list, the "no" takes the patient's "yes" away
  let x = run(y => { y.clinician.respInfection30d = true; });
  if (!has(x.red, 'რესპირატორული ინფექცია') || x.level !== 'high') issues.push('A8 yes of the clinician: ' + x.red);
  x = run(y => { y.modernAnswers.m_resp_infection = 'yes'; y.clinician.respInfection30d = false; });
  if (has(x.red, 'რესპირატორული ინფექცია')) issues.push('A8 no of the clinician is ignored');

  // A small child; the narrow limits of an adult stay, also while the age is empty
  const ok = (age, weight, height) => { const v = api.validateDemographics({ age, weight, height }); return v.weightValid && v.heightValid; };
  [['1', '8', '72'], ['4', '16.5', '105'], ['17', '45', '160']].forEach(a => { if (!ok(...a)) issues.push('Child refused: ' + a); });
  [['4', '4.9', '105'], ['4', '16', '49'], ['4', '301', '105'], ['18', '19', '170'], ['40', '75', '99'], ['', '16.5', '105'], ['4', '16', '1.05']].forEach(a => { if (ok(...a)) issues.push('Wrong number accepted: ' + a); });
  [['ka', '(5–300 კგ)', '(50–230 სმ)'], ['ru', 'от 5 до 300', '50–230'], ['en', 'from 5 to 300', '50–230']].forEach(([l, kg, cm]) => {
    const v = api.validateDemographics({ age: '3', weight: '2', height: '20' }, l);
    if (!v.weightError.includes(kg) || !v.heightError.includes(cm)) issues.push(`Hint for a child (${l}): ${v.weightError} ${v.heightError}`);
  });
  const child = baseHealthy(4, 'male', 16.5, 105, 'P259c');
  x = run(() => {}, child);
  if (api.calcAnthropometrics().bmi !== 15 || api.getMissingItems().some(m => ['p_weight', 'p_height'].includes(m.id)) || api.calcASA().score === null) issues.push('A child of 16.5 kg is still incomplete');

  // HIT: the red list, the calendar and the Caprini advice
  x = run(y => { y.clinician.capHit = true; y.clinician.vteSurgeryBand = 'arthroplasty'; });
  if (!has(x.red, 'ჰეპარინი და დაბალმოლეკულური ჰეპარინი') || !has(x.reasons, 'HIT') || !api.calcVTEScreen().rec.endsWith('HIT: ჰეპარინის გარეშე')) issues.push('HIT: ' + x.red + api.calcVTEScreen().rec);
  x = run(y => { y.clinician.vteSurgeryBand = 'arthroplasty'; });
  if (x.report.includes('HIT')) issues.push('HIT without the tick');

  // Tramadol with an MAO inhibitor; tramadol alone and another opioid stay as they were
  ['აზილექტი 1 მგ, ტრამადოლი 50', 'ზალდიარი, მოკლობემიდი 150', 'трамадол, разагилин'].forEach(text => {
    x = run(y => names(y, text));
    const row = x.med(text.split(', ').find(n => /ტრამ|ზალდ|трам/.test(n)));
    if (!row.startsWith('გადაწყვიტოს ექიმმა') || !row.includes('უკუნაჩვენებია')) issues.push(text + ': ' + row);
  });
  x = run(y => names(y, 'ტრამადოლი 50, კონკორი 5'));
  if (!x.med('ტრამადოლი').startsWith('გაგრძელდეს')) issues.push('Tramadol alone: ' + x.med('ტრამადოლი'));
  x = run(y => names(y, 'აზილექტი 1 მგ, მორფინი'));
  if (!x.med('მორფინი').startsWith('გაგრძელდეს') || !x.med('აზილექტი').includes('14 დღით') || !x.med('აზილექტი').includes('ტრამადოლისა')) issues.push('MAO-B: ' + x.med('აზილექტი') + x.med('მორფინი'));
  x = run(y => names(y, 'აურორიქსი 150, ფენელზინი'));
  if (!x.med('აურორიქსი').includes('შეწყდეს 24 სთ-ით ადრე') || x.med('აურორიქსი').includes('14') || !x.med('ფენელზინი').includes('14 დღით')) issues.push('Reversible MAO-A: ' + x.med('აურორიქსი'));

  // A guess is not a recognised medicine, but its test is asked for
  x = run(y => names(y, 'ვარფრინი 5'));
  if (!(x.tests['INR, aPTT, თრომბოციტები'] || '').includes('შესაძლოა ვარფარინი') || x.med('ვარფრინი')) issues.push('Misspelled warfarin: ' + JSON.stringify(x.tests));
  x = run(y => names(y, 'პლავქსი, ომეპრაზო'));
  if (x.tests['INR, aPTT, თრომბოციტები'] || x.tests['კრეატინინი']) issues.push('A test for another misspelled name: ' + JSON.stringify(x.tests));

  // A4: epilepsy alone answers the question about a stroke; "yes" without a button or with the patient's own words does not
  const stroke = change => { run(y => { y.modernAnswers.m4_neuro = 'yes'; Object.assign(y.clinician, { confirmedIHD: false, confirmedHF: false, creatinineOver2: false, highRiskSurgery: false }); change(y); }); return api.calcRCRI(); };
  if (stroke(y => { y.modernChips.m4_neuro = ['epilepsy']; }).score !== 0) issues.push('Epilepsy keeps RCRI open');
  if (stroke(() => {}).score !== null || stroke(y => { y.modernChips.m4_neuro = ['epilepsy']; y.texts.m4_neuro = 'ინსულტი 2010'; }).score !== null) issues.push('An open A4 closes RCRI');
  if (stroke(y => { y.modernChips.m4_neuro = ['epilepsy', 'stroke_tia']; }).score !== 1) issues.push('Stroke beside epilepsy');

  // Low capacity is written once
  ['dyspnea', 'chest_pain'].forEach(chip => {
    x = run(y => { y.modernAnswers.m1_mets = 'no'; y.modernChips.m1_mets = [chip]; });
    if (!has(x.red, '<4 METs') || has(x.verify, '<4 METs')) issues.push(`Low capacity, ${chip}: ${x.verify}`);
  });
  x = run(y => { y.modernAnswers.m1_mets = 'no'; y.modernChips.m1_mets = ['joint_leg']; });
  if (has(x.red, '<4 METs') || !has(x.verify, '<4 METs')) issues.push('Low capacity because of the joints');

  // Soliqua is an injection, Synjardy a pill
  x = run(y => names(y, 'სოლიქვა, სინჯარდი 5/1000'));
  if (!x.med('სოლიქვა').includes('კომბინირებული ინექცია') || x.med('სოლიქვა').includes('აბი') || !x.med('სინჯარდი').includes('კომბინირებული აბი')) issues.push('Combined: ' + x.med('სოლიქვა') + x.med('სინჯარდი'));
});

// ==================== v0.94 AFTER 2000 INVENTED PATIENTS, FROM THEIR STORY TO THE CLINICIAN (260) ====================
addCase(260, 'v0.94 medicines without commas, a narrowed valve, a blood thinner without its name, INR beside an artificial valve, A15 in the patient\'s words, a finished steroid, answered questions, names', () => baseHealthy(50, 'male', 75, 178, 'P260'), (s, t, r, sum, issues) => {
  const run = change => {
    const base = baseHealthy(50, 'male', 75, 178, 'P260x');
    change(base); api.setState(base);
    const b = api.buildClinicianSummary(), m = api.medicationSections();
    return {
      red: b.immediate, verify: b.verify, others: m.others, unknown: m.unknown,
      tests: Object.fromEntries(api.suggestedTests().map(x => [x.name, x.reasons.join('; ')])),
      rows: m.sections.flatMap(a => a.rows.map(x => `${a.title} | ${x.drug}`)),
      med: name => { for (const a of m.sections) { const row = a.rows.find(x => x.drug.includes(name)); if (row) return `${a.title}: ${row.drug}: ${row.text.join('; ')}`; } return ''; }
    };
  };
  const names = (x, text) => { x.officialAnswers.q34 = 'yes'; x.texts.q34 = text; };
  const has = (list, word) => list.some(x => x.includes(word));
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const INR = 'INR, aPTT, თრომბოციტები';

  // 1. Medicines without commas: the advice stands beside the recognised name and its dose, every other name is listed apart
  [['პრადაქხა 110 კონკორდი 5 ფუროსემი 40', ['კონკორდი 5'], ['პრადაქხა 110', 'ფუროსემი 40']],
    ['Eliquis 5 mg twice Synthroid 88 mcg Toprol 50 mg Crestor 10 mg Prilosec 20 mg', ['Eliquis 5 mg twice', 'Crestor 10 mg'], ['Synthroid 88 mcg', 'Toprol 50 mg', 'Prilosec 20 mg']],
    ['კონკორი 5მგ ვარფორინი 5მგ კრესტორი 20მგ', ['კონკორი 5მგ', 'კრესტორი 20მგ'], ['ვარფორინი 5მგ']],
    ['კორასპინი 100 ბელოკი 50 გლიფორი 1000 ორჯერ დელიქსი 5', ['კორასპინი 100', 'გლიფორი 1000 ორჯერ'], ['ბელოკი 50', 'დელიქსი 5']],
    ['კარვედილოლი 12.5 მგ ენტრესტა 49/51 და ელიქვისი 5', ['კარვედილოლი 12.5 მგ', 'ელიქვისი 5'], ['ენტრესტა 49/51']],
    ['Concor Synthroid Crestor', ['Concor', 'Crestor'], ['Synthroid']],
    ['ვარფორინი 5მგ ბისოპრალოლი 5მგ', [], ['ვარფორინი 5მგ', 'ბისოპრალოლი 5მგ']],
    // remarks and dates stay with their medicine
    ['მედროლი 16 მგ შემდეგ 8 მგ', ['მედროლი 16 მგ შემდეგ 8 მგ'], []],
    ['ოზემპიკი კვირაობით 1 მგ აპრილიდან ბოლოს 27 დეკემბერს', ['ოზემპიკი კვირაობით 1 მგ აპრილიდან ბოლოს 27 დეკემბერს'], []]
  ].forEach(([text, known, unknown]) => {
    const x = run(y => { names(y, text); y.medRows = [{ name: text.split(' ')[0], dose: text.split(' ').slice(1).join(' ') }]; });
    if (!same(x.rows.map(z => z.split(' | ')[1]).sort(), [...known].sort())) issues.push(`${text}: known ${x.rows}`);
    if (!same(x.unknown.map(z => z.replace(/ \(იქნებ.*/, '')), unknown)) issues.push(`${text}: unknown ${x.unknown}`);
  });
  // and the red lines name only the medicine they are about
  let x = run(y => names(y, 'Eliquis 5 mg twice Synthroid 88 mcg Ozempic 1 mg Crestor 10 mg, ასპირინი და პლავიქსი'));
  if (!has(x.red, '(A13): Eliquis 5 mg twice, ასპირინი, პლავიქსი (') || !has(x.red, ': Ozempic 1 mg (')) issues.push('Red lines of a row without commas: ' + x.red);
  x = run(y => names(y, 'კონკორი 5მგ ვარფორინი 5მგ კრესტორი 20მგ'));
  if (!has(x.red, 'შესაძლოა ვარფარინი') || !x.tests[INR]) issues.push('Misspelled warfarin between two medicines: ' + x.red);
  x = run(y => { names(y, 'ტრამადოლი თავის ტკივილზე მეზობელმა მომცა'); y.medRows = [{ name: 'ტრამადოლი', dose: 'თავის ტკივილზე მეზობელმა მომცა' }]; });
  if (!x.med('ტრამადოლი').includes('მეზობელმა მომცა') || x.unknown.length) issues.push('A remark of the patient is taken for a medicine: ' + x.unknown);

  // 2. A narrowed valve is stenosis; an artery, a canal and a denial are not
  const stenosis = text => has(run(y => { y.officialAnswers.q5 = 'yes'; y.texts.q5 = text; }).red, 'სარქვლის სტენოზი');
  ['აორტის სარქვლის შევიწროება', 'სარქველი შევიწროებული მაქვს', 'აორტის სარქველი ძლიერად ვიწრო მაქვს', 'сужение аортального клапана', 'аортальный клапан сужен', 'My aortic valve is narrowed',
    'საძილე არტერიის შევიწროება და აორტის სარქვლის შევიწროება'].forEach(text => { if (!stenosis(text)) issues.push('Narrowed valve is missed: ' + text); });
  ['სარქვლის შევიწროება არ მაქვს', 'საძილე არტერიის შევიწროება', 'сужение сосудов сердца', 'coronary arteries are narrowed', 'ხერხემლის არხის შევიწროება და სარქვლის პროლაფსი', 'no narrowing of the aortic valve',
    'კორონარული არტერიის შევიწროება, სარქვლის უკმარისობა'].forEach(text => { if (stenosis(text)) issues.push('Not a narrowed valve: ' + text); });

  // 3. A blood thinner without its name; what thins the sputum is none, aspirin beside these words has its name
  ['სისხლის გამათხელებელი', 'სისხლის გასათხელებელი აბი', 'таблетки для разжижения крови', 'a blood thinner'].forEach(text => {
    x = run(y => { names(y, text); y.modernAnswers.m9_anticoag = 'unknown'; });
    if (!has(x.red, `(A13): ${text} (A13 = „არ ვიცი“)`) || !same(x.unknown, [text])) issues.push(`${text}: ${x.red} / ${x.unknown}`);
    x = run(y => { names(y, text); y.modernAnswers.m9_anticoag = 'yes'; });
    if (x.red.filter(z => z.includes('A13')).length !== 1) issues.push(`${text}, A13 yes: ${x.red}`);
  });
  ['ნახველის გასათხელებელი', 'таблетки для разжижения мокроты'].forEach(text => { x = run(y => names(y, text)); if (has(x.red, 'A13')) issues.push(text + ': ' + x.red); });
  x = run(y => { names(y, 'ასპირინი სისხლის გამათხელებელი'); y.modernAnswers.m9_anticoag = 'no'; });
  if (x.unknown.length || x.red.filter(z => z.includes('A13')).length !== 1) issues.push('Aspirin, a blood thinner: ' + x.unknown + x.red);

  // 4. An artificial valve and a thinner whose name is not known: INR. Not with a known one, a guessed other medicine or without the valve
  const inr = (text, a13 = 'yes', chips = ['valve']) => Boolean(run(y => { names(y, text); y.modernAnswers.m2_cied = 'yes'; y.modernChips.m2_cied = chips; y.modernAnswers.m9_anticoag = a13; }).tests[INR]);
  if (!inr('Previscan 20 mg') || !inr('სისხლის გამათხელებელი', 'unknown') || !inr('ვარფარინი 5')) issues.push('INR beside an artificial valve');
  if (inr('ელიქვისი 5, Previscan') || inr('ასპირინი კარდიო 100, ბისოპრალოლი 5') || inr('Previscan 20 mg', 'no') || inr('Previscan 20 mg', 'yes', ['stent'])) issues.push('INR without a reason');

  // 5. A15 in the patient's own words, once
  const a15 = (chips, text) => { const z = run(y => { y.modernAnswers.m11_prev_anesth = 'yes'; y.modernChips.m11_prev_anesth = chips; y.texts.m11_prev_anesth = text; }); return [...z.red, ...z.verify].filter(l => l.includes(text || 'A15')); };
  [[], ['ponv'], ['mh_history'], ['difficult_intubation'], ['prolonged_wake', 'ponv']].forEach(chips => {
    if (a15(chips, 'ძმა ნარკოზზე ხესავით გაშეშდა').length !== 1) issues.push('A15 text, buttons ' + chips);
  });
  if (a15(['ponv'], '').length || !a15([], '')[0].endsWith('(A15): დააზუსტეთ დეტალები.')) issues.push('A15 without text');

  // 6. A steroid whose last dose was more than 7 days ago is not continued
  const steroid = dose => run(y => { names(y, 'მედროლი 16 მგ'); y.modernAnswers.m10_diabetes_weight = 'yes'; y.modernChips.m10_diabetes_weight = ['steroids']; y.modernChipLastDose = { 'm10_diabetes_weight:steroids': dose }; }).med('მედროლი');
  if (!steroid('gt_7_days').startsWith('გადაწყვიტოს ექიმმა') || !steroid('gt_7_days').includes('სტრეს-დოზის')) issues.push('Finished steroid: ' + steroid('gt_7_days'));
  if (!steroid('today').startsWith('გაგრძელდეს') || !steroid('').startsWith('გაგრძელდეს')) issues.push('Steroid of today: ' + steroid('today'));

  // 7. What the clinician has answered is not asked any more
  const sglt2 = hf => has(run(y => { y.officialAnswers.q26 = 'no'; y.modernAnswers.m10_diabetes_weight = 'yes'; y.modernChips.m10_diabetes_weight = ['sglt2']; y.clinician.confirmedHF = hf; }).verify, 'SGLT-2 ჩვენება');
  if (!sglt2(null) || !sglt2(false) || sglt2(true)) issues.push('The question about the SGLT-2 inhibitor');
  const a3 = v => run(y => { y.modernAnswers.m3_vte = 'unknown'; y.clinician.confirmedDvtPe = v; }).verify.filter(l => l.includes('A3')).map(l => l.includes('არ ვიცი') ? 'unknown' : 'history').join();
  if (a3(null) !== 'unknown' || a3(true) !== 'history' || a3(false) !== '') issues.push(`A3: ${a3(null)} / ${a3(true)} / ${a3(false)}`);

  // 8, 9. Names
  ['ასპირინ კარდიო', 'ასპირინი კარდიო 100', 'Аспирин кардио', 'Aspirin Cardio'].forEach(text => {
    x = run(y => names(y, text));
    if (x.unknown.length || !x.med(text).startsWith('სისხლის გამათხელებელი')) issues.push(text + ': ' + x.unknown);
  });
  ['ნივრის კაფსულები', 'ნივრის აბი', 'რაზაგილინი 1', 'დოქსაზოზინი 4'].forEach(text => { x = run(y => names(y, text)); if (x.unknown.length || !x.med(text)) issues.push('Not recognised: ' + text); });
  [['traadol', 'ტრამადოლი'], ['ранека', 'რანექსა'], ['арифан', 'არიფონ რეტარდი'], ['ვარრფაირნი', 'ვარფარინი'], ['ვაფარინი', 'ვარფარინი'], ['ამლადიპინი', 'ამლოდიპინი']].forEach(([typed, name]) => {
    x = run(y => names(y, typed));
    if (!x.unknown[0] || !x.unknown[0].includes(`იქნებ „${name}“`)) issues.push(`${typed}: ${x.unknown}`);
  });
  ['კალიუმი', 'ვიტამინები'].forEach(text => { x = run(y => names(y, text)); if (!same(x.unknown, [text])) issues.push(`${text}: ${x.unknown}`); });
});

let passed = 0;
let findings = [];
for (const tc of patients) {
  const s = tc.buildFn();
  api.setState(s);
  const t = api.getScaleTriggers();
  const r = {
    anthro: api.calcAnthropometrics(), asa: api.calcASA(), apfel: api.calcApfel(),
    rcri: api.calcRCRI(), ariscat: api.calcARISCAT(), vte: api.calcVTEScreen(),
    stopBang: api.calcStopBang(), obese: api.calcOBESE(), cfs: api.calcCFS(), snaq: api.calcSNAQ()
  };
  const sum = api.buildClinicianSummary();
  const issues = [];
  tc.checkFn(s, t, r, sum, issues);
  if (issues.length === 0) passed++;
  else findings.push({ id: tc.id, label: tc.label, issues });
}

console.log(`SIMULATION_SUMMARY: ${passed}/${patients.length} passed without findings.`);
if (findings.length) {
  console.error('FINDINGS:', JSON.stringify(findings, null, 2));
  process.exit(1);
}
