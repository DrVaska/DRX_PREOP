#!/usr/bin/env node
// Reproduce the manual-card triage finding. Run after npm ci and npx playwright install chromium.
// Example: node tests/clinical_audit_browser_v074.cjs
const pw = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const fs = require('node:fs'), http = require('node:http');
const html = fs.readFileSync('app/todua_preop_questionnaire_standalone.html');
(async () => {
  const b = await pw.chromium.launch(process.env.BROWSER_PATH ? {executablePath: process.env.BROWSER_PATH} : {});
  const srv = http.createServer((req,res) => {
    res.writeHead(200,{'content-type':'text/html; charset=utf-8'});
    res.end(html);
  });
  await new Promise(done => srv.listen(0,'127.0.0.1',done));
  try {
    const p = await b.newPage();
    await p.goto('http://127.0.0.1:'+srv.address().port+'/');
    // Output columns: calendar level, reasons, score, ASA, EMR, annex, SpO2, duration, persisted SpO2.
    console.log(b.version())
    await p.evaluate(()=>{
     const a=window.__TODUA_PREOP_V3__,s=a.defaultState();
     Object.assign(s.patient,{fullName:'Audit',age:'35',sex:'male',weight:'70',height:'175',npoAcknowledged:true});
     for(const q of a.OFFICIAL_ITEMS) {if(!q.textOnly)s.officialAnswers[q.id]='no';if(q.alwaysShowSubs)for(const x of q.subs)s.officialAnswers[x.id]='no';}
     for(const q of a.MODERN_ITEMS)s.modernAnswers[q.id]=q.safeYes?'yes':'no';
     for(const q of a.SNAQ_ITEMS)s.snaqAnswers[q.id]='no';
     s.signature={valid:true,strokePoints:20,strokeLengthPx:70,dataUrl:document.createElement('canvas').toDataURL(),signedPayloadHash:a.computePayloadHash(s)};
     s.patientCompleted=true;a.setQueueRecords([]);a.setState(s);
    });
    await p.click('#btnOpenClinicianFromDone');
    await p.fill('#pinInput','1234');
    await p.click('#confirmPin');
    const show=async()=>console.log(await p.evaluate(()=>{
     const a=window.__TODUA_PREOP_V3__,s=a.getState(),t=a.computeTriageSummary(s);
     a.buildPrintArea('full');
     const print=document.querySelector('#printArea').textContent;
     const emr=a.buildPlainTextReport();
     return [t.level,t.reasons,a.calcARISCAT().score,a.calcASA().score,emr.includes('ARISCAT'),print.includes('ARISCAT'),s.clinician.spo2Band,s.clinician.surgeryDuration,a.loadQueue()[0].data.clinician.spo2Band]
    }));
    const clickKey=key=>p.click('[data-toggle-scale="'+key+'"]');
    await clickKey('ariscat');
    for(const [f,v] of Object.entries({spo2Band:'le90',incisionSite:'peripheral',surgeryDuration:'gt3h'}))await p.selectOption('[data-clin-select="'+f+'"]',v);
    for (const [f,v] of Object.entries({preopHbUnder10:true,emergency:false}))await p.click('[data-clin-bool="'+f+'"][data-val="'+v+'"]');
    await show();
    await clickKey('ariscat');
    await show();
    await p.click('#btnOpenQueue');console.log(await p.locator('[data-open-queue-id]').first().innerText());
    await p.reload();
    await p.locator('[data-open-queue-id]').first().click();
    await show();
    await clickKey('ariscat');
    await show();
  } finally {
    await b.close();
    srv.close();
  }
})();
