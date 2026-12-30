#!/usr/bin/env node
/**
 * Real-browser smoke test (handoff item F10): fills the form with real clicks, signs, opens the calendar and prints.
 * Setup:  npm ci && npx playwright install chromium firefox webkit
 * Usage:  npm run test:browser            (all three engines)
 *         BROWSERS=chromium npm run test:browser
 * APP_HTML=<path> tests another build. Only fictional patients are used.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as playwright from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const app = process.env.APP_HTML || path.resolve(here, '..', 'app', 'todua_preop_questionnaire_standalone.html');
const engines = (process.env.BROWSERS || 'chromium,firefox,webkit').split(',');
const NAME = 'ტესტი პაციენტი';

const server = http.createServer((req, res) => {
  if (req.url.startsWith('/favicon')) { res.writeHead(204); res.end(); return; }
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  res.end(fs.readFileSync(app));
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const url = `http://127.0.0.1:${server.address().port}/`;

const getState = page => page.evaluate(() => window.__TODUA_PREOP_V3__.getState());

async function answerAllNo(page) {
  // Every click re-renders the step, so controls are looked up again by id
  const ids = await page.$$eval('#stepContainer [data-yn-val="no"]', els => els.map(e => [e.dataset.ynType, e.dataset.ynId]));
  for (const [type, id] of ids) await page.click(`[data-yn-type="${type}"][data-yn-id="${id}"][data-yn-val="no"]`);
}

async function drawLine(page, x1, y1, x2, y2) {
  const canvas = page.locator('#sigCanvas');
  await canvas.scrollIntoViewIfNeeded();
  const b = await canvas.boundingBox();
  await page.mouse.move(b.x + x1, b.y + y1);
  await page.mouse.down();
  for (let i = 1; i <= 20; i++) await page.mouse.move(b.x + x1 + (x2 - x1) * i / 20, b.y + y1 + (y2 - y1) * i / 20);
  await page.mouse.up();
}

// Left, right, top and bottom edge of the drawn ink, in screen pixels of the canvas
const inkBox = page => page.evaluate(() => {
  const c = document.getElementById('sigCanvas');
  const r = c.getBoundingClientRect();
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  let l = 1e9, t = 1e9, rt = -1, b = -1;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
    if (d[(y * c.width + x) * 4 + 3] > 60) { l = Math.min(l, x); t = Math.min(t, y); rt = Math.max(rt, x); b = Math.max(b, y); }
  }
  const kx = r.width / c.width, ky = r.height / c.height;
  return { left: l * kx, right: rt * kx, top: t * ky, bottom: b * ky };
});

const fontOf = (page, selector) => page.evaluate(sel => parseFloat(getComputedStyle(document.querySelector(sel)).fontSize), selector);

let failed = 0;
for (const engine of engines) {
  const problems = [];
  const check = (label, ok, detail) => { if (!ok) problems.push(label + (detail === undefined ? '' : ' → ' + JSON.stringify(detail))); };
  const browser = await playwright[engine].launch();
  const context = await browser.newContext({ viewport: { width: 375, height: 667 }, hasTouch: true, deviceScaleFactor: 2, locale: 'ka-GE' });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  page.on('pageerror', e => problems.push('JS error: ' + e.message));
  const noSideScroll = async label => {
    // A slow machine may tell the page about its new size late
    await page.waitForFunction(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth, null, { timeout: 2000 }).catch(() => {});
    const [content, screen] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    check(`${label}: page is wider than the screen`, content <= screen, [content, screen]);
  };

  try {
    // Link with a visit: the first page does not ask for it again, also after a reload
    await page.goto(url + '?visit=2030-05-06T10:30');
    await page.reload();
    const linked = (await getState(page)).patient;
    check('visit from the link', linked.visitDate === '2030-05-06' && linked.visitTime === '10:30' && await page.locator('#p_visitDate').count() === 0, linked);
    await page.click('#btnNewPatient');
    await page.click('#confirmReset');
    await page.reload();
    check('new patient cannot inherit a linked time on reload', !(await getState(page)).patient.visitDate && await page.isVisible('#p_visitDate'));
    await page.evaluate(() => sessionStorage.clear());
    await page.goto(url);
    const weights = await page.evaluate(async () => { await document.fonts.ready; return [...document.fonts].filter(f => f.status === 'loaded').map(f => f.weight).join(); });
    check('own font in four weights', weights === '400,500,600,700', weights);
    check('visit fields without a link', await page.locator('#p_visitDate').count() === 1);
    check('staff fields and BMI on the first page', await page.locator('#p_cardNumber, #p_wardNumber, #p_department, #liveBmiBox').count() === 0);
    // Step 1: demographics, weight typed with a comma
    await page.fill('#p_fullName', NAME);
    await page.fill('#p_personalId', '01000000099');
    check('no calendar deletion controls for patients', await page.locator('#btnDeleteVisit,#btnClearSession').count() === 0);
    for (const [field, bad] of [['age', '45.5'], ['height', '170.5cm'], ['weight', '-72'], ['weight', '72.5.8']]) {
      const input = page.locator('#p_' + field);
      await input.fill(bad);
      check('preserves invalid ' + bad, await input.inputValue() === bad && await input.getAttribute('aria-invalid') === 'true' &&
        await page.isVisible('#err_' + field) && (await getState(page)).patient[field] === bad);
    }
    await page.click('#btnNext');
    await page.waitForTimeout(150);
    check('focus first invalid number', (await getState(page)).step === 0 && await page.evaluate(() => document.activeElement.id === 'p_age'));
    await page.click('[data-goto-step="7"]');
    check('step pills respect bad input', (await getState(page)).step === 0);
    await page.fill('#p_age', '45');
    await page.click('[data-sex="female"]');
    await page.fill('#p_weight', '');
    await page.click('#p_weight');
    await page.keyboard.type('72,5');
    await page.fill('#p_height', '168');
    check('weight 72,5', (await getState(page)).patient.weight === '72.5', (await getState(page)).patient.weight);
    check('valid measurements clear the errors', await page.locator('[aria-invalid="true"]').count() === 0);

    // A double tap on "next" moves one step (tablet width: the button stays under the finger)
    await page.setViewportSize({ width: 810, height: 1080 });
    await page.dblclick('#btnNext');
    await page.setViewportSize({ width: 375, height: 667 });
    check('double tap on next', (await getState(page)).step === 1, (await getState(page)).step);

    // Steps 2–6
    for (let step = 1; step <= 5; step++) {
      // Unanswered step: "back", "missing" and "next" all fit on the phone screen
      const next = await page.locator('#btnNext').boundingBox();
      check(`step ${step + 1}: "next" button cut off`, next.x + next.width <= 375 - 8, next.x + next.width);
      if (step === 1) {
        // Text size buttons: text grows 1.75 times, nothing leaves the screen, the question being read stays in place
        const base = await fontOf(page, '#card_q5 .q-text');
        await page.waitForTimeout(600); // the new step scrolls to the top first
        check('smallest size: "smaller" is off', await page.isDisabled('#btnZoomOut'));
        await page.evaluate(() => window.scrollBy(0, document.getElementById('card_q5').getBoundingClientRect().top - document.getElementById('appHeader').getBoundingClientRect().height - 5));
        for (let i = 1; i <= 4; i++) {
          await page.click('#btnZoomIn');
          await noSideScroll(`text size ${i + 1}`);
          const top = await page.evaluate(() => document.getElementById('card_q5').getBoundingClientRect().top - document.getElementById('appHeader').getBoundingClientRect().bottom);
          check(`text size ${i + 1}: question moved away from the header`, Math.abs(top - 5) < 6, top);
          const nextBig = await page.locator('#btnNext').boundingBox();
          check(`text size ${i + 1}: "next" button cut off`, nextBig.x + nextBig.width <= 375, nextBig.x + nextBig.width);
        }
        check('largest size: text 1.75 times larger', Math.abs(await fontOf(page, '#card_q5 .q-text') / base - 1.75) < 0.02, await fontOf(page, '#card_q5 .q-text'));
        check('largest size: "larger" is off', await page.isDisabled('#btnZoomIn'));
        await page.reload();
        check('reload keeps the text size', Math.abs(await fontOf(page, '#card_q5 .q-text') / base - 1.75) < 0.02);
      }
      await answerAllNo(page);
      await noSideScroll(`step ${step + 1}`);
      if (step === 2) for (let i = 0; i < 4; i++) await page.click('#btnZoomOut');
      if (step === 3) {
        await page.reload();
        const s = await getState(page);
        check('reload keeps step and answers', s.step === 3 && s.officialAnswers.q1 === 'no' && s.patient.fullName === NAME);
      }
      await page.waitForTimeout(400);
      await page.click('#btnNext');
    }

    // Step 7, signature. An empty pad: a message, the pad is on the screen, nothing is signed
    check('no extra questions at 45', (await getState(page)).step === 7 && await page.locator('.step-btn').count() === 8, (await getState(page)).step);
    await page.waitForTimeout(400); // a second tap within 400 ms is ignored
    await page.click('#btnNext');
    await page.waitForTimeout(700);
    const emptyPad = await page.locator('#sigCanvas').boundingBox();
    check('empty pad', (await getState(page)).step === 7 && !(await getState(page)).signature.valid && emptyPad.y < 400, emptyPad.y);
    // The line stays under the finger after the phone is turned
    await page.setViewportSize({ width: 667, height: 375 });
    await page.waitForTimeout(300);
    await drawLine(page, 50, 40, 250, 100);
    let ink = await inkBox(page);
    check('signature after rotation', Math.abs(ink.left - 50) < 4 && Math.abs(ink.right - 250) < 4, ink);
    await page.click('#btnClearSig');
    await page.setViewportSize({ width: 375, height: 667 });
    await page.waitForTimeout(300);

    // A palm on the screen does not pull the line away
    await page.evaluate(() => {
      const c = document.getElementById('sigCanvas');
      const r = c.getBoundingClientRect();
      const original = c.setPointerCapture;
      c.setPointerCapture = () => {};
      const fire = (type, id, x, y) => c.dispatchEvent(new PointerEvent(type, { pointerId: id, clientX: r.left + x, clientY: r.top + y, bubbles: true, pointerType: 'touch' }));
      fire('pointerdown', 1, 30, 20);
      for (let i = 1; i <= 10; i++) fire('pointermove', 1, 30 + i * 8, 20);
      fire('pointerdown', 2, 250, 130);
      for (let i = 11; i <= 20; i++) fire('pointermove', 1, 30 + i * 8, 20);
      fire('pointerup', 2, 250, 130);
      fire('pointerup', 1, 190, 20);
      c.setPointerCapture = original;
    });
    ink = await inkBox(page);
    check('palm does not move the line', Math.abs(ink.right - 190) < 4 && ink.bottom < 24, ink);

    // DASI: an own step "6+" that appears when the age becomes 70; "next" goes on also without an answer
    const dasi = async () => { const s = await getState(page); return [s.step, s.dasiStatus, Object.keys(s.dasiAnswers).length]; };
    await page.click('[data-goto-step="0"]');
    await page.fill('#p_age', '70');
    await page.click('[data-goto-step="5"]');
    await page.waitForTimeout(400);
    await page.click('#btnNext');
    check('DASI at 70: 12 questions', (await dasi())[0] === 6 && await page.locator('[data-yn-type="dasi"][data-yn-val="yes"]').count() === 12, await dasi());
    await page.waitForTimeout(400);
    await page.click('#btnNext');
    check('DASI skipped', JSON.stringify(await dasi()) === '[7,"skipped",0]', await dasi());
    await page.waitForTimeout(400);
    await page.click('#btnPrev');
    for (let i = 1; i <= 4; i++) {
      await page.click('#btnZoomIn');
      await noSideScroll(`DASI text size ${i + 1}`);
      const cut = await page.$$eval('#card_dasi, #card_dasi .q-row, .step-btn', els => els.filter(e => e.scrollWidth > e.clientWidth + 1).length);
      check(`DASI text size ${i + 1}: text cut off`, cut === 0, cut);
    }
    for (let i = 0; i < 4; i++) await page.click('#btnZoomOut');
    for (let i = 1; i <= 3; i++) await page.click(`[data-yn-id="dasi${i}"][data-yn-val="yes"]`);
    await page.click('#btnShowMissing');
    await page.waitForTimeout(200);
    check('"N left" shows question 4', await page.evaluate(() => document.getElementById('card_dasi4').classList.contains('missing-highlight')) && (await page.textContent('#btnShowMissingText')).includes('9'));
    for (let i = 4; i <= 12; i++) await page.click(`[data-yn-id="dasi${i}"][data-yn-val="${i <= 4 ? 'yes' : 'no'}"]`);
    check('DASI answered', (await dasi())[2] === 12 && (await page.textContent('#progressText')) === '12/12', await dasi());
    await page.waitForTimeout(400);
    await page.click('#btnNext');

    // Final signature: dense, on a tablet, as large as signatures get
    await page.setViewportSize({ width: 810, height: 1080 });
    await page.waitForTimeout(300);
    await page.click('#btnClearSig');
    const pad = page.locator('#sigCanvas');
    await pad.scrollIntoViewIfNeeded();
    const box = await pad.boundingBox();
    await page.mouse.move(box.x + 40, box.y + 85);
    await page.mouse.down();
    for (let i = 0; i < 160; i++) await page.mouse.move(box.x + 40 + i * 3, box.y + 70 + Math.sin(i / 3) * 45 + Math.cos(i / 7) * 15);
    await page.mouse.up();
    // Changing the text size resizes the pad: the ink keeps its shape and the signature stays valid
    const inkBefore = await inkBox(page);
    // Confirming opens the fasting rules and already saves the patient to the calendar
    await page.click('#btnNext');
    const saved = await page.evaluate(name => window.__TODUA_PREOP_V3__.getQueueRecords().filter(r => r.data.patient.fullName === name).map(r => [r.data.signature.valid, r.data.patientCompleted]), NAME);
    check('signed: fasting rules open', (await getState(page)).step === 8 && (await getState(page)).signature.valid && JSON.stringify(saved) === '[[true,false]]', saved);
    await page.waitForTimeout(400);
    await page.click('#btnPrev');
    await page.click('#btnZoomIn');
    await page.click('#btnZoomIn');
    await page.waitForTimeout(300);
    ink = await inkBox(page);
    const shape = b => (b.right - b.left) / (b.bottom - b.top);
    check('ink after a text size change', Math.abs(shape(ink) / shape(inkBefore) - 1) < 0.05 && (await getState(page)).signature.valid, [inkBefore, ink]);
    await page.waitForTimeout(400);
    await page.click('#btnNext');
    await page.waitForTimeout(400);
    await page.click('#btnNext');
    check('no tick: not finished', !(await getState(page)).patientCompleted && (await getState(page)).step === 8);
    // Step 8 is longer than a phone screen: "finish" without the tick must bring the tick into view
    await page.waitForTimeout(300);
    const prep = await page.evaluate(() => {
      const box = document.getElementById('card_npo_tick').getBoundingClientRect();
      return { lists: document.querySelectorAll('.prep-list').length, rules: document.querySelectorAll('.prep-list li').length, cards: document.querySelectorAll('#card_npo img').length, seen: box.top > 0 && box.bottom < window.innerHeight };
    });
    check('preparation rules and the tick in view', prep.lists === 3 && prep.rules === 16 && prep.cards === 4 && prep.seen, prep);
    await noSideScroll('preparation rules');
    // The fasting pictures follow the screen: large everywhere, all four alike
    const phoneSize = page.viewportSize();
    for (const [width, height, least] of [[320, 640, 100], [375, 667, 100], [768, 1024, 180], [1366, 700, 140]]) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(200);
      const pics = await page.evaluate(() => [...document.querySelectorAll('.food-pic')].map(p => { const r = p.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }));
      check(`fasting pictures at ${width} px`, pics.length === 4 && pics.every(p => p[0] >= least && Math.abs(p[0] / p[1] - 1.5) < 0.05 && p[0] === pics[0][0]), pics);
      await noSideScroll(`fasting pictures at ${width} px`);
    }
    await page.setViewportSize(phoneSize);
    await page.waitForTimeout(200);
    await page.check('#chkNpo');
    check('the tick keeps the signature', (await getState(page)).signature.valid);
    // Each storage key can fail independently. Both copies must remain unfinished until retry.
    const visitId = (await getState(page)).encounterId;
    for (const key of ['todua_preop_queue_v1', 'todua_preop_iv300_7a_v3']) {
      await page.evaluate(blocked => {
        const set = Storage.prototype.setItem;
        Storage.prototype.setItem = function (k, v) {
          if (k === blocked) throw new DOMException('Test quota', 'QuotaExceededError');
          return set.call(this, k, v);
        };
      }, key);
      await page.waitForTimeout(400);
      await page.click('#btnNext');
      const pending = await getState(page);
      check(key + ': can retry', !pending.patientCompleted && pending.signature.valid && pending.step === 8 &&
        await page.isVisible('#visitSaveError') && await page.isVisible('#btnNext'));
      await page.reload(); // Also restores the native storage method.
      const draft = await getState(page);
      check(key + ': no partial completion', !draft.patientCompleted && draft.signature.valid && draft.encounterId === visitId &&
        await page.evaluate(() => window.__TODUA_PREOP_V3__.getQueueRecords().every(r => r.isDemoRecord || !r.data.patientCompleted)));
    }
    await page.waitForTimeout(400);
    await page.click('#btnNext');
    await page.waitForSelector('#btnOpenClinicianFromDone');
    await page.setViewportSize({ width: 375, height: 667 });
    const signed = await getState(page);
    check('completed and signed', signed.patientCompleted && signed.signature.valid);
    await page.goto(url + '?visit=2030-05-06T10:30');
    const linkedSigned = await getState(page);
    check('a new link preserves the signed visit', visitId && linkedSigned.encounterId === visitId &&
      !linkedSigned.patient.visitDate && !linkedSigned.patient.visitTime && linkedSigned.patientCompleted &&
      linkedSigned.signature.valid && await page.evaluate(() => {
        const a = window.__TODUA_PREOP_V3__, s = a.getState();
        window.dispatchEvent(new Event('beforeprint'));
        return a.computePayloadHash(s) === s.signature.signedPayloadHash &&
          !!document.querySelector('#printArea img[alt="ხელმოწერა"]');
      }));
    await page.goto(url);

    // Clinician: PIN → detail → calendar → detail
    await page.click('#btnOpenClinicianFromDone');
    await page.fill('#pinInput', '1234');
    await page.click('#confirmPin');
    check('clinician keeps an own text size', await fontOf(page, 'html') === 16, await fontOf(page, 'html'));
    await noSideScroll('patient detail');
    // Staff fill in the card and ward number: focus stays, the signature stays valid, the calendar record gets them
    await page.click('#p_cardNumber');
    await page.keyboard.type('77-A');
    await page.click('#p_wardNumber');
    await page.keyboard.type('512');
    const staffed = await page.evaluate(() => {
      const api = window.__TODUA_PREOP_V3__;
      const s = api.getState();
      const rec = api.getQueueRecords().find(r => r.data.patient.personalId === s.patient.personalId);
      return [s.patient.cardNumber, s.patient.wardNumber, s.signature.valid, rec.data.patient.cardNumber, rec.data.patient.wardNumber, rec.data.signature.valid];
    });
    check('card and ward number in the clinician panel', JSON.stringify(staffed) === '["77-A","512",true,"77-A","512",true]', staffed);
    // DASI: 12.75 from the patient; the clinician's correction is kept apart and a tap on the patient's answer undoes it
    const duke = () => page.evaluate(() => { const a = window.__TODUA_PREOP_V3__, s = a.getState(); return [a.calcDASI().score, s.dasiAnswers.dasi12, s.clinicianDasi.dasi12 || '', s.signature.valid]; });
    check('DASI score', JSON.stringify(await duke()) === '[12.75,"no","",true]', await duke());
    check('DASI answers folded', !(await page.isVisible('[data-clin-dasi="dasi12"]')));
    await page.click('details summary');
    await page.click('[data-clin-dasi="dasi12"][data-val="yes"]');
    check('DASI corrected by the clinician', JSON.stringify(await duke()) === '[20.25,"no","yes",true]' && await page.isVisible('[data-clin-dasi="dasi12"]'), await duke());
    await page.click('[data-clin-dasi="dasi12"][data-val="no"]');
    check('DASI correction undone', JSON.stringify(await duke()) === '[12.75,"no","",true]', await duke());
    // CFS chart and Mini-Cog: a tap chooses, a second tap clears; one column on a phone, three on a computer, at every text size
    const press = (field, val) => page.click(`[data-clin-num="${field}"][data-val="${val}"]`);
    const clin = async () => { const c = (await getState(page)).clinician; return [c.cfsConfirmed, c.miniCogWords, c.miniCogClock]; };
    const columns = () => page.evaluate(() => getComputedStyle(document.querySelector('.cfs-grid')).gridTemplateColumns.split(' ').length);
    check('CFS pictures', await page.locator('.cfs-tile svg').count() === 9);
    await press('cfsConfirmed', 6);
    check('Mini-Cog open at 70', await page.locator('.mc-step').count() === 3);
    await press('miniCogWords', 0);
    await press('miniCogClock', 2);
    check('CFS and Mini-Cog answers', JSON.stringify(await clin()) === '[6,0,2]', await clin());
    await press('miniCogWords', 0);
    check('second tap clears', JSON.stringify(await clin()) === '[6,null,2]', await clin());
    await press('miniCogWords', 1);
    check('CFS on a phone: one column', await columns() === 1, await columns());
    const nameSize = await fontOf(page, '.cfs-name');
    for (let i = 1; i <= 4; i++) {
      await page.click('#btnZoomIn');
      await noSideScroll(`clinician text size ${i + 1}`);
      const cut = await page.$$eval('.cfs-tile, .mc-body', els => els.filter(e => e.scrollWidth > e.clientWidth + 1).length);
      check(`clinician text size ${i + 1}: CFS or Mini-Cog text cut off`, cut === 0, cut);
      const split = await page.$$eval('.cfs-name, .cfs-desc, .mc-head, .mc-hint, .mc-word', els => els.flatMap(e => {
        const texts = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), found = [];
        for (let n = texts.nextNode(); n; n = texts.nextNode()) for (const m of n.data.matchAll(/[^\s-]+/g)) {
          const r = document.createRange();
          r.setStart(n, m.index);
          r.setEnd(n, m.index + m[0].length);
          if (new Set([...r.getClientRects()].map(b => Math.round(b.top))).size > 1) found.push(m[0]);
        }
        return found;
      }));
      check(`clinician text size ${i + 1}: words split between lines`, split.length === 0, split);
    }
    check('CFS text follows the text size', Math.abs(await fontOf(page, '.cfs-name') / nameSize - 1.75) < 0.02, await fontOf(page, '.cfs-name'));
    for (let i = 0; i < 4; i++) await page.click('#btnZoomOut');
    await page.setViewportSize({ width: 1100, height: 900 });
    await page.waitForTimeout(300);
    check('CFS on a computer: three columns', await columns() === 3, await columns());
    await page.setViewportSize({ width: 375, height: 667 });
    // A calculator opened by hand can be closed again, also after data was entered, and "+" brings the data back
    const scaleKey = await page.evaluate(() => Object.values(window.__TODUA_PREOP_V3__.getScaleTriggers()).filter(x => !x.active).map(x => x.key));
    check('closed calculators for this patient', scaleKey.includes('stopBang'), scaleKey);
    const toggle = key => page.evaluate(k => document.querySelector(`[data-toggle-scale="${k}"]`).click(), key);
    const stop = () => page.evaluate(() => { const a = window.__TODUA_PREOP_V3__; return [a.getScaleTriggers().stopBang.open, a.getState().clinician.neckOver40]; });
    await toggle('stopBang');
    await page.click('[data-clin-bool="neckOver40"][data-val="true"]');
    check('calculator opened by hand', JSON.stringify(await stop()) === '[true,true]', await stop());
    await page.click('[data-toggle-scale="stopBang"][title="დამალვა"]');
    check('✕ closes a calculator with data', JSON.stringify(await stop()) === '[false,true]' && await page.locator('[data-clin-bool="neckOver40"]').count() === 0, await stop());
    check('✕ keeps the score', await page.evaluate(() => { const a = window.__TODUA_PREOP_V3__; return a.getScaleTriggers().stopBang.active && a.buildPlainTextReport().includes('STOP-Bang'); }));
    await toggle('stopBang');
    check('"+" opens it with the same data', JSON.stringify(await stop()) === '[true,true]' && await page.locator('[data-clin-bool="neckOver40"]').count() === 2, await stop());
    await page.click('#btnOpenQueue');
    await noSideScroll('calendar');
    const row = page.locator('[data-open-queue-id]', { hasText: NAME });
    check('one calendar row', await row.count() === 1, await row.count());
    // A new demo list keeps the real patients
    await page.click('#btnResetDemoQueue');
    const mix = await page.evaluate(() => { const q = window.__TODUA_PREOP_V3__.getQueueRecords(); return [q.filter(x => !x.isDemoRecord).length, q.filter(x => x.isDemoRecord).length]; });
    check('demo refresh keeps real patients', mix[0] === 1 && mix[1] === 9 && await row.count() === 1, mix);
    await row.first().click();

    // Print: a very long word must not push the answer column off the page
    await page.evaluate(() => {
      window.print = () => {};
      const api = window.__TODUA_PREOP_V3__;
      const s = api.getState();
      s.officialAnswers.q34 = 'yes';
      s.texts.q34 = 'ა'.repeat(300);
      api.setState(s);
    });
    for (const id of ['#btnPrintOfficial', '#btnPrintFull']) {
      await page.click(id);
      await page.setViewportSize({ width: 718, height: 1000 }); // A4 width minus 10 mm margins
      await page.emulateMedia({ media: 'print' });
      const print = await page.evaluate(() => {
        const area = document.getElementById('printArea');
        const right = area.getBoundingClientRect().right;
        return { text: area.textContent.length, staff: area.textContent.includes('77-A') && area.textContent.includes('512'), cog: area.textContent.includes('Mini-Cog 3 / 5'), dasi: area.textContent.includes('DASI 12.75 / 58.2'), over: [...area.querySelectorAll('table')].filter(t => t.getBoundingClientRect().right > right + 1).length };
      });
      check(`${id}: printed form`, print.text > 3000 && print.staff && print.over === 0 && print.cog === (id === '#btnPrintFull') && print.dasi === print.cog, print);
      check(id + ': edited answers cannot print the previous signature', await page.locator('#printArea img[alt="ხელმოწერა"]').count() === 0);
      await page.emulateMedia({ media: 'screen' });
      await page.setViewportSize({ width: 375, height: 667 });
    }
    // Patient sheet: one A4 page to take home, without medical answers
    await page.click('#btnPrintSheet');
    const sheet = await page.evaluate(name => {
      const area = document.getElementById('printArea');
      return { name: area.textContent.includes(name), rules: area.querySelectorAll('li').length, rows: area.querySelectorAll('tr').length, answers: area.textContent.includes('აააა') };
    }, NAME);
    check('patient sheet', sheet.name && sheet.rules === 16 && sheet.rows === 4 && !sheet.answers, sheet);
    if (engine === 'chromium') {
      await page.emulateMedia({ media: 'print' });
      const pagesOf = async () => ((await page.pdf({ format: 'A4', margin: { top: '15mm', bottom: '15mm', left: '15mm', right: '15mm' } })).toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
      check('patient sheet is one page', await pagesOf() === 1, await pagesOf());
      await page.emulateMedia({ media: 'screen' });
    }
    // Phones report "printed" while the preview is still open, so the form is cleared on the next touch only
    const afterPrint = await page.evaluate(() => {
      const area = document.getElementById('printArea');
      window.dispatchEvent(new Event('afterprint'));
      const kept = area.innerHTML.length > 0;
      document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      return { kept, cleared: area.innerHTML.length === 0 };
    });
    check('print area after printing', afterPrint.kept && afterPrint.cleared, afterPrint);

    // A fresh, unsigned namesake with no ID must not overwrite the signed record on PIN entry.
    await page.click('#btnNewPatient');
    await page.click('#confirmReset');
    await page.fill('#p_fullName', NAME);
    await page.fill('#p_age', signed.patient.age);
    await page.click('[data-sex="female"]');
    await page.fill('#p_weight', '95');
    await page.fill('#p_height', '180');
    await page.click('#btnModeSwitch');
    await page.fill('#pinInput', '1234');
    await page.click('#confirmPin');
    const visits = await page.evaluate(() => window.__TODUA_PREOP_V3__.loadQueue().filter(r => !r.isDemoRecord));
    check('namesake has a separate draft', visits.length === 2 &&
      visits.some(r => r.id === visitId && r.data.signature.valid && r.data.patient.personalId === signed.patient.personalId) &&
      visits.some(r => r.id !== visitId && !r.data.signature.valid && r.data.patient.weight === '95'));

    const draftId = (await getState(page)).encounterId;
    const badFile = { name: 'invalid.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({
      schemaVersion: 3, patient: { fullName: 'Rejected', weight: '72.5.8' }, officialAnswers: {}
    })) };
    await page.setInputFiles('#inputImportJsonQueue', badFile);
    await page.waitForFunction(() => document.getElementById('toastMsg').textContent.includes('20–300'));
    check('bad import did not add a visit', await page.evaluate(() => window.__TODUA_PREOP_V3__.getQueueRecords().filter(r => !r.isDemoRecord).length === 2));
    await page.click(`[data-open-queue-id="${draftId}"]`);
    await page.click('#btnDeleteVisit');
    check('delete dialog identifies the visit', (await page.textContent('#resetText')).includes(NAME));
    await page.click('#cancelReset');
    check('cancel keeps the draft', (await getState(page)).encounterId === draftId);
    await page.click('#btnDeleteVisit');
    await page.click('#confirmReset');
    await page.reload();
    check('only the signed visit remains', await page.evaluate(id => {
      const a = window.__TODUA_PREOP_V3__, real = a.getQueueRecords().filter(r => !r.isDemoRecord);
      return real.length === 1 && real[0].id === id && real[0].data.signature.valid && !a.getState().encounterId;
    }, visitId));
    await page.click('#btnClearSession');
    await page.keyboard.press('Escape');
    check('escape preserves the session', await page.isHidden('#resetModal') && await page.isVisible('#btnClearSession'));
    await page.click('#btnClearSession');
    await page.click('#confirmReset');
    await page.reload();
    check('clear session also clears demos and exits clinician mode', await page.isVisible('#p_fullName') &&
      await page.evaluate(() => window.__TODUA_PREOP_V3__.getQueueRecords().length === 0));

    // 200 signed patients fit into browser storage
    const stored = await page.evaluate(signedJson => {
      const records = Array.from({ length: 200 }, (_, i) => ({ id: 'load' + i, reviewStatus: 'new', isDemoRecord: false, data: JSON.parse(signedJson) }));
      window.__TODUA_PREOP_V3__.setQueueRecords(records);
      return JSON.parse(sessionStorage.getItem('todua_preop_queue_v1')).length;
    }, JSON.stringify(signed));
    check('200 patients stored', stored === 200, stored);
    await page.evaluate(signedJson => {
      const big = JSON.parse(signedJson);
      big.texts.q35 = 'ა'.repeat(200000);
      window.__TODUA_PREOP_V3__.setQueueRecords(Array.from({ length: 100 }, (_, i) => ({ id: 'full' + i, reviewStatus: 'new', isDemoRecord: false, data: JSON.parse(JSON.stringify(big)) })));
    }, JSON.stringify(signed));
    check('full storage is reported', (await page.textContent('#toastMsg')).includes('საცავში შენახვა ვერ მოხერხდა'));
    await page.evaluate(() => window.__TODUA_PREOP_V3__.setQueueRecords([]));

    // New patient wipes the session
    await page.click('#btnNewPatient');
    await page.click('#confirmReset');
    const fresh = await getState(page);
    check('new patient starts empty', fresh.mode === 'patient' && !fresh.patient.fullName && !fresh.signature.dataUrl);
    check('new patient starts at the normal text size', await fontOf(page, 'html') === 16, await fontOf(page, 'html'));

    // A tablet left on overnight: the form gets the day it is filled in, and the calendar opens on that day
    const night = await browser.newContext();
    const tablet = await night.newPage();
    await tablet.clock.install({ time: new Date('2026-12-23T19:00:00') });
    await tablet.goto(url);
    const formDate = async () => (await getState(tablet)).patient.date.slice(0, 10);
    const evening = await formDate();
    await tablet.clock.setSystemTime(new Date('2026-12-24T08:30:00'));
    await tablet.click('#p_fullName');
    await tablet.keyboard.type('ღამის ტესტი');
    check('blank form left overnight', evening === '2026-12-23' && await formDate() === '2026-12-24' && (await tablet.inputValue('#p_date')).startsWith('2026-12-24'), [evening, await formDate()]);
    await tablet.clock.setSystemTime(new Date('2026-12-25T08:30:00'));
    await tablet.click('#p_personalId');
    check('a started form keeps its date', await formDate() === '2026-12-24', await formDate());
    await tablet.click('#btnModeSwitch');
    await tablet.fill('#pinInput', '1234');
    await tablet.click('#confirmPin');
    check('calendar opens on the current day', await tablet.inputValue('#queueDateInput') === '2026-12-25', await tablet.inputValue('#queueDateInput'));
    await night.close();

    // The gynecology part appears only after "female" is chosen
    const ward = await browser.newContext({ viewport: { width: 375, height: 667 }, hasTouch: true });
    const panel = await ward.newPage();
    panel.setDefaultTimeout(15000);
    panel.on('pageerror', e => problems.push('JS error in the panel: ' + e.message));
    await panel.goto(url);
    const gyn = async sex => {
      await panel.click('[data-goto-step="0"]');
      if (sex) await panel.click(`[data-sex="${sex}"]`);
      await panel.click('[data-goto-step="5"]');
      return [await panel.locator('[data-gyn], [data-yn-type="gyn"]').count() > 0, (await panel.innerText('#stepContainer')).includes('გინეკოლოგი')].join();
    };
    const parts = [await gyn(''), await gyn('female'), await gyn('male'), await gyn('female')];
    check('gynecology only for women', parts.join(' ') === 'false,false true,true false,false true,true', parts);

    // The clinician corrects the patient's "yes"; an older record with a pregnancy but no sex is still reported
    const today = await panel.evaluate(() => window.__TODUA_PREOP_V3__.getState().patient.date.slice(0, 10));
    await panel.evaluate(([json, day]) => {
      const record = (id, sex) => {
        const s = JSON.parse(json);
        Object.assign(s.patient, { fullName: id, personalId: id, age: '40', sex, visitDate: day, visitTime: '10:00' });
        Object.assign(s.modernAnswers, { m1_mets: 'yes', m5_osa: 'yes', m_lung_chronic: 'yes' });
        Object.assign(s.modernChips, { m5_osa: ['cpap'], m_lung_chronic: ['copd'] });
        s.dasiAnswers = {};
        s.gyn.pregnant = 'yes';
        s.clinician.vteSurgeryBand = 'minor';
        return { id, reviewStatus: 'new', isDemoRecord: false, data: s };
      };
      window.__TODUA_PREOP_V3__.setQueueRecords([record('ward-female', 'female'), record('ward-blank', '')]);
    }, [JSON.stringify(signed), today]);
    const open = async id => { await panel.click(`[data-open-queue-id="${id}"]`); return panel.innerText('#mainWrap'); };
    const seen = () => panel.evaluate(() => { const a = window.__TODUA_PREOP_V3__; return [a.calcStopBang().level, a.calcASA().score, a.calcVTEScreen().score]; });
    await panel.click('#btnModeSwitch');
    await panel.fill('#pinInput', '1234');
    await panel.click('#confirmPin');
    check('pregnancy without a chosen sex', (await open('ward-blank')).includes('ორსულობა (გინეკოლოგია): დააზუსტეთ'));
    await panel.click('#btnOpenQueue');
    check('CPAP is known OSA', (await open('ward-female')).includes('OSA უკვე დადგენილია (CPAP)'));
    const before = await seen();
    for (const field of ['confirmedApnea', 'confirmedCopd', 'confirmedPregnant']) await panel.click(`[data-clin-bool="${field}"][data-val="false"]`);
    const after = await seen();
    check('answers corrected by the clinician', before.join() === 'moderate,III,4' && after.join() === 'low,I,2', [before, after]);
    const wide = await panel.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    check('corrected panel fits the phone', wide <= 0, wide);

    // A calculator added from the list at the bottom opens in view, and an answer does not move the button away from the finger
    for (const size of [{ width: 1366, height: 768 }, { width: 375, height: 667 }]) {
      await panel.setViewportSize(size);
      await panel.waitForTimeout(200);
      // The patient's lungs are healthy here, so ARISCAT is in the list too
      await panel.evaluate(() => { const a = window.__TODUA_PREOP_V3__, s = a.getState(); s.modernAnswers.m_lung_chronic = 'no'; s.modernChips.m_lung_chronic = []; s.clinician = a.defaultState().clinician; s.clinicianDasi = {}; a.setState(s); });
      const lost = await panel.evaluate(async () => {
        const list = () => [...document.querySelectorAll('[data-toggle-scale]')].filter(b => !b.closest('[id^="calc_"]'));
        const frame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        const out = [], keys = list().map(b => b.dataset.toggleScale);
        if (!keys.includes('dasi') || !keys.includes('ariscat')) out.push(['DASI or ARISCAT is not in the list', keys]);
        for (const key of keys) {
          const add = list().find(b => b.dataset.toggleScale === key);
          add.scrollIntoView({ block: 'center' });
          add.click();
          await frame();
          const card = document.getElementById('calc_' + key);
          const top = card.getBoundingClientRect().top - document.getElementById('appHeader').getBoundingClientRect().bottom;
          const pageEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
          if (top < 0 || (top > 40 && !pageEnd)) out.push([key, Math.round(top)]);
          const answers = '[data-clin-bool], [data-clin-num], [data-clin-dasi]';
          for (let i = 0; i < Math.min(4, card.querySelectorAll(answers).length); i++) {
            const answer = document.getElementById('calc_' + key).querySelectorAll(answers)[i];
            const before = answer.getBoundingClientRect().top;
            answer.click();
            await frame();
            const moved = document.getElementById('calc_' + key).querySelectorAll(answers)[i].getBoundingClientRect().top - before;
            if (Math.abs(moved) > 2) out.push([key, 'answer ' + i, Math.round(moved)]);
          }
        }
        return out;
      });
      check(`added calculators open in view at ${size.width} px`, lost.length === 0, lost);
    }
    await ward.close();

    // Desktop: real mouse wheel, keyboard, two-column layouts
    const desk = await browser.newContext({ viewport: { width: 1366, height: 650 }, locale: 'ka-GE' });
    const pc = await desk.newPage();
    pc.setDefaultTimeout(15000);
    pc.on('pageerror', e => problems.push('JS error (desktop): ' + e.message));
    await pc.goto(url);
    const scrollY = () => pc.evaluate(() => Math.round(window.scrollY));
    const settledY = async wanted => { for (let i = 0; i < 40 && await scrollY() !== wanted; i++) await pc.waitForTimeout(50); return scrollY(); };
    for (const [id, value] of [['#p_age', '48'], ['#p_height', '170']]) {
      await pc.fill(id, value);
      await pc.evaluate(() => window.scrollTo(0, 0));
      await pc.locator(id).scrollIntoViewIfNeeded();
      const from = await scrollY();
      const box = await pc.locator(id).boundingBox();
      await pc.mouse.move(box.x + 40, box.y + box.height / 2);
      const turn = from < 60 ? 60 : -60;
      await pc.mouse.wheel(0, turn);
      const to = await settledY(from + turn);
      check(`desktop: the wheel over ${id} moves the page only`, to === from + turn && await pc.inputValue(id) === value, [from, to, await pc.inputValue(id)]);
    }
    await pc.click('#stepPills [data-goto-step="1"]');
    check('desktop: a new step starts at the top at once', await scrollY() === 0, await scrollY());
    const side = await pc.evaluate(() => {
      const nav = document.getElementById('sideNav').getBoundingClientRect(), card = document.getElementById('card_q1').getBoundingClientRect();
      return [nav.right <= card.left, nav.bottom <= document.getElementById('patientFooter').getBoundingClientRect().top, document.querySelectorAll('#sideNav .step-name').length];
    });
    check('desktop: the steps stand on the left', side.join() === 'true,true,8', side);
    await pc.focus('[data-yn-id="q3"][data-yn-val="no"]');
    await pc.keyboard.press('Enter');
    const kept = await pc.evaluate(() => document.activeElement.dataset.ynId + ':' + document.activeElement.dataset.ynVal);
    check('desktop: the keyboard stays on the answered question', kept === 'q3:no' && (await getState(pc)).officialAnswers.q3 === 'no', kept);
    await pc.click('#btnModeSwitch');
    await pc.fill('#pinInput', '1234');
    await pc.click('#confirmPin');
    await pc.click('#btnResetDemoQueue');
    const beside = (a, b) => pc.evaluate(([a, b]) => { const x = document.querySelector(a).getBoundingClientRect(), y = document.querySelector(b).getBoundingClientRect(); return x.right <= y.left && Math.abs(x.top - y.top) < 2; }, [a, b]);
    check('desktop: calendar beside the list', await beside('#clinCalendarCard', '#clinQueueList'));
    await pc.locator('[data-open-queue-id]').first().click(); // the first demo patient has a long page; a visit without a time is the last of its day
    check('desktop: summary beside the calculators', await beside('#clinLeft', '#clinLeft + div'));
    await pc.evaluate(() => window.scrollTo(0, 2500));
    const left = await pc.evaluate(() => { const r = document.getElementById('clinLeft').getBoundingClientRect(); return Math.round(window.innerHeight - r.bottom); });
    check('desktop: the summary stays on the screen', left >= 0 && left < 60, left);
    await pc.setViewportSize({ width: 800, height: 900 });
    await pc.waitForFunction(() => !document.documentElement.classList.contains('w-lg'));
    check('narrow window: one column again', !await beside('#clinLeft', '#clinLeft + div') && await pc.evaluate(() => document.getElementById('patientProgressWrap').parentNode.id === 'headerInner'));
    await desk.close();

    // Rules to take home: QR code on a tablet, the picture on a phone, the page behind the code
    for (const [name, width, height] of [['phone', 390, 844], ['tablet', 820, 1180]]) {
      const own = await browser.newContext({ viewport: { width, height }, screen: { width, height }, hasTouch: true, locale: 'ka-GE', acceptDownloads: true });
      const p = await own.newPage();
      p.setDefaultTimeout(15000);
      p.on('pageerror', e => problems.push(`JS error (${name}): ` + e.message));
      const outside = [];
      p.on('request', q => { if (!/^(data|blob):/.test(q.url()) && !q.url().startsWith(url)) outside.push(q.url()); });
      await p.goto(url);
      const tap = (id, val) => p.click(`[data-yn-id="${id}"][data-yn-val="${val}"]`);
      await p.fill('#p_fullName', 'თავიდან ტესტი');
      await p.fill('#p_age', '50');
      check(`${name}: nothing to clear yet`, await p.locator('#btnRestart').count() === 0);
      await p.click('#stepPills [data-goto-step="1"]');
      await tap('q3', 'no');
      await tap('q3', 'no');
      check(`${name}: a double tap keeps the answer`, (await getState(p)).officialAnswers.q3 === 'no');
      await p.waitForTimeout(700);
      await tap('q3', 'no');
      check(`${name}: a second tap takes the answer back`, (await getState(p)).officialAnswers.q3 === undefined);
      await tap('q3', 'yes');
      await p.click('#btnRestart');
      check(`${name}: "fill in again" says what stays`, (await p.textContent('#resetText')).includes('სახელი, ასაკი') && await p.isVisible('#resetModal'));
      await p.click('#cancelReset');
      check(`${name}: cancel changes nothing`, (await getState(p)).officialAnswers.q3 === 'yes' && !(await p.isVisible('#resetModal')));
      await p.click('#btnRestart');
      await p.click('#confirmReset');
      const again = await getState(p);
      check(`${name}: filled in again from the first page`, again.step === 0 && again.patient.fullName === 'თავიდან ტესტი' && String(again.patient.age) === '50' && Object.keys(again.officialAnswers).length === 0, again.step);
      await p.evaluate(() => { const a = window.__TODUA_PREOP_V3__, s = a.getState(); s.patientCompleted = true; a.setState(s); });
      const code = await p.locator('.take-qr').boundingBox();
      check(`${name}: QR code`, name === 'phone' ? !code : code && code.width >= 170 && Math.abs(code.width - code.height) < 1, code);
      const [file] = await Promise.all([p.waitForEvent('download'), p.click('#btnSavePrep')]);
      const jpg = fs.readFileSync(await file.path());
      const size = await p.evaluate(async b64 => { const i = new Image(); i.src = 'data:image/jpeg;base64,' + b64; await i.decode(); return [i.naturalWidth, i.naturalHeight]; }, jpg.toString('base64'));
      check(`${name}: the saved picture`, file.suggestedFilename().endsWith('.jpg') && jpg.length > 200000 && size[0] === 1080 && size[1] > 2500, [file.suggestedFilename(), jpg.length, size]);
      await p.evaluate(() => { window.location.hash = '#prep'; });
      await p.waitForFunction(() => document.documentElement.classList.contains('prep-page'));
      const only = await p.evaluate(() => [document.querySelectorAll('.prep-list li').length, document.querySelectorAll('#chkNpo, #btnRestart, .take-home').length,
        ['btnModeSwitch', 'btnNewPatient', 'patientFooter', 'patientProgressWrap'].filter(id => document.getElementById(id).offsetParent).length, document.documentElement.scrollWidth - document.documentElement.clientWidth]);
      check(`${name}: the rules page`, only.join() === '16,0,0,0', only);
      check(`${name}: no outside requests`, outside.length === 0, outside);
      await own.close();
    }

    // The look: one header, small buttons, colours that differ, short headings, no side scrolling (three languages)
    for (const lang of ['ka', 'ru', 'en']) {
      const own = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, locale: 'ka-GE' });
      const p = await own.newPage();
      p.setDefaultTimeout(15000);
      p.on('pageerror', e => problems.push(`JS error (${lang}): ` + e.message));
      await p.goto(`${url}?lang=${lang}`);
      await p.evaluate(() => document.fonts.ready);
      const show = change => p.evaluate(x => { const a = window.__TODUA_PREOP_V3__, s = a.getState(); Object.assign(s, x); a.setState(s); }, change);
      const name = await p.evaluate(() => [document.getElementById('p_fullName').getBoundingClientRect().bottom, document.getElementById('patientFooter').getBoundingClientRect().top]);
      check(`${lang}: the name field is on the first screen of a phone`, name[0] <= name[1], name);
      for (const width of [390, 768, 1366]) {
        await p.setViewportSize({ width, height: 844 });
        const looks = await p.evaluate(() => {
          const seen = [...document.querySelectorAll('#appHeader .hdr-btn, #appHeader .zoom-ctl, #appHeader .lang-ctl, #appHeader .step-btn')].filter(e => e.offsetWidth);
          const words = [...document.querySelectorAll('#appHeader .hdr-btn, #appHeader .zoom-btn, #appHeader .lang-btn, #appHeader .step-btn')].filter(e => e.offsetWidth);
          const set = (list, f) => [...new Set(list.map(f))];
          return { heights: set(seen, e => Math.round(e.getBoundingClientRect().height * 2) / 2), frames: set(seen.filter(e => !e.matches('.step-btn')), e => getComputedStyle(e).borderTopColor + getComputedStyle(e).borderTopWidth + Math.round(parseFloat(getComputedStyle(e).borderTopLeftRadius))), text: set(words, e => getComputedStyle(e).fontSize + getComputedStyle(e).fontWeight) };
        });
        check(`${lang}: header buttons are alike at ${width} px`, looks.heights.length === 1 && looks.heights[0] <= 30 && looks.frames.length === 1 && looks.text.length === 1, looks);
        const card = await p.evaluate(() => {
          const head = getComputedStyle(document.getElementById('appHeader')), sheet = getComputedStyle(document.querySelector('.sheet'));
          return [head.backgroundColor, parseFloat(sheet.borderTopLeftRadius) >= 12, sheet.borderTopWidth, sheet.boxShadow !== 'none', document.documentElement.scrollWidth <= document.documentElement.clientWidth];
        });
        check(`${lang}: light header, one round white card at ${width} px`, card.join() === 'rgb(255, 255, 255),true,0px,true,true', card);
      }
      await p.setViewportSize({ width: 390, height: 844 });
      for (let step = 0; step <= 5; step++) {
        await show({ step, officialAnswers: {}, modernAnswers: {} });
        // The author's line ends the page: whole, just above the buttons, in the same place on every step
        const gap = await p.evaluate(async () => {
          await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
          window.scrollTo(0, document.documentElement.scrollHeight);
          await new Promise(r => requestAnimationFrame(r));
          const y = document.getElementById('patientFooter').getBoundingClientRect().top - document.getElementById('brandAttribution').getBoundingClientRect().bottom;
          window.scrollTo(0, 0);
          return Math.round(y);
        });
        check(`${lang} step ${step + 1}: the author's line stands above the buttons`, Math.abs(gap - 14) <= 1, gap);
        if (!step) continue;
        const sizes = await p.evaluate(() => [...new Set([...document.querySelectorAll('[data-yn-val="yes"], [data-yn-val="no"]')].filter(e => e.offsetWidth && !e.closest('.q-row-below')).map(e => { const r = e.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)}`; }))]);
        check(`${lang} step ${step + 1}: yes/no buttons are 54×32`, sizes.join() === '54x32', sizes);
      }
      await show({ step: 1, officialAnswers: { q1: 'yes', q2: 'no' }, modernAnswers: { m1_mets: 'unknown' } });
      const [yesNo, yesWhite, noWhite] = await p.evaluate(() => {
        const lum = c => { const [r, g, b] = c.match(/[\d.]+/g).map(Number).map(v => v / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
        const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
        const fill = v => getComputedStyle(document.querySelector(`.yn-btn[data-active="${v}"]`)).backgroundColor;
        return [ratio(fill('yes'), fill('no')), ratio(fill('yes'), 'rgb(255,255,255)'), ratio(fill('no'), 'rgb(255,255,255)')];
      });
      check(`${lang}: yes, no and an empty button differ by 3:1`, Math.min(yesNo, yesWhite, noWhite) >= 3, [yesNo, yesWhite, noWhite]);

      // "Remaining" finds and marks an unanswered question of every kind
      for (const [step, id] of [[1, 'card_q2'], [1, 'card_m1_mets'], [5, 'card_snaq1']]) {
        const marked = await p.evaluate(async ([step, id]) => {
          const a = window.__TODUA_PREOP_V3__, s = a.getState();
          Object.assign(s, { step, officialAnswers: {}, modernAnswers: {} }); a.setState(s);
          const e = document.getElementById(id);
          if (!e) return 'no such question';
          e.classList.add('missing-highlight');
          const c = getComputedStyle(e);
          return c.outlineStyle === 'solid' && parseFloat(c.outlineWidth) >= 2 && c.backgroundColor !== 'rgba(0, 0, 0, 0)' ? '' : c.outline;
        }, [step, id]);
        check(`${lang}: mark on ${id}`, marked === '', marked);
      }

      // Capitals: from the font, at most two lines on a small phone; no page is wider than the screen
      const steps = [0, 1, 2, 3, 4, 5, 6, 7, 8, 'done'];
      for (let size = 1; size <= 5; size++) {
        if (size > 1) await p.click('#btnZoomIn');
        for (const width of [320, 360, 390, 768, 1024, 1366, 1920]) {
          await p.setViewportSize({ width, height: 844 });
          await p.waitForTimeout(40);
          const bad = await p.evaluate(([steps, caps]) => {
            const a = window.__TODUA_PREOP_V3__, found = [];
            steps.forEach(step => {
              const s = a.getState();
              Object.assign(s, { step: step === 'done' ? 8 : step, patientCompleted: step === 'done', officialAnswers: { q1: 'yes', q6: 'yes', q34: 'yes' } });
              a.setState(s);
              const wide = document.documentElement.scrollWidth - document.documentElement.clientWidth;
              if (wide > 0) found.push(`step ${step}: ${wide} px too wide`);
              if (caps) document.querySelectorAll('#stepContainer .caps').forEach(e => { if (e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight) > 2.6) found.push('long heading: ' + e.textContent.trim()); });
            });
            Object.assign(a.getState(), { patientCompleted: false });
            return found;
          }, [steps, size === 1 && width >= 360]);
          check(`${lang}: ${width} px, text size ${size}`, bad.length === 0, bad.slice(0, 3));
        }
      }
      if (lang === 'ka') {
        await p.setViewportSize({ width: 1366, height: 844 });
        for (let i = 0; i < 4; i++) await p.click('#btnZoomOut');
        await show({ step: 8, patientCompleted: false });
        const capitals = await p.evaluate(() => { const e = document.querySelector('#stepContainer .caps'), r = document.createRange(); r.selectNodeContents(e); const a = r.getBoundingClientRect().width; e.style.fontFeatureSettings = 'normal'; return [a, r.getBoundingClientRect().width]; });
        check('capitals come from the font', Math.abs(capitals[0] - capitals[1]) > 2, capitals);
      }
      await own.close();
    }

    // №34: a row for each medicine, offers from the second letter (v0.65)
    {
      const own = await browser.newContext({ viewport: { width: 375, height: 667 }, hasTouch: true, locale: 'ka-GE' });
      const p = await own.newPage();
      p.setDefaultTimeout(15000);
      p.on('pageerror', e => problems.push('JS error (medicines): ' + e.message));
      await p.goto(url);
      const show = text => p.evaluate(x => { const a = window.__TODUA_PREOP_V3__, s = a.getState(); Object.assign(s, { step: 4, medRows: [] }); s.officialAnswers.q34 = 'yes'; s.texts.q34 = x; a.setState(s); }, text);
      const text = () => p.evaluate(() => window.__TODUA_PREOP_V3__.getState().texts.q34);
      const name = n => p.locator('.med-name').nth(n);
      const focused = loc => loc.evaluate(e => e === document.activeElement);
      const offers = () => p.locator('.med-opt-name').allInnerTexts();
      await show('');
      await name(0).click();
      await p.keyboard.type('კ');
      check('one letter: no offers yet', (await offers()).length === 0);
      await p.keyboard.type('ონკ');
      check('offers for the first letters', (await offers()).includes('კონკორი') && (await offers()).length <= 6, await offers());
      await p.locator('.med-option', { hasText: 'კონკორი' }).first().click();
      check('a chosen medicine: the cursor goes to the dose', await focused(p.locator('.med-dose').first()) && (await offers()).length === 0);
      await p.keyboard.type('2,5 მგ');
      await p.keyboard.press('Enter');
      check('next row', await focused(name(1)));
      await p.keyboard.type('კარდიოასპ');
      await p.keyboard.press('ArrowDown');
      check('the offer under the arrow is announced', await p.locator('#medOption0').getAttribute('aria-selected') === 'true' && await name(1).getAttribute('aria-activedescendant') === 'medOption0');
      await p.keyboard.press('Enter');
      check('chosen by the keyboard', await text() === 'კონკორი 2,5 მგ, ასპირინი კარდიო', await text());
      await name(2).click();
      await p.keyboard.type('უცნობი, მეტფორმინი 500 მგ,');
      check('commas divide the list', await text() === 'კონკორი 2,5 მგ, ასპირინი კარდიო, უცნობი, მეტფორმინი 500 მგ' && await p.locator('.med-row').count() === 5 && await p.locator('.med-dose').nth(3).inputValue() === '500 მგ', await text());
      await p.locator('.med-x').nth(2).click();
      check('a row is removed', await text() === 'კონკორი 2,5 მგ, ასპირინი კარდიო, მეტფორმინი 500 მგ', await text());
      // Leaving the name: the dose goes to its own field, the offers close, and the press that closed them still counts
      await name(3).click();
      await p.keyboard.type('კარვედი 6,25 მგ');
      await name(4).click();
      check('the dose moves to its field', await name(3).inputValue() === 'კარვედი' && await p.locator('.med-dose').nth(3).inputValue() === '6,25 მგ');
      await p.keyboard.type('კარ');
      await p.locator('.med-x').nth(3).click();
      check('the offers close when the cursor leaves', (await offers()).length === 0 && await p.locator('.med-row').count() === 5);
      await p.setViewportSize({ width: 375, height: 1000 }); // the offers and the next question are both in view
      await name(3).click();
      await p.keyboard.press('End');
      await p.keyboard.type('დ');
      check('offers for the next letter', (await offers()).length > 0);
      const below = p.locator('#card_q36 button').first();
      const spot = await below.boundingBox();
      await p.mouse.click(spot.x + spot.width / 2, spot.y + spot.height / 2);
      check('a press below the offers is not lost', (await offers()).length === 0 && await p.evaluate(() => Boolean(window.__TODUA_PREOP_V3__.getState().officialAnswers.q36)));
      await p.setViewportSize({ width: 375, height: 667 });
      // Another record drawn while the cursor is in a name does not get these rows
      await name(0).click();
      await show('');
      check('rows do not pass to another record', await text() === '' && await p.locator('.med-row').count() === 1, await text());
      await show('კონკორი 2,5 მგ, ასპირინი კარდიო, მეტფორმინი 500 მგ');
      await p.reload();
      check('rows after a reload', await p.locator('.med-row').count() === 4 && await name(1).inputValue() === 'ასპირინი კარდიო');
      // The offers are not hidden behind the bottom bar, with any text size
      for (const [width, height] of [[320, 568], [375, 667], [667, 375], [1366, 700]]) {
        await p.setViewportSize({ width, height });
        for (let i = 0; i < 4; i++) if (await p.isEnabled('#btnZoomOut')) await p.click('#btnZoomOut');
        for (let size = 1; size <= 5; size++) {
          if (size > 1) await p.click('#btnZoomIn');
          await show('კონკორი 5 მგ, ასპირინი კარდიო');
          await name(2).click();
          await p.keyboard.type('კარ');
          const seen = await p.evaluate(() => {
            const box = document.getElementById('medOptions').getBoundingClientRect();
            const input = document.activeElement.getBoundingClientRect();
            const top = Math.max(0, document.getElementById('appHeader').getBoundingClientRect().bottom); // on a low screen the header scrolls away
            const floor = document.getElementById('patientFooter').getBoundingClientRect().top;
            const first = document.querySelector('.med-option').getBoundingClientRect();
            return { name: input.top >= top - 1, first: first.bottom <= floor + 1, all: box.bottom <= floor + 1 || input.top - top < 12, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth };
          });
          check(`offers in view: ${width}×${height} px, text size ${size}`, seen.name && seen.first && seen.all && seen.wide <= 0, seen);
        }
      }
      await own.close();
    }

    // A13 and A14 follow №34 (v0.68): what is recognised is ticked, only unknown names are asked about
    {
      const own = await browser.newContext({ viewport: { width: 375, height: 1400 }, hasTouch: true, locale: 'ka-GE' });
      const p = await own.newPage();
      p.setDefaultTimeout(15000);
      p.on('pageerror', e => problems.push('JS error (A13 / A14): ' + e.message));
      await p.goto(url);
      await p.evaluate(() => { const a = window.__TODUA_PREOP_V3__, s = a.getState(); Object.assign(s, { step: 4, medRows: [] }); s.officialAnswers.q34 = 'yes'; s.texts.q34 = 'მოუნჯარო 5 მგ, იარინა'; a.setState(s); });
      const chips = () => p.evaluate(() => (window.__TODUA_PREOP_V3__.getState().modernChips.m10_diabetes_weight || []).join());
      const asked = () => p.locator('#card_m10_diabetes_weight [data-chip-id^="med:"]').allInnerTexts();
      await p.locator('#card_m10_diabetes_weight [data-yn-val="yes"]').click();
      check('A14: a recognised medicine is ticked and not asked about', await chips() === 'glp1' && (await asked()).length === 0, [await chips(), await asked()]);
      check('A14: the last dose names the medicine', (await p.locator('#card_m10_diabetes_weight').innerText()).includes('GLP-1 (მოუნჯარო)'));
      // №34 is changed later: A14 follows, and the cursor stays in the list
      await p.locator('.med-name').nth(2).click();
      await p.keyboard.type('ფორქსიგ');
      await p.locator('.med-option').first().click();
      await p.waitForTimeout(150);
      check('A14 follows a medicine added later', await chips() === 'glp1,sglt2' && (await p.locator('#card_m10_diabetes_weight').innerText()).includes('SGLT-2 აბები (ფორქსიგა)'), await chips());
      check('the cursor stays in №34', await p.locator('.med-dose').nth(2).evaluate(e => e === document.activeElement));
      await p.locator('.med-name').nth(3).click();
      await p.keyboard.type('რაღაცუცი');
      // The press that leaves №34 lands on a button of the card that is drawn anew
      await p.locator('[data-chip-dose-key="m10_diabetes_weight:glp1"][data-dose-val="yesterday"]').click();
      await p.waitForTimeout(150);
      check('a press in A14 straight after №34 is not lost', await p.evaluate(() => window.__TODUA_PREOP_V3__.getState().modernChipLastDose['m10_diabetes_weight:glp1'] === 'yesterday'));
      check('A14 asks only about the unknown name', (await asked()).join() === 'რაღაცუცი', await asked());
      await p.locator('.med-x').nth(0).click();
      await p.waitForTimeout(150);
      check('A14: the button leaves with the medicine', await chips() === 'sglt2' && await p.locator('[data-chip-dose-key^="m10_diabetes_weight:glp1"]').count() === 0, await chips());
      await p.locator('#card_m10_diabetes_weight [data-chip-id="steroids"]').click();
      check('the new card answers to a press', await chips() === 'sglt2,steroids', await chips());
      await own.close();
    }

    // Russian and English: nothing in Georgian for the patient, the header fits, the code and the reload keep the language
    for (const lang of ['ru', 'en']) {
      const own = await browser.newContext({ viewport: { width: 375, height: 667 }, hasTouch: true, locale: 'ka-GE' });
      const p = await own.newPage();
      p.setDefaultTimeout(15000);
      p.on('pageerror', e => problems.push(`JS error (${lang}): ` + e.message));
      await p.goto(`${url}?lang=${lang}`);
      const show = change => p.evaluate(x => { const a = window.__TODUA_PREOP_V3__, s = a.getState(); Object.assign(s, x); a.setState(s); }, change);
      const georgian = () => p.evaluate(() => {
        const found = [], letters = /[ა-ჰ]/, seen = e => e.getClientRects().length && !e.closest('[data-set-lang]');
        const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        for (let n = texts.nextNode(); n; n = texts.nextNode()) if (letters.test(n.data) && seen(n.parentElement)) found.push(n.data.trim());
        document.querySelectorAll('[title], [aria-label], [placeholder], [alt]').forEach(e => ['title', 'aria-label', 'placeholder', 'alt'].forEach(a => { if (letters.test(e.getAttribute(a) || '') && seen(e)) found.push(a + ': ' + e.getAttribute(a)); }));
        return found;
      });
      const yes = await p.evaluate(() => { const a = window.__TODUA_PREOP_V3__, all = (list, v) => Object.fromEntries(list.map(i => [i.id, v])); return { officialAnswers: all(a.OFFICIAL_ITEMS.filter(i => !i.textOnly), 'yes'), modernAnswers: Object.assign(all(a.MODERN_ITEMS, 'yes'), { m1_mets: 'no' }) }; });
      for (let step = 0; step <= 8; step++) {
        await show({ step, ...yes });
        const left = await georgian();
        check(`${lang} step ${step}: Georgian text`, left.length === 0, left.slice(0, 5));
      }
      await show({ step: 1, officialAnswers: {}, modernAnswers: {} });
      for (let i = 0; i < 5; i++) {
        if (i) await p.click('#btnZoomIn');
        for (const width of [320, 360, 375, 390, 412]) {
          await p.setViewportSize({ width, height: 700 });
          await p.waitForTimeout(60);
          const out = await p.evaluate(() => [document.documentElement.scrollWidth - document.documentElement.clientWidth, [...document.querySelectorAll('#appHeader button')].filter(e => e.offsetParent && e.getBoundingClientRect().right > document.documentElement.clientWidth).length]);
          check(`${lang}: header at ${width} px, text size ${i + 1}`, out.join() === '0,0', out);
        }
      }
      await show({ step: 0 });
      const other = lang === 'ru' ? 'en' : 'ru';
      await p.click(`.lang-pill[data-set-lang="${other}"]`);
      await p.reload();
      check(`${lang} link, ${other} chosen: stays after a reload`, (await getState(p)).lang === other, (await getState(p)).lang);
      await p.setViewportSize({ width: 820, height: 1180 });
      await show({ lang, patientCompleted: true });
      check(`${lang}: QR code opens the same language`, await p.getAttribute('.take-qr', 'aria-label') === `QR: https://preop.drx.ge/#prep-${lang}`);
      await show({ mode: 'clinician' });
      check(`${lang}: no language buttons in the clinician panel`, await p.locator('[data-set-lang]:visible').count() === 0);
      await own.close();
    }
  } catch (e) {
    problems.push('stopped: ' + e.message.split('\n').slice(0, 4).join(' | '));
  }
  console.log(`${engine} ${browser.version()}: ${problems.length ? 'FAILED' : 'OK'}`);
  problems.forEach(p => console.log('  - ' + p));
  if (problems.length) failed++;
  await browser.close();
}
server.close();
process.exit(failed ? 1 : 0);
