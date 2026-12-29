"""Medicines registered in Georgia -> app/assets/meds_ge.tsv

Source: the national register, https://pharmacy.moh.gov.ge/Pages/Products.aspx, button "მონაცემების ექსპორტი".
The register does not manage to prepare the whole list at once: export it in parts by the registration number
(filter "რეგისტრაციის #": 046, 045, ... and P-0) and put all the .xlsx files into one folder, then

    py -I scripts/make_meds.py <folder with the .xlsx files> [--report]

One line of the result is one substance:
    groups <tab> substance (Latin) <tab> substance (Georgian) <tab> name|Latin name|other spellings;... <tab> ...
Groups are the keys of MED_GUIDE in the source file, joined with "+". "aspirin!" is aspirin inside a painkiller.
"""
import re
import sys
import unicodedata
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'app' / 'assets' / 'meds_ge.tsv'

# ---------- substance -> group of MED_GUIDE. A word covers every substance that begins with it; "*x" is an ending
GROUPS = {
    'aspirin': 'acetylsalicylic', 'clopidogrel': 'clopidogrel', 'ticagrelor': 'ticagrelor', 'prasugrel': 'prasugrel',
    'xa': 'rivaroxaban apixaban edoxaban', 'dabigatran': 'dabigatran', 'warfarin': 'warfarin acenocoumarol phenprocoumon phenindione',
    'lmwh': 'enoxaparin nadroparin dalteparin bemiparin tinzaparin parnaparin reviparin', 'heparin': 'heparin', 'fondaparinux': 'fondaparinux',
    'cilostazol': 'cilostazol', 'ticlopidine': 'ticlopidine', 'antithrombotic': 'sulodexide triflusal', 'dipyridamole': 'dipyridamole', 'pentoxifylline': 'pentoxifylline',
    'ibuprofen': 'ibuprofen dexibuprofen',
    'nsaid': 'diclofenac kebuzone ketorolac nimesulide meloxicam lornoxicam tenoxicam piroxicam naproxen ketoprofen dexketoprofen flurbiprofen aceclofenac '
             'indomet etodolac mefenamic tolfenamic niflumic phenylbutazone nabumetone tiaprofenic etofenamate',
    'metamizole': 'metamizole',
    'cox2': 'celecoxib etoricoxib parecoxib', 'sglt2': '*gliflozin', 'glp1': 'exenatide semaglutide', 'glp1Daily': 'liraglutide lixisenatide',
    'glp1Weekly': 'dulaglutide tirzepatide albiglutide',
    'valerian': 'valerian', 'herbal': 'ginkgo ginseng hypericum echinacea',
    'fibrate': '*fibrate gemfibrozil ezetimibe', 'theophylline': 'theophylline aminophylline doxofylline', 'pde5': 'sildenafil tadalafil vardenafil udenafil avanafil',
    'diuretic': 'furosemide torasemide torsemide bumetanide hydrochlorothiazide hydrochlorthiazide indapamide chlortalidone chlorthalidone spironolactone eplerenone '
                'triamterene amiloride acetazolamide xipamide finerenone',
    'antidiab': 'metformin gliclazide glimepiride glibenclamide glipizide gliquidone *gliptin pioglitazone acarbose repaglinide nateglinide',
    'colchicine': 'colchicine', 'bisphosphonate': 'alendron risedron ibandron zoledron', 'stimulant': 'methylphenidate',
    'acei': '*pril *sartan sacubitril aliskiren', 'insulin': 'insulin',
    'antipsychotic': 'quetiapine olanzapine risperidone paliperidone haloperidol aripiprazole clozapine sulpiride chlorpromazine amisulpride levomepromazine '
                     'ziprasidone cariprazine lurasidone chlorprothixene tiapride perphenazine trifluoperazine zuclopenthixol flupentixol brexpiprazole periciazine thioridazine fluphenazine',
    'maoi': 'moclobemide phenelzine tranylcypromine', 'maoiB': 'selegiline rasagiline safinamide', 'naltrexone': 'naltrexone', 'tamoxifen': 'tamoxifen toremifene', 'raloxifene': 'raloxifene',
    'hrt': 'estradiol estriol tibolone', 'beta': '*olol carvedilol sotalol labetalol', 'ccb': '*dipine verapamil diltiazem',
    'central': 'clonidine methyldopa moxonidine rilmenidine',
    'cardiac': 'digoxin amiodarone propafenone flecainide nitroglycerin glyceryl isosorbide ranolazine ivabradine trimetazidine lappaconitine etacizin ethacizine molsidomine nicorandil',
    'statin': 'atorvastatin rosuvastatin simvastatin pravastatin fluvastatin lovastatin pitavastatin',
    'gastric': 'omeprazole pantoprazole esomeprazole rabeprazole lansoprazole dexlansoprazole famotidine ranitidine nizatidine vonoprazan ilaprazole',
    'asthma': 'salbutamol levosalbutamol fenoterol ipratropium tiotropium formoterol salmeterol indacaterol vilanterol olodaterol umeclidinium glycopyrronium aclidinium montelukast zafirlukast '
              'beclometasone beclomethasone budesonide fluticasone mometasone ciclesonide',
    'thyroid': 'levothyroxine liothyronine thiamazole methimazole carbimazole propylthiouracil',
    'anticonvulsant': 'valpro *valproate carbamazepine oxcarbazepine lamotrigine levetiracetam topiramate phenytoin phenobarbital gabapentin pregabalin lacosamide zonisamide vigabatrin '
                      'ethosuximide primidone perampanel brivaracetam eslicarbazepine rufinamide',
    'ssri': 'sertraline escitalopram citalopram fluoxetine paroxetine fluvoxamine venlafaxine desvenlafaxine duloxetine milnacipran',
    'antidepressant': 'mirtazapine trazodone bupropion agomelatine vortioxetine mianserin tianeptine',
    'tricyclic': 'amitriptyline clomipramine imipramine nortriptyline maprotiline doxepin',
    'benzo': 'diazepam alprazolam clonazepam lorazepam bromazepam *phenazepam bromdihydrochlorphenylbenzodiazepine tofisopam buspirone chlordiazepoxide medazepam oxazepam temazepam nitrazepam midazolam '
             'triazolam estazolam mebicar etifoxine clobazam gidazepam',
    'lithium': 'lithium', 'opioid': 'tramadol morphine fentanyl oxycodone tapentadol codeine methadone buprenorphine hydromorphone pethidine trimeperidine nalbuphine butorphanol dihydrocodeine',
    'steroids': 'prednisolone prednisone methylprednisolone dexamethasone hydrocortisone betamethasone triamcinolone deflazacort fludrocortisone cortisone',
    'gout': 'allopurinol febuxostat', 'alpha': 'tamsulosin doxazosin terazosin alfuzosin silodosin prazosin urapidil',
    'antiretroviral': 'dolutegravir bictegravir raltegravir cabotegravir elvitegravir lamivudine zidovudine abacavir emtricitabine efavirenz nevirapine rilpivirine etravirine doravirine '
                      'darunavir atazanavir lopinavir ritonavir tenofovir',
}
CONTRACEPTIVE = re.compile(r'\beth?[iy]n[iy]l|desogestrel|gestoden|drospirenone|levonorgestrel|dienogest|norgestimate|cyproterone|etonogestrel|ulipristal|chlormadinone|nomegestrol')
HRT = re.compile(r'estradiol|estriol|estrogen')
SALTS = re.compile(r'\b(hydrochloride|dihydrochloride|hydrobromide|hcl|besilate|besylate|mesilate|mesylate|maleate|hydrogen|fumarate|hemifumarate|tartrate|bitartrate|succinate|sulfate|bisulfate|sulphate|phosphate|acetate|'
                   r'citrate|nitrate|sodium|potassium|calcium|magnesium|zinc|disodium|dipotassium|trihydrate|dihydrate|monohydrate|hemihydrate|sesquihydrate|hydrate|anhydrous|medoxomil|cilexetil|'
                   r'dimeglumine|meglumine|tosylate|tosilate|arginine|erbumine|tert-butylamine|butylamine|propanediol|etexilate|mofetil|axetil|proxetil|pivoxil|disoproxil|alafenamide|micronized|micronised|base|arginini|propionate|dipropionate|furoate|valerate|acetonide|bromide|butylbromide|buthylbromide|methylbromide|chloride|gluconate|digluconate|enanthate|'
                   r'decanoate|undecanoate|pamoate|embonate|lactate|pantothenate|folinate|hyaluronate|picosulfate|polystyrene|hydroxide|carbonate|oxide|lysine|trometamol|tromethamine|benzoate|salicylate|sulfonate|xinafoate|pivalate|isonicotinate|betadex|bunod|palmitate|polysulfonate|methylsulfate|pentahydrate|alfa|beta|beta-1a)\b.*')
PREFIX = [(w, g) for g, ws in GROUPS.items() for w in ws.split() if w[0] != '*']
ENDING = [(w[1:], g) for g, ws in GROUPS.items() for w in ws.split() if w[0] == '*']
ORDER = ['acei', 'beta', 'ccb', 'diuretic'] + [g for g in GROUPS if g not in ('acei', 'beta', 'ccb', 'diuretic')] + ['contraceptive', 'progestogen', 'eye']


def plain(txt):
    return ''.join(c for c in unicodedata.normalize('NFKD', str(txt or '')) if not unicodedata.combining(c)).strip()


def group_of(part):
    part = SPELLING.get(part.split(' ')[0], next((name for name, rule in VARIANTS if re.search(rule, part)), part))
    hits = [(len(w), g) for w, g in PREFIX if re.search(r'\b' + re.escape(w), part)] or [(len(w), g) for w, g in ENDING if re.search(re.escape(w) + r'e?\b', part)]
    return max(hits)[1] if hits else None


# ---------- the register's text of the form -> how the medicine is taken
ROUTES = [
    ('eye', r'თვალ|ოფთალმ'), ('nose', r'ცხვირ|ნაზალ'), ('ear', r'ყურ'), ('inhaled', r'ინჰალ|ინგალ|ნებულაიზ'), ('vaginal', r'ვაგინ|საშოს'),
    ('skin', r'მალამო|გელი|კრემ|შამპუნ|ლოსიონ|გარეგან|ადგილობრივ|ლაქი|ლინიმენტ|ემულგელ|პასტა|კანზე'),
    ('injection', r'ინექც|ინფუზ|ამპულ|ლიოფილ|ინტრავენ|კუნთ|კანქვეშ|შპრიც|კარტრიჯ|კალამ'),
]


KINDS = [('eye', r'^ოფთალმ'), ('nose', r'^ნაზალ'), ('ear', r'^ოტოლოგ'), ('skin', r'დერმატოლოგ|^ყელის|აკნეს|ექტოპარაზ|ტკივილის სამკურნალო ადგილობრივ|ჭრილობ')]


def route_of(form, kind):
    for route, rule in KINDS:
        if re.search(rule, kind):
            return route
    for route, rule in ROUTES:
        if re.search(rule, form):
            return route
    return 'mouth'


def groups_of(parts, route):
    """The groups of MED_GUIDE for the substances of one medicine, taken in this way."""
    whole = ' + '.join(parts)
    if route == 'eye':
        return ['eye']
    if route == 'skin' and re.search(r'^estradiol|\bestradiol hemi', whole):
        return ['hrt']  # Divigel and patches act on the whole body
    if route in ('nose', 'ear', 'skin'):
        return []
    if re.search(r'\beth?[iy]n[iy]l', whole) or (re.search(r'estradiol', whole) and re.search(r'dienogest|nomegestrol', whole)):
        return ['contraceptive']
    if HRT.search(whole):
        return ['hrt']
    if len(parts) == 1 and re.match(r'desogestrel|levonorgestrel|drospirenone|ulipristal|etonogestrel', parts[0]):
        return ['progestogen']
    if route == 'vaginal' or (route != 'injection' and re.search(r'hydrocortisone.*(tetracycline|zinc|lidocaine|metronidazole)|lauromacrogol|nystatin', whole)):
        return []  # suppositories and lozenges that act where they are put
    found = []
    for part in parts:
        g = group_of(part)
        if g == 'anticonvulsant' and 'phenobarbital' in part and len(parts) > 1:
            g = None  # Corvalol and the like
        if g == 'asthma' and route not in ('inhaled', 'unknown') and re.search(r'budesonide', part):
            g = 'steroids'
        if g == 'steroids' and route == 'inhaled':
            g = 'asthma'
        if g == 'aspirin' and re.search(r'paracetamol|caffeine|ascorbic|phenylephrine|chlorphen', whole):
            g = 'aspirin!'
        if g and g not in found:
            found.append(g)
    return sorted(found, key=lambda x: ORDER.index(x.replace('!', '')))


# ---------- names
CUT_KA = re.compile(r'\s*\(.*|\s*№.*|\s+\d.*|-\d+$|\s*[-–]?\s*\d+(?:[.,]\d+)?\s*(?:მგ|მკგ|გრ|გ|მლ|ერთ|%).*|\s+(?:აპკიანი|შემოგარს|გარსით|ტაბლეტ|კაფსულ|ფხვნილ|ხსნარ|სუსპენზია|სუპოზიტორ|საინექციო|საინფუზიო|საინჰალაციო|'
                    r'პერორალურ|წვეთებ|შუშხუნ|საღეჭ|გრანულ|პასტილ|დრაჟე|საშხეფ|ლიოფილ|კონცენტრატ|კუჭში|ნაწლავში|გახანგრძლივ|EFG|თვალის|ცხვირის|ყურის|ვაგინალ|ორალურ|აეროზოლ|ტრანსდერმ).*')
CUT_LAT = re.compile(r'\s*\(.*|\s*№.*|\s+\d.*|-\d+$|\s*-?\s*\d+(?:[.,]\d+)?\s*(?:mg|mcg|µg|g|ml|iu|%).*|\s+(?:film|tablet|capsul|comprim|powder|solution|suspension|suppositor|injection|infusion|inhal|oral|drops|effervesc|chewable|'
                     r'granul|lozenge|lyophil|concentrate|gastro|enteric|prolonged|modified|EFG|tabletten|kapseln|eye|nasal|ear|vaginal|aerosol|transderm|enterik|kapl).*', re.I)
LAST_KA = re.compile(r'\s+(?:გელი|კრემი|მალამო|სიროფი|სპრეი|წვეთები|სანთლები|ემულგელი)$')
LAST_LAT = re.compile(r'\s+(?:gel|cream|ointment|syrup|spray|drops|emulgel)$', re.I)
LOOKALIKE = str.maketrans('АВЕКМНОРСТХаеорсухıłŁøØ–—−‐', 'ABEKMHOPCTXaeopcyxilLoO----')


def tidy(txt):
    txt = unicodedata.normalize('NFKC', re.sub(r'[®™©„“”"«»‟*+,;|]', ' ', str(txt or ''))).replace('’', "'")
    return re.sub(r'\s+', ' ', re.sub(r'[–—−‐]', '-', txt)).strip(' ,.;:-')


def name_ka(raw):
    raw = str(raw or '').translate(LOOKALIKE)
    raw = re.sub(r'^(\S+ის) და (\S+ის)\b.*', r'\1/\2', re.sub(r'^[თტ]ურქ[თტ]ი[ფპ]სანი?[\s(]+', '', tidy(raw)))
    whole = re.match(r'^\S+[იაო]ს (?:ნაყენი|წვეთები|სიროფი|ხსნარი|სანთლები|სუპოზიტორ[ა-ჰ]+|ტაბლეტ[ა-ჰ]+|მალამო|ექსტრაქტი|ზეთი|გელი)', raw)  # "კატაბალახას ნაყენი" is the name itself
    if whole:
        return whole[0]
    txt = re.sub(r'(?:\s+\S+\s+და)?\s+\S+\s+(?:არომატით|გემოთი)$', '', CUT_KA.sub('', tidy(raw)).strip(' ,.;:-/+'))
    txt = re.sub(r'\s+(?:პენფილი|ფლექსპენი|სოლოსტარი|სოლო სტარ|ფლექსთაჩი|კვიკპენი)$', '', txt)  # the pen, not the medicine
    return re.sub(r'\s+(?:ინექცია|ტაბ|ი\.ვ.*)$|\s*[-]?(?:სოფარმა|ნორმონი|VIR|ჯენერისი|გენერისი|დარნიცა|ფარმოზი)$', '', txt).strip(' -')


def name_lat(raw):
    txt = CUT_LAT.sub('', re.sub(r'^(\w+) and (\w+)\b.*', r'\1/\2', re.sub(r'^Turktipsan[\s(]+', '', plain(tidy(raw)), flags=re.I)).translate(LOOKALIKE)).strip(' ,.;:-/+')
    txt = re.sub(r'\s+\S+(?:\s+(?:&|and)\s+\S+)?\s+flavou?r$|\s*-?(?:Sopharma|Normon|VIR|Generis|Darnyts\w+|Farmoz)$', '', txt, flags=re.I).strip(' -')
    txt = re.sub(r'\s+(?:penfill|flexpen|solo ?star|flextouch|kwikpen)$', '', txt, flags=re.I)
    return ' '.join('-'.join(w.capitalize() if len(w) > 3 and w.isupper() else w for w in p.split('-')) for p in txt.split(' '))


# Several spellings of one substance
VARIANTS = [('vitamin e', r'toco-?pher'), ('vitamin b2', r'riboflavin'), ('pyridoxine', r'^pyridoxin'), ('thiamine', r'^thiamin'), ('lidocaine', r'^l[iy]docain'), ('dexpanthenol', r'^d-?panthenol'),
            ('acetylsalicylic acid', r'acet[iy]l ?salic[iy]lic'), ('omega-3', r'^omega|^dha$|^epa$'), ('sodium hyaluronate', r'hyaluronate'), ('thioctic acid', r'thioctic'), ('coagulation factor', r'coagulation factor'),
            ('ginkgo', r'gin[gk]{2}o'), ('valerian', r'\bvalerian'), ('hypericum', r'\bhyperic'), ('echinacea', r'\bechinac'), ('ginseng', r'ginseng')]
SPELLING = {'hydrochlorothiazid': 'hydrochlorothiazide', 'hydrochlorthiazide': 'hydrochlorothiazide', 'chlorthalidone': 'chlortalidone', 'perindoprile': 'perindopril', 'sitagliptine': 'sitagliptin',
            'gentamycin': 'gentamicin', 'betamethazone': 'betamethasone', 'polimixin b': 'polymyxin b', 'cholecalciferol': 'colecalciferol', 'vitamin d3': 'colecalciferol', 'vitamin b1': 'thiamine',
            'vitamin b6': 'pyridoxine', 'vitamin b12': 'cyanocobalamin', 'vitamin c': 'ascorbic acid', 'alpha lipoic acid': 'thioctic acid', 'alpha-lipoic acid': 'thioctic acid', 'beclomethasone': 'beclometasone', 'caffein': 'caffeine', 'caffeinum': 'caffeine', 'cholecalciferole': 'colecalciferol', 'cyancobalamin': 'cyanocobalamin', 'cyanocobalamine': 'cyanocobalamin', 'cyanocobalaminum': 'cyanocobalamin',
            'amoxicilin': 'amoxicillin', 'amoxycillin': 'amoxicillin', 'clobetasole': 'clobetasol', 'indomethacin': 'indometacin', 'acetaminophen': 'paracetamol', 'lysinopril': 'lisinopril', 'glycerin': 'glycerol', 'enalaprile': 'enalapril', 'levothyroxin': 'levothyroxine', 'coffeine': 'caffeine', 'methotrexat': 'methotrexate', 'piridoxine': 'pyridoxine', 'chlorphenamine': 'chlorpheniramine', 'simethicone': 'simeticone', 'valacyclovir': 'valaciclovir', 'lizinopril': 'lisinopril', 'fenoterole': 'fenoterol', 'tamsulosine': 'tamsulosin',
            'ciclosporine': 'ciclosporin', 'neomycine': 'neomycin', 'neomicin': 'neomycin', 'etinilestradiol': 'ethinylestradiol', 'hipromelose': 'hypromellose', 'hidroxypropylmethylcellulose': 'hypromellose', 'nitroglycerin': 'glyceryl trinitrate',
            'potassium clavulanate': 'clavulanic acid', 'clavulanate': 'clavulanic acid', 'ascorbinic acid': 'ascorbic acid', 'polimyxin b': 'polymyxin b', 'polymixin b': 'polymyxin b', 'salmeterole': 'salmeterol',
            'alpha tocopheryl': 'vitamin e', 'dl-alfa-tocopheryl': 'vitamin e', 'dl': 'vitamin e', 'all-rac-alpha-tocopheryl': 'vitamin e', 'α-tocopherol': 'vitamin e', 'α-lipoic acid': 'thioctic acid', 'magnesii oxidum ponderosum': 'magnesium oxide', 'magnesium hydrogen aspartate': 'magnesium aspartate', 'potassium hydrogen aspartate': 'potassium aspartate', 'pancreas powder': 'pancreatin', 'porcine pancreas powder': 'pancreatin', 'essential phospholipids': 'phospholipids', 'iron sucrose (iron': 'iron sucrose', 'tocopherol': 'vitamin e', 'retinol': 'vitamin a', 'retinyl': 'vitamin a', 'riboflavin': 'vitamin b2', 'ergocalciferol': 'vitamin d2',
            'activated charcoal': 'charcoal', 'sodium hydrogen carbonate': 'sodium bicarbonate', 'sodium hydrocarbonate': 'sodium bicarbonate', 'magnesium asparatate': 'magnesium aspartate', 'magnesium asparaginate': 'magnesium aspartate',
            'potassium asparaginate': 'potassium aspartate', 'magnesium hydroaspartate': 'magnesium aspartate', 'dissodium adenosine triphosphate': 'adenosine triphosphate'}


def parts_of(inn):
    """"losartan ( Losartan Potassium)" -> [losartan]; "comb. drug (valsartan,Amlodipine besilate)" -> [amlodipine besilate, valsartan]."""
    txt = re.sub(r'\s+', ' ', plain(inn).translate(LOOKALIKE).lower()).strip()
    m = re.match(r'^([^(]*)\((.*)\)\s*$', txt)
    head, inside = (m[1].strip(' _'), m[2].strip()) if m else (txt.strip(' _'), '')
    if head and not head.startswith('comb'):
        return [head]
    if re.search(r'sacubitril', inside):
        return ['sacubitril', 'valsartan']
    return sorted({x.strip(' .') for x in re.split(r',(?!\d-?\w)|,(?=\d,)|;|\+', re.sub(r'\s*\([^()]*\)', '', inside))} - {'', '_'})


def by_substance(ka, lat, parts):
    """A medicine sold under the name of its substance loses the maker's name: "ლოზარტანი ნორმონი" -> "ლოზარტანი"."""
    kas, lats = [re.split(r'\s*/\s*', x) for x in (ka, lat)]
    first = [re.split(r'[ -]', x)[0] for x in lats]
    ok = [any(len(a) > 5 and a[:3].lower().replace('hid', 'hyd') == w[:3] and distance(a.lower().replace('hidro', 'hydro'), w) <= max(2, len(w) // 3) for p in parts for w in re.split(r'[ -]', p)) for a in first]
    if len(kas) != len(lats) or not all(ok) or ka.startswith('ნატრიუმის '):
        return ka, lat
    kas = [x if re.match(r'\S+ მჟავა$', x) else re.sub(r'(?<=ი)ს$', '', re.split(r'[ -]', x)[0]) for x in (re.sub(r'(?<=მჟავა) .*', '', x) for x in kas)]
    return '/'.join(kas), '/'.join(f'{a} acid' if re.search(r' acid', x, re.I) else a for a, x in zip(first, lats))


def bare(part):
    """The substance without its salt, for the text under a name."""
    part = re.sub(r'(\s+(\w*hydrate|anhydrous|anhydride|light))+$|^anhydrous\s+', '', part)
    part = next((name for name, rule in VARIANTS if re.search(rule, part)), SPELLING.get(part, part))
    cut = SALTS.sub('', part).strip(' ,-')
    cut = re.sub(r'-\d+$', '', cut)
    return SPELLING.get(cut, cut) or part


# Used in hospital only: nobody types these at home
HOSPITAL = re.compile(r'საანესთეზიო|კონტრასტ|ვაქცინ|იმუნური შრატ|იმუნოგლობულინ|დიაგნოსტიკ|სისხლის შემცვლ|პლაზმის შემცვლ|რადიოფარმ|არათერაპიულ|ანტიდოტ|ჰემოდიალიზ')
HOSPITAL_INJECTION = re.compile(r'ანტიბაქტერი|ანტინეოპლ|სიმსივნ|ანტივირუს|ანტიმიკ|ანტიჰემორაგ|მიორელაქს|ჰიპოფიზ|კარდიალური თერაპია|სხვა თერაპიული')


LETTERS = [('sch', 'შ'), ('ph', 'ფ'), ('th', 'თ'), ('ch', 'ქ'), ('qu', 'კვ'), ('x', 'ქს'), ('ae', 'ე'), ('oe', 'ე'), ('ce', 'ცე'), ('ci', 'ცი'), ('cy', 'ცი'), ('y', 'ი'), ('w', 'ვ')]
LETTERS += list(zip('abcdefghijklmnopqrstuvz', 'აბკდეფგჰიჯკლმნოპკრსტუვზ'))


def spelled(word):
    """The usual Georgian spelling of an international name: amlodipine -> ამლოდიპინი."""
    word = re.sub(r's(?=on(e|ium)?$|olone?$)', 'z', re.sub(r'([a-z])\1', r'\1', word))
    word = re.sub(r'(?<=[^aeiou])e$', '', re.sub(r'(?<=[oa])se$', 'za', re.sub(r'^iso', 'izo', word)))
    for a, b in LETTERS:
        word = word.replace(a, b)
    return word + ('' if word[-1] in 'აეიოუ' else 'ი')


def distance(a, b):
    row = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        new = [i]
        for j, y in enumerate(b, 1):
            new.append(min(row[j] + 1, new[-1] + 1, row[j - 1] + (x != y)))
        row = new
    return row[-1]


def substance_names(rows):
    """Georgian names of substances: as medicines sold under the name of the substance are spelled, otherwise by the rule."""
    seen, wanted = defaultdict(Counter), set()
    for ka, lat, parts, *_ in rows:
        for part in map(bare, parts):
            if re.fullmatch(r'[a-z]{4,}', part):
                wanted.add(part)
                for k in re.split(r'[/ -]', ka):
                    if len(k) > 5 and k[0] == spelled(part)[0] and k[-2:] == spelled(part)[-2:] and distance(k, spelled(part)) <= max(1, len(k) // 5):
                        seen[part][k] += 1
    return {p: seen[p].most_common(1)[0][0] if p in seen else spelled(p) for p in sorted(wanted)}


def read_register(folder):
    import openpyxl
    rows, seen = [], set()
    for f in sorted(Path(folder).glob('*.xlsx')):
        for x in list(openpyxl.load_workbook(f, read_only=True).active.iter_rows(values_only=True))[1:]:
            if x[0] in seen:
                continue
            seen.add(x[0])
            parts = parts_of(x[5])
            form = str(x[6] or '')
            kind = str(x[13] or '')
            route = route_of(form, kind)
            if not parts or HOSPITAL.search(kind) or (route == 'injection' and HOSPITAL_INJECTION.search(kind)):
                continue
            ka, lat = by_substance(name_ka(x[3]), name_lat(x[2]), parts)
            if len(ka) > 1 and re.search(r'[ა-ჰ]', ka):
                rows.append((ka, lat, parts, route, groups_of(parts, route), kind, x[3], x[2]))
    return rows


WHOLE_BODY = ('mouth', 'injection', 'inhaled')


def own_names(rows, report):
    """A medicine of another group keeps the rest of its name: "ტელმისტა ტრიო", "ემპაფლომინი 5/1000", not "ტელმისტა", "ემპაფლომინი"."""
    same = defaultdict(Counter)
    for ka, _, _, route, groups, *_ in rows:
        if route in WHOLE_BODY:
            same[ka][tuple(groups)] += 1
    out = []
    for row in rows:
        ka, lat, parts, route, groups, kind, raw_ka, raw_lat = row
        usual = max(same[ka], key=lambda g: (len(g) > 0, -len(g), same[ka][g])) if route in WHOLE_BODY else None
        if usual is not None and tuple(groups) != usual:
            full = (name_ka(raw_ka), name_lat(raw_lat))
            if full[0] == ka:
                strength = [re.match(r'\D*\d+(?:[.,]\d+)?(?:/\d+(?:[.,]\d+)?)*', tidy(x)) for x in (raw_ka, raw_lat)]
                full = tuple(f + m[0][len(re.match(r'\D*', m[0])[0].rstrip()):] if m else f for m, f in zip(strength, full))
            if full[0] != ka:
                if report:
                    print('OWN NAME:', ka, '->', full[0], '|', full[1], groups)
                row = (*full, *row[2:])
        out.append(row)
    return out


def main(folder, report=False):
    rows = read_register(folder)
    registered = len({r[0] for r in rows})
    known = {r[0] for r in rows}
    for ka, lat, parts, groups in EXTRA:
        if ka not in known:
            parts = sorted(parts.split('+'))
            rows.append((ka, lat, parts, 'mouth', groups.split('+') if groups else groups_of(parts, 'mouth'), '', ka, lat))
    rows = own_names(rows, report)
    ka_of = {**substance_names(rows), **KA}
    # one name -> its medicines; tablets decide the group before a cream or drops of the same name
    names, known_names = defaultdict(list), {r[0] for r in rows}
    for ka, lat, parts, route, groups, kind, *_ in rows:
        short = LAST_KA.sub('', ka)
        names[short if short in known_names else ka].append((lat, tuple(parts), route, tuple(groups), kind))
    lines = defaultdict(list)
    clash = []
    single = {k: p for p, k in ka_of.items()}
    routes = defaultdict(set)
    for _, _, parts, route, *_ in rows:
        for p in parts:
            routes[bare(p)].add(route)
    for ka, items in sorted(names.items()):
        if any(x[2] in WHOLE_BODY for x in items):  # also tablets or injections: the eye drops do not decide
            items = [x for x in items if x[2] != 'eye']
        by = Counter((x[1], x[3]) for x in items)
        if ka in single:
            # The name of a substance: its usual form decides, not the drops or the cream that happen to be registered
            part = single[ka]
            best = ((part,), ('eye',) if routes[part] == {'eye'} else tuple(groups_of([part], 'unknown')))
            lat = Counter(x[0] for x in items).most_common(1)[0][0]
            lines[best[1], (part,)].append((ka, lat))
            continue
        best = max(by, key=lambda k: (len(k[1]) > 0, -len(k[1]), by[k], -len(k[0])))
        if len({x[3] for x in items if x[3]}) > 1:
            clash.append((ka, [(' + '.join(k[0]), '+'.join(k[1]), n) for k, n in by.items()]))
        lat = Counter(x[0] for x in items if (x[1], x[3]) == best).most_common(1)[0][0]
        lines[best[1], tuple(dict.fromkeys(bare(p) for p in best[0]))].append((ka, LAST_LAT.sub('', lat) if not LAST_KA.search(ka) else lat))
    for items in lines.values():  # "ლანტუს" beside "ლანტუსი"
        have = {k for k, _ in items}
        items[:] = [x for x in items if x[0] + 'ი' not in have]
    out, missing = [], Counter()
    for (groups, parts), items in sorted(lines.items(), key=lambda x: ('+'.join(x[0][0]) or '~', x[0][1])):
        known = {}
        for p in parts:
            word = KA.get(p) or next((k for k, rule in COMMON if re.search(rule, p)), None) or ka_of.get(p)
            if word and p not in ('methyl', 'dimethyl', 'ethyl'):
                known.setdefault(word, p)
            else:
                missing[p] += len(items)
        # A long mixture is told by its first substances; what has no Georgian name stays in Latin only if it is alone
        few = list(known.items())[:3] or [(parts[0], parts[0])]
        more = '…' if len(known) > 3 else ''
        lat = ', '.join(p for _, p in few) + more
        ka = ', '.join(w for w, _ in few) + more
        out.append('\t'.join(['+'.join(groups), lat[:1].upper() + lat[1:], ka] + ['|'.join([k, l] + ([ALIASES[k]] if k in ALIASES else [])) for k, l in items]))
    OUT.write_text('\n'.join(out) + '\n', encoding='utf-8', newline='\n')
    print(f'{len(rows)} records, {len(names)} names ({registered} registered), {len(out)} substances, {OUT.stat().st_size // 1024} KB; substances without a Georgian name: {len(missing)}')
    if report:
        print('NO GEORGIAN NAME:', ', '.join(f'{k} {n}' for k, n in missing.most_common()))
        print('ONE NAME, DIFFERENT GROUPS:')
        for c in clash:
            print(' ', c)


# Long descriptions of plants, oils and cultures become one common word
COMMON = [('ეთერზეთი', r'\boil\b|enthol|aetheroleum|eucalypt|camphor'), ('სასარგებლო ბაქტერიები', r'escherichia|e\.coli|salmonella|shigella|pseudomonas|staphylococc|streptococc|klebsiella|proteus|lactobacill|bifidobact|saccharomyc|lactobacil|enterococc|bacillus|bacterial'), ('ბაქტერიოფაგი', r'phage?\b|phagum'),
          ('მცენარეული', r'extract|leaf|leaves|root|herb|flower|fruit|folium|radix|grass|powdered|seed|bark|tincture|juice|centella|aloe|juniper|belladonna|chamomil|plantago|pulsatilla|solanum|berberis|boerhavia|cichorium|eclipta|glycyrrhiz|picrorrhiza|raphanus|sphaeranthus|sylybum|silybum|tamarix|amomum|centaurea|emblica|phoenix|piper longum|trigonella|zingiber|cynodon|equisetum|opuntia|peumus|rosmarin|sideritis|spergularia|\\bpini\\b|sennoside|berry|withania|tinctura|rhizoma|\bflos\b|arctostaph|fraxinus|vaccinium|goldenrod|marigold|horsetail|argyreia|mucuna|tribulus|gotu kola|oleoresin|cinquefoil|artichoke|arnica|aesculin|senna'),
          ('რკინა', r'^(dried )?ferr|^iron'), ('თუთია', r'^zinc'), ('ბისმუტი', r'bismuth'), ('მაგნიუმი', r'^magnes'), ('კალციუმი', r'^calcium'), ('ბრომიზოვალერიანატი', r'bromisovaler')]
# Georgian names of substances the rule cannot spell
KA = {
    'sulfur': 'გოგირდი', 'sulphur': 'გოგირდი', 'zinc': 'თუთია', 'phosphorus': 'ფოსფორი', 'selenium': 'სელენი', 'phenyleprine': 'ფენილეფრინი', 'vitamin k1': 'ვიტამინი K', 'vitamin b3': 'ვიტამინი B3', 'vitamin b5': 'ვიტამინი B5', 'vitamin b7': 'ბიოტინი', 'vitamin b9': 'ფოლიუმის მჟავა',
    'aripiprazole': 'არიპიპრაზოლი', 'cefdinir': 'ცეფდინირი', 'clindamycin': 'კლინდამიცინი', 'diltiazem': 'დილტიაზემი', 'glucagon': 'გლუკაგონი', 'lamotrigine': 'ლამოტრიგინი', 'copper': 'სპილენძი', 'manganese': 'მანგანუმი', 'molybdenum': 'მოლიბდენი',
    'aluminium': 'ალუმინი', 'aluminum': 'ალუმინი', 'iron': 'რკინა', 'ferric': 'რკინა', 'ferrous': 'რკინა', 'lysozyme': 'ლიზოციმი', 'methotrexate': 'მეტოტრექსატი', 'glucosamine': 'გლუკოზამინი', 'hydroxyurea': 'ჰიდროქსიშარდოვანა',
    'ginkgo': 'გინკო', 'valerian': 'კატაბალახა', 'hypericum': 'კრაზანა', 'echinacea': 'ექინაცეა', 'ginseng': 'ჟენშენი',
    'omega-3': 'ომეგა-3', 'coenzyme q10': 'კოენზიმი Q10', 'vitamin pp': 'ვიტამინი PP', 'hydrogen peroxide': 'წყალბადის ზეჟანგი', 'cromoglicic acid': 'კრომოგლიცინის მჟავა', 'd-glucosamine': 'გლუკოზამინი', 'coagulation factor': 'შედედების ფაქტორი',
    'caffeine': 'კოფეინი', 'iodine': 'იოდი', 'glycerol': 'გლიცერინი', 'xylomethazoline': 'ქსილომეტაზოლინი', 'ethanol': 'სპირტი',
    'thiamine mononitrate': 'თიამინი (B1)', 'loteprednol etabonate': 'ლოტეპრედნოლი', 'lauromacrogol 400': 'ლაურომაკროგოლი', 'y-amino-β-hydroxy-butyric acid': 'ფენიბუტი',
    'ascorbic acid': 'ასკორბინის მჟავა', 'folic acid': 'ფოლიუმის მჟავა', 'valproic acid': 'ვალპროის მჟავა', 'acetylsalicylic acid': 'აცეტილსალიცილის მჟავა', 'citric acid': 'ლიმონის მჟავა',
    'thioctic acid': 'ალფა-ლიპოის მჟავა', 'ursodeoxycholic acid': 'ურსოდეზოქსიქოლის მჟავა', 'mycophenolic acid': 'მიკოფენოლის მჟავა', 'risedronic acid': 'რიზედრონის მჟავა', 'zoledronic acid': 'ზოლედრონის მჟავა',
    'ibandronic acid': 'იბანდრონის მჟავა', 'alendronic acid': 'ალენდრონის მჟავა', 'salicylic acid': 'სალიცილის მჟავა', 'tranexamic acid': 'ტრანექსამის მჟავა', 'fusidic acid': 'ფუზიდის მჟავა', 'mefenamic acid': 'მეფენამის მჟავა',
    'aminocaproic acid': 'ამინოკაპრონის მჟავა', 'hopantenic acid': 'ჰოპანტენის მჟავა', 'nicotinic acid': 'ნიკოტინის მჟავა', 'glutamic acid': 'გლუტამინის მჟავა', 'hyaluronic acid': 'ჰიალურონის მჟავა', 'pipemidic acid': 'პიპემიდის მჟავა',
    'clavulanic acid': 'კლავულანის მჟავა', 'retinoic acid': 'რეტინოის მჟავა', 'azelaic acid': 'აზელაინის მჟავა', 'boric acid': 'ბორის მჟავა', 'gamma-aminobutyric acid': 'გამა-ამინოერბოს მჟავა', 'tiaprofenic acid': 'ტიაპროფენის მჟავა',
    'calcium carbonate': 'კალციუმის კარბონატი', 'magnesium carbonate': 'მაგნიუმის კარბონატი', 'magnesium oxide': 'მაგნიუმის ოქსიდი', 'magnesium oxide light': 'მაგნიუმის ოქსიდი', 'magnesium hydroxide': 'მაგნიუმის ჰიდროქსიდი',
    'magnesium lactate': 'მაგნიუმის ლაქტატი', 'magnesium citrate': 'მაგნიუმის ციტრატი', 'magnesium aspartate': 'მაგნიუმის ასპარტატი', 'potassium aspartate': 'კალიუმის ასპარტატი', 'magnesium orotate': 'მაგნიუმის ოროტატი',
    'magnesium glutamate hydrobromide': 'მაგნიუმის გლუტამატი', 'magnesium hydroxycarbonate': 'მაგნიუმის კარბონატი', 'magnesium hydrogen phosphate': 'მაგნიუმის ფოსფატი', 'potassium chloride': 'კალიუმის ქლორიდი', 'potassium iodide': 'კალიუმის იოდიდი', 'sodium iodide': 'ნატრიუმის იოდიდი',
    'potassium bicarbonate': 'კალიუმის ბიკარბონატი', 'potassium hydrocarbonate': 'კალიუმის ბიკარბონატი', 'sodium bicarbonate': 'ნატრიუმის ბიკარბონატი', 'sodium alginate': 'ნატრიუმის ალგინატი', 'sodium picosulfate': 'ნატრიუმის პიკოსულფატი',
    'sodium sulfate': 'ნატრიუმის სულფატი', 'sodium selenite': 'სელენი', 'sodium zirconium cyclosilicate': 'ცირკონიუმის ციკლოსილიკატი', 'calcium acetate': 'კალციუმის აცეტატი', 'calcium phosphate': 'კალციუმის ფოსფატი', 'zinc orotate': 'თუთიის ოროტატი', 'zinc undecylenate': 'თუთიის უნდეცილენატი',
    'vitamin a': 'ვიტამინი A', 'vitamin e': 'ვიტამინი E', 'vitamin b2': 'ვიტამინი B2', 'vitamin d2': 'ვიტამინი D2', 'charcoal': 'გააქტიურებული ნახშირი', 'medical yeast': 'საფუარი', 'brilliant green': 'ბრილიანტის მწვანე', 'adenosine triphosphate': 'ATP',
    'ferric carboxymaltose': 'რკინა', 'sodium ferric gluconate complex': 'რკინა', 'silver sulfadiazine': 'ვერცხლის სულფადიაზინი', 'macrogol 3350': 'მაკროგოლი', 'macrogol 4000': 'მაკროგოლი', 'polyvinyl alcohol': 'პოლივინილის სპირტი', 'dextran 70': 'დექსტრანი',
    'clostridium botulinum toxin type a': 'ბოტულოტოქსინი', 'y-amino-butyric acid': 'გამა-ამინოერბოს მჟავა', 'undecylenic acid': 'უნდეცილენის მჟავა', 'nicotine polymer complex': 'ნიკოტინი', 'vipera berus dry venom': 'გველის შხამი', 'd-mannose': 'D-მანოზა', 'follitropin delta': 'ფოლიტროპინი',
    'micronised purified flavonoid fraction': 'დიოსმინი', 'complex peptides derived from pig brain': 'ცერებროლიზინი', 'glycosaminoglycan peptide complex': 'გლიკოზამინოგლიკანები', 'dehydrocholic acid': 'დეჰიდროქოლის მჟავა', 'tiazotic acid': 'თიაზოტის მჟავა',
    'calcium gluconate': 'კალციუმის გლუკონატი', 'calcium levomefolate': 'ლევომეფოლატი', 'succinic acid': 'ქარვის მჟავა', 'phospholipids': 'ფოსფოლიპიდები', 'myo-inositol': 'ინოზიტოლი',
    'chorionic gonadotrophin': 'გონადოტროპინი', 'meglumine acridonacetate': 'აკრიდონის აცეტატი',
    'sodium hyaluronate': 'ნატრიუმის ჰიალურონატი', 'sodium chloride': 'ნატრიუმის ქლორიდი', 'sodium citrate': 'ნატრიუმის ციტრატი', 'calcium folinate': 'კალციუმის ფოლინატი',
    'calcium pantothenate': 'კალციუმის პანტოთენატი', 'calcium hydrogen phosphate': 'კალციუმის ფოსფატი', 'aluminium hydroxide': 'ალუმინის ჰიდროქსიდი', 'aluminium phosphate': 'ალუმინის ფოსფატი', 'zinc sulfate': 'თუთიის სულფატი', 'zinc oxide': 'თუთიის ოქსიდი',
    'iron sucrose': 'რკინა', 'ferric hydroxide polymaltose complex': 'რკინა', 'iron - hydroxide polymaltose complex': 'რკინა', 'iron - hydroxide sucrose complex': 'რკინა', 'ferrous sulfate': 'რკინის სულფატი', 'ferrous sulphate': 'რკინის სულფატი',
    'benzoyl peroxide': 'ბენზოილის პეროქსიდი', 'benzoyl peroxide hydrous': 'ბენზოილის პეროქსიდი', 'bismuth subsalicylate': 'ბისმუტი', 'bismuth subcitrate': 'ბისმუტი', 'polymyxin b': 'პოლიმიქსინი B', 'dimethyl sulfoxide': 'დიმეთილსულფოქსიდი',
    'methyl salicylate': 'მეთილსალიცილატი', 'choline salicylate': 'ქოლინის სალიცილატი', 'choline alfoscerate': 'ქოლინის ალფოსცერატი', 'povidone-iodine': 'პოვიდონ-იოდი', '2,4-dichlorobenzyl alcohol': 'დიქლორბენზილის სპირტი',
    'ethyl alcohol': 'სპირტი', 'multivitamins': 'მულტივიტამინი', 'fish oil': 'თევზის ქონი', 'sodium valproate': 'ვალპროატი', 'valproate': 'ვალპროატი', 'heparin': 'ჰეპარინი', 'insulin glargine': 'ინსულინი გლარგინი', 'insulin lispro': 'ინსულინი ლისპრო', 'insulin aspart': 'ინსულინი ასპარტი',
    'insulin degludec': 'ინსულინი დეგლუდეკი', 'insulin glulisine': 'ინსულინი გლულიზინი', 'insulin detemir': 'ინსულინი დეტემირი', 'insulin human': 'ადამიანის ინსულინი', 'glyceryl trinitrate': 'ნიტროგლიცერინი', 'ethinyl estradiol': 'ეთინილესტრადიოლი',
    'ethinylestradiol': 'ეთინილესტრადიოლი', 'isosorbide dinitrate': 'იზოსორბიდის დინიტრატი', 'isosorbide mononitrate': 'იზოსორბიდის მონონიტრატი', 'levothyroxine': 'ლევოთიროქსინი', 'amoxicillin': 'ამოქსიცილინი',
    'diclofenac': 'დიკლოფენაკი', 'pyridoxine': 'პირიდოქსინი (B6)', 'thiamine': 'თიამინი (B1)', 'cyanocobalamin': 'ციანოკობალამინი (B12)', 'colecalciferol': 'ვიტამინი D3', 'benfotiamine': 'ბენფოტიამინი (B1)', 'paracetamol': 'პარაცეტამოლი',
}
# Everyday names and other spellings of a registered name: "name in the register": "other;other"
ALIASES = {'ასპირინი კარდიო': 'კარდიოასპირინი', 'ფორქსიგა': 'ფორსიგა', 'მოუნჯარო': 'მაუნჯარო'}
# Known names whose registration has ended or that are brought from abroad: name|Latin name|substances|groups (empty: by the table)
EXTRA = [(*x.split('|'), '')[:4] for x in """
მედროლი|Medrol|methylprednisolone
ფიასპი|Fiasp|insulin aspart
სუბუტექსი|Subutex|buprenorphine
კონტრავი|Contrave|bupropion+naltrexone
ლევოდოპა|Levodopa|levodopa
გინკგო ბილობა|Ginkgo Biloba|ginkgo
ომეგა-3|Omega-3|omega+fish oil
თევზის ქონი|Fish Oil|omega+fish oil
კალცი D3|Calcium D3|calcium carbonate+colecalciferol
ვიტამინი D3|Vitamin D3|colecalciferol
ვიტამინი D|Vitamin D|colecalciferol
ვიტრუმი|Vitrum|multivitamins
ცენტრუმი|Centrum|multivitamins
კლოპიგამა|Clopigamma|clopidogrel
კარდოგრელი|Cardogrel|clopidogrel
დილოქსოლი|Diloxol|clopidogrel
გრიდოკლაინი|Gridokline|clopidogrel
ნაბრატინი|Nabratin|clopidogrel
პლაგერინი|Plagerine|clopidogrel
ნოფარდომი|Nofardom|clopidogrel
აკარდი|Acard|acetylsalicylic acid
აცეკარდოლი|Acecardol|acetylsalicylic acid
თრომბოპოლი|Thrombopol|acetylsalicylic acid
ფარმადოლი|Farmadol|acetylsalicylic acid+caffeine+paracetamol
ეფიენტი|Efient|prasugrel
ლიქსიანა|Lixiana|edoxaban
სინკუმარი|Syncumar|acenocoumarol
კუმადინი|Coumadin|warfarin
მარევანი|Marevan|warfarin
მარკუმარი|Marcumar|phenprocoumon
ფენილინი|Phenylin|phenindione
ლოვენოქსი|Lovenox|enoxaparin
ინოჰეპი|Innohep|tinzaparin
სავაისა|Savaysa|edoxaban
ბრილიკი|Brilique|ticagrelor
ტიკლიდი|Ticlid|ticlopidine
აგრენოქსი|Aggrenox|acetylsalicylic acid+dipyridamole
დუოპლავინი|DuoPlavin|acetylsalicylic acid+clopidogrel
კაპრინი|Caprin|acetylsalicylic acid
კორასპინი|Coraspin|acetylsalicylic acid
ეკოტრინი|Ecotrin|acetylsalicylic acid
გოდასალი|Godasal|acetylsalicylic acid
ტრენტალი|Trental|pentoxifylline
პენტოქსიფილინი|Pentoxifylline|pentoxifylline
პლეტალი|Pletal|cilostazol
ოზემპიკი|Ozempic|semaglutide|glp1Weekly
ვეგოვი|Wegovy|semaglutide|glp1Weekly
რიბელსუსი|Rybelsus|semaglutide|glp1Daily
მოუნჯარო|Mounjaro|tirzepatide
ჰუმალოგი|Humalog|insulin lispro
ჰუმულინი|Humulin|insulin human
პროტაფანი|Protaphane|insulin human
ტუჯეო|Toujeo|insulin glargine
ნოვომიქსი|NovoMix|insulin aspart
ნოვოლოგი|Novolog|insulin aspart
ბასაგლარი|Basaglar|insulin glargine
ლიუმჯევი|Lyumjev|insulin lispro
ავიკლი|Awiqli|insulin icodec
ლიქსუმია|Lyxumia|lixisenatide
სემავიკი|Semavic|semaglutide|glp1Weekly
ველგია|Velgia|semaglutide|glp1Weekly
ფარქსიგა|Farxiga|dapagliflozin
ქტერნი|Qtern|dapagliflozin+saxagliptin
ტრიჯარდი|Trijardy|empagliflozin+linagliptin+metformin
იენტადუეტო|Jentadueto|linagliptin+metformin
კომბიგლიზე|Kombiglyze|metformin+saxagliptin
კორტინეფი|Cortineff|fludrocortisone
ფლორინეფი|Florinef|fludrocortisone
ურბაზონი|Urbason|methylprednisolone
დეკორტინი|Decortin|prednisone
ცელესტონი|Celestone|betamethasone
დეკადრონი|Decadron|dexamethasone
კორტიზონი|Cortisone|cortisone
T3|T3|liothyronine
T4|T4|levothyroxine
მანინილი|Maninil|glibenclamide
ტრაჟენტა|Trajenta|linagliptin
ჯარდინსი|Jardiance|empagliflozin
კორბისი|Corbis|bisoprolol
დილატრენდი|Dilatrend|carvedilol
კორიოლი|Coryol|carvedilol
ლოკრენი|Lokren|betaxolol
ბერლიპრილი|Berlipril|enalapril
კაპოტენი|Capoten|captopril
ლოზაპი|Lozap|losartan
ლოზაპ პლუსი|Lozap Plus|losartan+hydrochlorothiazide
ენტრესტო|Entresto|sacubitril+valsartan
მიკარდისი|Micardis|telmisartan
მიკარდის პლუსი|Micardis Plus|telmisartan+hydrochlorothiazide
ტვინსტა|Twynsta|telmisartan+amlodipine
დიუვერი|Diuver|torasemide
ინსპრა|Inspra|eplerenone
დიაკარბი|Diacarb|acetazolamide
ტენაქსუმი|Tenaxum|rilmenidine
როზარტი|Rosart|rosuvastatin
ტორვაკარდი|Torvacard|atorvastatin
რიტმონორმი|Rytmonorm|propafenone
იზოკეტი|Isoket|isosorbide dinitrate
კარდიკეტი|Cardiket|isosorbide dinitrate
მონოჩინკვე|Monocinque|isosorbide mononitrate
კონტროლოქი|Controloc|pantoprazole
პარიეტი|Pariet|rabeprazole
ვენტოლინი|Ventolin|salbutamol
სპირივა|Spiriva|tiotropium
ზოლოფტი|Zoloft|sertraline
პაქსილი|Paxil|paroxetine
პროზაკი|Prozac|fluoxetine
სიმბალტა|Cymbalta|duloxetine
ველბუტრინი|Wellbutrin|bupropion
რელანიუმი|Relanium|diazepam
რივოტრილი|Rivotril|clonazepam
ფენაზეპამი|Phenazepam|phenazepam
სეროკველი|Seroquel|quetiapine
რისპოლეპტი|Rispolept|risperidone
ლითიუმის კარბონატი|Lithium carbonate|lithium
ტრამალი|Tramal|tramadol
ომნიკი|Omnic|tamsulosin
კარდურა|Cardura|doxazosin
სიალისი|Cialis|tadalafil
ლევიტრა|Levitra|vardenafil
ქსეფოკამი|Xefocam|lornoxicam
აზილექტი|Azilect|rasagiline
მირაპექსი|Mirapex|pramipexole
დიანე-35|Diane-35|cyproterone+ethinylestradiol
დივინა|Divina|estradiol
კლიმარა|Climara|estradiol
ტივიკაი|Tivicay|dolutegravir
ტრიუმეკი|Triumeq|abacavir+dolutegravir+lamivudine
ბიქტარვი|Biktarvy|bictegravir+emtricitabine+tenofovir
გენვოია|Genvoya|elvitegravir+emtricitabine+tenofovir
მალტოფერი|Maltofer|iron
იმოდიუმი|Imodium|loperamide
ცერუკალი|Cerucal|metoclopramide
სუმამედი|Sumamed|azithromycin
ჰუმირა|Humira|adalimumab
იუფლიმა|Yuflyma|adalimumab
ჰუკინდრა|Hukyndra|adalimumab
ციმზია|Cimzia|certolizumab pegol
სიმპონი|Simponi|golimumab
სანდოსტატინი|Sandostatin|octreotide
სომატულინი|Somatuline|lanreotide
ჰემლიბრა|Hemlibra|emicizumab
გენოტროპინი|Genotropin|somatropin
ნორდიტროპინი|Norditropin|somatropin
ენბრელი|Enbrel|etanercept
""".strip().split('\n')]


if __name__ == '__main__':
    main(sys.argv[1], '--report' in sys.argv)
