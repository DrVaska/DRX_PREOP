#!/usr/bin/env node
// Run from the repository root: node tests/clinical_audit_v074.cjs [--write]
// Standalone black-box tests. No code or expected results from the existing simulation suite.
// The matrix scores the defined local subset. Clinical departures are separate observations.
'use strict';
const fs = require('node:fs'), vm = require('node:vm'), crypto = require('node:crypto');
const file = 'app/todua_preop_questionnaire_standalone.html';
const html = fs.readFileSync(file, 'utf8');
const elements = {}, storage = new Map();
const nothing = () => {};
function el(id) {
  return elements[id] ||= {style:{}, classList:{add:nothing,remove:nothing,toggle:nothing}, value:'',
    setAttribute:nothing, getAttribute:()=>'', focus:nothing, scrollIntoView:nothing, innerHTML:''};
}
const sandbox = {window:{scrollTo:nothing},document:{getElementById:el,querySelectorAll:()=>[],createElement:el},
  setTimeout:nothing,clearTimeout:nothing,URLSearchParams,URL,console,
  sessionStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}};
vm.runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],sandbox);
const a = sandbox.window.__TODUA_PREOP_V3__;
const result = {version:a.APP_VERSION, sha256:crypto.createHash('sha256').update(html).digest('hex'),
  groups:{}, mismatches:[], triggerMatrix:[], observations:{}};
const s=a.getState();
function setup(age=35,sex='male',weight=70,height=175) {
  Object.assign(s,a.defaultState());
  Object.assign(s.patient,{fullName:'Audit',age:String(age),sex,weight:String(weight),height:String(height),npoAcknowledged:true});
  for (let i=1;i<=43;i++) if(i!==35) s.officialAnswers['q'+i]='no';
  for (const id of ['q8_a','q8_b','q9_a','q9_b','q9_c']) s.officialAnswers[id]='no';
  for (let i=1;i<=4;i++) s.snaqAnswers['snaq'+i]='no';
  for (const q of a.MODERN_ITEMS) s.modernAnswers[q.id]=q.id==='m1_mets'?'yes':'no';
  if (sex==='female') s.gyn.pregnant='no';
  s.signature.valid=true;
  s.signature.dataUrl='data:image/png;base64,AAA';
  return s.clinician;
}
function seal(){s.signature.signedPayloadHash=a.computePayloadHash(s);}
function check(group,input,expected,actual) {
  const row = result.groups[group] ||= {cases:0,mismatches:0};
  row.cases++;
  if(JSON.stringify(expected)!==JSON.stringify(actual)) {
    row.mismatches++;
    if(row.mismatches<=5) result.mismatches.push({group,input,expected,actual});
  }
}
const bit=(n,i)=>!!(n & (1<<i));
const sum=arr=>arr.reduce((x,y)=>x+Number(y),0);
const round=x=>Math.round(x*10)/10;
const obs=result.observations;
const card=()=>a.getScaleTriggers();
function flags(){const t=card();return Object.keys(t).filter(k=>t[k].active&&!t[k].alwaysOn).sort();}
function modern(id,...chips){s.modernAnswers[id]='yes';s.modernChips[id]=chips;}
const rfields=['confirmedIHD','confirmedHF','confirmedCVA','confirmedInsulin','creatinineOver2','highRiskSurgery'];
const negativeRcri=()=>Object.fromEntries(rfields.map(k=>[k,false]));
for(let m=0;m<64;m++) {
  const c=setup(), values=rfields.map((k,i)=>c[k]=bit(m,i)), n=sum(values), r=a.calcRCRI();
  check('RCRI',m,[n,['low','moderate','high','critical'][Math.min(n,3)]],[r.score,r.level]);
}
for(let m=0;m<16;m++){
  const c=setup(35,bit(m,0)?'female':'male');
  s.officialAnswers.q39=bit(m,1)?'no':'yes';
  if(bit(m,2)) modern('m11_prev_anesth','ponv','motion_sickness');
  c.postopOpioids=bit(m,3);
  const n=sum([0,1,2,3].map(i=>bit(m,i))), r=a.calcApfel();
  check('Apfel',m,[n,true],[r.score,r.label.includes([10,21,39,61,79][n]+'%')]);
}
for(let m=0;m<256;m++){
  const v=Array.from({length:8},(_,i)=>bit(m,i));
  const [snore,tired,apnea,bp,bmi,age,neck,male]=v;
  const c=setup(age?51:50,male?'male':'female',bmi?141:140,200);
  const chips=['snore','tired','observed_apnea'].filter((_,i)=>v[i]);
  if(chips.length) modern('m5_osa',...chips);
  s.officialAnswers.q4=bp?'yes':'no'; c.neckOver40=neck;
  const r=a.calcStopBang(), n=sum(v);
  const level=n>=5 || (sum(v.slice(0,4))>=2 && (male||bmi||neck))?'high':n>=3?'moderate':'low';
  check('STOP-Bang',m,[n,level],[r.score,r.level]);
}
for(let m=0;m<32;m++){
  const c=setup(bit(m,4)?56:55,'male',bit(m,0)?105:104,200);
  c.beard=bit(m,1);c.edentulous=bit(m,2);
  if(bit(m,3)) modern('m5_osa','snore');
  const n=sum([0,1,2,3,4].map(i=>bit(m,i))), r=a.calcOBESE();
  check('OBESE',m,[n,n>=2],[r.score,r.level!=='low']);
}
const ari={spo2Band:{ge96:0,'91_95':8,le90:24},incisionSite:{peripheral:0,upper_abd:15,intrathoracic:24},surgeryDuration:{lt2h:0,'2_3h':16,gt3h:23}};
for(const [age,points] of [[50,0],[51,3],[80,3],[81,16]])
for(const [spo2Band,ox] of Object.entries(ari.spo2Band))
for(const [incisionSite,site] of Object.entries(ari.incisionSite))
for(const [surgeryDuration,duration] of Object.entries(ari.surgeryDuration))
for(let m=0;m<8;m++) {
  const c=setup(age);
  Object.assign(c,{spo2Band,incisionSite,surgeryDuration,respInfection30d:bit(m,0),preopHbUnder10:bit(m,1),emergency:bit(m,2)});
  const n=points+ox+site+duration+(bit(m,0)?17:0)+(bit(m,1)?11:0)+(bit(m,2)?8:0), r=a.calcARISCAT();
  check('ARISCAT',[age,spo2Band,incisionSite,surgeryDuration,m],[n,n<26?'low':n<45?'moderate':'critical'],[r.score,r.level]);
}
const vfields=['confirmedVaricose','confirmedCopd','confirmedPregnant','confirmedEstrogen','confirmedDvtPe','activeCancerConfirmed','thrombophiliaConfirmed'];
for(const [age,points] of [[40,0],[41,1],[60,1],[61,2],[74,2],[75,3]])
for(const [band,op] of Object.entries({minor:1,major45:2,arthroplasty:5}))
for(let m=0;m<256;m++) {
  const c=setup(age,'female',bit(m,7)?101:100,200);
  vfields.forEach((k,i)=>c[k]=bit(m,i));c.vteSurgeryBand=band;
  const n=points+op+sum([1,1,1,1,3,2,3,1].map((x,i)=>bit(m,i)?x:0)), r=a.calcVTEScreen();
  check('VTE-local',[age,band,m],[n,n<3?'low':n<5?'moderate':'critical'],[r.score,r.level]);
}
setup();
for(let m=0;m<4096;m++) {
  const weights=[275,175,275,550,800,270,350,800,450,525,600,750];
  const n=sum(weights.map((v,i)=>{s.dasiAnswers['dasi'+(i+1)]=bit(m,i)?'yes':'no';return bit(m,i)?v:0}))/100;
  const r=a.calcDASI();
  check('DASI',m,[n,n<=34?'moderate':'low'],[r.score,r.level]);
}
for(let m=0;m<16;m++) {
  setup();
  const n=sum([3,2,1,1].map((x,i)=>{s.snaqAnswers['snaq'+(i+1)]=bit(m,i)?'yes':'no';return bit(m,i)?x:0}));
  check('SNAQ-local',m,[n,n>=3],[a.calcSNAQ().score,card().cfs.triggered]);
}
for(let v=1;v<=9;v++){
  setup(65).cfsConfirmed=v;
  check('CFS',v,[v,v>=5],[a.calcCFS().score,card().miniCog.triggered]);
}
for(const clock of [0,2,null,1]) for(const words of [0,1,2,3,null,4]){
  Object.assign(setup(70),{miniCogClock:clock,miniCogWords:words});
  const n=[0,2].includes(clock)&&[0,1,2,3].includes(words)?clock+words:null,r=a.calcMiniCog();
  check('Mini-Cog',[clock,words],[n,n===null?null:n<3?'high':'low'],[r.score,r.level]);
}
for(const sex of ['female','male']) for(const h of [140,152.3,152.4,160,180,200]) for(const w of [42,64,90,100,120,140,160]) {
  setup(40,sex,w,h);
  const r=a.calcAnthropometrics(), bmi=10000*w/h**2, ibw=(sex==='male'?50:45.5)+Math.max(h-152.4,0)*2.3/2.54;
  const lbw=9270/(sex==='male'?6680/w+216e4/h**2:8780/w+244e4/h**2);
  const expected=[round(bmi),round(ibw),round(lbw),bmi>=30&&w>ibw?round(.6*ibw+.4*w):null,Math.round(6*ibw)+'–'+Math.round(8*ibw)+' მლ'];
  check('Anthro-local',[sex,h,w],expected,[r.bmi,r.ibw,r.lbw,r.adjbw,r.vtRange]);
}

function matrix(input,expected) {
  const actual=flags();
  check('Triggers',input,[...expected].sort(),actual);
  const calendar=triage();
  const {immediate,verify}=a.buildClinicianSummary();
  const tests=a.suggestedTests();
  result.triggerMatrix.push({input,active:actual,asa:a.calcASA().score,calendar,immediate,verify,tests});
  const needsReview=verify.length>0 || calendar.completion<100 || calendar.asa==='II';
  const urgent=immediate.length>0 || ['III','IV','V'].includes(calendar.asa);
  check('Calendar minimum',input,true,urgent ? calendar.level==='high' : !needsReview || calendar.level!=='low');
}
const officialExpected={q1:['rcri'],q2:['rcri'],q3:['rcri'],q4:['rcri'],q5:['rcri'],q12:['ariscat'],q13:['ariscat'],q14:['ariscat'],q19:['rcri'],q25:['vte'],q26:['rcri'],q39:['ariscat']};
for(const item of a.OFFICIAL_ITEMS) {
  for(const sub of [null,...item.subs||[]]) {
    setup();
    const id=sub?.id||item.id;
    if(item.textOnly) s.texts[id]='Audit'; else s.officialAnswers[item.id]='yes';
    if(sub) s.officialAnswers[id]='yes';
    const expected=[...officialExpected[item.id]||[]];
    if(['q1_a','q2_a'].includes(id)) expected.push('dasi');
    if(['q9_b','q9_c'].includes(id)) expected.push('obese');
    matrix(id,expected);
  }
}
const modernExpected={A1:['rcri'],A2:['rcri'],A3:['vte'],A5:['stopBang'],A6:['obese'],A7:['ariscat'],A8:['ariscat'],A10:['rcri'],A11:['vte']};
for (const q of a.MODERN_ITEMS) {
  for(const val of [q.num==='A1'?'no':'yes',...q.allowUnknown?['unknown']:[]]) {
    for(const choice of [null,...(val==='unknown' && q.num!=='A1'?[]:q.chips||[])]) {
      setup();
      const id=choice?.id;
      s.modernAnswers[q.id]=val;
      if(id) s.modernChips[q.id]=[id];
      const expected=[...(val==='unknown'&&q.num!=='A1'?[]:modernExpected[q.num]||[])];
      if(['stroke_recent','stroke_tia'].includes(id)) expected.push('rcri','miniCog');
      if(id==='snore'||id==='difficult_intubation') expected.push('obese');
      if(id==='copd') expected.push('vte');
      if(id==='insulin') expected.push('rcri');
      matrix([q.num,val,id].filter(Boolean).join('/'),expected);
    }
  }
}
// Baseline workup with a single symptom, no modifier from DASI or RCRI.
for(const age of [11,12,17,18,44,45,52,53,64,65]) for(const sex of ['male','female'])
for(const minor of [true,false]) for(const symptom of ['none','q1','q2','q3','q5']){
  const c=setup(age,sex);
  if(minor)c.vteSurgeryBand='minor';
  if(symptom!=='none')s.officialAnswers[symptom]='yes';
  const eligible=age>=18&&!minor,known=symptom==='q5';
  const ecg=symptom==='q1'||symptom==='q3'||(symptom==='q2'&&age>=18)||(eligible&&known);
  const bnp=eligible&&(known||age>=65||(age>=45&&symptom!=='none'));
  const pregnancy=sex==='female'&&age>=12&&age<=52;
  const names=a.suggestedTests().map(x=>x.name);
  check('Workup-local',[age,sex,minor,symptom],[ecg,bnp,pregnancy],
    [names.includes('ეკგ'),names.some(x=>x.startsWith('BNP')),names.includes('ორსულობის ტესტი')]);
}
for(const sex of ['male','female']) for(const age of [50,51,55,56,60,61,64,65,69,70]) for(const bmi of [25,26,26.01,29.99,30,35,35.01,40]) for(const htn of [false,true]){
  setup(age,sex,bmi*4,200);
  if(htn) s.officialAnswers.q4='yes';
  const exp={rcri:age>=65||htn,vte:age>=61||bmi>=30,cfs:age>=65,miniCog:age>=70,obese:age>55||bmi>26,stopBang:bmi>=30||(htn&&age>50&&sex==='male')};
  check('Demographic triggers',[age,sex,bmi,htn],Object.keys(exp).filter(k=>exp[k]).sort(),flags());
}
for (const answer of ['yes','no','unknown']) for (const marker of ['none','age','q1','q2','q3','q4','q5','q19','q26','q39','A2','A4','A10','A14','q1_a','q2_a']){
  setup(marker==='age'?65:35);
  s.modernAnswers.m1_mets=answer;
  if(marker[0]==='q') s.officialAnswers[marker.split('_')[0]]=s.officialAnswers[marker]='yes';
  if(marker==='A2') modern('m2_cied','pacemaker');
  if(marker==='A4') modern('m4_neuro','stroke_tia');
  if(marker==='A10') modern('m_hemodialysis');
  if(marker==='A14') modern('m10_diabetes_weight','insulin');
  const expected=marker.endsWith('_a')||(marker!=='none'&&answer!=='yes');
  check('DASI gate',[answer,marker],[expected,expected],[card().dasi.triggered,a.visibleSteps().some(x=>x.id===6)]);
}
for (const key of ['rcri','ariscat','vte','stopBang','obese','cfs','miniCog','dasi']) {
  const c=setup();c.manualScales[key]=true;
  check('Manual',key+' open',true,card()[key].active);
  c.manualScales[key]=false;
  check('Manual',key+' close',false,card()[key].active);
  Object.assign(s.patient,{age:'75',weight:'110'});
  s.officialAnswers.q13='yes';s.modernAnswers.m1_mets='no';
  check('Manual',key+' triggered again',true,card()[key].active);
}
for(const [id,cls] of Object.entries({q1:'II',q2:'II',q3:'II',q4:'II',q5:'III',q7:'III',q10:'II',q13:'II',q17:'II',q19:'II',q26:'II',q27:'II',q36:'II',q39:'II',q40:'II',q41:'II',q43:'II'})){
  setup();s.officialAnswers[id]='yes';
  check('ASA-local',id,cls,a.calcASA().score);
}
for(const cls of ['I','II','III','IV','V']) {
  setup().asaConfirmed=cls;modern('m4_neuro','stroke_recent');
  check('ASA-local','manual '+cls,cls,a.calcASA().score);
}
for (const [field,role,asa] of [['confirmedCVA','stroke_recent','IV'],['confirmedInsulin','insulin','III'],['confirmedCopd','copd','III'],['confirmedDvtPe',null,'III'],['confirmedApnea','cpap','II'],['confirmedPregnant',null,'II'],['activeCancerConfirmed','active_cancer','II']]){
  const c=setup(35,'female');
  const key={confirmedCVA:'m4_neuro',confirmedInsulin:'m10_diabetes_weight',confirmedCopd:'m_lung_chronic',confirmedDvtPe:'m3_vte',confirmedApnea:'m5_osa',activeCancerConfirmed:'m_cancer'}[field];
  if(key)modern(key,...role?[role]:[]);else s.gyn.pregnant='yes';
  const first=a.calcASA().score;c[field]=false;
  check('ASA-local',field,[asa,'I'],[first,a.calcASA().score]);
}
for(const key of rfields) {
  const c=setup();Object.assign(c,negativeRcri());c[key]=null;
  if(key==='confirmedCVA')s.modernAnswers.m4_neuro='unknown';
  if(key==='confirmedInsulin')s.modernAnswers.m10_diabetes_weight='unknown';
  check('Missing','RCRI '+key,null,a.calcRCRI().score);
}
const normalAri={spo2Band:'ge96',incisionSite:'peripheral',surgeryDuration:'lt2h',preopHbUnder10:false,respInfection30d:false,emergency:false};
for(const key in normalAri) {
  const c=setup();Object.assign(c,normalAri);c[key]=null;
  if(key==='respInfection30d') delete s.modernAnswers.m_resp_infection;
  check('Missing','ARISCAT '+key,null,a.calcARISCAT().score);
}
for(let i=1;i<=12;i++){
  setup(65);s.modernAnswers.m1_mets='no';
  for(let j=1;j<=12;j++) if(i!==j) s.dasiAnswers['dasi'+j]='yes';
  check('Missing','DASI '+i,null,a.calcDASI().score);
  s.clinicianDasi['dasi'+i]='yes';
  check('DASI correction',i,58.2,a.calcDASI().score);
}
for(let i=1;i<=4;i++){
  setup();delete s.snaqAnswers['snaq'+i];
  check('Missing','SNAQ '+i,null,a.calcSNAQ().score);
}
setup(65);check('Missing','CFS',null,a.calcCFS().score);
setup();s.modernAnswers.m5_osa='unknown';check('Missing','OSA',[null,null],[a.calcStopBang().score,a.calcOBESE().score]);
setup();s.modernAnswers.m11_prev_anesth='unknown';check('Missing','Apfel',null,a.calcApfel().score);
setup();check('Missing','VTE',null,a.calcVTEScreen().score);

function triage(){
  seal();
  const x=a.computeTriageSummary(s);
  return {level:x.level,asa:x.asaScore,reasons:x.reasons,completion:x.completionPct};
}
function presentation(name){
  seal();
  const emr=a.buildPlainTextReport();
  a.buildPrintArea('full');
  const full=el('printArea').innerHTML;
  return {triage:triage(),emr:emr.includes(name),annex:full.includes(name),scoreRow:full.includes('<td><strong>'+name+'</strong></td>')};
}
function vals(r){return [r.status,r.score,r.level,r.label];}
for(const [key,title,fields] of [
  ['ariscat','ARISCAT',{...normalAri,spo2Band:'le90',preopHbUnder10:true,surgeryDuration:'gt3h'}],
  ['miniCog','Mini-Cog',{miniCogWords:0,miniCogClock:0}],
  ['vte','Caprini',{vteSurgeryBand:'arthroplasty'}],
  ['rcri','RCRI',{...negativeRcri(),confirmedHF:true,highRiskSurgery:true}],
  ['dasi','DASI',{}],
  ['cfs','CFS',{cfsConfirmed:6}],
  ['obese','OBESE',{beard:true,edentulous:true}],
  ['stopBang','STOP-Bang',{neckOver40:true}]
]){
  const c=setup();
  Object.assign(c,fields); c.manualScales[key]=true;
  if(key==='dasi') for(let j=1;j<=12;j++) s.clinicianDasi['dasi'+j]='no';
  const model=({obese:a.calcOBESE,vte:a.calcVTEScreen,cfs:a.calcCFS})[key]?.().model||title;
  const before=presentation(model);
  c.manualScales[key]=false;
  obs['close_'+key]={before,after:presentation(model)};
}
for(const device of ['icd','stent','pacemaker','valve']){
  const c=setup();Object.assign(c,negativeRcri(),{confirmedIHD:null,highRiskSurgery:true});
  modern('m2_cied',device);
  const before=vals(a.calcRCRI());c.confirmedIHD=false;
  obs[device]=[before,vals(a.calcRCRI())];
}
for(const age of [5,35]){
  const c=setup(age,'female',age===5?20:45,age===5?110:140);
  c.postopOpioids=true;
  const anthropometry=a.calcAnthropometrics();
  obs['height_'+s.patient.height]={anthropometry,apfel:vals(a.calcApfel()),triage:triage()};
}
setup(40,'male',40,200);obs.underweight=a.calcAnthropometrics();
setup(35,'female',60,165);modern('m5_osa','cpap');s.clinician.neckOver40=false;
obs.cpap=vals(a.calcStopBang());
setup(51,'male');modern('m5_osa','tired','snore');
obs.neckMissing=vals(a.calcStopBang());
setup(51,'male');modern('m5_osa','tired');obs.neckUnknown=vals(a.calcStopBang());
setup(51,'male');obs.neckLow=vals(a.calcStopBang());s.clinician.neckOver40=true;obs.neckYes=vals(a.calcStopBang());
setup(45,'male');s.modernAnswers.m5_osa='unknown';s.clinician.confirmedSnore=true;
obs.snoreOnly={active:flags(),asa:a.calcASA().score};
setup(45,'male');s.officialAnswers.q39='yes';s.officialAnswers.q26='yes';modern('m10_diabetes_weight','insulin');
s.clinician.vteSurgeryBand='major45';
obs.caprini={score:vals(a.calcVTEScreen()),fields:a.calcVTEScreen().usedFactors};
setup(35,'male');modern('m4_neuro','stroke_recent');
s.clinician.confirmedCVA=false;s.modernAnswers.m1_mets='unknown';
obs.deniedStroke={triggers:flags(),triage:triage(),rcri:a.calcRCRI().usedFactors,alert:a.buildClinicianSummary().immediate.filter(x=>x.includes('TIA'))};
setup();s.modernAnswers.m1_mets='unknown';s.clinician.confirmedCVA=true;
obs.confirmedStroke={active:flags(),dasi:card().dasi.triggered};
setup(35,'female');s.clinician.confirmedPregnant=true;
obs.pregnantOverride={asa:a.calcASA().score,tests:a.suggestedTests().map(x=>x.name)};
setup(35,'male');s.modernAnswers.m1_mets='no';s.modernChips.m1_mets=['chest_pain'];
obs.exertion={active:flags(),triage:triage()};
setup(35,'male');s.modernAnswers.m1_mets='unknown';s.modernChips.m1_mets=['chest_pain'];
obs.exertionUnknown={active:flags(),triage:triage()};
for(const age of [10,60]){
  const c=setup(age);Object.assign(c,negativeRcri(),{confirmedIHD:true,confirmedHF:true,vteSurgeryBand:'minor'});
  for(let i=1;i<=12;i++)s.clinicianDasi['dasi'+i]='no';
  obs['minor_'+age]={rcri:vals(a.calcRCRI()),dasi:a.calcDASI().score,tests:a.suggestedTests().filter(x=>x.name.includes('BNP'))};
}
setup(35,'female');s.officialAnswers.q34='yes';s.texts.q34='Yasmin';
obs.hormone={active:flags(),found:a.calcVTEScreen().usedFactors};
setup(35,'male');s.clinician.vteSurgeryBand='minor';s.snaqAnswers.snaq1='yes';delete s.snaqAnswers.snaq4;
obs.partialNutrition={snaq:a.calcSNAQ(),active:flags(),triage:triage()};
setup(35,'male');s.modernAnswers.m10_diabetes_weight='unknown';
obs.unknownDiabetes={asa:vals(a.calcASA()),triage:triage()};
setup(35,'male');s.officialAnswers.q13='yes';s.clinician.spo2Band='le90';s.clinician.surgeryDuration='gt3h';
obs.partialARISCAT={result:a.calcARISCAT(),triage:triage()};
setup(35,'male');modern('m_resp_infection');Object.assign(s.clinician,normalAri,{respInfection30d:null,preopHbUnder10:true});
obs.cold=vals(a.calcARISCAT());
setup(35,'female');modern('m11_prev_anesth','motion_sickness');s.clinician.postopOpioids=null;
obs.apfelAuto=vals(a.calcApfel());
setup(35,'male');s.officialAnswers.q25='yes';s.clinician.confirmedVaricose=false;s.clinician.vteSurgeryBand='minor';
obs.varicose={trigger:card().vte.reasons,used:a.calcVTEScreen().usedFactors};
setup(35,'male');modern('m4_neuro','stroke_recent');s.clinician.vteSurgeryBand='major45';
obs.recentStrokeVTE=vals(a.calcVTEScreen());

setup(35,'male');Object.assign(s.clinician,{spo2Band:'le90',surgeryDuration:'gt3h'});
obs.partialIsolated={r:a.calcARISCAT(),triage:triage()};
setup();s.clinician.vteSurgeryBand='arthroplasty';s.modernAnswers.m3_vte='unknown';
obs.vtePartial={score:a.calcVTEScreen().provisionalCount,triage:triage()};
setup();s.officialAnswers.q4='yes';s.modernAnswers.m5_osa='unknown';Object.assign(s.clinician,{confirmedSnore:true,confirmedTired:true,confirmedApnea:false});
obs.sharedSnore=flags();
for(const [drug,group] of [['Lantus','insulin'],['Ozempic','glp1'],['Jardiance','sglt2']]){
  setup();s.officialAnswers.q34='yes';s.texts.q34=drug;modern('m10_diabetes_weight');a.syncQ34Chips();
  check('Medication link',drug,[true,group==='insulin'?1:0,group==='insulin'],[(s.modernChips.m10_diabetes_weight||[]).includes(group),a.calcRCRI().provisionalCount,card().rcri.triggered]);
}
setup();s.officialAnswers.q34='yes';s.texts.q34='Lantus';Object.assign(s.clinician,negativeRcri(),{confirmedInsulin:null});
seal();obs.medConflict={rcri:vals(a.calcRCRI()),immediate:a.buildClinicianSummary().immediate,verify:a.buildClinicianSummary().verify};
setup();modern('m4_neuro','stroke_tia');s.modernAnswers.m1_mets='unknown';s.clinician.confirmedCVA=false;
obs.cvaOverride={active:flags(),rcri:a.calcRCRI().usedFactors};
for (const [q,low,high] of [['q1','q1_a','q1_c'],['q2','q2_a','q2_c']]){
  setup();s.officialAnswers[q]='yes';
  for (const id of ['_a','_b','_c'])s.officialAnswers[q+id]='no';
  s.officialAnswers[low]='yes';const before=triage();
  s.officialAnswers[high]='yes';obs[q]={before,after:triage()};
}
for (const [label,change,match] of [
  ['RCRI',c=>Object.assign(c,negativeRcri(),{confirmedIHD:true,confirmedHF:true}),'RCRI 2/6'],
  ['ARISCAT',c=>Object.assign(c,normalAri,{spo2Band:'le90',surgeryDuration:'gt3h'}),'ARISCAT 47'],
  ['Caprini',c=>c.vteSurgeryBand='arthroplasty','Caprini 5'],
  ['CFS',c=>c.cfsConfirmed=5,'CFS 5/9'],
  ['MiniCog',c=>Object.assign(c,{miniCogClock:0,miniCogWords:2}),'Mini-Cog 2/5'],
  ['DASI',()=>{for(let i=1;i<=12;i++)s.dasiAnswers['dasi'+i]='no'},'DASI 0'],
  ['SNAQ',()=>s.snaqAnswers.snaq1='yes','SNAQ 3/7']
]) {
  change(setup()); const t=triage();
  check('Triage-open',label,[true,true],[t.level!=='low',t.reasons.some(x=>x.includes(match))]);
}


// A clinician can confirm a pregnancy after a missing patient answer.
setup(35,'female');s.gyn.pregnant='';s.clinician.confirmedPregnant=true;seal();
obs.pregnancyOpen={tests:a.suggestedTests().map(x=>x.name),asa:a.calcASA().score,alerts:a.buildClinicianSummary().immediate};
setup();s.clinician.asaConfirmed='I';modern('m_hemodialysis');
obs.ASAoverride={asa:vals(a.calcASA()),triage:triage()};
setup(35,'male');s.officialAnswers.q1='yes';s.officialAnswers.q1_a='no';s.officialAnswers.q1_b='no';s.officialAnswers.q1_c='yes';
obs.onlyNightChestPain=triage();
setup(35,'female');modern('m5_osa','tired');s.officialAnswers.q4='yes';
obs.stopThreshold={unknown:vals(a.calcStopBang())};s.clinician.neckOver40=true;obs.stopThreshold.yes=vals(a.calcStopBang());
setup(35,'female');s.clinician.postopOpioids=null;
obs.autoOpioids=vals(a.calcApfel());
setup();s.officialAnswers.q39='yes';s.clinician.vteSurgeryBand='major45';s.clinician.thrombophiliaConfirmed=null;
obs.vteUnknown=vals(a.calcVTEScreen());
setup(34,'female');s.officialAnswers.q34='yes';s.texts.q34='unknown drug';s.clinician.vteSurgeryBand='minor';
obs.unmappedDrug=vals(a.calcVTEScreen());
setup();s.patient.age='';obs.ageMissing=vals(a.calcASA());
setup();modern('m10_diabetes_weight','other_pills');obs.unidentifiedPills={asa:vals(a.calcASA()),rcri:a.calcRCRI().missingFields};
for(const [key,value,field] of [['confirmedCVA',true,'miniCog'],['cfsConfirmed',5,'miniCog'],['incisionSite','upper_abd','ariscat'],['incisionSite','intrathoracic','ariscat'],['thrombophiliaConfirmed',true,'vte']]){
  setup()[key]=value;
  check('Clinician triggers',key+value,true,card()[field].triggered);
}
setup(34,'female');s.gyn.pregnant='yes';check('Pregnancy trigger','yes',true,card().vte.triggered);
setup(34,'female');s.gyn.pregnant='yes';s.clinician.confirmedPregnant=false;seal();
obs.deniedPregnancy={asa:vals(a.calcASA()),alerts:a.buildClinicianSummary().immediate,tests:a.suggestedTests().map(x=>x.name)};

setup(35,'male');s.officialAnswers.q39='yes';s.clinician.postopOpioids=true;
s.clinician.cfsConfirmed=12;s.clinician.asaConfirmed='XYZ';
s.clinician.vteSurgeryBand='other';
Object.assign(s.clinician,normalAri,{spo2Band:'invalid',surgeryDuration:'invalid',incisionSite:'invalid',preopHbUnder10:'true'});
Object.assign(s.clinician,negativeRcri(),{confirmedHF:'true'});
s.patient.sex='unknown';s.snaqAnswers.snaq1='garbage';s.officialAnswers.q39='garbage';
const raw=JSON.parse(JSON.stringify(s)), accepted=a.validateImportedPayload(raw);
a.applyImportedPayload(raw);
obs.import={accepted,asa:vals(a.calcASA()),ariscat:vals(a.calcARISCAT()),vte:vals(a.calcVTEScreen()),cfs:vals(a.calcCFS()),rcri:vals(a.calcRCRI()),anthro:a.calcAnthropometrics().status,snaq:a.calcSNAQ(),apfel:vals(a.calcApfel())};

result.total=sum(Object.values(result.groups).map(x=>x.cases));
result.failed=sum(Object.values(result.groups).map(x=>x.mismatches));
if(process.argv.includes('--write')) fs.writeFileSync('docs/clinical-audit-v074.json',JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({total:result.total,failed:result.failed,examples:result.mismatches,observations:Object.keys(obs).length}));
if(result.failed)process.exitCode=1;
