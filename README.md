# თოდუას კლინიკა — წინასაოპერაციო კითხვარი (ფორმა №IV-300-7/ა) • `v0.34`

**Todua Clinic Preoperative Questionnaire (Form №IV-300-7/a)** — ორრეჟიმიანი (პაციენტი + ანესთეზიოლოგი), **100% ოფლაინ** ერთფაილიანი ვებ-აპლიკაციის საპილოტე პროტოტიპი (`schemaVersion: 3`, **100/100** ავტომატური ტესტი).

> **საპილოტე პროტოტიპის შენიშვნა:** `v0.34` მუშაობს ლოკალურად ბრაუზერში (`sessionStorage`, სტატიკური პროტოტიპის PIN: `1234`). კლინიკურ პროდაქშენში გაშვებამდე სავალდებულოა სერვერული ავტორიზაციის, დაშიფრული API-სა და აუდიტ-ლოგის ინტეგრაცია (იხ. [HANDOFF_INSTRUCTIONS.md](HANDOFF_INSTRUCTIONS.md)).

---

## ძირითადი შესაძლებლობები

- **ოფიციალური ფორმა №IV-300-7/ა-ს 100% შენარჩუნება:** 43 ძირითადი პუნქტი (`q1`–`q43`), 17 ქვეკითხვა, 4 `SNAQ` პუნქტი, 2 გინეკოლოგიური პუნქტი, ცალ-ცალკე ბარათისა და პალატის ნომრები, კონფიდენციალურობის გაფრთხილება და ხელმოწერა. ოფიციალურ კითხვებზე მხოლოდ მკაცრი `დიახ` / `არა` არჩევანია; პირობითი ქვეკითხვებისთვის `"არა"` არასოდეს გამოიგონება.
- **100% ოფლაინ `standalone` ფაილი:** გარე CDN-ების გარეშე — თვითკმარი utility CSS, 16 inline SVG იკონი და base64-ში ჩაშენებული 8–6–2 უზმოობის 4 ილუსტრაცია (~262 KB). Zoom განბლოკილია ხელმისაწვდომობისთვის.
- **თანამედროვე ანესთეზიოლოგიური დანართი (`A1`–`A14`):** `A1` დატვირთვის შეზღუდვის მიზეზები + „ვერ ვცდი“, №34 მედიკამენტების ჩიპების ხელახალი გამოყენება და პერ-ჯგუფური ბოლო დოზა (`GLP-1` პერორალური ფორმის ჩათვლით, `SGLT-2`, ინსულინი, სტეროიდები, ანტიკოაგულანტები), და ცალკე `A14` სისხლის გადასხმაზე უარი.
- **ჭკვიანი, ტრიგერებზე დაფუძნებული კალკულატორები:** ექიმის პანელში მუდმივად ჩანს `IBW/LBW/VT`, `ASA-PS` და `Apfel PONV`; `RCRI`, `ARISCAT`, `Caprini / VTE`, `STOP-Bang`, `OBESE` და `CFS` ავტომატურად იხსნება მხოლოდ ჩვენებით (ან 1 კლიკით ხელით). არასრული შკალები აბრუნებს `score: null`-ს; ექიმს შეუძლია `"არ ვიცი"` და ცრუ-დადებითი ჩიპების გადაფარვა.
- **4-ჯგუფიანი რეზიუმე, EMR კოპირება და ორმაგი ბეჭდვა:** `<20%` შევსებაზეც კი ჩანს `Immediate Verification` სიგნალები; ერთი კლიკით კოპირდება სუფთა ტექსტური EMR რეზიუმე; იბეჭდება ან მხოლოდ ოფიციალური ფორმა, ან ფორმა + ანესთეზიოლოგიური დანართი.
- **უსაფრთხოება და მთლიანობა:** `sessionStorage` იზოლაცია (`„ახალი პაციენტი“` სრული წაშლით), დემო რეჟიმის იზოლაცია (`DEMO` ბანერი/წყლის ნიშანი), კანონიზებულ ჰეშზე მიბმული შტრიხ-ვალიდირებული ხელმოწერა და სრული `v2 → v3` მიგრაცია.

---

## რომელი HTML ფაილი გამოვიყენო?

| ფაილი | დანიშნულება |
|---|---|
| `app/todua_preop_questionnaire_standalone.html` | **მზა, პორტაბელური 1-ფაილიანი აპი** — პლანშეტზე გასახსნელად, გასაზიარებლად ან ოფლაინ გამოყენებისთვის (`assets/` საქაღალდე არ სჭირდება). |
| `app/todua_preop_questionnaire_source.html` | **სარედაქტირებელი საწყისი ფაილი** — დეველოპმენტისთვის (იყენებს `app/assets/*.jpg` სურათებს). ცვლილების შემდეგ აუცილებელია build სკრიპტის გაშვება. |

---

## რეპოზიტორიის სტრუქტურა

```text
DRX_PREOP/
├── app/
│   ├── todua_preop_questionnaire_source.html      # Editable source HTML
│   ├── todua_preop_questionnaire_standalone.html  # Built 100% offline single-file HTML
│   └── assets/                                    # 8-6-2 fasting illustrations
├── docs/
│   ├── official_form_iv_300_7a_reference.pdf      # Depersonalized Form IV-300-7/a reference
│   └── Todua_Preop_Gemini_Brief_KA.md             # Clinical & architectural audit brief
├── scripts/
│   └── build_standalone.py                        # Offline/icon/CSS checks + base64 bundler
├── tests/
│   └── run_60_patient_simulations.js              # 100-patient clinical & integrity test suite
├── .github/workflows/ci.yml                       # GitHub Actions CI
├── CHANGELOG.md
├── HANDOFF_INSTRUCTIONS.md
├── package.json
└── requirements.txt
```

---

## აწყობა და ტესტირება (Build & Test)

**მოთხოვნები:** Python 3 (`Pillow>=10.0.0`) და Node.js (18+).

```bash
# 1. დამოკიდებულების დაყენება (მხოლოდ build-ისთვის)
pip install -r requirements.txt

# 2. Standalone HTML-ის აწყობა (ამოწმებს 0 CDN ბმულს, 0 გამოტოვებულ CSS კლასს/SVG იკონს)
python scripts/build_standalone.py

# 3. 100-პაციენტიანი ავტომატური ტესტ-სუიტის გაშვება
npm test
# ან პირდაპირ:
node tests/run_60_patient_simulations.js
```

---

## დოკუმენტაცია

- [HANDOFF_INSTRUCTIONS.md](HANDOFF_INSTRUCTIONS.md) — დეტალური არქიტექტურული და კლინიკური წესები
- [CHANGELOG.md](CHANGELOG.md) — ვერსიების ისტორია
- [docs/Todua_Preop_Gemini_Brief_KA.md](docs/Todua_Preop_Gemini_Brief_KA.md) — საწყისი კლინიკური/ტექნიკური აუდიტის ბრიფი
