# Changelog

## `v0.94` (2027-01-02) — After 2000 Invented Patients, from Their Story to the Clinician

- **Medicines typed without commas:** the advice stands beside the recognised name and its dose only. Every other name of the row goes to "ჯგუფი ვერ ამოიცნო" by itself. The red lines about A13 and A14 name only their own medicine too. Before, an unrecognised Pradaxa could stand under "გაგრძელდეს" with its neighbour.
- **A narrowed valve** ("შევიწროება", "сужение", "narrowed") counts as stenosis in №5. An artery, a canal and a denial do not, as before.
- **"სისხლის გამათხელებელი" without a name** in №34: the red line of A13, and no guess ("სიალისი").
- **Artificial valve (A2)** and a blood thinner whose name is not known: INR is proposed.
- **A15:** the patient's own words stand in the yellow list, unless a red or yellow line already holds them.
- **A steroid course that ended more than 7 days ago** stands under "გადაწყვიტოს ექიმმა", not under "გაგრძელდეს". The stress dose is still named.
- **Answered questions:** the line about the reason for an SGLT-2 inhibitor goes when the clinician confirms heart failure. "არ ვიცი" in A3 goes when the clinician answers about DVT / PE; after a "yes" the line about the episode stands instead.
- **Names:** "ასპირინ კარდიო" is one medicine; "ნივრის", "რაზაგილინი" and "დოქსაზოზინი" are recognised. Guesses are closer: two letters swapped, a letter pressed twice and the last letter count ("traadol" is tramadol, "ранека" Ranexa, "арифан" Arifon). "კალიუმი" and "ვიტამინები" are not guessed.

## `v0.93` (2027-01-01) — After 1000 New Invented Patients and an Independent Check

- **Respiratory infection (A8):** the clinician's "yes" stands in the red list too, not only in ARISCAT.
- **Small children:** under 18 the weight is taken from 5 kg and the height from 50 cm. Before, a child under 20 kg could not leave the first page. An adult keeps 20–300 kg and 100–230 cm. The hint follows the age.
- **HIT ticked in Caprini:** a red line (no heparin, no low-molecular-weight heparin), a name in the calendar, and "HIT: ჰეპარინის გარეშე" beside the advice about thromboprophylaxis. Before, it only added 3 points.
- **MAO inhibitors:** tramadol is named among the medicines to avoid. Written together with an MAO inhibitor, tramadol (also Zaldiar) stands under "გადაწყვიტოს ექიმმა" as contraindicated, not under "გაგრძელდეს". Moclobemide is reversible: 24 hours, not 14 days (UKCPA Handbook of Perioperative Medicines).
- **A misspelled warfarin or Pradaxa** ("ვარფრინი") asks for INR or creatinine too. It is still a guess, so it has no line among the medicines.
- **RCRI:** epilepsy or a neuromuscular disease alone in A4 answers the question about a stroke. "დიახ" without a button, or with the patient's own words, still asks.
- **Low capacity (A1)** because of chest pain or dyspnea is written once, in the red list.
- **Soliqua** is called a combined injection, not a pill.

## `v0.92` (2026-12-31) — After the Regression Test of `v0.91`

- **A late offline form (server):** when the same visit was corrected on two devices, the form signed last stays. Before, an older copy that arrived later replaced the newer answers.
- **A deleted visit (server):** an older correction that was still waiting on the patient's device does not bring it back. A form signed after the deletion does. Only the id and the time of deletion stay on the server.
- **Calendar:** a visit deleted on another device leaves the list at the next refresh, also when it was open here and an entry was being saved.
- **RCRI and Caprini:** the "no" in RCRI taken away by a tick of a recent infarction, heart failure or stroke returns when the tick is taken off, also after the visit was closed and opened again. The same the other way round. When the patient has corrected the form in between, the clinician answers anew.

## `v0.91` (2026-12-30) — After Two Audits of `v0.90`

- **Name:** the clinic is called "პრეოპ კლინიკა" / "Клиника «Преоп»" / "Preop Clinic" on every screen, in the saved picture and on the printed papers. Storage keys and file names are unchanged, so saved records stay.
- **Refresh of the calendar:** the visit opened last is renewed too. Before, a return from the patient mode could put the patient's old answers back and "გადახედილია" went to a version nobody had seen.
- **Two devices:** "no" in RCRI on one device and a recent infarction, heart failure or stroke ticked in Caprini on another: when the tick is taken off, the "no" returns on both, so RCRI is the same.
- **Valve stenosis (№5):** recognised when something else is denied after it ("აორტის სტენოზით უარყოფს ქოშინს", also in Russian and English) and when a confirming word stands before it ("нет стеноза сонной артерии и выявлен аортальный стеноз").

## `v0.90` (2026-12-30) — After Codex's Audit of `v0.88`

- **An older "no" of the clinician and a newer answer of the patient:** when the patient corrects the form after that "no" and now names it (insulin, stent, stroke, thrombosis, COPD, snoring and the others the clinician confirms), the new answer counts, as in DASI. The clinician can deny it again. A "no" said after the patient's answer stays as it was.
- **Two devices:** a recent infarction, heart failure or stroke ticked in Caprini on one device and "no" pressed in RCRI on another: the tick counts, so the red line, RCRI and ECG stay.
- **Valve stenosis (№5):** "არ მაქვს საძილე არტერიის სტენოზი და აორტის სტენოზი დამიდგინდა" and the same in Russian and English are recognised. Not shown any more: "არ აღინიშნება", "უარყოფს", "стеноза аортального клапана нет", "отрицает", "denies any", and a valve disease beside the stenosis of an iliac, femoral or subclavian artery.

## `v0.89` (2026-12-30) — A New Look on Every Screen

- **The owner chose "clean cards" out of three designs:** a light header, white cards with round corners and a soft shadow instead of frames, one navy main button on a page. Computer, tablet and phone; patient and clinician.
- **Patient:** question numbers in circles, a thin line between sections instead of dots, finished steps in light blue, the present step in navy. On a computer the steps stand in a white card on the left.
- **Clinician:** the dark band at the top is a white card; "მონიშნე გადახედილად" is the main button; the calendar has no frames; a row of the list is filled with the colour of its risk; long titles of the calculators are no longer cut.
- **Demo line:** its letters stop growing at 14px, so the largest text size no longer makes the page of a phone wider than the screen.
- **Unchanged:** colours, texts, order of questions, scores and rules, size of the yes/no buttons, printed papers and the saved picture.

## `v0.88` (2026-12-30) — After the Check of 1000 Invented Patients with Heart Disease

- **Infarction < 1 month** ticked in Caprini is named in the red list, the text report and the calendar, as stroke and sepsis are.
- **Insulin:** the clinician's "yes" also suggests glucose and HbA1c; the "no" also takes away the red line, the contradiction with №26, the test and the line of A14 among the medicines.
- **Caprini and RCRI:** a tick made by mistake and taken back returns the earlier "no" of RCRI.
- **Valve stenosis (№5):** tricuspid stenosis in Russian and English; a stenosis named after "and" beside a carotid, coronary or spinal one. A valve or an aneurysm named beside the stenosis of an artery is no longer taken for a valve stenosis. More ways to deny it: "არასოდეს მქონია", "არ დამიდგინდა", "I don't have", "denies".
- **Names of medicines:** "ვაფარინი" is taken for a misspelled warfarin, not for a heparin; a dose written on to the name ("კუმადინი5მგ"), "ვსვამ კუმადინს" and another vowel at the beginning ("აზემპიკი") are understood. "ბეტალოკ ზოკი" is one medicine.
- **Height:** the note about Devine IBW says "< 152.4 სმ", the limit that is used.
- **The file on a phone:** with large letters the header no longer makes the page wider than the screen; the note button gives way. The site is unchanged.

## `v0.87` (2026-12-30) — After Codex's Audit of `v0.86`

- **№1 and №2:** heart pain or dyspnea "yes" with all three details "no" is named among the things to clear up: "კითხვა დასაზუსტებელია (№1)…". The list of tests is unchanged.
- **RCRI card:** it no longer names ECG and BNP, which the list of tests sometimes did not have. The list alone names the tests; no rule is changed.
- **"გადახედილია" (test server)** belongs to the version of the form that was reviewed. An entry typed in an old open window no longer marks a corrected form as reviewed, and the same form sent twice does not become new.
- **DASI:** when the patient answers an item later or differently, the new answer counts in place of the clinician's older one. The clinician can change it again.
- **Two devices:** only the changed entries are sent, so what was typed on another device at the same time stays.
- **Calendar:** a visit deleted on one device leaves the calendar of the other with the next refresh. A form opened from the server and corrected here without internet is sent by itself later, and a refresh does not replace it.

## `v0.86` (2026-12-30) — Plain Words for the Operation

- **"ოპერაცია"** at the top of the clinician's panel: "მცირე, 45 წთ-მდე", "დიდი, 45 წთ-ზე მეტი", "ართროსკოპია", "ბარძაყის ან მუხლის ართროპლასტიკა". The points of Caprini are shown only in its card.
- **An arthroscopy is a choice of its own** (it stood together with major surgery): still +2 in Caprini, but as minor surgery for the heart (cardiologist, echo, BNP, troponin, ECG for a known disease) and for haemoglobin and creatinine by age, and it does not open ARISCAT. The other three choices keep their rules; a form saved with major surgery stays so.

## `v0.85` (2026-12-30) — The Clinic's Cardiac Algorithm

- **"კონსულტაცია და კვლევები"** in the panel, the text report and the annex now begins with the cardiologist and echocardiography, each with its reason.
- **Cardiologist:** RCRI ≥ 3; RCRI 2 with a cardiovascular disease or from the age of 65; any other RCRI 2 only before high-risk surgery; DASI ≤ 34; heart pain or dyspnea, arrhythmia, valve stenosis; stent, prosthetic valve, pacemaker, defibrillator. Before minor surgery only the symptoms and valve stenosis.
- **Echocardiography:** DASI ≤ 34 or valve stenosis. When RCRI asks for DASI and it is empty, the line says to fill it in.
- **BNP:** also with DASI ≤ 34; the line says what to do when it is high (cardiologist, echo, better treatment ± troponin at 24 and 48 hours after surgery). **Troponin** before surgery: "consider" with DASI ≤ 34.
- **DASI** is offered to every patient whose RCRI passes the first step, also when they climb two floors. It is still optional.
- **Test server:** a finished form that has not reached the server is sent by itself after a reload, when the internet is back or when the page is looked at again. This also covers a tab opened before `v0.84`. A form corrected while its first version is still being sent is sent again.
- **Clinician's phone:** a stray tap in the questionnaire no longer makes a row "უსახელო პაციენტი" in the calendar opened with the server's code.
- A cardiologist's or echo report of the last 12 months is enough when nothing has changed. Scores, ASA, ECG rule, calendar colours and the official form are unchanged.

## `v0.84` (2026-12-29) — Test Server

- **preop.drx.ge only:** when a tester finishes the form, it is saved on a small test server (`server/`, Cloudflare Worker and D1 in the EU). The last screen says whether it was sent; without internet there is a button to send it again. A corrected form replaces the first one.
- **Clinician:** the secret code of the server, typed in the same PIN window, opens the calendar with the testers' forms. "სერვერიდან განახლება" loads new ones, "ვიზიტის წაშლა" removes the form from the server too. The clinician's own entries (scores, answers, card and ward number, "reviewed") are saved on the server too, apart from the form: a corrected form does not erase them. The panel says "შენახულია სერვერზე". `1234` opens the demo calendar as before.
- The file on a computer and the tests send nothing. Fictional patients only.

## `v0.83` (2026-12-29) — After 200 Edge Cases of Codex

- **A gel and tablets of one medicine in one row** ("Prednisolone drops and Prednisolone tablets"): the tablets have their advice again (lost in `v0.82`).
- **Valve stenosis (№5):** "not treated", "not operated", "no symptoms" no longer deny the stenosis. Only a denied diagnosis does.
- **Last dose:** when a medicine is added under the same button (Eliquis, then also Xarelto), the time is asked again. A combined pill (DuoPlavin) is asked about once.
- **Form in brackets** of several words: "(eye drops)", "(თვალის წვეთები)", "(1% gel)". Capsules of another medicine in the row do not change a gel.
- **Caprini and RCRI:** a later "no" in RCRI takes away the tick of infarction, heart failure or stroke in Caprini too, so ASA, Caprini and RCRI agree.
- **A13:** a name written only in its text is in the red list instead of the label of the button.
- **Menopause** with a question mark or a word of doubt is not taken for menopause: the pregnancy test is offered and breast-feeding is asked about.

## `v0.82` (2026-12-29) — After the Codex Audit of 150 Invented Patients

- **Caprini and RCRI agree:** infarction, heart failure or stroke (< 1 month) ticked in Caprini opens RCRI and counts there once. Heart failure gives at least ASA III. The stroke is in the red list and the calendar. The tick takes away an earlier "no" in RCRI; a later "no" stays.
- **A14, free text:** insulin written beside another button keeps RCRI open until the clinician answers; insulin, GLP-1 and SGLT-2 written there are in the red list.
- **Last dose:** another substance or form under the same button (Eliquis, then Pradaxa) no longer keeps the old time. A corrected spelling or dose keeps it.
- **A13 for the clinician** shows the name from №34 (heparin, Arixtra, prasugrel) instead of the label of the button, in the panel, the text report and the annex.
- **Gel, ointment, eye drops** of heparin, NSAID or steroid: no stopping time, stress dose, ASA class or glucose test.
- **ASA II** for Hb ≤ 10 marked by the clinician. Cancer known only from the clinician's switch is "აქტიური ან გადატანილი", not "აქტიური".
- **Denied by the clinician:** CPAP / apnea, respiratory infection and DVT / PE leave the warnings too.
- **BMI of exactly 16** is no longer "< 16" for some heights.
- **"Peri-menopause"** with a hyphen or a space is not menopause; the breast-feeding question comes back as soon as menopause is replaced by a date.
- **Valve stenosis (№5):** denied before or after the name in three languages; "not excluded" and "no severe stenosis" are still shown.
- Unchanged by the owner's decision: the time for unfractionated heparin and for PDE-5 inhibitors.

## `v0.81` (2026-12-29) — After the Audit of 150 Invented Patients

- **ARISCAT opens when the clinician chooses a major operation** (> 45 min or hip / knee arthroplasty) at the top of the panel. In the audit it stayed closed in 96 such patients, 41 of them with a moderate or high score. A minor operation or age alone does not open it; the choice adds no ARISCAT point.
- **ASA IV** (approved by the owner): heart pain at rest (№1b) with ischemic heart disease (confirmed, or a stent in A2); sepsis, infarction or stroke (< 1 month) ticked by the clinician in the Caprini card. Pain at rest alone stays III. The class confirmed by the clinician wins as before.
- **Sepsis** ticked in the Caprini card is in the red list and in the calendar.
- **Names:** vitamin D and D3 in Latin and Cyrillic letters; "Nycomed" is a maker, not a second medicine.
- Spelling: "მაგნიტის რეჟიმი" in the pacemaker / ICD alert.
- Regression cases 226–228.

## `v0.80` (2026-12-29) — One Time for Aspirin Combinations

- Aspirin with clopidogrel in one pill (Aseklor, DuoPlavin) had two times, 72 hours and 5 days. It now follows clopidogrel; with a stent "არ შეწყდეს კარდიოლოგის გარეშე" comes first.
- Aggrenox: 7–10 days, the time UpToDate gives for the whole pill, instead of 72 and 48 hours.
- Regression case 225: every registered combined pill has one row.

## `v0.79` (2026-12-29) — After Gemini's Audit

- **A combined pill has one advice, for the whole pill** (rule approved by the owner). Exforge stood both under "leave out in the morning" and "take in the morning", but a pill cannot be divided. ACE inhibitor or sartan with a calcium blocker, diuretic or statin, and calcium blocker with a diuretic: left out as a whole; heart failure or poorly controlled pressure: the clinician decides. Beta blocker with a diuretic or calcium blocker: taken as a whole. Beta blocker with an ACE inhibitor: left out, the beta blocker is prescribed separately. Ezetimibe with a statin: left out. Aspirin with a statin and an ACE inhibitor: replaced by separate tablets.
- **Metamizole** (Analgin, Spasmalgon, Baralgin) is apart from NSAIDs: need not be stopped (doi 10.1007/s00101-019-00637-0, 10.1111/papr.12467).
- **Names:** Ginkgo Biloba no longer leaves "ბილობა" as an unknown medicine; omega-3, fish oil, Calcium D3, Vitrum and Centrum are known.
- **Electrolytes** are suggested for adults with BMI < 16.
- Regression cases 222–224.

## `v0.78` (2026-12-29) — After the Second Audit of 100 Invented Patients

- **Surgery type at the top of the clinician's panel.** It was only inside the Caprini card, so a patient without a listed risk factor (39 years, ankle fracture, Caprini 9) never saw the scale. A choice opens Caprini; without one nothing changes. Not shown under 18.
- **A misspelled blood thinner** ("ვარფრინი") is now also in the red list as "შესაძლოა ვარფარინი", unless that group is ticked in A13. Scores and the ASA class do not change.
- **Stent:** the alert says how long surgery waits (ESC 2022): 6 months after an elective stent, 12 after an infarction; if it cannot wait, at least 1 and 3 months. For clopidogrel, ticagrelor and prasugrel "სტენტი: არ შეწყდეს კარდიოლოგის გარეშე" comes first.
- **Stenosis of a heart valve** written in №5 is in the red list: echocardiography and a cardiologist.
- **GLP-1, weekly forms:** begins with who may go on with it. The rest of the owner's wording is unchanged.
- **Medicine names:** Medrol and Fiasp are suggested while typing (before, "მედროლი" offered only Medrolgin, ketorolac); Subutex, Contrave and levodopa are recognised.
- The page title no longer holds an old version; a visit without a time shows "—" in the calendar instead of 09:00.
- Regression cases 216–221.

## `v0.77` (2026-12-29) — After the Audit of 100 Invented Patients

- **A defibrillator is no longer counted as ischemic heart disease** (owner's decision): it is also implanted in nonischemic cardiomyopathy. It still opens RCRI and DASI, and is named as the reason for ECG and BNP; the clinician answers about IHD. A stent stays IHD.
- **Aspirin with a stent in A2** says only "გაგრძელდეს", without the 72 hours beside it. Pradaxa: no neuraxial block with eGFR < 30.
- **Malignant hyperthermia** says what to prepare (trigger-free anesthesia, dantrolene) and is a separate line from a difficult intubation.
- **Apfel 1** is medium risk with two medicines, as in the consensus guidelines.
- **CFS opens by itself from 65 only** (not validated in younger patients). A high SNAQ asks for the nutritional status.
- **Notes in the dose field** ("50 მკგ, უზმოზე") are no longer listed as an unrecognised medicine. Unknown and misspelled names still are.
- **IBW, LBW and AdjBW are not shown under 18.**
- Purulent sputum (№12ბ) is at least ASA II, as bloody sputum already was.
- The panel heading no longer mentions protective ventilation, left over from the removed tidal volume.
- Regression cases 210–215.

## `v0.76` (2026-12-28) — Coronary Stent or Defibrillator Opens DASI

- A coronary stent or a defibrillator in A2 now offers DASI whatever the answer to A1 (owner's rule: both mean ischemic heart disease). Before, they did so only when climbing two floors was hard or untried. RCRI already counted both as IHD; that is unchanged.
- Regression case 209.

## `v0.75` (2026-12-27) — After the Clinical Audit of v0.74

- **✕ only folds a calculator card.** Before, closing a card added by hand took an already calculated score out of the calendar, ASA, EMR text and print (ARISCAT 58 became "low risk").
- **Tidal volume removed** everywhere (owner's decision): below 152 cm and in children the numbers were wrong.
- **Caprini in full, 2005 version** instead of the abbreviated screen, which was never validated. 24 factors the questionnaire does not ask about are ticked by the clinician in the card.
- An unfinished RCRI, ARISCAT or Caprini that is already high is named in the calendar as a minimum ("ARISCAT ≥47").
- The clinician's "no" to a stroke or pregnancy also clears the alert; a pregnancy confirmed by the clinician appears in the alerts.
- No "BNP or troponin" before minor surgery or under 18 when RCRI ≥ 2 and DASI ≤ 34.
- Insulin written in №34 but not said in A14 is asked about in RCRI instead of counting as "no".
- Calendar wording: night chest pain is no longer called orthopnea / PND, aspirin and clopidogrel are antiplatelets, snoring alone is not called OSA.
- STOP-Bang unchanged (owner's decision): the missing neck size is already written in the card, EMR text and print.
- Regression cases 203–208.

## `v0.74` (2026-12-27) — Demographic validation and record deletion

- Check complete age, weight and height entries in the patient form and v2/v3 imports. Display the first invalid field in the patient’s language and keep malformed values out of calculations.
- Starting a new form preserves calendar records and clears visit parameters from the link. Clinicians can delete an individual visit or clear this tab’s entire calendar, each with its own confirmation.
- Added regression cases 197–202 and browser coverage for invalid input, JSON import, cancellation, deletion and reload.

## `v0.73` (2026-12-27) — Visit identity, save failures and signatures

- Each new patient starts a separate visit. An explicit calendar ID survives reloads and edits. Importing a form creates a new local ID.
- Signing and finishing advance only after saving the calendar and current form. A failed write leaves the signature available for retry and displays a persistent warning in the patient's language.
- Visit links prefill blank forms only. Loading, printing and finishing recheck the signed data. A stale signature clears the completion flag.
- Regression cases 193–196 cover namesakes, both storage failures, retry, visit links and stale signatures. The browser suite also exercises the new flows.

## `v0.72` (2026-12-27) — Hemodialysis Opens RCRI

Owner's request, after every question was checked against the calculators it opens.

- **`A10` hemodialysis** now opens RCRI, and DASI when the stairs (A1) are "არა" or "ვერ ვცდი", just as №19 does. Before, a patient on dialysis who answered "არა" to №19 had no RCRI card. It gives no point by itself: creatinine > 2 is still marked by the clinician.
- All other questions open the same cards as before.
- **QA:** simulation suite **192/192**.

## `v0.71` (2026-12-27) — One Subject in One Question: A6 and A7 Divided, Annex Is A1–A17

Owner's request.

- **Old A6** is now three questions: `A6` neck movement or mouth opening, `A7` chronic lung disease, inhaler or oxygen at home, `A8` cold or COVID in the last month.
- **Old A7** is now three questions: `A9` chronic liver disease, `A10` hemodialysis or fistula, `A11` cancer.
- **`A11` asks whether the patient has or has ever had cancer**, not only about its treatment: a newly found, untreated one was easily answered "არა". It has a new button for past, treated disease. "დიახ" gives the +2 of Caprini (malignancy present or past) even without a detail; the card for the clinician then asks for the detail.
- **Port-a-Cath** button removed: nothing in the program used it.
- **Renumbered:** A8–A13 became A12–A17 (allergy, blood thinners, diabetes / weight / steroids, earlier anesthesia, refusal of blood, anemia), on the screen, in the panel, in print and in the report.
- **Older records** are read without loss: ticked details go to their new questions, what was not asked separately stays open, and a new signature is needed.
- The printed official form, its 43 questions and the points of the scores are unchanged. Russian and English texts included.
- **QA:** simulation suite **191/191**.

## `v0.70` (2026-12-26) — Nine Corrections After 100 Fictional Scenarios

All nine points were approved by the owner.

- **ASA (automatic):** an ill patient no longer gets class I. A clotting problem (№43), anemia (A13) and, when nothing else names a disease, a medicine for a long-term disease give at least II. Where only "არ ვიცი" (or "დიახ" without a detail in A4, A6, A7, A10) stands between the patient and class I, the card says "კლასი დასაზუსტებელია" and names the questions.
- **ASA IV** is now suggested for a stroke or TIA in the last 3 months (examples of the ASA); an older one stays III.
- **ASA and the stairs (A1):** pain of a leg or joint as the only reason gives II, not III.
- **ECG** is suggested with known cardiovascular disease (№5, stent or defibrillator, pacemaker, valve, heart failure, stroke) before surgery that is not minor, and with dyspnea in adults (AHA/ACC 2024, class 2a). Age alone is no reason.
- **Chest pain or dyspnea on exertion only (№1ა, №2ა)** has its own line in "დასაზუსტებელი", unless pain at rest, at night or A1 already says it.
- **Caprini:** mastectomy without the chip "active" counts as past cancer, +2 (2013 version: malignancy present or past). The clinician's switch now reads "ონკოლოგია, აქტიური ან გადატანილი". Port-a-Cath alone still gives nothing.
- **A10:** "სხვა აბები" beside a recognised tablet such as metformin no longer gives the red line "კლასი დასაზუსტებელია".
- **Menopause** written in the field for the last cycle (KA / RU / EN): no pregnancy test is offered and the breast-feeding question goes away.
- **Medicines:** rasagiline, selegiline and safinamide are to be agreed with the neurologist, not the psychiatrist; "ამლადიპინი" points to amlodipine; "дозы", "помпа", "вдоха", "pump", "puff" are no longer taken for medicines; in Russian and English "Rosuvastatina" is offered as "Rosuvastatin".
- **Russian and English:** the number of missing answers is worded so that it is right for any number.
- Questions, the printed official form, RCRI, Apfel, ARISCAT, STOP-Bang, OBESE, DASI and earlier signatures are unchanged.
- **QA:** simulation suite **190/190**.

## `v0.69` (2026-12-26) — BNP by the Guidelines, Patients of the Same Name Kept Apart

After a review of 50 fictional scenarios.

- **BNP / NT-proBNP** is now suggested to the clinician with known cardiovascular disease, at 65 and older, or at 45 and older with chest pain, dyspnea or arrhythmia, before surgery that is not minor (AHA/ACC 2024, class 2a; within ESC 2022, class IIa). The earlier line for RCRI 2 or more with DASI 34 or less stays.
- **Two patients of the same name on the same day:** when one of them had no personal ID, the second form replaced the first. Now age and sex must match as well; a form filled in again still updates its own record.
- **A misspelled medicine:** next to a name that is not recognised the clinician sees the nearest registered one ("ვარფრინი (იქნებ „ვარფარინი“, K ვიტამინის ანტაგონისტი?)"). It is only a hint and changes nothing else.
- **Creatinine** is suggested with Pradaxa at any age: the time of stopping depends on eGFR.
- **Synjardy and other combined pills** that are stopped days before are no longer listed again under "ოპერაციის დილით გამოტოვოს".
- **Children:** a BMI under 16 is no longer called cachexia and does not give ASA III under the age of 18.
- **Import of a file and the demo patient:** the dialog now says what happens: a separate record opens, the present one stays in the calendar.
- **Calendar:** BMI is no longer shown twice in a row.
- Questions, the printed official form, the scores of adults and earlier signatures are unchanged.
- **QA:** simulation suite **187/187**.

## `v0.68` (2026-12-26) — Recognised Medicines Are Not Asked About Again, Contraceptives Checked

- **A9 / A10 for the patient:** after "დიახ" the medicines of №34 that the program knows are no longer listed with the question whether they belong to the group. Those that belong are ticked at once (Mounjaro: GLP-1; Forxiga: SGLT-2), and the last dose is asked with the name: "ბოლო მიღება — GLP-1 (მოუნჯარო)". The patient can take a button off. Only names the program does not know are still asked about. When №34 changes, A9 and A10 follow.
- **For the clinician:** A9 / A10 are now compared with №34 by the group of the medicine, not by the letters of its name: "მედროლგინი" (ketorolac) is no longer reported as a steroid, "სოლიქვა" is reported as insulin and GLP-1, ointments and drops are not reported as blood thinners or steroids. Metformin and other known tablets for diabetes are no longer "კლასი დასაზუსტებელია", also in the calendar, and do not leave the insulin question of RCRI open.
- **Contraceptives with estrogen:** a line was missing: with a high VTE risk consider stopping 28 days before, with another contraception (UpToDate; Miller's Anesthesia, 10th ed.). After sugammadex the additional contraception is now named non-hormonal.
- **Contraceptives without estrogen** (Lactinette, Mirena and others) are a group of their own: only the line about sugammadex (US MEC 2024, CDC).
- **Caprini:** hormones now count, +1 in women: contraceptives and menopausal hormones with estrogen, tamoxifen, raloxifene, anastrozole, letrozole (completion rules of the authors, Cronin et al. 2019). The program finds them in №34 and names them on the card; the clinician can change the answer. Progestogen alone, exemestane and testosterone do not count.
- **All medicines checked** against the register's active substances (8952 names) and against 374 common and foreign names. Corrected:
  - Two medicines in one row: a name the program does not know is no longer lost beside a known one ("კონკორი და უცნობი"), and eye drops or a cream in the same row no longer hide the tablets ("ქსარელტო და თვალის წვეთები").
  - Vessel Due, Angioflux, Disgren, Ticlid are antithrombotics; Dekort is a steroid; Maxair is an inhaler; Telmista Trio, Enalapril H, Diovan HCT, Concor AM and the like show the second substance.
  - "ინსულინრეზისტენტობა" is not insulin, "დეკო 2000" is vitamin D3, "ნიაცინამიდი", "დიანეალი", "ზემო წნევა" are not taken for other medicines.
  - About 45 names added, mostly from abroad (Coumadin, Lovenox, Brilique, Coraspin, Farxiga, Basaglar, Florinef and others).
- Mounjaro has one spelling everywhere: "მოუნჯარო".
- The official form, its print, the points of the other scores and earlier signatures are unchanged.
- **QA:** simulation suite **184/184**; every name of the list compared with the previous version; the browser smoke test changes №34 and checks that A10 follows.

## `v0.67` (2026-12-25) — Questions in the Order of the Paper Form

- The official questions were grouped by topic, so №35 followed №30, №31–34 came on the next step, and №43 followed №38. Now the numbers 1–43 go one after another: №15–30 on step 4, №31–38 on step 5, №39–43 on step 6.
- Step 5 is now called "ალერგიები, მედიკამენტები და გადატანილი დაავადებები" (Russian and English likewise).
- Lists for the clinician follow the same order. Questions, scores, the printed official form and earlier signatures are unchanged.
- **QA:** simulation suite **180/180**.

## `v0.66` (2026-12-25) — The Typed Medicine Stays in View on Low Screens

- **№34:** on a phone held sideways, or on a small phone with large text, the page moved too far when the offers opened, and the field being typed in went above the screen. It now stays at the top edge, with the offers under it.
- Found by the browser test in Firefox on GitHub; the test had missed it in the other two browsers. It now also checks a phone held sideways.
- **QA:** simulation suite **179/179**.

## `v0.65` (2026-12-25) — Medicines Registered in Georgia, Suggestions While Typing

- **№34 for the patient:** a row for each medicine: name, dose, remove. From the second letter up to 6 names are offered, each with its active substance. Close letters (თ/ტ, ქ/კ), Georgian typed in Latin letters, Russian, and one wrong letter are understood. In Russian and English the names are in Latin letters. A name that is not in the list stays as it was written. A list written with commas is divided into rows by itself.
- **The list:** 3345 names of medicines: those registered in Georgia (national register, pharmacy.moh.gov.ge, December 2026) and about 80 known names that the register no longer holds or never had (Ozempic, Mounjaro, Lozap). Built by `scripts/make_meds.py`. Medicines used only in hospital are left out. The list is inside the one file (+220 KB) and works offline.
- **For the clinician:** local names now fall into their groups ("კარდიოასპირინი", "ასმადა", "კლოპიდ-ასი", "კორბისი"). Registered medicines without advice in the standard are in a new line, "სხვა წამლები", with the active substance; "ჯგუფი ვერ ამოიცნო" is left for names that are really unknown. The comparison of №34 with A9 and A10 knows the registered names too.
- "მედროლგინი" (ketorolac) was taken for a steroid because of its name; now the whole registered name decides.
- "2,5 მგ" is no longer divided at the comma.
- The record itself did not change: the text of №34 is the same as before, so the official form, its print, the EMR text and earlier signatures are unchanged.
- **QA:** simulation suite **179/179**; the browser smoke test types, chooses and removes medicines and checks that the offers are not hidden at any text size, that a press below them is not lost, and that the rows never pass to another patient's record.

## `v0.64` (2026-12-25) — Stent or Defibrillator Counts as Ischemic Heart Disease

- **RCRI:** a coronary stent or a defibrillator ticked in A2 now counts as ischemic heart disease, and "დიახ" is already chosen on the card. The clinician can change it to "არა". A pacemaker or a valve alone does not count.
- A stroke or insulin reported by the patient was already counted; now "დიახ" is shown as chosen there too.
- **A6:** the button "სახლის ჟანგბადი" was easy to misread; it is now "სახლში ვიყენებ ჟანგბადს" (Russian likewise).
- **QA:** simulation suite **176/176**.

## `v0.63` (2026-12-25) — DrX Sign Without a Background, the Author's Line in One Place

- The DrX sign stands directly on the navy header, without the black square; its red is a little lighter there so that it is seen. The same in the clinician's bars and in the saved picture. On the printed patient sheet the sign is navy and red on white.
- The author's line is smaller, without the rule above it, and always ends just above the bottom buttons. Before, when the buttons took two rows, they covered it.
- On phones the bottom buttons have slightly smaller side margins, so they fit in one row more often.
- Questions, texts, scores and the official form are unchanged.

## `v0.62` (2026-12-25) — Medicines Before Surgery and the Tests a Patient Needs

- **Clinician panel, medicines:** under №34 each medicine now stands in its group with what the standard advises: stop earlier, skip on the morning of surgery, continue, or the clinician decides. Georgian, Russian and Latin names, combined pills under each of their groups, unknown names in one line. Groups ticked in A9 and A10 are added. No doses. Every time has one format, "შეწყდეს 24 სთ-ით ადრე" (hours up to 96, days from 5 on); an exception stands on its own line. GLP-1: consider holding the weekly forms 7 days before, 24 h of liquids only, gastric ultrasound.
- **Clinician panel, tests:** a short list for this patient, each test with its reason from the answers. When there is no reason, it says so.
- Both lists are also in the EMR text and in the annex print. The patient does not see them.
- **A11** now asks about complications of anesthesia in blood relatives too. **A4** has a new chip for a stroke or TIA in the last 3 months: it counts as any stroke in the scores and gives the clinician one line. **A13** is a new question: anemia or an earlier blood transfusion.
- **№34** has a hint to list over-the-counter medicines, vitamins, hormones and herbal products. The preparation rules have one new item: stop herbal products and supplements 1 week before.
- All new patient texts are in Georgian, Russian and English. The official form and its print, the scores and earlier signatures are unchanged.
- **Sources:** UpToDate "Perioperative medication management" and "Preoperative evaluation" (2025–2026), Miller's Anesthesia, 10th ed., ch. 28.
- **QA:** simulation suite **175/175**; every name in the dictionary is checked against all other groups.

## `v0.61` (2026-12-25) — Added Calculators Open in View

- **Clinician panel:** pressing "+ DASI" or "+ ARISCAT" in the list at the bottom opened the card higher on the page while the screen stayed at CFS. The page now goes to the opened calculator; the same for all the others.
- An answer inside a calculator could move the page by a line or more (up to half a screen on a phone); the tapped button now stays in its place.
- Scores, rules, texts and prints are unchanged.
- **QA:** simulation suite **171/171**; the browser smoke test opens every calculator in the list on a phone and on a computer, and no longer depends on how quickly a slow machine resizes the page.

## `v0.60` (2026-12-25) — The Look of the Clinic's Brochure

- **Patient pages:** navy header with the DrX sign, the current step in yellow. Questions are rows on one white sheet with no box around each: the number on the left, a thin line between questions, a dotted line between sections. Short headings in Mtavruli capitals.
- **Header buttons:** language, text size, doctor, new patient and steps now have one height, one frame and one text size.
- **Answers:** "დიახ" dark navy, "არა" lighter blue, "არ ვიცი" pale blue with a thick navy frame, so they can be told apart at a glance. The buttons are the same size as before, the words on them are 13 px instead of 12.
- **Step 1:** the name field is on the first screen of a phone; the visit date and time moved to the end of the same page.
- **Step 7** has the signature in a navy frame, **step 8**, the rules page, the saved picture, the final screen and the patient's sheet follow the brochure.
- **Clinician panel:** navy instead of black, quieter frames. Risk colours are unchanged.
- **Accessibility:** answers tell a screen reader what is chosen and for which question; the chosen answer stays visible in the high contrast mode of Windows.
- At the normal text size no button is larger; at the largest size "შეინახეთ სურათად" is wider on a tablet. The questions, scores, signatures and the official form and annex prints are unchanged.
- **QA:** simulation suite **171/171**; the browser smoke test now also checks the header, button sizes, colours, headings and side scrolling in three languages and five text sizes.

## `v0.59` (2026-12-25) — Fixes for the Russian and English Versions

- **Header on phones:** with large text the new language buttons pushed "ახალი პაციენტი" off the screen in all three languages. They now hide when there is no room; the full language names on the first page and on the rules page stay. They no longer show in the clinician panel.
- **QR code:** a Russian or English patient now gets a code that opens the rules in the same language (`#prep-ru`, `#prep-en`).
- **Before signing:** the list of open questions is in the patient's language. The clinician's lists stay Georgian.
- **Picture:** in Russian and English the whole fasting example was bold; now only the marked words are.
- **Wording:** English "drink enough water" (was "plenty of"); Russian SNAQ 1–2 no longer start with "Не", the question about refusing blood is rephrased, "минимум за 8 часов" and "компрессионные чулки"; question marks added to the main questions and SNAQ in both languages.
- A language chosen by hand stays after a reload of a `?lang=` or `#prep-xx` link. Button hints are translated. The Russian name "Баета" is recognised in №34.
- The Georgian questions, scores, signatures and all prints are unchanged.
- **QA:** simulation suite **170/170**; the browser smoke test now fills the Russian and English versions too.

## `v0.58` (2026-12-24) — English Language (EN)

- **Patient Mode & Preparation Rules in English (`EN`):** added `en` to `SUPPORTED_LANGS` / `LANG_META` and full `TRANSLATIONS.en` mirroring every key in `TRANSLATIONS.ru` (all 9 steps, 43 official items + 17 sub-questions, 4 `SNAQ`, 12 `DASI` with family gathering for item 10, 12 modern annex items + all chips/placeholders, 6 last-dose labels, Step 8 / `#prep-en` fasting & preparation sections, Canvas picture `surgery-preparation.jpg`, and `buildPatientSheet()`).
- **Deep links & passport ID:** `?lang=en` and `#prep-en` open directly in English; `#p_personalId` accepts up to 20 alphanumeric characters (`inputmode="text"`). `state.lang` remains excluded from `computePayloadHash()`.
- **Legal & clinician preservation:** Clinician Dashboard, Calendar Queue, EMR report, Official Form №IV-300-7/ა (`official`), and Anesthesiology Annex (`full`) stay 100% Georgian, displaying subtle badges (`ენა: EN`, `შევსების ენა: ინგლისური`).
- **QA:** simulation suite **169/169** (Cases 168–169).

## `v0.57` (2026-12-24) — i18n Architecture & Russian Language (RU)

- **Patient Mode & Preparation Rules in Russian (`RU`):** added `SUPPORTED_LANGS`, `LANG_META`, `TRANSLATIONS.ru`, and i18n helpers covering all 9 steps, 43 official items + 17 sub-questions, 4 `SNAQ` items, 12 `DASI` items, 12 modern annex items + all chips/placeholders, 6 last-dose labels, Step 8 / `#prep-ru` fasting & preparation sections, Canvas picture (`podgotovka-k-operacii.jpg`), and `buildPatientSheet()`.
- **Language switchers & URLs:** compact header switcher (`ქარ / РУ`), full-name pill bar on Step 0 and `#prep`, plus `?lang=ru` and `#prep-ru` deep links. `state.lang` is excluded from `computePayloadHash()` so switching language never invalidates a signature.
- **Foreign ID / passport support:** when `lang !== 'ka'`, `#p_personalId` accepts up to 20 alphanumeric characters (`inputmode="text"`).
- **Embedded Cyrillic font:** regenerated `Preop Sans` (FiraGO 1.001) across weights 400–700 with Cyrillic (`U+0400-04FF`).
- **Cyrillic `№34` drug detection:** added Russian stems across `anticoag`, `glp1`, `sglt2`, `insulin`, `steroids`, and `NOT_HIGH_RISK_STEMS` (`аспартат`, `аспартам`).
- **Legal & clinician preservation:** Clinician Dashboard, Calendar Queue, EMR text report, Official Form №IV-300-7/ა (`official`), and Anesthesiology Annex (`full`) remain 100% Georgian, displaying subtle badges (`ენა: РУ`, `შევსების ენა: რუსული`).
- **QA:** simulation suite **167/167** (Cases 165–167).

## `v0.56` (2026-12-24) — Fill In Again, Rules to Take Home

- **Taking an answer back:** a second tap on the chosen answer clears it. A quick double tap still counts as one. Text written below the answer returns if the same answer is chosen again.
- **"თავიდან შევსება":** a button at the end of every step clears the answers and the signature. The first page and the clinician's entries stay, and the calendar keeps one record for the visit. "ახალი პაციენტი" still clears everything.
- **QR code:** on a tablet or a computer the final screen has a code that opens the preparation rules on the patient's own phone (`https://preop.drx.ge/#prep`). The code holds only this address.
- **Picture:** "შეინახეთ სურათად" on step 8, on the final screen and on the rules page saves the rules as one picture with the food photos. On iPhone it opens the menu where "Save Image" is. It is made on the device and works offline.
- The questions, scores, signatures and all three prints are unchanged.
- **QA:** simulation suite **164/164**; the browser smoke test checks the new buttons, the QR code, the saved picture and the rules page on a phone and a tablet.

## `v0.55` (2026-12-24) — Larger Fasting Pictures

- **Step 8:** the four food pictures are larger and follow the screen: 108 to 142 px on a phone (before: 64 px), 192 px on a tablet, about 158 px on a desktop, where all four now stand in one row.
- With large text or on a very narrow phone the picture stands above the text. Before, it shrank to 48 px there.
- The empty white margins of the pictures are cut off, so the food itself fills the frame. The file grew from 623 to 704 KB because the pictures are sharper.
- Titles no longer leave a single word alone on a line.
- The text, questions, scores, signatures and all prints are unchanged.
- **QA:** simulation suite **162/162**; the browser smoke test measures the pictures on four screen sizes.

## `v0.54` (2026-12-24) — How to Prepare for Surgery, Patient Sheet

- **Step 8** is now "როგორ მოვემზადოთ ოპერაციისთვის". Below the four fasting cards it lists what to do before surgery, on the day of surgery and what to bring. It is the clinic's old leaflet, updated with the owner.
- **Fasting:** the 8–6–2 times are counted from the arrival at the clinic, with an example for 08:00. The old rule "no food from 21:00" is gone.
- **New in the text:** smoking, fever or cough before surgery, no shaving of the surgical area, nail polish, make-up, contact lenses, an adult companion, a CPAP device.
- **Changed:** shower in the evening and in the morning with any soap (before: twice a day for two days, antibacterial soap); a short line about food instead of a long list; compression stockings only if prescribed.
- **Patient sheet:** a third print button in the clinician panel. One A4 page with the same text and empty lines for prescriptions, arrival date and time, doctor and phone. It holds no medical answers.
- "Finish" without the tick brings the tick at the bottom of the page into view.
- The questions, scores, signatures and the two other prints are unchanged.
- **QA:** simulation suite **162/162**; the browser smoke test checks step 8 and that the sheet is one page.

## `v0.53` (2026-12-24) — Desktop Layout, Mouse Wheel Fixes

- **Mouse wheel:** with the pointer over the age or height field the wheel did not move the page and changed the number instead (48 became 52). These fields are now plain text fields that accept digits and a decimal point.
- **"Next" and "Remaining":** the page now moves at once. The slow scroll lasted about half a second, and the browser ignored the wheel during that time.
- **Clinician panel:** the list of positive answers is shown in full, without its own scroll.
- **Desktop, patient:** the steps with their names stay on the left, the header is lower, more questions fit on the screen.
- **Desktop, clinician:** the calendar stands beside the patient list; the patient summary stays visible beside the calculators.
- **Keyboard:** after an answer the Tab key goes on to the next question, not back to the first one.
- Phones and tablets keep their layout. The questions, scores, print and signatures are unchanged.
- **QA:** simulation suite **161/161**; real wheel and keyboard checks in the browser smoke test.

## `v0.52` (2026-12-24) — One Font on Every Device

- The app now has its own font, [FiraGO](https://github.com/bBoxType/FiraGO) (free, SIL OFL 1.1). Before, every phone and computer showed its own Georgian font.
- The font is inside the file and works offline. Only the needed characters are kept: four weights, 98 KB instead of 1 MB; the whole file is now about 608 KB.
- The screens are a little shorter. The printed official form keeps 2 pages.
- The questions, scores and signatures are unchanged.
- **QA:** simulation suite **160/160**; every step, the clinician panel and both prints compared with `v0.51`.

## `v0.51` (2026-12-24) — Gynecology Part Only for Women

- The gynecology part opens only after "მდედრობითი" is chosen. Before, it was also shown while the sex was not chosen. For men it stays hidden, and the title of step 6 no longer mentions gynecology.
- The questions, the official form, its print and all scores are unchanged.
- **QA:** simulation suite **159/159**; the browser test switches the sex with real clicks.

## `v0.50` (2026-12-24) — Second Review: Clinician Corrections, STOP-Bang, ASA & Calendar

The questions, the official form, its print, all signatures and the points of all calculators are unchanged.

- **Pregnancy and lactation** are reported to the clinician also while the sex is not chosen.
- **Clinician's yes / no** is now available for COPD, DVT/PE, pregnancy, varicose veins, snoring, tiredness, apnea and PONV also when the patient answered "yes", so a wrong answer can be corrected.
- **STOP-Bang:** a score of 3–4 is high risk with at least two STOP items plus male sex, BMI > 35 or neck > 40 cm ([Chung 2014](https://doi.org/10.5664/jcsm.4022), [Chung 2016](https://doi.org/10.1378/chest.15-0903)). A patient who uses CPAP is shown as "OSA უკვე დადგენილია (CPAP)" instead of "low risk".
- **ASA-PS suggestion:** at least II with alcohol (№40), narcotics (№41), №10, №12a, №17, steroids, GLP-1, SGLT-2, CFS 5 or DASI ≤ 34.
- **Calendar:** RCRI ≥ 2, ARISCAT ≥ 45, Caprini ≥ 5, CFS ≥ 5, Mini-Cog ≤ 2 and DASI ≤ 34 are named in the row and make it at least yellow.
- **Smaller fixes:** limited neck or mouth opening alone no longer opens ARISCAT; AdjBW is not given when the weight is below IBW; the step counter starts with "1 / 8".
- **QA:** simulation suite **158/158**; ASA, STOP-Bang risk and the calendar compared with separately written rules, and everything else with `v0.49`, on 16,000 random patients; the browser test corrects a patient's answers in the clinician panel.

## `v0.49` (2026-12-24) — Audit Fixes: ASA, Clinician Panel & Calendar

The official form, its print, all signatures and the scores of the other calculators are unchanged.

- **ASA-PS suggestion:** №5 (infarction, heart failure) now gives at least III; №1, №2, №36 and epilepsy at least II. The clinician's yes / no replaces the patient's answer. №35 and №37 are named on the card. ASA I is given only when all health questions are answered; otherwise the open ones are listed.
- **`A6`:** "ინჰალატორი" is a separate choice and no longer counts as COPD in Caprini and ASA.
- **Clinician panel, text report, annex print:** unanswered questions are named in one line, and "წითელი დროშა არ არის" is not shown while there are any. The text report now contains the positive answers; №35 is shown in the panel and the report.
- **№34 against `A9`:** compared by drug group, so warfarin in №34 is reported when only aspirin is ticked. Acetylsalicylic acid, Zyllt and Curantyl are recognised; potassium aspartate is no longer taken for insulin.
- **Calculator cards** stay open while they hold the clinician's data, even if the answer that opened them changes; ✕ closes them.
- **Calendar:** a second visit, or another name with the same personal ID, gets its own record; "დემო სიის განახლება" keeps real patients; changed answers lose the "გადახედილი" mark; the labels name the real reason, and an unsigned or incomplete form is visible on high-risk rows too.
- **Date:** a blank form left open overnight gets the date on which it is filled in, and the calendar moves on to the new day.
- **Smaller fixes:** Caprini 3–4 suggests one method of prophylaxis (combined from 5); AdjBW is given at BMI exactly 30; a lactation answer that is no longer asked for is not shown; "სუპერ-სიმსუქნე" at BMI ≥ 40 is now "მძიმე სიმსუქნე"; interim STOP-Bang and Apfel counts include the clinician's data.
- **QA:** simulation suite **153/153**; ASA compared with a separately written rule and everything else with `v0.48` on 8,000 random patients; the browser test covers closing and reopening a calculator, the demo refresh and a tablet left on overnight.

## `v0.48` (2026-12-23) — Clearer A1 Wording & DASI for Complaints on Exertion

The official form and all scores are unchanged.

- **`A1`:** the question now reads "შეგიძლიათ კიბით ორი სართულის ავლა შეუსვენებლად?". "2 ფრთა კიბე" was not natural Georgian and could be taken for one floor. The meaning and the answers are the same.
- **DASI is also offered** to a patient with chest pain on exertion (№1) or dyspnea on stairs (№2), whatever the answer to `A1`. Before, "yes" to `A1` hid it. The earlier rule (cardiac risk marker and `A1` = no / could not try) stays.
- **DASI introduction** no longer mentions only the stairs answer.
- **QA:** simulation suite **144/144**.

## `v0.47` (2026-12-23) — DASI for Selected Patients & Separate Last Screens

The official form, A1–A12 and all other scores are unchanged.

- **Last step split into separate screens:** extra questions (`6+`, selected patients only) → 7 signature → 8 fasting rules with the tick and "დასრულება". The footer button "დადასტურება" confirms the signature, saves the patient to the calendar and opens the fasting rules; the separate confirm button is gone.
- **Fasting tick** is made after signing, so it is no longer covered by the signature; it is still printed in the official form. The fasting text is slightly shorter and fits one ordinary phone screen.
- **Header:** step buttons show numbers on all screens and the step name is written above them. On narrow phones the app title is hidden, because it ran into the text size buttons.

- **Who sees it:** patients with a cardiac risk marker (age ≥ 65, №1–5, №19, №26, №39, `A2`, stroke/TIA, insulin) who answered "no" or "could not try" to `A1` (two floors). The clinician can open it for anyone.
- **Patient:** the 12 questions (the clinic's own Georgian version) on an own screen before the signature, marked as desirable. "შემდეგი" goes on without answers, skipping does not block the signature, the answers are covered by it, and no score is shown.
- **Clinician:** a DASI card with the score (0–58.2, cut-off ≤ 34) and the 12 answers. An answer can be added or corrected; the patient's own answer stays visible and the signature stays valid. The result is in the risk grid, the text report and the full print.
- **Records signed in `v0.45`–`v0.46`** keep a valid signature.
- **QA:** simulation suite **143/143**, including all 4096 DASI answer sets; the browser test skips, fills in and corrects DASI with real clicks and checks the 12 questions at all five text sizes.

## `v0.46` (2026-12-22) — CFS Picture Chart & Mini-Cog

Clinician panel only. The questionnaire, the official form and all other scores are unchanged.

- **CFS:** nine tiles with a picture and a short Georgian description replace the drop-down list; a second tap clears the choice. Three columns on a computer, one on a phone; at large text sizes the picture moves above the text. Pictures are original drawings (`scripts/cfs_figures.mjs`) and the texts are our own wording, not the official chart.
- **Mini-Cog:** three words, clock drawing on paper (11:10) and recall, given by the anesthesiologist; the program adds the score (0–5). Recommended at age ≥ 70, or under 70 with CFS ≥ 5 or stroke/TIA; can also be opened by hand. The result is in the risk grid, the text report and the full print.
- **QA:** simulation suite **136/136**; the browser test covers both cards at all five text sizes and looks for words split between lines.

## `v0.45` (2026-12-22) — Shorter Questionnaire & First Page

The official form №IV-300-7/ა is unchanged: 43 items, 17 sub-questions, SNAQ, gynecology and all fields in both prints.

- **Removed annex questions:** `A8` (metal implant, spine fixation, difficult IV) and `A13` (help with moving / falls, lenses / hearing aid / piercing, no escort), with their reminders. CFS still opens at age ≥ 65, SNAQ ≥ 3 or by hand; under 65 the "help with moving" answer no longer opens it.
- **Shorter diabetes / weight-loss / steroid question:** opioids / psychotropics and herbal supplements are no longer listed there; №34 asks for all medicines.
- **New numbers, A1–A12:** `A9→A8`, `A10→A9`, `A11→A10`, `A12→A11`, `A14→A12`. Item ids in the data are the same.
- **First page:** card number, ward number and department moved to the clinician panel. They can be filled in after signing, so they are no longer part of the signature code; test records signed in `v0.44` or earlier ask for a new signature when imported or edited.
- **Visit time** is hidden when the link gives both date and time. **BMI** is shown to the clinician only.
- **QA:** simulation suite **132/132**; the browser test covers the link, the first page and the staff fields.

## `v0.44` (2026-12-22) — Text Size Buttons & Visual Refresh

Questions, answers, scores, risk rules and both printed documents are unchanged.

- **Text size:** "ა−" / "ა+" in the header, five sizes (100, 115, 130, 150, 175%). The layout switches to one column when the text gets large, and the question being read stays in place. The patient and the clinician keep separate sizes; "ახალი პაციენტი" returns to 100%. Printing always uses the normal size.
- **Patient screens:** questions are 16px (were 14px), hints 13px (were 10–11px), pale grey text is darker, all-caps headings are gone. Yes/No buttons keep their v0.43 size and place beside the question; where there is a third answer ("არ ვიცი" / "ვერ ვცდი"), the buttons are below the text. Each step shows its full title.
- **Header and footer:** seven equal step buttons (black = current, grey = finished) instead of a cut-off row; the missing-items button reads "დარჩა N".
- **Clinician screens:** opening, reviewing and printing come first in the toolbar; copy, JSON and demo are in a quieter second row. High-risk calendar rows show their red edge (it was grey).
- **QA:** `tests/browser_smoke.mjs` checks all five text sizes, the signature after a size change and the reset. Simulation suite: **130/130**.

## `v0.43` (2026-12-22) — Real-Browser Stability Fixes

Tested with real clicks in Chrome, Edge and WebKit (phone, tablet, desktop). Questions, scores, risk rules and texts are unchanged.

- **Signature:** the line stays under the finger after the screen is turned; a palm or second finger no longer pulls the line sideways.
- **Storage:** signatures are stored as a small black PNG. 200 signed patients now fit in one tab (before: 50–100). If the calendar cannot be saved, the existing storage message is shown instead of failing silently.
- **Print:** a very long word no longer pushes the answer column off the page; table rows, SNAQ and the signature block stay on one page; the form is cleared on the next touch after printing instead of immediately (phones and tablets could print a blank page).
- **Phone footer:** "შემდეგი" was cut off at the screen edge on phones up to 390 px wide; all three buttons now fit from 320 px.
- **Input:** weight `72,5` is read as `72.5` (it became `725` in Chrome and Edge). A double tap on "შემდეგი" / "უკან" moves one step only.
- **Layout:** a very long word no longer makes the page wider than the screen; the active step button scrolls into view.
- **QA (F10):** added `tests/browser_smoke.mjs` (`npm run test:browser`) and a CI job that runs it in Chromium, Firefox and WebKit. Simulation suite: **130/130**.

## `v0.42` (2026-12-22) — Calendar Queue Fixes (F11–F13)

- **F11:** two patients with the same name on the same day stay separate when their personal IDs differ. Name + date is used only when at least one ID is missing.
- **F12:** loading the demo or a JSON file no longer replaces the open patient's record; the loaded patient gets its own calendar record.
- **F13:** a damaged JSON section falls back to its default instead of crashing. Stored calendar records are cleaned on load, so an already blocked tab recovers.
- **Signature:** a missing visit date is kept on the calendar record (today, 09:00) instead of being written into the signed patient data, which had broken the signature on reload or re-import.
- **QA:** Added Cases `128–130` (**130/130** passing).

## `v0.41` (2026-12-22) — Answer → Calculator Fixes

- **Last dose:** a dose no longer carries over when one A10/A11 drug is unticked and another is ticked.
- **RCRI insulin (A11):** "yes" without a drug class is now listed as missing, with the clinician toggle shown. An insulin picked from the №34 list (e.g. Lantus) counts in RCRI and ASA.
- **Apfel (A12):** "yes" without a detail is now listed as missing, with the clinician toggle shown.
- **№34 → A10/A11:** a drug removed from №34 (or №34 set to "no") is also removed from A10/A11.
- **BMI:** thresholds use the unrounded value; only the display is rounded.
- **Calendar:** closed STOP-Bang / OBESE cards no longer affect the risk level or chips. The STOP-Bang tile shows "—" for a closed, clinician-completed card.
- **QA:** Added Cases `122–127` (**127/127** passing).

## `v0.40` (2026-12-20) — Visit Scheduling, Triage Stratification & Clinician Calendar Queue (Stage 1 of 2)

- **Patient Visit Date/Time & URL Pre-fill:**
  - Added optional `patient.visitDate` (`type="date"`) and `patient.visitTime` (15-min slots `09:00–18:00`) inside a dedicated DrX card on Step 0, bound into `computePayloadHash()` and `hasSessionData()`.
  - Added `parseVisitParam()` & `applyUrlParams()` supporting `?visit=YYYY-MM-DDTHH:MM`, `?visit=YYYY-MM-DD`, or `?visitDate=`/`?visitTime=`.
  - Displayed scheduled visit time on Completion Screen, EMR plain-text report, and Anesthesiology Annex (`mode === 'full'`) while keeping Official Form №IV-300-7/ა untouched.
- **Deterministic Triage Engine (`computeTriageSummary`):**
  - **High risk:** soft rose/reddish tint (`bg-[#FDF2F4] border-l-4 border-[#C8102E]`) for real Group 1 flags, `ASA ≥ III`, `STOP-Bang ≥ 5`, or `SNAQ ≥ 3`.
  - **Moderate risk:** subtle amber/orange tint (`bg-amber-50 border-l-4 border-amber-400`) for Group 2 verify items, missing signature, incomplete form, `ASA II`, `STOP-Bang 3–4`, `OBESE ≥ 2`, `BMI ≥ 30`, `age ≥ 65`, or `SNAQ = 2`.
  - **Low risk:** clean white row (`border-emerald-500`) when no risks/conflicts exist.
  - Added concise Georgian **`საყურადღებო`** chips summarizing why each patient needs attention.
- **Two-Level Clinician Panel (Calendar Queue ↔ Patient Detail):**
  - Added 7-column Georgian month calendar with risk-colored day dots, `დღეს`/`ხვალ`/`ყველა დღე` quick selectors, date picker, risk filter pills, and name/card search.
  - Preloaded 9 realistic fictional demo patients across Today (5), Tomorrow (3), and +2 Days (1) in `sessionStorage` (`todua_preop_queue_v1`), with live upsert when patients complete the questionnaire and `← დღის სია / კალენდარი` + `მონიშნე გადახედილად` controls inside Patient Detail.
  - Kept the top-bar **"ექიმი"** button for pilot testing.
- **QA:** Added Cases `119–121` and updated version checks (**121/121** passing).

## `v0.39` (2026-12-20) — DrX Brand Identity, Logo, Palette & Footer Attribution

- **DrX Visual Identity (Offline & Calm Patient Mode):**
  - Replaced legacy blue tokens (`#0f4c81`, `#e8f1fa`) with the DrX palette: charcoal black `#111111`, precision crimson `#C8102E`, paper `#F6F6F6`, hairline `#E0E0E0`, and muted ink `#5F5F5F`.
  - Embedded exact DrX rounded-tile SVG icon in `#modeBadge` (preserved across `render()` mode switches), inverted DrX lockup SVG in the dark `#111111` Clinician Action Toolbar, and an offline `data:image/svg+xml` favicon.
  - Preserved calm non-alarming Patient Mode buttons (`#111111` active Yes, `#52525b` No, `#737373` unknown — never red) and clinical semantic colors (`emerald`/`amber`/`orange`/`red`) on risk cards and 8–6–2 fasting illustrations.
  - Added `#C8102E` precision progress bar, `#FDF2F4`/`#C8102E` `#btnFeedback` & `#reviewBanner`, `#C8102E` `#btnPrintFull` CTA, and `#F6F6F6`/`#E0E0E0` `#clinVentStrip` with `#C8102E` `VT` highlight.
- **Footer & Annex Attribution:**
  - Added `#brandAttribution` with DrX lockup SVG and `"Created By Dr.Vasil Khachiashvili · v0.39"` (hidden on print via `no-print`).
  - Added a subtle monochrome attribution line at the bottom of the Anesthesiology Annex (`mode === 'full'`) ONLY — legal Official Form №IV-300-7/ა print remains completely clean.
- **QA:** Added Case `118` and updated Cases `78`/`103`/`104`/`116` (**118/118** passing).

## `v0.38` (2026-12-20) — Automatic Patient-Derivable Clinical Scoring (`ავტო`)

- **Minimal Clinician Clicks (Auto-Compute with 1-Click Override):**
  - **`ASA-PS` (`calcASA()`):** Automatically assigns `ASA I / II / III` (`status: 'auto'`, badged **`ავტო`**) whenever the form is `≥ 40%` complete, with expanded ASA III/II patient-factor detection and pre-highlighted 1-click clinician override to **`დადასტურებული`**. Empty/incomplete `<40%` forms stay strictly `incomplete` (`score: null`).
  - **`Apfel PONV` (`calcApfel()`):** Automatically computes the 3/4 patient-factor baseline score (`status: 'auto'`) plus projected opioid score (`ოპიოიდით: X/4 ~Y%`) when patient inputs are known.
  - **`STOP-Bang` (`calcStopBang()`):** Automatically computes the 7-item score (`X / 7 (ავტო — კისრის გარეშე)`) as soon as all 7 patient items are known; updates to `/ 8` once clinician enters neck circumference.
  - **`OBESE (BMV)` (`calcOBESE()`):** Automatically flags High Risk (`X+ / 5 (ავტო)`) when known patient factors already guarantee `≥ 2`; keeps `< 2` with unchecked beard/edentulism `incomplete`.
  - Surgical/lab/bedside scales (`RCRI`, `ARISCAT`, `Caprini / VTE`, `CFS`) remain strictly `incomplete` until required clinical fields are provided.
- **Dashboard, EMR & Print:** Color-coded `status === 'auto'` cards, risk grid tiles, Core Metrics `STOP-Bang` tile, `#clinVentStrip` `ASA (ავტო)` badge, EMR plain-text summary, and Annex table (`ავტომატური`).
- **QA:** Added Case `117` and updated Cases `24`/`102` (**117/117** passing).

## `v0.37` (2026-12-20) — GitHub Pages (`preop.drx.ge`) & Colleague Feedback Form

- **Colleague Feedback Integration:**
  - Created Georgian Google Form on Drive linked to Google Sheets for colleague review (no sign-in required, emails not collected).
  - Embedded `#btnFeedback` (**„შენიშვნა“**) button in the header and `message-square-plus` inline SVG icon, automatically pre-filling `v0.37` and the current patient step / clinician panel via `entry.2019511861`.
  - Added `#reviewBanner` (shown only on `http:`/`https:` hosted views, hidden on local `file://`) reminding reviewers to use only fictional/demo data (`PIN: 1234`).
- **GitHub Pages Deployment:**
  - Added `.github/workflows/pages.yml` to build, test, and deploy `app/todua_preop_questionnaire_standalone.html` as `index.html` to GitHub Pages on every push to `main`.
  - Added root `CNAME` configured for `preop.drx.ge`.
- **QA:** Added Case `116` verifying pre-filled feedback URL context, UI hooks, and zero CDN regressions (**116/116** passing).

## `v0.36` (2026-12-19) — Clinical & Integrity Hardening (Code Review F1–F7)

- **F1 — №34 Drug Dictionary Cross-Check & `med:` Chip Visibility:**
  - Added `HIGH_RISK_Q34_DRUGS` dictionary (Georgian & Latin generic/brand stems for anticoagulants/antiplatelets, GLP-1, SGLT-2, insulin, and steroids) and `detectHighRiskMedsInQ34()`.
  - Cross-checks №34 free text against `A10`/`A11` inside `buildClinicianSummary()` Group 1 (flagging contradictions, `unknown`, or unanswered items without auto-mutating patient answers or calculator scores; clinician review recommended to add extra local brands).
  - Removed `!hasKnownClass` suppression on reused `med:` chips inside `A11` so every reused medication chip stays visible in Group 1.
- **F2 — Clear Signature Drawing on Invalidation:**
  - Added `clearSignatureDrawing()` clearing `dataUrl`, `strokeLengthPx`, `strokePoints`, `signedAt`, and `signedPayloadHash` (keeping `invalidatedReason`) whenever patient data changes or a tampered import is detected.
  - Synced signature canvas stroke counters on `pointerdown` and required a valid PNG `dataUrl` in `confirmSignature()`.
  - Added a valid 1×1 PNG placeholder `dataUrl` to `loadDemoPatient()`.
- **F3 — `#printArea` Lifecycle Cleanup:**
  - Factored `resetSession()` and `clearPrintArea()` so `#printArea` is wiped on reset, demo load, JSON import, and `afterprint`, and rebuilt for `lastPrintMode` on `beforeprint`.
- **F4 — Caprini (`calcVTEScreen()`) Completeness & Overrides:**
  - Kept abbreviated Caprini `incomplete` (`score: null`) whenever patient items (`№25`, `A6 COPD`, `A3 DVT/PE`, `A7 active cancer`, or `pregnancy` for females) are unanswered or unresolved.
  - Added clinician override toggles (`confirmedVaricose`, `confirmedCopd`, `confirmedPregnant`) inside the VTE card and noted in the low-risk label that not all Caprini factors were assessed.
- **F5 — Group 2 Printed in Anesthesiology Annex:**
  - Added `summary.verify` block (`2. წინასაოპერაციოდ დასაზუსტებელი`) to `buildPrintArea('full')` only (never on Official Form №IV-300-7/ა).
- **F6 — Shared Demographic Validation & Strict v3 Signature Import:**
  - Added `validateDemographics()` (`age 1–120`, `weight 20–300 kg`, `height 100–230 cm`) shared across `getMissingItems()`, `computeCompletion()`, calculators, and pediatric warnings.
  - Aligned Step 0 HTML input `min`/`max` bounds and added live inline amber validation hints (`#err_age`, `#err_weight`, `#err_height`).
  - Required BOTH a matching non-empty `signedPayloadHash` AND valid PNG `dataUrl` on imported v3 signatures.
- **F7 — Safe JSON Import & Demo Overwrite Confirmation:**
  - Added `validateImportedPayload()` (rejecting empty `{}` / malformed JSON) and `hasSessionData()`.
  - Added `#overwriteModal` confirmation before JSON import or demo load overwrites an active session.
- **QA:** Added TDD regression Cases `107–115` (`F1–F7`), confirming 9/9 failed before fix and **115/115** pass after fix.

## `v0.35` (2026-12-19) — Hybrid Visual Polish & Clinical Scannability Upgrade

- **Clinician Dashboard Scannability:**
  - Added 4-tile Core Metrics Strip (`BMI`, `SNAQ`, `STOP-Bang`, `METs`) and branded `#e8f1fa` Dosing & Protective Ventilation strip (`IBW`, `VT 6–8 mL/kg`, `LBW`, `AdjBW` + ASA badge + `ibwNote`) at the top of the clinician panel, removing the duplicate box in Group 4.
  - Added `level` and non-prescriptive Georgian `rec` (only when `status === 'complete'`, zero drug-stopping commands) to all 8 calculators, plus `scoreColor(level)` / `scoreBadgeColor(level)` helpers.
  - Added compact 3-column Risk Summary Grid (`#clinRiskGrid`) and color-coded inline calculator cards.
  - Upgraded Group 1 and Group 2 alerts to individual icon-badged cards (`alert-octagon` / `alert-triangle`).
- **Patient Mode Polish (Calm & Accessible):**
  - Restored official Form №IV-300-7/ა `"პაციენტის საყურადღებოდ"` legal/confidentiality notice with `shield-alert` icon on Step 0, plus calm live BMI category pill (no red alarm badges).
  - Applied teal (`#0d9488`) visual accent to Modern Annex header, badges, cards, and reused №34 chips; styled `SNAQ` block with dashed border (score stays hidden from patient).
  - Color-coded the 4 ASA/ESAIC 8–6–2 fasting cards (`red`, `amber`, `sky`, `teal`) inside a branded `#e8f1fa` container with white confirmation bar.
  - Restored subtle desktop auto-save status indicator (`ავტომატური შენახვა ჩართულია`) in the footer when the missing-items button is hidden.
- **Lactation Annex Addition (`gyn.lactating`):**
  - Added optional `3. ხართ თუ არა ლაქტაციაზე (ძუძუთი კვება)?` question for females `≤ 52` (or unspecified age) — excluded from Official Form №IV-300-7/ა print and completion count, cleared on `sex → male`, surfaced in Group 2, EMR text report, and full Anesthesiology Annex (`G3`).
- **Print & Offline Assets:**
  - Upgraded Anesthesiology Annex (`buildPrintArea('full')`) to a 3-column clinical summary table (`შკალა / პარამეტრი | შედეგი / სტატუსი | ფაქტორები და კლინიკური მითითება`) including an `IBW / LBW / AdjBW / VT` row.
  - Added 4 inline SVG icons (`alert-octagon`, `clock`, `shield-alert`, `wind`) and offline CSS utility subset rules (preserving `.hidden` cascade order).
- **Housekeeping & QA:**
  - Added `.claude/` to `.gitignore` (`F9`).
  - Expanded `tests/run_60_patient_simulations.js` from 100 to **106/106** passing tests.

## `v0.34` (2026-12-19) — Clinical QA Fixes from 50 Anesthesiology Simulations

- **Anthropometrics & Age Safety:**
  - Enforced plausible weight (`20–300 kg`) and height (`100–230 cm`) validation in `calcAnthropometrics()` (prevents meter-typed `1.70` or `500/30` bogus BMI).
  - Added severe cachexia (`BMI < 16`) `ibwNote` + Group 1 alert, super-obesity (`BMI >= 40`) Group 1 alert, and pediatric/adolescent (`age < 18`) Group 2 warning.
- **`calcASA()` Severity Priority:** Sorted `≥ ASA III` hints (`BMI >= 40`, `dialysis`, `home_o2`, `copd`, `liver`, `<4 METs`, `ICD`, `stroke/TIA`) ahead of `≥ ASA II` hints so severe conditions are never masked.
- **Expanded Group 1 (Immediate) Red Flags:**
  - Added nocturnal angina/dyspnea (`q1_c`/`q2_c`, PND), syncope (`q7`), headache with vomiting (`q6_b`), `<4 METs` due to `chest_pain`/`dyspnea`, purulent sputum (`q12_b`), dysphagia (`q10`), and narcotics (`q41`).
  - Split `A2` (`m2_cied`) into specific alerts for `PM/ICD` (interrogation/magnet), `stent` (date/DAPT), and `valve` (bridging/endocarditis), appending patient free text.
  - Split `A7` (`dialysis` with K+/last dialysis vs `mastectomy`), appending patient free text; appended `texts.m11_prev_anesth` to `A12` alerts.
- **Expanded Group 2 (Verify) & Drug Timing:**
  - Added `cpap`, `q3` (arrhythmia), `q9_a` (loose teeth), `q18` (GERD), `q27` (thyroid), `q8_a` (glaucoma), `q40` (alcohol), `A8` (`spine_fixation`, `metal_implant`, `difficult_iv`), and `A13` (`no_escort`, `accessories`).
  - Fixed non-diabetic `SGLT-2` (`q26=no + sglt2`) to show a neutral indication check instead of a false contradiction.
  - Split `>3 days ago` in `LAST_DOSE_OPTIONS` into `4–7 days ago` (`4_7_days`) and `>7 days ago` (`gt_7_days`), preserving legacy `gt_3_days` rendering.
  - Deduplicated `m1_mets = 'unknown'` (`"ვერ ვცდი"`) in Group 2.
  - Kept `VTE / Caprini` card active when `clinician.thrombophiliaConfirmed === true` or `vteSurgeryBand !== null`.
- **QA:** Expanded `tests/run_60_patient_simulations.js` from 80 to **100/100** passing simulations.

## `v0.33` (2026-12-19) — 100% Offline Pilot Package

- **Version Standardization:** Updated app version label to `v0.33` (`APP_VERSION = 'v0.33'`), preserving `SCHEMA_VERSION = 3` for JSON compatibility.
- **100% Offline & Accessibility:** Removed external Tailwind CSS and Lucide CDN dependencies; embedded a self-contained CSS utility subset and 16 inline SVG icons; removed zoom-locking (`user-scalable=no` / `maximum-scale=1.0`).
- **Clinical Safety & Calculator Integrity:**
  - Kept `Immediate Verification` red flags visible even when completion is `<20%` (banner shown above list instead of replacing it).
  - Added clinician override toggles (`confirmedInsulin`, `confirmedPonvMotion`, `confirmedSnore`, `confirmedTired`, `confirmedApnea`, `confirmedDvtPe`) and fixed `confirmedCVA = false` / `respInfection30d = false` overriding patient chips.
  - Fixed `calcCFS()` handling for `SNAQ >= 3` and manual overrides; updated `VTE` age trigger to `>= 61`, required BMI, and handled `A3 unknown`; kept `STOP-Bang` incomplete when `yes` has zero chips.
  - Triggered Immediate Verification for unclassified reused `med:...` chips on `A11`, stripped raw `med:` prefixes in UI/print, and localized allergy labels to Georgian.
  - Added `home_o2` and `recent_uri` to Group 1 and `m3_vte`, `opioids_psych`, `herbal`, and `prolonged_wake` to Group 2.
  - Cleanly deleted dependent sub-answers, chips, doses, texts, and gynecology values on `Yes → No` or `female → male` switches.
  - Preserved mandatory `SNAQ` scoring across all ages with an explicit `65+` / missing-age applicability note.
- **UX & Reporting:**
  - Separated blood transfusion refusal into dedicated `A14` (`m13_blood_refuse`).
  - Added per-drug-group last-dose selectors on `A10`/`A11` and oral GLP-1 (`რიბელსუსი`) mention.
  - Added `A1` (`m1_mets`) limitation reason chips and `"ვერ ვცდი"` (`unknown`) option.
  - Added `"კოპირება EMR-ში"` (`buildPlainTextReport()`), live BMI/progress updates on Step 0, auto-confirming valid drawn signatures on completion, and `#incompleteModal`.
- **Print, Migration & Privacy:**
  - Added mandatory warning & confidentiality notice to printed official Form №IV-300-7/ა; fixed `q35` duplication/nowrap clipping; hid gynecology for male patients; validated PNG signature data URLs (XSS protection).
  - Canonicalized `computePayloadHash()` (including `patient.date` and `modernChipLastDose`); expanded `migrateV2toV3()` to preserve all legacy v2 keys without silent drops and verify v3 import signatures.
  - Depersonalized `docs/official_form_iv_300_7a_reference.pdf` (removed patient name, personal ID, visit timestamp, and internal metadata).
  - Removed internal LAN IP reference from `HANDOFF_INSTRUCTIONS.md`.
- **Build & QA:**
  - Upgraded `scripts/build_standalone.py` with automated zero-CDN, accessibility, icon, and CSS checks (LF output).
  - Expanded `tests/run_60_patient_simulations.js` from 60 to **80/80** passing simulations.
  - Added GitHub readiness files (`.gitignore`, `.gitattributes`, `README.md`, `CHANGELOG.md`, `package.json`, `requirements.txt`, GitHub Actions CI).

## `v3.2` (Baseline)

- Initial two-mode preoperative questionnaire (Form №IV-300-7/ა + smart trigger-driven inline calculators, 60/60 tests passing).
