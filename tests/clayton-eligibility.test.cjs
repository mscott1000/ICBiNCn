const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const read = name => fs.readFileSync(path.join(__dirname,'../src/tampermonkey',name),'utf8');
const formatting = read('15-log-formatting-reused-from-your-dom-tool-adapted.js');
function setup() {
  const c = vm.createContext({norm:s=>String(s || '').replace(/\s+/g,' ').trim()});
  vm.runInContext(formatting.slice(formatting.indexOf('  const MUNICIPALITY_CONTACTS_RAW')),c);
  return c;
}
test('CaseNet Clayton Municipal is eligible and uses existing uppercase clerk header',()=>{
  const c = setup();
  assert.equal(c.isEligibleSummaryJurisdiction('Clayton Municipal'),true);
  assert.equal(c.isEligibleSummaryJurisdiction('CLAYTON MUNICIPAL'),true);
  assert.equal(c.getMunicipalityHeaderForSummary('Clayton Municipal'),'CLAYTON MUNICIPAL - (314) 290-8441');
  assert.equal(c.isEligibleSummaryJurisdiction('St. Louis County Municipal'),false);
  assert.equal(c.isEligibleSummaryJurisdiction('Joplin Municipal'),false);
});
test('Clayton cases join eligible group while upcoming court dates remain separate',()=>{
  const c = setup();
  c.getWarrantLabelForSummary = ()=> 'warrant';
  const warrant = {location:'Clayton Municipal',charge:'Example',caseNumber:'123'};
  const upcoming = {...warrant,caseNumber:'456',nextDocketDate:'12/01/2026'};
  const groups = c.buildOrderedJurisdictionGroups([warrant,upcoming]);
  assert.equal(groups.eligibleJurisdictions.length,1);
  assert.equal(groups.eligibleJurisdictions[0].entries[0],warrant);
  assert.equal(groups.ineligibleJurisdictions[0].entries[0],upcoming);
});
test('Text Builder uses short option names and municipal labels in constructed messages',()=>{
  const ui = read('17-ui.js');
  const c = vm.createContext({textBuilderState:{data:{staff:'Staff',workflow:'initial',courts:['Clayton'],newCourtDate:'December 1'}}});
  vm.runInContext(ui.slice(ui.indexOf('const TEXT_BUILDER_STAFF'),ui.indexOf('function textBuilderInitialState')),c);
  vm.runInContext(ui.slice(ui.indexOf('function textBuilderCourtLabel'),ui.indexOf('function textBuilderLimitMessage')),c);
  vm.runInContext(ui.slice(ui.indexOf('function textBuilderOptionalBlock'),ui.indexOf('function renderTextBuilder')),c);
  vm.runInContext("textBuilderState.data = {staff:'Staff',workflow:'initial',courts:['Clayton'],newCourtDate:'December 1'}",c);
  const data = vm.runInContext('textBuilderState.data',c);
  assert.equal(vm.runInContext("TEXT_BUILDER_COURTS.includes('Clayton')",c),true);
  assert.equal(c.textBuilderCourtLabel('Clayton'),'Clayton Municipal');
  assert.equal(vm.runInContext('TEXT_BUILDER_STAFF.join(",")',c),'Anna,Dylan,Jamie,Kyle,Mason,Maya,Miranda,Tanya,Taylor');
  for(const name of ['Creve Coeur','Ferguson']){assert.equal(vm.runInContext('TEXT_BUILDER_COURTS',c).includes(name),true);assert.equal(c.textBuilderCourtLabel(name),name+' Municipal');}
  assert.match(c.textBuilderBuildMessage(), /The attached image lists the eligible courts/);
  data.workflow = 'postResearch';
  data.researchType = 'Can’tDo: Out of Network';
  assert.match(c.textBuilderBuildMessage(),/This includes:\n\nSt\. Louis County Circuit[\s\S]*Webster Groves\n\nWe were unable/);
  assert.match(c.textBuilderBuildMessage(),/\nBellerive Acres\nBridgeton\nCity of St. Louis Municipal\nClayton\nCountry Club Hills\nCreve Coeur\nFerguson\nFlorissant\nGlendale\nHillsdale\nKirkwood\nLakeshire\nManchester\nNormandy\nOakland\nRichmond Heights\nUniversity City\nWarson Woods\nWebster Groves\n/);
  for (const name of ['Glendale', 'Oakland', 'Warson Woods', 'Bellerive Acres', 'Country Club Hills', 'Hillsdale', 'Normandy']) {
    assert.equal(vm.runInContext('TEXT_BUILDER_COURTS',c).includes(name),true);
    assert.equal(c.textBuilderCourtLabel(name),name+' Municipal');
  }
  data.workflow = 'followUpNewCourtDate';
  assert.match(c.textBuilderBuildMessage(),/The Clayton Municipal Court has agreed to recall the warrant/);
});

test('Bridgeton and Lakeshire use existing clerk contacts and join eligible summary groups',()=>{
 const c=setup();c.getWarrantLabelForSummary=()=> 'warrant';
 for(const [name,phone] of [['Bridgeton','(314) 739-1145'],['Lakeshire','(314) 631-6222']]){
  const court=name+' Municipal';assert.equal(c.isEligibleSummaryJurisdiction(court),true);
  assert.ok(c.getMunicipalityHeaderForSummary(court).includes(phone));
  const row={location:court,charge:'Example',caseNumber:'123'};assert.equal(c.buildOrderedJurisdictionGroups([row]).eligibleJurisdictions[0].entries[0],row);
 }
});

test('CaseNet O Fallon spelling resolves to the existing O’Fallon contact',()=>{
  const c=setup();
  for(const name of ['O Fallon Municipal',"O'Fallon Municipal",'O’Fallon Municipal','O Fallon']) {
    assert.equal(c.getMunicipalityHeaderForSummary(name),"O'FALLON MUNICIPAL - (636) 240-8766");
  }
});


test('Creve Coeur and Ferguson follow standard municipal eligibility and upcoming-date rules',()=>{
 const c=setup();c.getWarrantLabelForSummary=()=> 'warrant';
 for(const [name,phone] of [['Creve Coeur','(314) 432-8844'],['Ferguson','(314) 524-5264']]){
  for(const suffix of [' Municipal',' Municipal Court'])assert.equal(c.isEligibleSummaryJurisdiction(name+suffix),true);
  assert.ok(c.getMunicipalityHeaderForSummary(name+' Municipal').includes(phone));
  const warrant={location:name+' Municipal',caseNumber:'123',charge:'Example'};
  const upcoming={...warrant,caseNumber:'456',nextDocketDate:'12/01/2026'};
  const groups=c.buildOrderedJurisdictionGroups([warrant,upcoming]);
  assert.equal(groups.eligibleJurisdictions[0].entries[0],warrant);
  assert.equal(groups.ineligibleJurisdictions[0].entries[0],upcoming);
 }
});

test('Glendale, Oakland and Warson Woods use existing clerk headers and municipal eligibility rules',()=>{
  const c = setup();
  c.getWarrantLabelForSummary = ()=>'warrant';
  for (const [name, header] of [
    ['Glendale', 'GLENDALE MUNICIPAL - (314) 909-3003'],
    ['Oakland', 'OAKLAND (OPERATES IN GLENDALE MUNICIPAL) - (314) 909-3003'],
    ['Warson Woods', 'WARSON WOODS (OPERATES IN GLENDALE MUNICIPAL) - (314) 909-3003'],
  ]) {
    const court = name+' Municipal';
    assert.equal(c.isEligibleSummaryJurisdiction(court),true);
    assert.equal(c.isEligibleSummaryJurisdiction(court+' Court'),true);
    assert.equal(c.getMunicipalityHeaderForSummary(court),header);
    const warrant = {location:court,caseNumber:'123',charge:'Example'};
    const upcoming = {...warrant,caseNumber:'456',nextDocketDate:'12/01/2026'};
    const groups = c.buildOrderedJurisdictionGroups([warrant,upcoming]);
    assert.equal(groups.eligibleJurisdictions[0].entries[0],warrant);
    assert.equal(groups.ineligibleJurisdictions[0].entries[0],upcoming);
  }
});

test('name-search summary uses the Holt contact only for the exact location',()=>{
  const c = setup();
  c.getWarrantLabelForSummary = ()=>'warrant';
  const contact = 'HOLT ASSOCIATE CIRCUIT - (660) 446-3380';
  for(const location of ['Holt','HOLT','Holt Municipal','Holt County','Holt Associate Circuit']){
    const row = {location,caseNumber:'123',charge:'Example'};
    const groups = c.buildOrderedJurisdictionGroups([row]);
    const summary = c.buildJurisdictionSummarySections(groups.ineligibleJurisdictions).sections.join('\n');
    assert.equal(summary.includes(contact),location==='Holt',location);
  }
});

test('name-search summaries resolve the Case.net DeSoto and Ste Genevieve location names',()=>{
  const c = setup();
  c.getWarrantLabelForSummary = ()=>'warrant';
  for(const [location,header] of [
    ['DeSoto Municipal','DESOTO MUNICIPAL (OPERATES IN JEFFERSON COUNTY MUNICIPAL) - (636) 797-6265'],
    ['Ste Genevieve','STE GENEVIEVE - (573) 883-2705 ext. 1'],
  ]){
    const row = {location,caseNumber:'123',charge:'Example'};
    const groups = c.buildOrderedJurisdictionGroups([row]);
    const summary = c.buildJurisdictionSummarySections(groups.ineligibleJurisdictions).sections;
    assert.equal(summary[0],header);
  }
});

test('new eligible Normandy-area courts retain their existing contact headers',()=>{
  const c=setup();
  c.getWarrantLabelForSummary=()=>'warrant';
  for(const [name,header] of [
    ['Bellerive Acres','BELLERIVE ACRES (OPERATES IN NORMANDY MUNICIPAL) - (314) 385-3300'],
    ['Country Club Hills','COUNTRY CLUB HILLS (OPERATES IN NORMANDY MUNICIPAL) - (314) 385-3300 EXT. 3029'],
    ['Hillsdale','HILLSDALE (OPERATES IN NORMANDY MUNICIPAL) - (314) 385-3300 EXT. 3029'],
    ['Normandy','NORMANDY MUNICIPAL - (314) 385-3300 EXT. 3029'],
  ]){
    for(const suffix of ['', ' Municipal', ' Municipal Court']){
      const location=name+suffix;
      const row={location,caseNumber:'123',charge:'Example'};
      assert.equal(c.buildOrderedJurisdictionGroups([row]).eligibleJurisdictions[0]?.entries[0],row);
      assert.equal(c.getMunicipalityHeaderForSummary(location),header);
    }
  }
});

test('Florissant keeps seatbelt violations eligible and groups the five excluded charge titles',()=>{
  const c = setup();
  c.getWarrantLabelForSummary = ()=> 'warrant';
  const charges = ['Resisting Arrest','Domestic Assault',
    'Miscellaneous Obstructing Police','Miscellaneous License/Permit Violation','Miscellaneous Ordinance Violation'];
  const excluded = charges.map((chargeDescription,index)=>({
    location:'Florissant Municipal',caseNumber:String(100+index),chargeDescription
  }));
  const eligible = [
    {location:'Florissant Municipal',caseNumber:'200',chargeDescription:'Speeding'},
    {location:'Florissant Municipal',caseNumber:'201',chargeDescription:'Domestic Assault Amendment'},
    {location:'Florissant Municipal',caseNumber:'203',chargeDescription:'Seat Belt Violation - Other'},
    {location:'Clayton Municipal',caseNumber:'202',chargeDescription:'Resisting Arrest'}
  ];
  const groups = c.buildOrderedJurisdictionGroups([...excluded,...eligible]);
  assert.deepEqual(Array.from(groups.eligibleJurisdictions.flatMap(group=>group.entries)),eligible);
  assert.deepEqual(Array.from(groups.ineligibleJurisdictions.flatMap(group=>group.entries)),excluded);
  const {sections} = c.buildJurisdictionSummarySections(groups.ineligibleJurisdictions);
  assert.equal(sections[0],'FLORISSANT INELIGIBLE CHARGES - (314) 921-3322');
  for (const entry of excluded) assert.ok(sections.some(line=>line.includes(entry.chargeDescription)));
});
