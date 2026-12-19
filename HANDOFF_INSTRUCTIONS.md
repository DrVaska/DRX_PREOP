# Todua Clinic Preoperative Questionnaire (Form №IV-300-7/ა) — Antigravity Handoff Guide (v0.34)

**Project Owner:** Dr. Vasil Khachiashvili — Chief of Anesthesiology & Operation Theatres, Todua Clinic (Tbilisi, Georgia)  
**Scope:** Elective and semi-elective surgeries at Todua Clinic  
**Current Version:** `v0.34` (`schemaVersion: 3`, 100/100 automated clinical, integrity, offline & print tests passing)  
**Core Philosophy:** **Minimal Patient Input — Maximum Clinical Value** (and Minimal Clinician Clicks)

---

## 1. Non-Negotiable Legal & Clinical Constraints (NEVER VIOLATE)

1. **100% Preservation of Official Form №IV-300-7/ა:**
   - Approved by Order №108/ნ of 19 March 2009 (`docs/official_form_iv_300_7a_reference.pdf`).
   - **Zero items may be removed, merged, or reworded** from the official form:
     - `43` numbered items (`q1`–`q43`)
     - `17` sub-questions (`q1`×3, `q2`×3, `q6`×4, `q8`×2, `q9`×3, `q12`×2)
     - `4` Todua Clinic SNAQ items (`snaq1`–`snaq4`, printed right after №31)
     - `2` Gynecology items (`lastCycle`, `pregnant`)
     - Separate metadata fields for `ბარათის ნომერი` (`cardNumber`) and `პალატის ნომერი` (`wardNumber`)
     - Official header, confidentiality notice, and patient signature line.
   - **Official PDF Answers = STRICTLY `დიახ` / `არა` ONLY.** Never add `"არ ვიცი"` (Unknown) to official Form №IV-300-7/ა questions. `"არ ვიცი"` / `"ვერ ვცდი"` is allowed **only** on modern anesthesiology annex questions (`A1`–`A14`).
   - **Never fabricate `"no"` for unanswered conditional sub-questions** in JSON or print output. `q8` (vision) and `q9` (oral/dentures) sub-questions are always visible; `q1`, `q2`, `q6`, `q12` sub-questions expand conditionally on parent `"yes"` and print as `— (მშობელი: არა)` when parent is `"no"`. Flipping `დიახ → არა` or `female → male` cleanly clears dependent sub-answers, chips, last-dose entries, free text, and gynecology values.
   - **Depersonalized Reference PDF:** `docs/official_form_iv_300_7a_reference.pdf` has had patient name, 11-digit personal ID, visit timestamp, and internal record ID metadata redacted. **Never hardcode real patient PII** into code, tests, or demo mode.

2. **Patient UX Rules:**
   - **Neutral calm styling in Patient Mode:** Selected `დიახ`/`არა` buttons use calm clinical blue/slate (never alarming red).
   - **Compact inline `32px` buttons** (`min-height: 32px`), zero scroll-jump on tap (`render(false)`).
   - **Zero `"ყველა არა"` (All-No) button** — replaced with `"გამოტოვებული (N)"` jump-to-first-missing navigation.
   - **ASA/ESAIC 8–6–2 Fasting Card:** Informational only (no last-food/last-drink time inputs), using the 4 custom minimalist white-background 3D illustrations (`app/assets/fasting_*.jpg`) + acknowledgment checkbox.
   - **No clinical scores or Red Flags shown to the patient.** After stroke-validated, hash-bound signing, the patient sees a calm completion screen.

3. **Clinical Safety & Calculator Integrity Rules:**
   - **All clinician inputs default to `null`** (never pre-filled `postopOpioids: true`, `vteSurgeryBand: 'major45'`, `spo2Band: 'ge96'`, etc.).
   - **Incomplete scales return `{ status: 'incomplete', score: null, missingFields: [...] }`** — never assign `ASA I` or `"no critical risk found"` on an empty/incomplete form.
   - **Zero prescriptive drug-stopping/dosing orders** — use non-prescriptive verification language only.
   - **Exact clinical formula guardrails:**
     - **RCRI:** Epilepsy ≠ CVA/TIA; GLP-1/SGLT-2 ≠ insulin; patient symptoms (e.g. chest pain) trigger RCRI but require clinician confirmation of IHD/HF/Cr>2.
     - **Apfel PONV:** Difficult intubation does NOT add a point; PONV + motion sickness combined = max `+1`.
     - **Caprini / VTE:** `q43` bleeding ≠ thrombophilia (`+3`); `Port-a-Cath` alone ≠ active cancer (`+2`).
     - **STOP-Bang:** Requires all 8 items including clinician neck circumference (`>40 cm`) to mark `complete`.
     - **OBESE (BMV):** Partial denture (`q9_b`/`q9_c`) triggers clinician check but NEVER auto-marks `edentulous`.
     - **CFS (1–9):** Never auto-filled from age; clinician selects 1–9.
     - **IBW / LBW / AdjBW / VT:** Devine IBW + Janmahasatian LBW; displays clinical caution note when height `< 152.4 cm`.

4. **Privacy, Persistence & Signature Integrity:**
   - Uses `sessionStorage` (`todua_preop_iv300_7a_v3`) with explicit **"ახალი პაციენტი"** full wipe (never `localStorage`) and surfaces storage write errors via toast.
   - Demo mode is isolated (`isDemo: true`) inside Clinician Mode (prototype PIN: `1234`) with a red/amber banner and `DEMO` print watermark.
   - JSON export filename (`todua_preop_v3_YYYYMMDD_HHMM.json`) **never** contains `personalId` or `fullName`.
   - Signature requires real stroke length (`>= 45 px`, `>= 10` points), auto-confirms a valid drawn stroke when clicking `"დასრულება"`, validates PNG data URLs on print, and binds to canonicalized `signedPayloadHash` (including `patient.date` and `modernChipLastDose`); any subsequent patient edit or tampered import automatically invalidates the signature (`signature.valid = false`).
   - Includes `migrateV2toV3(raw)` which preserves official answers, maps `m_blood_refuse → m13_blood_refuse`, and flags **all** remaining bundled/legacy v2 keys in `legacyUnverified[]` without silently dropping data or auto-scoring.

---

## 2. Current State (v0.34 — 100% Offline Pilot Package)

- **100% Offline & Accessible:** Zero external CDN dependencies (`tailwind` & `lucide` CDNs replaced with a self-contained CSS utility subset and inline SVG icons); zoom-friendly viewport (no `user-scalable=no`).
- **Two-Mode Single-File App (`todua_preop_questionnaire_standalone.html`, ~262 KB):**
  - **Patient Mode:** 7 steps (Demographics with live BMI/progress → Cardio/Neuro with `A1` METs limitation reasons + `"ვერ ვცდი"` → Airway/Sleep → Organs → Meds/Allergies/Prev Anesth with №34 medication chip reuse & per-drug-group last doses including oral GLP-1 → Habits/SNAQ/Gyn + dedicated `A14` blood refusal → 8–6–2 Fasting, Pre-Sign Review, incomplete-finish modal & auto-confirmed Signature) + Calm Completion Screen (no red flags shown to patient).
  - **Clinician Mode (PIN `1234`):** 4-Group Summary + `"კოპირება EMR-ში"` plain-text report:
    1. *Immediate Preop Verification* (always shown even when `<20%` complete, alongside an incomplete warning banner; includes invalid signature, allergies with Georgian labels, anticoagulants + last dose, GLP-1/SGLT-2/insulin + per-chip last dose, unclassified reused `med:` chips on `A11`, CIED, MH/difficult intubation, AV fistula/lymphedema, blood refusal, pregnancy, rest angina/dyspnea, myasthenia, limited neck/mouth, `home_o2`, `recent_uri`, hemoptysis, melena).
    2. *Preop Verification & Conflicts* (`"არ ვიცი"`/`"ვერ ვცდი"` answers, `legacyUnverified`, contradictions `q26` vs insulin/SGLT-2, `q34` vs anticoag/A11, `q9` vs denture, `q43`, `DVT/PE`, `<4 METs` with reason, chronic steroids, opioids/psych, herbal supplements, prolonged wake, cirrhosis/liver, `"yes"` without chips).
    3. *Patient Positives, Meds & SNAQ* (mandatory and scored across all ages, with explicit `65+` / missing-age applicability note).
    4. *Two-Tier Inline Calculators (with clinician override toggles for `"არ ვიცი"` & false-positive patient entries):*
       - **Always On:** `IBW/LBW/VT` (0 clicks), `ASA-PS` (1 click), `Apfel PONV` (3/4 auto-filled, 1 click).
       - **Trigger-Driven:** `RCRI`, `ARISCAT`, `Caprini / VTE` (`age >= 61`, requires BMI & resolves `A3 unknown`), `STOP-Bang`, `OBESE`, `CFS` (handles `SNAQ >= 3` & manual override) — each opens automatically only when triggered, displays *"რატომ გაიხსნა"*, and embeds only the remaining clinician controls directly inside the card.
       - **Collapsed Drawer (`+` buttons):** 1-click surgical override for any non-triggered calculator.
- **Dual Print Output:**
  1. *Official Form №IV-300-7/ა Only* (includes exact PDF warning & confidentiality notice, wrapped `q35` with no duplication, male gynecology hidden, PNG signature validated).
  2. *Full Package* (Official Form + page-break Anesthesiology Annex with `A1`–`A14`, `SNAQ` age note, and only active/completed calculators).

---

## 3. Repository Structure & Commands

```text
todua_preop_handoff/
├── HANDOFF_INSTRUCTIONS.md                     # This file
├── app/
│   ├── todua_preop_questionnaire_source.html   # Editable source HTML (references app/assets/)
│   ├── todua_preop_questionnaire_standalone.html # Self-contained built HTML (base64 images inlined)
│   └── assets/
│       ├── fasting_8h_heavy.jpg                # ≥8h khinkali & mtsvadi
│       ├── fasting_6h_light.jpg                # ≥6h toast, oatmeal, milk
│       ├── fasting_2h_clear.jpg                # ≥2h clear water & clear tea
│       └── fasting_meds.jpg                    # Daily meds + small sip of water
├── docs/
│   ├── Todua_Preop_Gemini_Brief_KA.md          # Clinical & technical audit brief
│   └── official_form_iv_300_7a_reference.pdf   # Depersonalized Form IV-300-7/a reference PDF
├── scripts/
│   └── build_standalone.py                     # Rebuilds standalone HTML + offline/icon/CSS checks
└── tests/
    └── run_60_patient_simulations.js           # 100-patient automated clinical, integrity, offline & print suite
```

### Build & Test Commands
```bash
# 1. Rebuild standalone HTML (verifies 0 external CDNs, 0 missing icons/classes, zoom unlocked)
python3 scripts/build_standalone.py

# 2. Run the 100-patient clinical, integrity, offline & print simulation suite
node tests/run_60_patient_simulations.js
```

---

## 4. Recommended Next Steps (Phase 3 — Production / DRX Integration)

1. **Backend / CMS Sync (`DRX Suite` / Clinic CMS API):** Replace `sessionStorage`-only prototype with authenticated API submission (encrypted in transit, server-side audit log, real clinician auth instead of static PIN `1234`).
2. **Server-Side PDF Generation:** Generate pixel-exact Form №IV-300-7/ა PDFs (matching hospital archive margins) and separate Anesthesiology Annex PDFs via headless Chromium or PDF template filling.
3. **QR / Tablet Kiosk Flow:** Patient fills on waiting-room tablet via one-time session token → submits → tablet auto-wipes for next patient → anesthesiologist opens clinician view on workstation (`drx.ge` / OR Dashboard).
