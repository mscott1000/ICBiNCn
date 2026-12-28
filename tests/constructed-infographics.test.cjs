const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const file=fs.readFileSync(`${__dirname}/../src/tampermonkey/17a-constructed-infographics.js`,'utf8');
const formatting=fs.readFileSync(`${__dirname}/../src/tampermonkey/15-log-formatting-reused-from-your-dom-tool-adapted.js`,'utf8');
function setup(data={}) {
 const c=vm.createContext({textBuilderState:{data},GM_addStyle:()=>{},escapeHtml:s=>s,norm:s=>String(s || '').replace(/\s+/g,' ').trim()});
 vm.runInContext(formatting.slice(formatting.indexOf('  const MUNICIPALITY_CONTACTS_RAW')),c);
 vm.runInContext(file,c);return c;
}
const measure=(text,size)=>Array.from(text).length*size*0.55;
test('table case entries extract full case text and explicit warrant/license statuses',()=>{
 const c=setup();
 const row=c.textBuilderInfographicCaseEntry('- 23SL-CR12345: Failed To Register Vehicle With Expired Plates - warrant - hold placed on license');
 assert.equal(row.label,'23SL-CR12345: Failed To Register Vehicle With Expired Plates');assert.equal(row.warrant,'Yes');assert.equal(row.license,'Yes');
 for(const input of ['- 123: Example - open (no warrant found)','- 123: Example - warrant - open (no warrant found)']) {
  const row=c.textBuilderInfographicCaseEntry(input);assert.equal(row.warrant,'No');assert.equal(row.license,'No');
 }
 assert.equal(c.textBuilderInfographicCaseEntry('- 123: Example - WARRANT - HOLD PLACED ON LICENSE').license,'Yes');
 assert.equal(c.textBuilderInfographicCaseEntry('- 123: Example').warrant,'—');
 assert.equal(c.textBuilderInfographicCaseEntry('Contact the clerk'),null);
});
test('court grouping preserves order, merges repeated headings, and keeps each case at its court',()=>{
 const c=setup();const groups=c.textBuilderInfographicCourtGroups('FLORISSANT MUNICIPAL\n- 1: One - warrant\nCITY OF ST. LOUIS MUNICIPAL\n- 2: Two - open (no warrant found)\nFLORISSANT MUNICIPAL\n- 3: Three - warrant');
 assert.equal(groups.length,2);assert.equal(groups[0].court,'FLORISSANT MUNICIPAL');assert.equal(groups[0].entries.map(row=>row.label).join('|'),'1: One|3: Three');assert.equal(groups[1].entries[0].label,'2: Two');
});
test('eligible and ineligible sources use only entered summaries and correct reason titles',()=>{
 const c=setup({researchType:'CanDo + Can’tDo',eligibleCases:'COURT A\n- 1: Eligible',multipleReasons:['Out of Network','Recent FTA','Repeat Attempt'],multipleOutOfNetwork:'network input',multipleRecentFta:'fta input',multipleRepeatAttempt:'repeat input'});
 const sources=c.textBuilderInfographicSources();
 assert.equal(sources.length,2);assert.equal(sources[0].sections[0].text,'COURT A\n- 1: Eligible');
 assert.equal(sources[1].sections.map(s=>s.title).join('|'),'Repeat Attempt|Recent FTA, Not a Warrant Yet|Out of TIC Network');
 assert.equal(sources[1].sections.map(s=>s.text).join('|'),'repeat input|fta input|network input');
 for(const reason of c.textBuilderInfographicReasons().filter(r=>r.path)){
  c.textBuilderState.data={researchType:reason.path,ineligibleCases:'raw input',privateAttorneyCases:'attorney input',multipleUpcomingDates:'upcoming input',remainingIneligibleCases:'remaining input'};
  const s=c.textBuilderInfographicSources()[0];assert.equal(s.type,'ineligible');assert.equal(s.sections[0].title,reason.title);
  assert.equal(s.sections[0].text,reason.upcomingOnly?'upcoming input':reason.label==='Private Attorney'?'attorney input':'raw input');
 }
 c.textBuilderState.data={researchType:'Nothing Found'};assert.equal(c.textBuilderInfographicSources().length,0);
 c.textBuilderState.data={researchType:'CanDo: Everything',eligibleCases:'eligible only'};assert.equal(c.textBuilderInfographicSources()[0].type,'eligible');
});
test('models group courts, grow for long input, and generate the correct starting steps',()=>{
 const c=setup();
 const text='FLORISSANT MUNICIPAL - (314) 921-3322\n- 1: Failed To Register Vehicle - warrant\nCITY OF ST. LOUIS MUNICIPAL\n- 2: Another Long Charge - warrant';
 const eligible=c.textBuilderInfographicModel({type:'eligible',sections:[{text}]},measure);
 assert.equal(eligible.boxes.filter(b=>b.text.includes('MUNICIPAL')).length,2);
 assert.ok(eligible.boxes.some(b=>String(b.fullText || b.text).includes('Failed To Register Vehicle')));
 assert.equal(eligible.boxes.filter(b=>b.kind==='step').map(b=>b.text).join('|'),"TIC will update you after the Court's decision");
 assert.equal(eligible.boxes.filter(b=>b.kind==='step').length,1);
 assert.equal(eligible.boxes.find(b=>b.kind==='stepsHeading').text,'Next Steps');
 const ineligible=c.textBuilderInfographicModel({type:'ineligible',sections:[{title:'Repeat Attempt',text}]},measure);
 assert.ok(ineligible.boxes.some(b=>String(b.fullText || b.text).includes('Failed To Register Vehicle')));
 assert.equal(ineligible.tables.length,2);
 assert.equal(ineligible.boxes.find(b=>b.kind==='stepsHeading').text,'Next Steps');
 const long=c.textBuilderInfographicModel({type:'ineligible',sections:[{title:'Repeat Attempt',text:Array(100).fill('- 123: Failed To Register Vehicle - warrant').join('\n')}]},measure);
 assert.ok(long.height>5000);
 for(const b of long.boxes) assert.ok(b.y+c.textBuilderInfographicBoxHeight(b,measure)<long.height);
});
test('mixed summaries finish at Address and retain their separate reason inputs',()=>{
 const ui=fs.readFileSync(`${__dirname}/../src/tampermonkey/17-ui.js`,'utf8');
 const c=vm.createContext({textBuilderState:{screen:'multipleReasonInput',data:{researchType:'CanDo + Can’tDo',multipleReasons:['Out of Network','Repeat Attempt'],multipleReasonIndex:1,multipleRepeatAttempt:'repeat',multipleOutOfNetwork:'network'}},textBuilderSet:(screen,patch)=>{c.textBuilderState.screen=screen;Object.assign(c.textBuilderState.data,patch);}});
 vm.runInContext(ui.slice(ui.indexOf('const TEXT_BUILDER_MULTIPLE_REASONS_PATH'),ui.indexOf('function textBuilderInitialState')),c);
 c.textBuilderMultipleReasonAction('confirmMultipleReasonInput');
 assert.equal(c.textBuilderState.screen,'address');assert.equal(c.textBuilderState.data.multipleRepeatAttempt,'repeat');assert.equal(c.textBuilderState.data.multipleOutOfNetwork,'network');assert.equal(c.textBuilderState.data.ineligibleCases,undefined);
});

test('ineligible steps start with one field, reflow without overlaps, and retain locked case content',()=>{
 const c=setup();const model=c.textBuilderInfographicModel({type:'ineligible',sections:[{title:'Repeat Attempt',text:'- 123: Register Vehicle - warrant'}]},measure);
 assert.equal(model.boxes.filter(b=>b.kind==='step').length,1);
 assert.equal(model.boxes.find(b=>b.kind==='step').text,'Contact the Court clerk for the above');
 const original=JSON.stringify(model.boxes.filter(b=>b.kind!=='step'));
 model.boxes.find(b=>b.kind==='step').text=Array(40).fill('Long next step entry').join('\n');
 model.boxes.push({id:'another',text:'Second step',kind:'step',x:44,y:0,width:712,size:23,bold:false});
 c.textBuilderInfographicReflow(model,measure);
 const steps=model.boxes.filter(b=>b.kind==='step');
 assert.ok(steps[1].y>steps[0].y+c.textBuilderInfographicBoxHeight(steps[0],measure));
 assert.ok(model.height>steps[1].y+c.textBuilderInfographicBoxHeight(steps[1],measure));
 assert.equal(c.textBuilderInfographicRules(model).length,1);
 assert.equal(JSON.stringify(model.boxes.filter(b=>b.kind!=='step')),original);
});

test('approved ineligible format has a title underline and only a wide next-step demarcation',()=>{
 const c=setup();const model=c.textBuilderInfographicModel({type:'ineligible',sections:[{title:'Repeat Attempt',text:'FLORISSANT MUNICIPAL\n- 123: Register Vehicle - warrant'},{title:'Out of TIC Network',text:'OTHER MUNICIPAL COURT\n- 234: Other charge - warrant'}]},measure);
 const title=model.boxes.find(b=>b.kind==='heading');
 assert.equal(title.size,44);assert.equal(model.boxes.find(b=>b.kind==='subheading').size,36);
 assert.ok(model.boxes.some(b=>b.kind==='court'));
 const lines=c.textBuilderInfographicDecorations(model,measure);
 assert.equal(lines.length,3); // case-title underline, section separator, next-step demarcation
 const demarcation=lines.find(line=>line.y===model.caseBottom+122);
 assert.equal(demarcation.x1,44);assert.equal(demarcation.x2,916);
 const stepsTitle=model.boxes.find(b=>b.kind==='stepsHeading');
 assert.ok(!lines.some(line=>line.y===stepsTitle.y+c.textBuilderInfographicBoxHeight(stepsTitle,measure)+5));
 assert.ok(lines.some(line=>line.y===title.y+c.textBuilderInfographicBoxHeight(title,measure)+5));
});

test('eligible layout preserves full source data and uses the approved headings and editable defaults',()=>{
 const c=setup();const source={type:'eligible',sections:[{text:'FLORISSANT MUNICIPAL\n- 123: Register Vehicle Without Valid Plates - warrant\nCITY OF ST. LOUIS MUNICIPAL\n- 234: Other charge - warrant'}]};
 const model=c.textBuilderInfographicModel(source,measure);
 assert.equal(model.boxes.find(b=>b.kind==='heading').text,'Cases we CAN request');
 assert.equal(model.boxes.find(b=>b.kind==='heading').size,44);
 assert.equal(model.boxes.find(b=>b.kind==='stepsHeading').text,'Next Steps');
 assert.equal(model.boxes.find(b=>b.kind==='stepsHeading').size,38);
 assert.equal(model.boxes.filter(b=>b.kind==='step').length,1);
 assert.equal(model.boxes.filter(b=>b.kind==='court').length,2);
 assert.ok(model.boxes.some(b=>String(b.fullText || b.text).includes('Register Vehicle Without Valid Plates')));
 assert.equal(model.tables.length,2);
 const rules=c.textBuilderInfographicDecorations(model,measure);
 assert.ok(rules.some(line=>line.y===model.caseBottom+122));
 assert.equal(rules.length,2);
 const locked=JSON.stringify(model.boxes.filter(b=>b.kind!=='step'));
 model.boxes.find(b=>b.kind==='step').text='Send request';
 c.textBuilderInfographicReflow(model,measure);
 assert.equal(JSON.stringify(model.boxes.filter(b=>b.kind!=='step')),locked);
});

test('bundled Inter is the font used by preview and export, and failed loads cannot use a fallback',async()=>{
 const bytes=fs.readFileSync(`${__dirname}/../assets/fonts/Inter-Variable.ttf`);
 const embedded=file.match(/const TEXT_BUILDER_INTER_BASE64 = '([^']+)'/)[1];
 assert.deepEqual(Buffer.from(embedded,'base64'),bytes);
 assert.ok(bytes.length>100000);
 const c=vm.createContext({GM_addStyle:()=>{},atob:s=>Buffer.from(s,'base64').toString('binary'),FontFace:class{load(){return Promise.reject(new Error('font load failed'));}}});
 vm.runInContext(file,c);
 assert.match(c.textBuilderInfographicFontStyle(44,true),/TICInfographicInter/);
 assert.equal(c.textBuilderInfographicCanvasFont(44,true),'700 44px TICInfographicInter, sans-serif');
 await assert.rejects(c.textBuilderLoadInfographicFont(),/font load failed/);
 assert.throws(()=>c.textBuilderInfographicMeasure(),/not finished loading/);
});

test('case tables truncate data to exactly one line while retaining full source data',()=>{
 const c=setup();for(const type of ['eligible','ineligible']){
 const full='123: '+('A long charge description '.repeat(15));
 const model=c.textBuilderInfographicModel({type,sections:[{text:'FLORISSANT MUNICIPAL\n- '+full+'- warrant - hold placed on license'}]},measure);
 const table=model.tables[0];assert.equal(table.widths.length,type==='eligible'?1:3);
 const cell=table.boxes.find(b=>b.kind==='tableCell');assert.ok(cell.text.endsWith('...'));assert.equal(c.textBuilderInfographicLines(cell,measure).length,1);assert.ok(measure(cell.text,cell.size,false)<=cell.width);assert.ok(cell.fullText.startsWith('123: A long charge description'));
 assert.equal(table.rows[1].height,64);assert.ok(model.caseBottom>table.y+table.height);
 }
});
test('table headers are vertically centered, keep the case label left aligned, and fit status labels on one line',()=>{
 const c=setup();const table=c.textBuilderInfographicTable([{label:'123: Charge',warrant:'Yes',license:'No'}],100,measure,0);
 const header=table.rows[0];const cells=table.boxes.slice(0,3);
 assert.equal(cells[0].center,false);assert.equal(cells[1].center,true);assert.equal(cells[2].center,true);
 for(const box of cells) {assert.equal(c.textBuilderInfographicLines(box,measure).length,1);assert.equal(box.y,header.y+(header.height-c.textBuilderInfographicBoxHeight(box,measure))/2);}
 const model={tables:[table]};assert.ok(!c.textBuilderInfographicTableSvg(model).includes('#e5ebe8'));assert.ok(!c.textBuilderInfographicTableSvg(model).includes('#f8faf9'));
 const fills=[];const ctx={beginPath(){},moveTo(){},lineTo(){},stroke(){},strokeRect(){},fillRect(){fills.push(this.fillStyle);}};
 c.textBuilderInfographicDrawTables(ctx,model);assert.equal(fills.join(','),'#ffffff,#ffffff');
});

test('ellipsis reserves its own width and short or exactly fitting entries remain intact',()=>{
 const c=setup();const width=s=>Array.from(s).length;
 assert.equal(c.textBuilderInfographicFitLine('123: Short',10,21,false,width),'123: Short');
 assert.equal(c.textBuilderInfographicFitLine('123: Short',9,21,false,width),'123: S...');
 assert.equal(c.textBuilderInfographicFitLine('😀😀😀😀😀😀',5,21,false,width),'😀😀...');
});
test('pipe-prefixed clerk metadata belongs beneath the court header, never in a case cell',()=>{
 const c=setup();const clerk='| Court Clerk: (314) 615-1539 |';const court='ST. LOUIS COUNTY CIRCUIT, DIV 39 - Judge KELLY SNYDER';
 const groups=c.textBuilderInfographicCourtGroups(court+'\n'+clerk+'\n- 123: Charge - warrant');
 assert.equal(groups[0].details[0],clerk);assert.equal(groups[0].entries.length,1);assert.equal(c.textBuilderInfographicCaseEntry(clerk),null);
 const m=c.textBuilderInfographicModel({type:'ineligible',sections:[{text:court+'\n'+clerk+'\n- 123: Charge - warrant'}]},measure);
 const i=m.boxes.findIndex(b=>b.kind==='court');assert.equal(m.boxes[i+1].kind,'courtDetail');assert.equal(m.boxes[i+1].text,clerk);assert.ok(m.boxes[i+1].y>m.boxes[i].y);
 assert.ok(!m.tables[0].boxes.some(b=>b.text.includes('Court Clerk')));
});
test('upcoming dates retain full date/time/case text and repeat the location for multiple dates',()=>{
 const c=setup();const first='11/20/2026; 9:00 AM (for 123, 456)';const second='12/01/2026; 1:30 PM (for 789)';const third='12/15/2026; 8:00 AM (for 101)';
 const text='FLORISSANT MUNICIPAL\n- 123: Charge - warrant\nUpcoming Court Dates:\nST. LOUIS COUNTY CIRCUIT, DIV 39\n'+first+'\n'+second+'\nCITY OF ST. LOUIS MUNICIPAL\n'+third;
 const split=c.textBuilderInfographicSplitUpcoming(text);assert.equal(split.dates.length,3);assert.equal(split.dates[0].date,first);assert.equal(split.dates[1].location,split.dates[0].location);assert.equal(split.dates[2].location,'CITY OF ST. LOUIS MUNICIPAL');
 const m=c.textBuilderInfographicModel({type:'ineligible',sections:[{title:'Repeat Attempt',text}]},measure);
 const table=m.tables.find(t=>t.kind==='upcoming');assert.equal(table.boxes.slice(0,2).map(b=>b.text).join('|'),'Court Date|Location');assert.equal(table.rows.length,4);assert.equal(table.boxes[2].text,first);assert.equal(table.boxes[4].text,second);assert.equal(table.boxes[6].text,third);assert.ok(!table.boxes[2].singleLine);
 assert.equal(m.boxes.filter(b=>b.text==='Upcoming Court Dates').length,1);assert.equal(m.tables.find(t=>t.kind==='ineligible').rows.length,2);assert.ok(m.caseBottom>table.y+table.height);
 const only=c.textBuilderInfographicModel({type:'ineligible',sections:[{text:'Upcoming Court Dates:'}]},measure);assert.equal(only.tables[0].kind,'upcoming');
});

test('Fresh Start Friday uses its fixed two-line heading and keeps marker cases in the status table',()=>{
 const c=setup();const marker='ST. LOUIS COUNTY MUNICIPAL - (314) 615-8760 | FRESH START FRIDAYS*';
 const text=marker+'\n- 123: Charge one - warrant - hold placed on license\n- 456: Charge two - open (no warrant found)';
 for(const researchType of ['Can’tDo: Fresh Start Friday',"Can'tDo: Multiple Reasons",'CanDo + Can’tDo']) {
  c.textBuilderState.data={researchType,ineligibleCases:text,multipleReasons:['Fresh Start Friday','Out of Network'],multipleFreshStartFriday:text,multipleOutOfNetwork:'OTHER COURT\n- 789: Charge three - warrant'};
  const source=c.textBuilderInfographicSources().find(s=>s.type==='ineligible');
  const section=source.sections.find(s=>s.fixedCourtHeader);
  assert.equal(section.title,'St. Louis County Municipal Court\n| Fresh Start Fridays - (314) 615-8760 |');
  const m=c.textBuilderInfographicModel(source,measure);
  assert.ok(m.boxes.some(b=>b.kind==='subheading' && b.text===section.title));
  assert.ok(!m.boxes.some(b=>b.kind==='court' && b.text.includes('FRESH START FRIDAYS')));
  assert.ok(!m.boxes.some(b=>b.kind==='tableCell' && b.text.includes('FRESH START FRIDAYS')));
  const cases=m.tables[0].boxes.slice(3);assert.equal(cases[0].text,'123: Charge one');assert.equal(cases[1].text,'Yes');assert.equal(cases[2].text,'Yes');assert.equal(cases[3].text,'456: Charge two');assert.equal(cases[4].text,'No');assert.equal(cases[5].text,'No');
  if(researchType!=='Can’tDo: Fresh Start Friday') {assert.ok(m.boxes.some(b=>b.text==='Out of TIC Network'));assert.ok(m.boxes.some(b=>b.kind==='court' && b.text==='OTHER COURT'));}
 }
});

test('wider images preserve status-column widths and use smaller case text with a grey ineligible panel',()=>{
 const c=setup();
 for (const type of ['eligible','ineligible']) {
  const model=c.textBuilderInfographicModel({type,sections:[{text:'COURT A\n- 123: Example charge - warrant - hold placed on license'}]},measure);
  assert.equal(model.width,800*1.2);
  const table=model.tables[0];assert.equal(table.width,872);
  if(type==='eligible') assert.deepEqual(Array.from(table.widths),[872]);
  else assert.deepEqual(Array.from(table.widths),[520,184,168]);
  assert.ok(table.boxes.filter(b=>b.kind==='tableCell').every(b=>b.size===18));
  c.textBuilderInfographicMeasure=()=>measure;
  const svg=c.textBuilderInfographicSvg(model,false);
  assert.ok(svg.includes('width="924"'));assert.ok(svg.includes(type==='eligible'?'#eff9ef':'#f3f4f5'));
 }
});

test('private-attorney sections list full title-cased names once below their cases in every path',()=>{
 const c=setup();
 const cases="FLORISSANT MUNICIPAL - (314) 921-3322\n- 250344738: Defective Equipment - warrant, attorney MICHELLE FUNKENBUSCH\n- 250344739: Another Charge - warrant, attorney MICHELLE FUNKENBUSCH\nOTHER MUNICIPAL\n- 250344740: Third Charge - warrant, attorney JOHN A. O’NEILL-SMITH";
 for(const researchType of ['Can’tDo: Private Attorney',"Can'tDo: Multiple Reasons",'CanDo + Can’tDo']) {
  c.textBuilderState.data={researchType,privateAttorneyCases:cases,multipleReasons:['Private Attorney','Out of Network'],multiplePrivateAttorney:cases,multipleOutOfNetwork:'OTHER COURT\n- 123: Other - warrant, attorney OTHER LAWYER'};
  const source=c.textBuilderInfographicSources().find(s=>s.type==='ineligible');
  const model=c.textBuilderInfographicModel(source,measure);
  const names=model.boxes.filter(b=>b.kind==='attorney');
  assert.deepEqual(Array.from(names,b=>b.text),['Attorney Name: Michelle Funkenbusch','Attorney Name: John A. O’Neill-Smith']);
  assert.ok(names[0].y>model.tables[1].y+model.tables[1].height);
  if(researchType!=='Can’tDo: Private Attorney') assert.ok(names[1].y<model.boxes.find(b=>b.kind==='subheading' && b.text==='Out of TIC Network').y);
 }
 const blank=c.textBuilderInfographicModel({type:'ineligible',sections:[{title:'Private Attorney',text:'COURT\n- 123: Charge - warrant'}]},measure);
 assert.equal(blank.boxes.filter(b=>b.kind==='attorney').length,0);
 assert.equal(c.textBuilderInfographicCaseEntry('- 123: Charge - warrant, attorney Michelle Funkenbusch').attorney,'');
});

test('upcoming dates use the existing table and add known phones on a separate line without changing court titles',()=>{
 const c=setup({researchType:'Can’tDo: Only Upcoming Dates Found'});
 const date='12/10/2026; 9:00 AM (for CASE-123)';
 c.textBuilderState.data.multipleUpcomingDates=`Glendale Municipal Court
${date}
Holt
${date}
Court with no contact
${date}
Oakland Municipal - (314) 909-3003
${date}`;
 const standalone=c.textBuilderInfographicSources()[0];
 const only=c.textBuilderInfographicModel(standalone,measure);
 const outOfNetwork=c.textBuilderInfographicModel({type:'ineligible',sections:[{
  text:'Upcoming Court Dates:\n'+standalone.sections[0].text,title:'Out of TIC Network'
 }]},measure);
 assert.deepEqual(only.tables,outOfNetwork.tables);
 assert.equal(only.tables.length,1);
 const locations=only.tables[0].boxes.filter((_,index)=>index%2===1).map(box=>box.text).join('|');
 assert.equal(locations,'Location|Glendale Municipal Court\n(314) 909-3003|Holt\n(660) 446-3380|Court with no contact|Oakland Municipal\n(314) 909-3003');
});

test('upcoming locations retain parentheticals in titles and preserve phone formatting',()=>{
 const c=setup();
 assert.equal(c.textBuilderUpcomingLocation('Manchester Municipal - (636)207-2832'),'Manchester Municipal\n(636)207-2832');
 assert.equal(c.textBuilderUpcomingLocation('DeSoto Municipal (Operates in Jefferson County Municipal) - (636) 797-6265'),'DeSoto Municipal (Operates in Jefferson County Municipal)\n(636) 797-6265');
 assert.equal(c.textBuilderUpcomingLocation('Ste Genevieve'),'Ste Genevieve\n(573) 883-2705 ext. 1');
});

test('Fines appears on ineligible case tables only when the image has a valid fine',()=>{
 const c=setup();
 for(const value of ['1.00','12.00','123.00','1234.00']){
  assert.equal(c.textBuilderInfographicCaseEntry('- 123: Charge - warrant, '+value+' fine').fine,value);
 }
 for(const value of ['12345.00','1.0','$1.00']){
  assert.equal(c.textBuilderInfographicCaseEntry('- 123: Charge - warrant, '+value+' fine').fine,'');
 }
 for(const text of ['Charge - warrant,1.00 fine','Charge - warrant,  1.00 fine','Charge, 1.00 fine - warrant','Charge - warrant, 1.00 FINE']){
  assert.equal(c.textBuilderInfographicCaseEntry('- 123: '+text).fine,'');
 }
 const source={type:'ineligible',sections:[{text:'JOPLIN MUNICIPAL\n- 123: Charge - warrant, 15.00 fine\nHOLT ASSOCIATE CIRCUIT\n- 456: Charge - open (no warrant found)'}]};
 const [first,second]=c.textBuilderInfographicModel(source,measure).tables;
 assert.equal(first.boxes[3].text,'Fines');
 assert.equal(first.boxes[7].text,'15.00');
 assert.equal(second.boxes[3].text,'Fines');
 assert.equal(second.boxes[7].text,'');
 assert.equal(c.textBuilderInfographicModel({...source,type:'eligible'},measure).tables[0].widths.length,1);
});
test('mixed output puts the three conditional default steps only on the ineligible image',()=>{
 const c=setup({researchType:'CanDo + Can’tDo',eligibleCases:'CLAYTON MUNICIPAL\n- 1: Charge - warrant',
 multipleReasons:['Fresh Start Friday','Florissant - Ineligible'],multipleFreshStartFriday:'- 2: Charge - warrant',multipleFlorissantSeatbelt:'- 3: Resisting Arrest - open (no warrant found)'});
 const [eligible,ineligible]=c.textBuilderInfographicSources().map(source=>c.textBuilderInfographicModel(source,measure));
 assert.ok(ineligible.boxes.some(box=>box.text==='Florissant - Ineligible'));
 assert.equal(eligible.boxes.filter(box=>box.kind==='stepsHeading'||box.kind==='step').length,0);
 assert.equal(ineligible.boxes.find(box=>box.kind==='stepsHeading').text,'Next Steps');
 assert.equal(ineligible.boxes.filter(box=>box.kind==='step').map(box=>box.text).join('|'),
 "Contact the Court clerk for the above|Attend StL County Municipal's virtual docket any Friday at 10am|Follow up on the ineligible charges after we hear back on the Florissant cases we submit");
});
