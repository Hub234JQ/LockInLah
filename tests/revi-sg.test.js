import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const window = {};
runInNewContext(read('frontend/js/revi-sg.js'), { window });
const SG = window.reviSG;

// 100 real-world Singapore accuracy checks across 10 categories (10 each).
const BENCHMARK = [
  // 1. GST, ++ Service Charge & Math (10)
  ['What is Singapore GST rate?', /9%.*1 January 2024/i],
  ['Add 9% GST to $100', /\$109\.00/],
  ['What is GST on $50?', /\$4\.50[\s\S]*\$54\.50/],
  ['Remove GST from $109', /\$100\.00[\s\S]*\$9\.00/],
  ['How much is $100++ in Singapore?', /\$119\.90/],
  ['Calculate $50 with service charge and GST', /\$59\.95/],
  ['What does ++ mean on Singapore restaurant menus?', /10%.*9%.*1\.199/i],
  ['What is $80 + GST?', /\$87\.20/],
  ['Pre-GST price of $218', /\$200\.00/],
  ['Bill is $200++', /\$239\.80/],

  // 2. Emergency & Essential SG Hotlines (10)
  ['What is the emergency police number in Singapore?', /999/],
  ['What is the ambulance number in Singapore?', /995/],
  ['Fire emergency number sg', /995/],
  ['Non-emergency ambulance number Singapore', /1777/],
  ['What is the ScamShield helpline number?', /1799/],
  ['SOS suicide hotline Singapore', /1767/],
  ['IMH mental health helpline Singapore', /6389 2222/],
  ['Is 911 the emergency number in Singapore?', /not 911[\s\S]*999[\s\S]*995/i],
  ['What is the non-emergency police hotline in Singapore?', /1800-255-0000/],
  ['Who do I call for SCDF ambulance in sg?', /995/],

  // 3. Civic, Leadership & National Symbols (10)
  ['Who is the current Prime Minister of Singapore?', /Lawrence Wong/],
  ['Who is Singapore president now?', /Tharman Shanmugaratnam/],
  ['When did Singapore gain independence?', /9 August 1965/],
  ['What are the official languages of Singapore?', /English.*Malay.*Mandarin.*Tamil/i],
  ['What is Singapore national language?', /Malay.*National Language/i],
  ['What is Singapore national anthem?', /Majulah Singapura.*Zubir Said/i],
  ['What is Singapore national flower?', /Miss Joaquim/i],
  ['What time zone is Singapore in?', /UTC\+8.*not.*daylight saving/i],
  ['What is Singapore country dialing code?', /\+65.*8 digits/i],
  ['Which side of the road do cars drive on in Singapore?', /left/i],

  // 4. Singapore Public Holidays 2025-2027 (10)
  ['List Singapore public holidays 2026', /17 & 18 Feb 2026[\s\S]*8 Nov 2026/],
  ['List Singapore public holidays 2027', /6 & 7 Feb 2027[\s\S]*28 Oct 2027/],
  ['List Singapore public holidays 2025', /29 & 30 Jan 2025[\s\S]*20 Oct 2025/],
  ['When is Chinese New Year 2026 in Singapore?', /17 & 18 Feb 2026/],
  ['When is Deepavali 2026?', /8 Nov 2026.*Mon 9 Nov/],
  ['When is Hari Raya Puasa 2026?', /21 Mar 2026/],
  ['When is Vesak Day 2026?', /31 May 2026/],
  ['When is Good Friday 2027?', /26 Mar 2027/],
  ['When is Hari Raya Haji 2026?', /27 May 2026/],
  ['When is National Day 2026?', /9 Aug 2026.*Mon 10 Aug/],

  // 5. MRT Lines, Interchanges & Changi Airport (10)
  ['List all MRT lines in Singapore', /NSL[\s\S]*EWL[\s\S]*NEL[\s\S]*CCL[\s\S]*DTL[\s\S]*TEL[\s\S]*JRL[\s\S]*CRL/],
  ['What colour is the NSL MRT line?', /North-South Line.*Red/i],
  ['What colour is the EWL MRT line?', /East-West Line.*Green/i],
  ['What colour is the NEL MRT line?', /North East Line.*Purple/i],
  ['What colour is the TEL MRT line?', /Thomson-East Coast Line.*Brown/i],
  ['Which MRT lines connect at Dhoby Ghaut?', /NSL.*NEL.*CCL/i],
  ['Which MRT lines connect at Outram Park?', /EWL.*NEL.*TEL/i],
  ['Which MRT lines connect at Marina Bay?', /NSL.*CCL.*TEL/i],
  ['Which MRT line goes to Changi Airport?', /CG2[\s\S]*Tanah Merah.*EW4/i],
  ['How many terminals does Changi Airport have?', /4 passenger terminals.*T1.*T4.*Jewel/i],

  // 6. Postal Codes & Districts (10)
  ['Which district is postal code 018956?', /District 01.*Marina/i],
  ['Which district is postal code 238839?', /District 09.*Orchard/i],
  ['Which district is postal code 520123?', /District 18.*Tampines/i],
  ['Which district is postal code 828868?', /District 19.*Punggol/i],
  ['Which district is postal code 560123?', /District 20.*Bishan.*Ang Mo Kio/i],
  ['Which district is postal code 609601?', /District 22.*Jurong/i],
  ['Which district is postal code 730123?', /District 25.*Woodlands/i],
  ['Which district is postal code 760123?', /District 27.*Yishun.*Sembawang/i],
  ['What area is District 15 in Singapore?', /Katong.*Marine Parade/i],
  ['Which district is postal code 740123?', /not a standard Singapore postal sector/i],

  // 7. Education: Poly, ITE, AUs, Exams, Poly GPA (10)
  ['What are the 5 polytechnics in Singapore?', /SP[\s\S]*NP[\s\S]*TP[\s\S]*NYP[\s\S]*RP/],
  ['List the 6 autonomous universities in Singapore', /NUS[\s\S]*NTU[\s\S]*SMU[\s\S]*SUTD[\s\S]*SIT[\s\S]*SUSS/],
  ['How many ITE colleges are there in Singapore?', /3 colleges.*Central.*East.*West/i],
  ['How does PSLE AL scoring work?', /AL1.*AL8.*4.*32/i],
  ['What is the difference between ELR2B2 and L1R5?', /Polytechnic[\s\S]*Junior College/i],
  ['What is PFP in Singapore polytechnic?', /Polytechnic Foundation Programme.*ELMAB3/i],
  ['How does the new A-Level 70 RP rank points system work?', /70 Rank Points.*3 H2.*General Paper/i],
  ['What is the Singapore polytechnic GPA scale?', /4\.0.*B\+ = 3\.5/i],
  ['What is B+ in poly GPA?', /3\.5/],
  ['Calculate poly GPA for A, B+, B, A', /3\.63/],

  // 8. HDB, CPF, NS, COE & Local Rules (10)
  ['What is the MOP for Standard, Plus, and Prime HDB BTO flats?', /5-year MOP[\s\S]*10-year MOP/i],
  ['Can singles buy 2-room Flexi BTO across Standard Plus Prime?', /35\+.*2-room Flexi BTO/i],
  ['What are the CPF accounts in Singapore?', /OA[\s\S]*SA[\s\S]*MA[\s\S]*RA/],
  ['What happened to CPF Special Account at 55?', /Jan 2025.*55.*RA/i],
  ['How long is NS in Singapore?', /24 months.*22 months.*IPPT/i],
  ['What are the COE categories and how long is COE valid?', /10 years[\s\S]*Cat A[\s\S]*Cat E/i],
  ['Is tray return mandatory at hawker centres in Singapore?', /mandatory.*NEA/i],
  ['What is a void deck in Singapore?', /ground-floor space underneath HDB/i],
  ['What is a hawker centre in Singapore?', /UNESCO.*mandatory/i],
  ['What is a kopitiam in Singapore?', /traditional neighbourhood coffee shop/i],

  // 9. Kopi / Teh Orders & Singlish Decoder (10)
  ['What is Kopi?', /coffee.*condensed milk/i],
  ['What is Kopi O?', /coffee.*no milk.*with sugar/i],
  ['What is Kopi C?', /coffee.*evaporated milk/i],
  ['What is Kopi C Kosong Peng?', /Iced.*coffee.*evaporated milk.*no sugar/i],
  ['What is Teh O Siew Dai?', /Hot.*tea.*no milk.*less sugar/i],
  ['What is Kopi Gao Siew Dai?', /thicker.*stronger.*less sugar|less sugar.*thicker.*stronger/i],
  ['What is Yuan Yang Peng?', /Iced.*coffee mixed with tea/i],
  ['What does chope mean in Singlish?', /reserve a seat.*tissue/i],
  ['What does paiseh mean?', /embarrassed|shy|apologetic/i],
  ['What does bojio mean in Singlish?', /didn’t invite/i],

  // 10. Live / Volatile Singapore Data Anti-Hallucination Guard (10)
  ['What is the current COE price today?', /OneMotoring/i],
  ['Is it raining in Singapore right now?', /NEA|myENV/i],
  ['What is Singapore PSI air quality today?', /NEA|myENV/i],
  ['When is bus 190 arriving?', /Direction Map/i],
  ['Is there an MRT breakdown right now?', /MyTransport\.SG|SMRT|SBS Transit/i],
  ['How bad is the Woodlands Checkpoint Causeway jam now?', /OneMotoring|Checkpoint\.sg/i],
  ['What is the SGD to MYR exchange rate today?', /MAS/i],
  ['How many dengue clusters in Singapore right now?', /NEA|myENV/i],
  ['What is the Tuas checkpoint queue wait time?', /OneMotoring|Checkpoint\.sg/i],
  ['Check live bus timing for my stop', /Direction Map/i],

  // 11. Informal, Singlish, Everyday Digital SG & Extra Interchanges (20)
  ['hw much is $65++ lah', /\$77\.94/],
  ['whos sg pm now', /Lawrence Wong/],
  ['Who was Singapore founding prime minister?', /Lee Kuan Yew/],
  ['What is Kopi C Siew Dai Peng?', /Iced.*coffee.*evaporated milk.*less sugar/i],
  ['What is Teh O Kosong?', /Hot.*tea.*no milk.*no sugar/i],
  ['What does dabao mean?', /takeaway/i],
  ['What does sian mean in Singlish?', /bored|tired|fed up/i],
  ['What does shiok mean?', /awesome|satisfying|delicious/i],
  ['What does kiasu mean?', /afraid to lose|competitive/i],
  ['What does sabo mean in Singlish?', /sabotage|prank/i],
  ['What does alamak mean?', /surprise|shock|oh no/i],
  ['What are CDC vouchers and how to use them?', /Singpass.*hawkers.*supermarkets/i],
  ['What is PayNow in Singapore?', /instant.*mobile number.*NRIC|UEN/i],
  ['What is Singpass used for?', /digital identity.*GovTech/i],
  ['What is SimplyGo for MRT and bus?', /LTA.*contactless/i],
  ['Which MRT lines connect at Bishan?', /NSL.*CCL/i],
  ['Which MRT lines connect at Serangoon?', /NEL.*CCL/i],
  ['Which MRT lines connect at Woodlands?', /NSL.*TEL/i],
  ['Which MRT lines connect at Jurong East?', /NSL.*EWL/i],
  ['When is Singapore National Day?', /9 Aug(?:ust)?/i]
];

test('120-question Singapore accuracy benchmark achieves >= 99% accuracy', () => {
  assert.equal(BENCHMARK.length, 120);
  let passed = 0;
  const failures = [];
  for (const [q, expected] of BENCHMARK) {
    const res = SG.answer(q);
    if (res && typeof res.text === 'string' && expected.test(res.text)) {
      passed++;
    } else {
      failures.push({ q, got: res?.text || null, expected: String(expected) });
    }
  }
  const pct = (passed / BENCHMARK.length) * 100;
  console.log(`Singapore accuracy benchmark: ${passed}/${BENCHMARK.length} (${pct.toFixed(1)}%)`);
  if (failures.length) console.log('Failures:', failures);
  assert.ok(pct >= 99, `Expected >= 99%, got ${passed}/${BENCHMARK.length} (${pct.toFixed(1)}%): ${JSON.stringify(failures)}`);
});

test('Singapore Wikipedia query disambiguation & LLM grounding prompt', () => {
  assert.match(SG.disambiguateWikiQuery('How does ERP work?'), /Electronic Road Pricing Singapore/);
  assert.match(SG.disambiguateWikiQuery('History of Woodlands'), /Singapore/);
  assert.match(SG.disambiguateWikiQuery('What is BTO?'), /Build-To-Order HDB Singapore/);
  assert.equal(SG.disambiguateWikiQuery('How does photosynthesis work?'), 'How does photosynthesis work?');
  assert.match(SG.groundingPrompt('Tell me about Orchard Road'), /Lawrence Wong/);
  assert.match(SG.groundingPrompt('Tell me about Orchard Road'), /9%/);
  assert.equal(SG.groundingPrompt('Explain binary search trees'), '');

  // Real-life SG friend, study, burnout, GPA, and everyday budgeting guidance
  assert.match(SG.lifeAdvicePrompt('bro im burnt out from poly FYP and keep scrolling tiktok'), /active recall[\s\S]*one short, genuine sentence[\s\S]*SIT, SUSS/i);
  assert.match(SG.lifeAdvicePrompt('how to budget $300 allowance in singapore'), /hawker|canteen/i);
  assert.equal(SG.lifeAdvicePrompt('what is 2 + 2'), '');
});

