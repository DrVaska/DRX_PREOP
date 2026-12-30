// Independent 200-edge-case audit. Run at repository root. No patient imports or external submissions.
// Default Playwright Chromium and checked-in build. Set CHROME if needed, AUDIT_PIN for panel.
// --live verifies public response bytes before using the site. --write saves synthetic evidence.
// --strict returns a failing status for any discrepancy, including clinical review prompts.
// --replay needs the git history: it opens records saved by v0.81.
// Expectations follow the rules of v0.83 and v0.88, agreed with the clinic: the clinician's last answer counts in both
// Caprini and RCRI, one combined pill has one last-dose time, a record begun before v0.82 keeps its time (E045-048).
'use strict';
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const live=process.argv.includes('--live'), file='app/todua_preop_questionnaire_standalone.html';
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const R=[],A='m9_anticoag',D='m10_diabetes_weight';
function add(kind,params,expected){
  const n=R.length+1;
  R.push({id:'E'+String(n).padStart(3,'0'),kind,age:28+(n*13)%32,sex:n%2?'male':'female',w:59+n%8,h:174+n%7,...params,expected});
}
const base={confirmedIHD:false,confirmedHF:false,creatinineOver2:false,highRiskSurgery:false};
const fields=['capMi','capChf','capStroke'],link=['confirmedIHD','confirmedHF','confirmedCVA'];
// 001–024. Exercise the order of edits on more than one card, including reversal.
for(let k=0;k<3;k++){
  const x=fields[k], y=link[k], z=fields[(k+1)%3], other=link[(k+1)%3];
  const c={...base,[y]:false,[other]:false};
  const put=(sequence,expect,plus={})=>add('links',{c,sequence,...plus},{...expect,ticks:fields.filter(f=>expect.ticks.includes(f))});
  put([x,z],{RCRI:2,ASA:'IV',rcriActive:true,ticks:[x,z]});
  put([z,x,'!'+y],{RCRI:1,noSilentConflict:true,ticks:[z]});
  // The "no" takes the tick away, so the next press sets it again (and withdraws the "no"), the last one clears it.
  // IHD and heart failure are then unanswered; stroke is still known from the patient's own "no".
  put([x,'!'+y,x,x],{RCRI:0,rcriActive:true,ticks:[]}); // a tick taken back returns the "no" (v0.88)
  put([x,y,x],{RCRI:1,ticks:[]});
  put([x,'!'+y],{RCRI:0,noSilentConflict:true,ticks:[]},{yes:['q4']});
  put([x,'!'+y,'!'+y],{RCRI:1,ticks:[x]}); // a "no" taken back returns the tick
  put([x,z,'!'+other,z],{RCRI:2,ticks:[x,z]});
  put([x,z,fields[(k+2)%3]],{RCRI:3,ASA:'IV',strokeAlerts:1,ticks:fields},{m:{m4_neuro:['stroke_recent']},c:{...c,confirmedCVA:false}});
}
// 025–056. One recorded time, then edit the substance, formulation, spelling or co-medication.
for(const [chip,before,after,keep=false,mode='normal'] of [
 ['doac','Xarelto','Eliquis'],['doac','Pradaxa','Xarelto'],['doac','ელიქვისი','აპიქსაბანი',true],
 ['doac','Eliquis 2.5 mg','Eliquis 5 mg',true],['doac','Эликвис','Ксарелто'],
 ['lmwh','Arixtra','Clexane'],['lmwh','Clexane','Fraxiparine'],['clopidogrel','Brilinta','Prasugrel'],
 ['warfarin','Warfarin','Sintrom'],['insulin','Tresiba','Lantus'],['insulin','Fiasp','NovoRapid',true],
 ['glp1','Rybelsus','Ozempic'],['glp1','Wegovy','Ozempic',true],['sglt2','Forxiga','Jardiance'],
 ['steroids','Medrol','Prednisolone'],['aspirin','Aspirin','Cardiomagnyl'], // + magnesium hydroxide
 ['doac','Eliquis','Eliquis, Xarelto'],['insulin','Lantus','Lantus, NovoRapid'],
 ['insulin','Lantus, NovoRapid','Lantus, Humalog'],['insulin','NovoRapid, Tresiba','Fiasp, Tresiba',true],
 ['doac','Xarelto','Pradaxa',true,'legacy'],['glp1','Rybelsus','Ozempic',true,'legacy'],
 ['insulin','Tresiba','Humalog',true,'legacy'],['sglt2','Jardiance','Forxiga',true,'legacy'],
 ['doac','ქსარელტო','ელიქვისი',false,'reload'],['insulin','Levemir','Humalog',false,'reload'],
 ['doac','Eliquis','Xarelto',false,'reanswer'],['insulin','Lantus','NovoRapid',false,'reanswer'],
 ['doac','Eliquis','Xarelto',false,'manual'],['glp1','Ozempic','Rybelsus',false,'manual'],
 ['doac','Eliquis','Aspirin'],['steroids','Prednisolone','Metformin']
])add('dose',{key:['doac','lmwh','aspirin','clopidogrel','warfarin'].includes(chip)?A:D,chip,before,after,mode},{oldTime:keep});
// 057–076. Contradictory times on a combination product, or drug names from two fields.
for(const med of ['DuoPlavin','CoPlavix','დუოპლავინი','Aseklor','Aspirin, Plavix','Aspirin, Brilinta'])
  add('pair',{med,key:A},{twoTimes:med.includes(','),timeQuestions:med.includes(',')?2:1});
for(const [med,extra,chip] of [['Aspirin','Arixtra','lmwh'],['Warfarin','Heparin','lmwh'],['Eliquis','Prasugrel','clopidogrel'],
 ['Plavix','Pradaxa','doac'],['Metformin','Apixaban','doac'],['Amlodipine','Arixtra',null]])
  add('name',{med,key:A,extra,chip},{preciseAlert:true});
for(const [med,extra,chip,wanted] of [['Metformin','Tresiba','other_pills',null],['Forxiga','Insulin glargine','sglt2',null],
 ['Medrol','Lantus','steroids',null],['Ozempic','Humalog','glp1',null],['Metformin','Jardiance','other_pills',0],
 ['Glucophage','Rybelsus','other_pills',0],['Metformin','Lantus','other_pills',1],['Forxiga','Humalog','sglt2',0]])
  add('free',{med,key:D,extra,chip,yes:['q26'],c:{...base,...(R.length>=74?{confirmedInsulin:!!wanted}:{})}},{RCRI:wanted,mentioned:med!=='Forxiga'||wanted!==0}); // insulin the clinician denied leaves the red list (v0.88)
// 077–100. Verify both local and systemic products per line.
for(const [med,groups] of [
 ['Heparin (gel)',[]],['ჰეპარინი (გელი)',[]],['Гепарин (мазь)',[]],
 ['Dexamethasone (eye drops)',[]],['დექსამეთაზონი (თვალის წვეთები)',[]],['Дексаметазон (глазные капли)',[]],
 ['Heparin (topical gel)',[]],['Diclofenac (1% gel)',[]],['Prednisolone ophthalmic drops',[]],
 ['Diclofenac gel and Omeprazole capsules',[]],['Heparin gel and Gabapentin capsules',[]],
 ['Omeprazole capsules და ჰეპარინის გელი',[]],['Ibuprofen gel capsules',['ibuprofen']],
 ['Eliquis + Heparin gel',['xa']],['Xarelto and Dexamethasone eye drops',['xa']],
 ['Prednisolone tablets and Prednisolone drops',['steroids']],['Prednisolone drops and Prednisolone tablets',['steroids']],
 ['Heparin gel and Heparin IV',['heparin']],['Heparin IV and Heparin gel',['heparin']],
 ['Diclofenac gel and Diclofenac tablets',['nsaid']],['Heparin gel, Heparin IV',['heparin']],
 ['დექსამეთაზონის წვეთები და მედროლი',['steroids']],['Диклофенак гель и ибупрофен таблетки',['ibuprofen']],
 ['Jardiance / Diclofenac gel',['sglt2']]
])add('form',{med},{groups});
// 101–124. An untreated or asymptomatic lesion is still present.
for(const [i,text] of [
 'Severe aortic stenosis not treated','aortic stenosis not yet operated','mitral stenosis not corrected',
 'aortic stenosis not causing symptoms','aortic stenosis no intervention yet','aortic stenosis no symptoms',
 'აორტის მძიმე სტენოზი არ არის ნამკურნალები','აორტის სტენოზი არ მკურნალობს','მიტრალური სტენოზი არ არის ოპერირებული',
 'аортальный стеноз не лечили','митральный стеноз не устранён','аортальный стеноз не исключён',
 'no aortic stenosis, moderate mitral stenosis','არ მაქვს მიტრალური სტენოზი, მაქვს აორტის სტენოზი',
 'aortic valve stenosis confirmed','severe aortic stenosis without symptoms',
 'No signs of aortic stenosis','aortic stenosis is absent','аортальный стеноз отсутствует',
 'აორტის სტენოზი არ მაქვს','aortic valve without stenosis','No evidence of mitral valve stenosis',
 'No significant history. Carotid stenosis','aortic valve normal, coronary stenosis'
].entries())add('valve',{text,yes:['q5'],lang:/[а-я]/i.test(text)?'ru':/[ა-ჰ]/.test(text)?'ka':'en'},{valveAlert:i<16});
// 125–140. Offer both controls in reproductive age unless menopause is explicit.
for(const [i,cycle] of ['peri–menopause','peri‑menopause','pre menopause','პერი — მენოპაუზა','пери - менопауза',
 'not in menopause','მენოპაუზა ჯერ არა','менопауза не наступила','possible menopause','მენოპაუზა?',
 'менопауза?','menopause uncertain','postmenopausal','მენოპაუზა','постменопауза','menopause'].entries())
  add('gyn',{cycle,age:32+i,sex:'female',lang:/[а-я]/i.test(cycle)?'ru':/[ა-ჰ]/.test(cycle)?'ka':'en'},
    {offer:i<12,lactation:i<12,restored:true,clickWorks:true});
assert.equal(R.length,140);
// 141–164. Compare exact decimal measurements at either side of six cutoffs.
for(const limit of [16,25,26,30,35,40])for(const step of [-1,0,1]){
  const w=(limit*324+step)/100,b=limit+step/324;
  add('bmi',{w,h:180,sex:'female',age:40,c:{neckOver40:false,beard:false,edentulous:false},comma:step!==1},
    {under:b<16,ASA:b<16||b>=40?'III':b>=30?'II':'I',VTEScreen:2+Number(b>25),
     StopBang:+(b>35),OBESE:+(b>26),adjusted:b>=30});
}
for(const [age,h,w] of [[17,150,32],[18,150,32],[17,162,94],[18,162,94],[17,152.4,46],[18,152.4,46]])
  add('age',{age,w,h},{child:age<18,ibwPresent:age>=18,under:age>=18&&w*10000<16*h*h});
// 165–180. Enumerate legal bands independently, pick two different paths to each target.
const bands=[];
for(const [age,a] of [[50,0],[51,3],[80,3],[81,16]])
for(const [spo2Band,o] of [['ge96',0],['91_95',8],['le90',24]])
for(const [incisionSite,x] of [['peripheral',0],['upper_abd',15],['intrathoracic',24]])
for(const [surgeryDuration,t] of [['lt2h',0],['2_3h',16],['gt3h',23]])
for(let j=0;j<8;j++){
  const respInfection30d=!!(j&1),preopHbUnder10=!!(j&2),emergency=!!(j&4);
  bands.push({age,c:{spo2Band,incisionSite,surgeryDuration,respInfection30d,preopHbUnder10,emergency},
    points:a+o+x+t+17*respInfection30d+11*preopHbUnder10+8*emergency});
}
for(const target of [24,25,26,27,43,44,45,46]){
  const poss=bands.filter(b=>b.points===target);
  assert.ok(poss.length>=2,'ARISCAT '+target);
  for(const b of [poss[0],poss.at(-1)])add('lung',{age:b.age,c:b.c},
    {ARISCAT:target,lungRisk:target<26?'low':target<45?'moderate':'critical'});
}
// 181–200. Partial inputs, duplicate risk factors and score transitions.
for(const omitted of ['emergency','preopHbUnder10','spo2Band','surgeryDuration']){
  const c={...bands.at(-1).c,[omitted]:null};
  add('incomplete',{age:81,c},{ARISCAT:null,lungStatus:'incomplete',lungMinimum:123-({emergency:8,preopHbUnder10:11,spo2Band:24,surgeryDuration:23})[omitted]});
}
for(const [age,pt] of [[40,0],[41,1],[60,1],[61,2],[74,2],[75,3]])
  add('clot',{age,sex:'female',pregnant:true,c:{capBedrest:true,capBed72:true,capPostpartum:true,capFamily:true}},
    {VTEScreen:pt+8});
for(const [sex,bp,neck,points,risk] of [['female',false,false,2,'low'],['female',true,false,3,'moderate'],
 ['female',false,true,3,'high'],['male',false,false,3,'high']])
  add('sleep',{sex,age:50,yes:bp?['q4']:[],m:{m5_osa:['snore','tired']},c:{neckOver40:neck}},{StopBang:points,sleepRisk:risk});
for(const [words,clock] of [[2,0],[0,2],[3,0],[1,2],[null,2],[3,null]]){
  const n=words===null||clock===null?null:words+clock;
  add('cognition',{age:69,c:{miniCogWords:words,miniCogClock:clock,cfsConfirmed:5},
    m:{m11_prev_anesth:['ponv','motion_sickness']},yes:['q39'],sex:'female'},
    {MiniCog:n,cogRisk:n===null?null:n<3?'high':'low',cogActive:true,Apfel:3});
  R.at(-1).c.postopOpioids=true;
}
assert.equal(R.length,200);
assert.equal(new Set(R.map(({id,expected,...p})=>JSON.stringify(p))).size,200);

function exercise(list){
  const a=window.__TODUA_PREOP_V3__,A='m9_anticoag',D='m10_diabetes_weight';
  const click=sel=>{const b=document.querySelector(sel);if(!b)throw Error('Missing '+sel);b.click();};
  const results=[];
  for(const p of list){
    try{
      const kind=p.kind;
      let s=a.defaultState();
      Object.assign(s.patient,{age:String(p.age),height:String(p.h),weight:p.comma?String(p.w).replace('.',','):String(p.w),
        sex:p.sex,fullName:'Edge '+p.id,npoAcknowledged:true});
      s.lang=p.lang||'ka';
      s.mode='clinician';
      if(p.sex==='female')s.gyn.pregnant=p.pregnant?'yes':'no';
      for(const q of a.OFFICIAL_ITEMS){
        if(!q.textOnly)s.officialAnswers[q.id]=p.yes?.includes(q.id)?'yes':'no';
        if(q.alwaysShowSubs||s.officialAnswers[q.id]==='yes')for(const sub of q.subs||[])s.officialAnswers[sub.id]='no';
      }
      for(const q of a.MODERN_ITEMS)s.modernAnswers[q.id]=q.id==='m1_mets'||p.m?.[q.id]?'yes':'no';
      s.modernChips=structuredClone(p.m||{});
      for(const q of a.SNAQ_ITEMS)s.snaqAnswers[q.id]='no';
      Object.assign(s.clinician,{vteSurgeryBand:'major45'},p.c||{});
      if(p.text)s.texts.q5=p.text;
      if(p.med||p.before){
        s.officialAnswers.q34='yes';
        s.texts.q34=p.mode==='manual'?'':p.med||p.before;
      }
      if(p.chip==='insulin')s.officialAnswers.q26='yes';
      if(p.key){s.step=4;s.mode='patient';delete s.modernAnswers[p.key];}
      if(p.cycle){s.step=5;s.mode='patient';s.gyn.lastCycle=p.cycle;}
      a.setState(s);
      const trace={},checks={};
      if(p.key){
        click('[data-yn-id="'+p.key+'"][data-yn-val="yes"]');
        if(p.chip&&!s.modernChips[p.key]?.includes(p.chip)){
          trace.manualChip=p.chip;
          click('[data-chip-item="'+p.key+'"][data-chip-id="'+p.chip+'"]');
        }
        if(p.extra){
          const extra=document.querySelector('[data-text-id="'+p.key+'"]');
          extra.value=p.extra;extra.dispatchEvent(new Event('input',{bubbles:true}));
          if(s.texts[p.key]!==p.extra)throw Error('Text not applied');
        }
        const dose=(chip,v)=>click('[data-chip-dose-key="'+p.key+':'+chip+'"][data-dose-val="'+v+'"]');
        if(kind==='pair'){
          checks.timeQuestions=document.querySelectorAll('[data-chip-dose-key^="'+p.key+':"][data-dose-val="today"]').length;
          dose('aspirin','today');
          if(checks.timeQuestions>1)dose('clopidogrel','4_7_days');
          trace.doses={...s.modernChipLastDose};
        }
        if(kind==='dose'){
          const replace=(v)=>{
            if(p.id==='E028'){
              const doseField=document.querySelector('#medList .med-dose');
              doseField.value='5 mg';doseField.dispatchEvent(new Event('input',{bubbles:true}));
              doseField.dispatchEvent(new Event('change',{bubbles:true}));
            }else if(a.medRows().length>1){
              a.setMedRows(v.split(', ').map(name=>({name,dose:''})));
              a.pruneQ34MedChips();a.syncQ34Chips();
            }else{
              const f=document.querySelector('#in_q34');
              f.focus();f.value=v;f.dispatchEvent(new Event('input',{bubbles:true}));
              f.dispatchEvent(new Event('change',{bubbles:true}));f.blur();
            }
          };
          if(p.mode==='manual')replace(p.before);
          dose(p.chip,'yesterday');
          if(p.mode==='legacy'||p.mode==='reload'){
            const saved=structuredClone(s);
            if(p.mode==='legacy')delete saved.q34Drugs; // schema 3 before v0.82
            s=a.migrateV2toV3(saved);s.mode='patient';s.step=4;a.setState(s);
          }
          if(p.mode==='reanswer'){
            a.answerTap('modern',p.key,'yes',Date.now()+1500);
            a.answerTap('modern',p.key,'yes',Date.now()+3000);
            a.setState(s);
          }
          trace.prior={key:s.q34Drugs[p.key],time:{...s.modernChipLastDose},name:s.texts.q34};
          if(trace.prior.time[p.key+':'+p.chip]!=='yesterday')throw Error('No initial time');
          replace(p.after);
          trace.current={key:s.q34Drugs[p.key],time:{...s.modernChipLastDose},name:s.texts.q34};
          if(s.texts.q34!==p.after)throw Error('Edit failed '+s.texts.q34);
        }
        trace.chips=s.modernChips[p.key];
      }
      if(kind==='gyn'){
        const show=()=>!!document.querySelector('#card_gyn_lactating:not(.hidden)');
        checks.lactation=show();
        checks.offer=a.suggestedTests().some(t=>t.name.includes('ორსულობის'));
        const input=document.querySelector('#in_gynCycle');
        input.value='15.12.2026';input.dispatchEvent(new Event('input',{bubbles:true}));
        checks.restored=show();
        if(show())click('[data-yn-id="lactating"][data-yn-val="yes"]');
        checks.clickWorks=s.gyn.lactating==='yes';
        s.gyn.lastCycle=p.cycle;
      }
      if(s.mode==='patient'){s.mode='clinician';a.setState(s);}
      if(p.sequence){
        trace.steps=[];
        for(const op of p.sequence){
          const field=op.replace('!',''),val=!op.startsWith('!');
          click('[data-clin-bool="'+field+'"][data-val="'+val+'"]');
          trace.steps.push([op,a.calcRCRI().score,a.calcASA().score,a.calcVTEScreen().score]);
        }
      }
      const panel=document.querySelector('#mainWrap').textContent;
      if(!panel.includes(p.id)||!document.querySelector('#calc_asa'))throw Error('Wrong panel');
      const report=a.buildPlainTextReport();
      a.buildPrintArea('full');
      const annex=document.querySelector('#printArea'),printed=annex.textContent;
      if(!printed.includes(p.id)||!report.includes(p.id))throw Error('Wrong output');
      const summary=a.buildClinicianSummary();
      if(summary.unanswered.length)throw Error('Unanswered '+JSON.stringify(summary.unanswered));
      const red=summary.immediate.filter(t=>!t.startsWith('ხელმოწერა არ არის'));
      const info=summary.verify;
      const asa=a.calcASA(),r=a.calcRCRI(),v=a.calcVTEScreen(),u=a.calcAnthropometrics(),l=a.calcARISCAT(),sb=a.calcStopBang(),mc=a.calcMiniCog();
      const tr=a.getScaleTriggers();
      Object.assign(checks,{ASA:asa.score,RCRI:r.score,rcriActive:tr.rcri.active,VTEScreen:v.score,ARISCAT:l.score,
        lungRisk:l.level,lungMinimum:l.provisionalCount,lungStatus:l.status,StopBang:sb.score,sleepRisk:sb.level,
        MiniCog:mc.score,cogRisk:mc.level,cogActive:tr.miniCog.active,OBESE:a.calcOBESE().score,Apfel:a.calcApfel().score,
        child:u.child,under:u.underweight,adjusted:u.adjbw!==null,ibwPresent:u.ibw!==null});
      if(kind==='links'){
        const pairs=[['capMi','confirmedIHD'],['capChf','confirmedHF'],['capStroke','confirmedCVA']];
        trace.conflicts=pairs.filter(([x,y])=>s.clinician[x]===true&&s.clinician[y]===false);
        checks.ticks=pairs.map(([x])=>x).filter(x=>s.clinician[x]===true);
        checks.noSilentConflict=!trace.conflicts.length||[...red,...info].some(t=>/წინააღმდეგობა|შეუსაბამო/.test(t));
        checks.strokeAlerts=red.filter(t=>t.startsWith('ინსულტი')).length;
        trace.factors={asa:asa.usedFactors,vte:v.usedFactors,rcri:r.usedFactors};
        trace.report=report.split('\n').filter(x=>/RCRI:|Caprini .*:|ASA-PS:/.test(x));
      }
      if(p.key){
        const line=red.join(' | ');
        const code=p.key===A?'A13':'A14';
        trace.annex=[...annex.querySelectorAll('tr')].find(t=>t.cells[0]?.textContent.trim()===code)?.cells[2]?.textContent.trim();
        trace.report=report.split('\n').filter(x=>x.includes(code)&&x.includes(' — ')).slice(0,4);
        trace.panelAlerts=red.every(x=>panel.includes(x));
        if(kind==='dose')checks.oldTime=[line,trace.annex,trace.report.join(' ')].some(t=>t?.includes('გუშინ'));
        if(kind==='pair')checks.twoTimes=['დღეს','4–7 დღის წინ'].every(t=>line.includes(t));
        if(kind==='name')checks.preciseAlert=line.toLowerCase().includes(p.extra.toLowerCase());
        if(kind==='free')checks.mentioned=line.toLowerCase().includes(p.extra.toLowerCase());
      }
      if(kind==='form'||p.key){
        const guide=a.medicationGuide();
        trace.drugs=guide.rows.map(x=>[x.drug,x.group]);
        trace.unknown=guide.unknown;
        trace.advice=a.medicationSections().sections.map(x=>[x.id,x.rows.map(d=>d.drug)]);
        if(kind==='form'){
          checks.groups=[...new Set(guide.rows.map(r=>r.group).filter(x=>['xa','heparin','nsaid','ibuprofen','steroids','sglt2'].includes(x)))].sort();
          trace.recognized=a.detectHighRiskMedsInQ34(p.med);
        }
      }
      if(kind==='valve')checks.valveAlert=red.some(x=>x.startsWith('სარქვლის სტენოზი'));
      const actual=Object.fromEntries(Object.keys(p.expected).map(k=>[k,checks[k]]));
      const diffs=Object.keys(p.expected).filter(k=>JSON.stringify(actual[k])!==JSON.stringify(p.expected[k]));
      if(p.id<='E140')Object.assign(trace,{red,info,tests:a.suggestedTests().map(x=>x.name)});
      results.push({input:p,actual,diffs,trace});
      a.clearPrintArea();
    }catch(err){throw Error(p.id+' '+err.message+' '+err.stack);}
  }
  return results;
}
// Replay selected edits using actual keyboard / focus events. Serve the exact
// fetched bytes and the previous git revision at an isolated in-memory origin.
async function replay(browser,rows,build,errors){
  const old=require('node:child_process').execFileSync('git',['show','da87307d4c1d9795535eebd9bd1a015a02683287:'+file],{maxBuffer:16*1024*1024});
  const page=await browser.newPage({viewport:{width:1200,height:830}});
  page.setDefaultTimeout(5500);
  page.on('pageerror',e=>errors.push(e.message));
  let body=build;
  const origin='https://edge-audit.invalid/';
  await page.route('**/*',route=>route.request().url()===origin?
    route.fulfill({body,contentType:'text/html; charset=utf-8'}):route.abort());
  for(const i of [41,42,43,45,46,47,48,49,50,57,61,80,93,94,98]){
    const row=rows[i-1],p=row.input;
    body=p.mode==='legacy'?old:build;
    await page.goto(origin);
    const fromVersion=await page.evaluate(p=>{
      const a=window.__TODUA_PREOP_V3__,s=a.defaultState();
      s.step=4;s.patient.fullName='Edge '+p.id;
      s.officialAnswers.q34='yes';s.texts.q34=p.kind==='form'?'':p.before||p.med;
      a.setState(s);
      return a.APP_VERSION;
    },p);
    const press=(chip,val)=>page.click('[data-chip-dose-key="'+p.key+':'+chip+'"][data-dose-val="'+val+'"]');
    if(p.key)await page.click('[data-yn-id="'+p.key+'"][data-yn-val="yes"]');
    if(p.kind==='pair'){
      await press('aspirin','today');
      if(p.expected.timeQuestions>1)await press('clopidogrel','4_7_days');
    }else{
      if(p.kind==='dose')await press(p.chip,'yesterday');
      if(['legacy','reload'].includes(p.mode)){
        body=build;
        await page.reload();
        assert.equal(await page.inputValue('#in_q34'),p.before);
      }
      const values=(p.after||p.med).split(', ');
      const input=page.locator('#medList .med-name').nth(values.length-1);
      await input.fill(values.at(-1));await input.press('Tab');
    }
    const edited=await page.evaluate(()=>{
      const a=window.__TODUA_PREOP_V3__,s=a.getState();
      a.buildPrintArea('full');
      return {version:a.APP_VERSION,name:s.texts.q34,dose:s.modernChipLastDose,
        annex:[...document.querySelectorAll('#printArea tr')].filter(x=>['A13','A14'].includes(x.cells[0]?.textContent.trim())).map(x=>x.cells[2].textContent.trim()),
        rows:a.medicationGuide().rows.map(d=>[d.drug,d.group])};
    });
    assert.equal(edited.name,p.after||p.med);
    if(p.kind==='dose')assert.deepEqual(edited.dose,row.trace.current.time);
    if(p.kind==='pair')assert.deepEqual(edited.dose,row.trace.doses);
    if(p.kind==='form')assert.deepEqual(edited.rows,row.trace.drugs);
    row.trace.replay={fromVersion,...edited};
  }
  await page.close();
}
async function run(){
  assert.ok(process.env.AUDIT_PIN);
  const browser=await chromium.launch({executablePath:process.env.CHROME||undefined});
  try{
    const page=await browser.newPage({viewport:{width:1440,height:1000}});
    page.setDefaultTimeout(7500);
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    const url='https://preop.drx.ge/';
    if(!live)await page.route(url,r=>r.fulfill({path:file,contentType:'text/html; charset=utf-8'}));
    const response=await page.goto(url,{timeout:45000});
    const build=await response.body(),sha256=hash(build);
    assert.equal(sha256,hash(fs.readFileSync(file)));
    const version=await page.evaluate(()=>{
      const a=window.__TODUA_PREOP_V3__,s=a.defaultState();
      s.patient.fullName='Edge E001';a.setState(s);return a.APP_VERSION;
    });
    await page.click('#btnModeSwitch');await page.fill('#pinInput',process.env.AUDIT_PIN);
    await page.click('#confirmPin');await page.locator('[data-open-queue-id]').first().click();
    const rows=[];
    for(let i=0;i<R.length;i+=20)rows.push(...await page.evaluate(exercise,R.slice(i,i+20)));
    if(process.argv.includes('--replay'))await replay(browser,rows,build,errors);
    const flagged=rows.filter(x=>x.diffs.length);
    const result={version,source:live?url:file,sha256,chrome:browser.version(),errors,
      cases:rows.length,checks:rows.reduce((n,x)=>n+Object.keys(x.actual).length,0),
      flags:flagged.length,differences:flagged.reduce((n,x)=>n+x.diffs.length,0)};
    console.log(result);
    for(const x of flagged)console.log(x.input.id,x.diffs.join(','),JSON.stringify(x.actual));
    if(process.argv.includes('--write'))fs.writeFileSync('docs/edge-'+version.replace('.','')+'-200.json',JSON.stringify(result,null,2).trimEnd().slice(0,-1)+',\n"rows":[\n'+rows.map(x=>JSON.stringify(x)).join(',\n')+'\n]}\n');
    if(errors.length||process.argv.includes('--strict')&&flagged.length)process.exitCode=1;
  }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
