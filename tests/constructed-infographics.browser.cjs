// Run with node tests/constructed-infographics.browser.cjs (Playwright + Chromium).
const {chromium}=require('playwright');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'../src/tampermonkey',f),'utf8');
(async()=>{
 const browser=await chromium.launch({headless:true,...(fs.existsSync('/usr/bin/chromium')?{executablePath:'/usr/bin/chromium'}:{}),args:['--no-sandbox']});
 try {
 const page=await browser.newPage({viewport:{width:1440,height:1000}});
 await page.route('https://www.courts.mo.gov/**',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><html><body></body></html>'}));
 await page.goto('https://www.courts.mo.gov/casenet/');
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const ui=read('17-ui.js');
 const formatting=read('15-log-formatting-reused-from-your-dom-tool-adapted.js');
 const css=ui.slice(ui.indexOf('GM_addStyle(`')+13,ui.indexOf('`);'));
 await page.setContent(`<style>${css}</style><div id="moJsonDock" class="moTextBuilderDock" style="position:static;transform:none;width:1100px;height:800px"><div id="moJsonTitle"></div><div id="moJsonContent" class="moContentStretch moTextBuilderContent" style="flex:1;min-height:0"></div></div><div id="moJsonTextBuilderPanel"><div id="moJsonTextBuilderBody"></div></div>`);
 await page.addScriptTag({content:`
 const dock=document.getElementById('moJsonDock'), $content=document.getElementById('moJsonContent'),textBuilderPanel=document.getElementById('moJsonTextBuilderPanel'),textBuilderBody=document.getElementById('moJsonTextBuilderBody');
 let appView='text';let textBuilderState={screen:'researchType',history:[],data:{workflow:'postResearch',staff:'Anna',courts:['Florissant']}};
 ${ui.match(/^const TEXT_BUILDER_STAFF = .*;$/m)[0]}
 ${ui.match(/^const TEXT_BUILDER_COURTS = .*;$/m)[0]}
 function escapeHtml(s){return String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');}
 function GM_addStyle(css){const s=document.createElement('style');s.textContent=css;document.head.append(s);}
 function norm(s){return String(s || '').replace(/\\s+/g,' ').trim();}
 ${formatting.slice(formatting.indexOf('  const MUNICIPALITY_CONTACTS_RAW'))}
 function uiStatus(s){window.lastStatus=s;}function GM_setClipboard(s){window.copiedText=s;}
 ${ui.slice(ui.indexOf('const TEXT_BUILDER_MULTIPLE_REASONS_PATH'),ui.indexOf('function positionTextBuilderPanel()'))}
 ${read('17a-constructed-infographics.js')}
 ${read('19-buttons.js').slice(read('19-buttons.js').indexOf("dock.addEventListener('click',(e) => {const action = e?.target?.dataset?.tbAction;"),read('19-buttons.js').indexOf("\n\n  dock.addEventListener('input'"))}
 dock.addEventListener('input',e=>{if(e.target.dataset.tbInput)textBuilderState.data[e.target.dataset.tbInput]=e.target.value;});
 renderTextBuilder();
 `});
 const action=async(a,v)=>{const selector=v?`[data-tb-action="${a}"][data-tb-value="${v}"]`:`[data-tb-action="${a}"]`;await page.locator(selector).click();};
 const eligible='FLORISSANT MUNICIPAL - (314) 921-3322\n- 100: Failed To Register Vehicle - warrant\nCITY OF ST. LOUIS MUNICIPAL\n- 200: Speeding - warrant';
 const dockBox=page.locator('#moJsonDock');
 const content=page.locator('#moJsonContent');
 await page.evaluate(()=>{textBuilderState.screen='staff';renderTextBuilder();});
 const staffGrid=page.locator('.moTextBuilderStaffBlock');
 const staffStyle=await staffGrid.locator('button').first().evaluate(node=>{
  const style=getComputedStyle(node);
  return [style.fontSize,style.paddingTop,style.paddingBottom];
 });
 assert.deepEqual(staffStyle,['21px','11px','11px']);
 for(const [width,height] of [[1100,576],[420,480]]){
  await dockBox.evaluate((dock,[w,h])=>{dock.style.width=w+'px';dock.style.height=h+'px';},[width,height]);
  const staff=await staffGrid.locator('button').evaluateAll(nodes=>nodes.map(node=>{
   const {x,y}=node.getBoundingClientRect();
   return {x,y,name:node.textContent};
  }));
  assert.equal(staff.map(button=>button.name).join(','),'Anna,Dylan,Jamie,Kyle,Mason,Maya,Miranda,Tanya,Taylor');
  assert.equal(new Set(staff.map(button=>button.x)).size,3);
  assert.equal(new Set(staff.map(button=>button.y)).size,3);
  assert.ok(await content.evaluate(node=>node.scrollHeight<=node.clientHeight));
 }
 await action('chooseStaff','Anna');
 const replyOptions=page.locator('.moTextBuilderResearchBlock');
 for(const [width,height] of [[1100,576],[420,480]]){
  await dockBox.evaluate((dock,[w,h])=>{dock.style.width=w+'px';dock.style.height=h+'px';},[width,height]);
  const pane=await replyOptions.boundingBox();
  const buttons=await replyOptions.locator('button').evaluateAll(nodes=>nodes.map(node=>node.getBoundingClientRect().toJSON()));
  assert.equal(buttons.length,3);
  assert.ok(buttons.every(({x,width})=>Math.abs(x+width/2-(pane.x+pane.width/2))<1));
  assert.ok(buttons.every(({top},i)=>i===0 || top>buttons[i-1].bottom));
  assert.ok(Math.abs((buttons[0].top+buttons[2].bottom)/2-(pane.y+pane.height/2))<1);
 }
 await action('chooseResearchType','CanDo + Can’tDo');
 const grid=page.locator('.moTextBuilderCourtPicker');
 assert.equal(await grid.locator('.moTextBuilderOptions').evaluate(node=>getComputedStyle(node).paddingBlockStart),'5px');
 for(const [width,height] of [[1100,576],[420,480]]){
  await dockBox.evaluate((dock,[w,h])=>{dock.style.width=w+'px';dock.style.height=h+'px';},[width,height]);
  const [scrollHeight,clientHeight]=await grid.evaluate(node=>[node.scrollHeight,node.clientHeight]);
  assert.ok(scrollHeight<=clientHeight,`Court picker at ${width}×${height}: ${scrollHeight}px of content in ${clientHeight}px`);
  assert.ok(await content.evaluate(node=>node.scrollHeight<=node.clientHeight));
  const buttons=await grid.locator('button').evaluateAll(nodes=>nodes.map(node=>{
   const {x,y,width,height}=node.getBoundingClientRect();
   return {x,y,width,height,label:node.textContent,align:getComputedStyle(node).textAlign};
  }));
  assert.equal(buttons.length,21);
  const bottomInset=await grid.evaluate(node=>{
   const options=node.querySelector('.moTextBuilderOptions');
   return node.getBoundingClientRect().bottom-options.getBoundingClientRect().bottom;
  });
  assert.ok(bottomInset>=0 && bottomInset<=14,`Court picker bottom inset: ${bottomInset}px`);
  assert.deepEqual(buttons.slice(0,2).map(b=>b.label),['St. Louis County Circuit','City of St. Louis Circuit']);
  assert.equal(buttons[0].y,buttons[1].y);
  assert.ok(Math.abs(buttons[0].width-buttons[1].width)<0.1);
  assert.ok(buttons[1].x>buttons[0].x);
  const circuitGap=buttons[2].y-buttons[0].y-buttons[0].height;
  const municipalGap=buttons[5].y-buttons[2].y-buttons[2].height;
  assert.ok(municipalGap>0 && Math.abs(circuitGap-4*municipalGap)<0.1);
  for(let index=2;index<buttons.length;index+=3){
   const row=buttons.slice(index,index+3);
   assert.ok(row[0].y>buttons[index-1].y);
   assert.ok(row.every(b=>b.y===row[0].y && Math.abs(b.width-row[0].width)<0.1));
   assert.ok(row.every((button,i)=>i===0 || button.x>row[i-1].x));
  }
  assert.ok(buttons.every(b=>b.align==='center' && Math.abs(b.height-buttons[0].height)<0.1));
 }
 await dockBox.evaluate(dock=>{dock.style.width='1100px';dock.style.height='800px';});
 await action('toggleCourt','Florissant');
 await action('toggleCourt','City of St. Louis Municipal');
 await action('confirmCourts');
 await page.locator('[data-tb-input="eligibleCases"]').fill(eligible);await action('confirmEligible');
 await action('toggleMultipleReason','Repeat Attempt');await action('toggleMultipleReason','Recent FTA');await action('confirmMultipleReasons');
 await page.locator('[data-tb-input="multipleRepeatAttempt"]').fill('ST. LOUIS COUNTY CIRCUIT, DIV 39 - Judge KELLY SNYDER\n| Court Clerk: (314) 615-1539 |\n- 300: Failed To Register Vehicle With A Very Long Charge Description - warrant - hold placed on license\nUpcoming Court Dates:\nST. LOUIS COUNTY CIRCUIT, DIV 39\n11/20/2026; 9:00 AM (for 300, 301)\n12/01/2026; 1:30 PM (for 302)\nCITY OF ST. LOUIS MUNICIPAL\n12/15/2026; 8:00 AM (for 400)');await action('confirmMultipleReasonInput');
 await page.locator('[data-tb-input="multipleRecentFta"]').fill('CITY OF ST. LOUIS MUNICIPAL\n- 400: Failure To Maintain Insurance - open (no warrant found)');await action('confirmMultipleReasonInput');
 // Hold the local font load to prove no fallback-font image is generated first.
 await page.evaluate(()=>{
   const NativeFontFace=window.FontFace;
   window.FontFace=function(...args){const face=new NativeFontFace(...args);if(args[0]!=='TICInfographicInter')return face;const load=face.load.bind(face);face.load=async()=>{await new Promise(resolve=>window.releaseInfographicFont=resolve);return load();};return face;};
 });
 await action('chooseAddress','Need Address');
 assert.equal(await page.locator('.moInfographicCard').count(),0);
 assert.ok((await page.locator('.moInfographicFontStatus').innerText()).includes('Loading'));
 await page.evaluate(()=>window.releaseInfographicFont());
 await page.locator('[data-info-type="eligible"]').waitFor();
 assert.ok(await page.evaluate(()=>textBuilderInterReady && document.fonts.check('700 44px TICInfographicInter')));
 const fontWidths=await page.evaluate(()=>{const ctx=document.createElement('canvas').getContext('2d');ctx.font=textBuilderInfographicCanvasFont(44,true);const inter=ctx.measureText('Cases we CANNOT request').width;ctx.font='700 44px Arial';return {inter,arial:ctx.measureText('Cases we CANNOT request').width};});
 assert.ok(Math.abs(fontWidths.inter-fontWidths.arial)>1,'Inter must be loaded, not an Arial fallback');
 // Host pages can style SVG text and textarea elements, including with important rules.
 await page.addStyleTag({content:'svg text, svg tspan, .moInfographicStep { font-family: Georgia, serif !important; font-size: 12px !important; font-weight: 400 !important; font-style: italic !important; letter-spacing: 3px !important; text-transform: uppercase !important; }'});
 for(const type of ['eligible','ineligible']) {
  const typography=await page.locator(`[data-info-type="${type}"] svg text`).first().evaluate(el=>{const text=getComputedStyle(el),span=getComputedStyle(el.querySelector('tspan'));return [text,span].map(s=>({family:s.fontFamily,size:s.fontSize,weight:s.fontWeight,style:s.fontStyle,spacing:s.letterSpacing,transform:s.textTransform}));});
  for(const style of typography){assert.match(style.family,/TICInfographicInter/);assert.equal(style.size,'44px');assert.equal(style.weight,'700');assert.equal(style.style,'normal');assert.ok(['normal','0px'].includes(style.spacing));assert.equal(style.transform,'none');}
  if(type==='ineligible'){
   const fieldStyle=await page.locator(`[data-info-type="${type}"] [data-info-step]`).first().evaluate(el=>({family:getComputedStyle(el).fontFamily,size:getComputedStyle(el).fontSize,weight:getComputedStyle(el).fontWeight}));
   assert.match(fieldStyle.family,/TICInfographicInter/);assert.equal(fieldStyle.size,'23px');assert.equal(fieldStyle.weight,'400');
  }
 }
 assert.equal(await page.locator('.moInfographicCard').count(),2);
 assert.ok(!(await page.locator('#moTextBuilderConstructed').inputValue()).includes('Failed To Register Vehicle'));
 await page.locator('#moTextBuilderConstructed').fill('Edited message for client');
 await action('copyEditedMessage','main');assert.equal(await page.evaluate(()=>window.copiedText),'Edited message for client');
 const eligibleCard=page.locator('[data-info-type="eligible"]');const ineligibleCard=page.locator('[data-info-type="ineligible"]');
 for(const [card,headers,count] of [[eligibleCard,['Case Number'],2],[ineligibleCard,['Case Number','Warrant Found?','License Hold?'],3]]){assert.equal(await card.locator('[data-info-table]').count(),count);for(const title of headers)assert.equal(await card.locator('svg text').evaluateAll((nodes,title)=>nodes.filter(node=>node.getAttribute('aria-label')===title).length,title),2);}
 assert.equal(await eligibleCard.locator('text[aria-label="Warrant Found?"]').count(),0);
 assert.equal(await eligibleCard.locator('text[aria-label="License Hold?"]').count(),0);
 const newData=await page.evaluate(()=>{const m=textBuilderState.data.infographicDrafts.ineligible.model;return {upcoming:m.tables.find(t=>t.kind==='upcoming').boxes.map(b=>b.text),clerk:m.boxes.find(b=>b.kind==='courtDetail').text,cases:m.tables.filter(t=>t.kind==='ineligible').flatMap(t=>t.boxes.filter(b=>b.singleLine).map(b=>({text:b.text,width:b.width,size:b.size})))}});
 for(const text of ['Repeat Attempt','Recent FTA, Not a Warrant Yet','Upcoming Court Dates']) assert.equal(await ineligibleCard.locator('svg text').evaluateAll((nodes,text)=>nodes.find(node=>node.getAttribute('aria-label')===text).getAttribute('text-anchor'),text),'middle');
 assert.equal(newData.upcoming[0],'Court Date');assert.equal(newData.upcoming[1],'Location');assert.equal(newData.upcoming[2],'11/20/2026; 9:00 AM (for 300, 301)');assert.equal(newData.upcoming[3],newData.upcoming[5]);assert.ok(newData.clerk.startsWith('| Court Clerk:'));
 assert.ok(newData.cases[0].text.endsWith('...'));
 assert.ok(await page.evaluate(()=>Object.values(textBuilderState.data.infographicDrafts).every(d=>d.model.tables.filter(t=>t.kind!=='upcoming').every(t=>t.boxes.filter(b=>b.singleLine).every(b=>textBuilderInfographicLines(b,textBuilderInfographicMeasure()).length===1 && textBuilderInfographicMeasure()(b.text,b.size,b.bold)<=b.width)))));
 const headersFit=await page.evaluate(()=>Object.values(textBuilderState.data.infographicDrafts).every(draft=>draft.model.tables.every(table=>table.boxes.slice(0,table.widths.length).every(cell=>textBuilderInfographicLines(cell,textBuilderInfographicMeasure()).length===1 && Math.abs(cell.y-(table.y+(table.rows[0].height-textBuilderInfographicBoxHeight(cell,textBuilderInfographicMeasure()))/2))<0.01))));
 assert.ok(headersFit);
 for(const card of [eligibleCard,ineligibleCard]){
  const fills=await card.locator('[data-info-table] rect').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('fill')));assert.ok(fills.every(fill=>fill==='#ffffff'||fill==='none'));
  assert.equal(await card.locator('text[aria-label="Case Number"]').first().getAttribute('text-anchor'),null);
  for(const title of (card===eligibleCard?[]:['Warrant Found?','License Hold?']))assert.equal(await card.locator('text').evaluateAll((nodes,title)=>nodes.find(node=>node.getAttribute('aria-label')===title).getAttribute('text-anchor'),title),'middle');
 }
 const tableData=await page.evaluate(()=>textBuilderState.data.infographicDrafts.ineligible.model.tables.map(t=>t.boxes.slice(3).map(b=>b.text)));
 assert.equal(tableData[0][1],'Yes');assert.equal(tableData[0][2],'Yes');assert.equal(tableData[1][1],'No');assert.equal(tableData[1][2],'No');

 assert.equal(await page.locator('.moConstructedImages > h3').count(),0);
 assert.equal(await ineligibleCard.locator(':scope > h3').count(),0);
 assert.equal(await ineligibleCard.evaluate(el=>getComputedStyle(el).borderTopWidth),'0px');
 assert.equal(await ineligibleCard.evaluate(el=>getComputedStyle(el).paddingTop),'0px');
 assert.equal(await ineligibleCard.locator('[data-info-edit], [data-info-box]').count(),0);
 assert.deepEqual(await ineligibleCard.locator('.moInfographicTools button').allTextContents(),['Add next step','Copy Image','Download as JPG']);
 assert.equal(await ineligibleCard.locator('[data-info-step]').count(),1);
 const lockedBefore=await page.evaluate(()=>JSON.stringify(textBuilderState.data.infographicDrafts.ineligible.model.boxes.filter(b=>b.kind!=='step')));
 await ineligibleCard.locator('[data-info-step]').fill('Call the clerk');
 await ineligibleCard.locator('[data-info-action="addStep"]').click();
 assert.equal(await ineligibleCard.locator('[data-info-step]').count(),2);
 await ineligibleCard.locator('[data-info-step]').nth(1).fill('Bring requested documents\nConfirm the date');
 assert.equal(await ineligibleCard.locator('[data-info-step]').first().inputValue(),'Call the clerk');
 assert.equal(await page.evaluate(()=>JSON.stringify(textBuilderState.data.infographicDrafts.ineligible.model.boxes.filter(b=>b.kind!=='step'))),lockedBefore);
 const frozen=await page.evaluate(()=>textBuilderState.data.infographicDrafts.ineligible.model.boxes.filter(b=>b.kind==='step').map(b=>({x:b.x,y:b.y})));
 const stepBounds=await ineligibleCard.locator('[data-info-step]').first().boundingBox();
 await page.mouse.move(stepBounds.x+15,stepBounds.y+15);await page.mouse.down();await page.mouse.move(stepBounds.x+45,stepBounds.y+45);await page.mouse.up();
 assert.deepEqual(await page.evaluate(()=>textBuilderState.data.infographicDrafts.ineligible.model.boxes.filter(b=>b.kind==='step').map(b=>({x:b.x,y:b.y}))),frozen);
 const title= ineligibleCard.locator('svg text').first();assert.equal(await title.getAttribute('text-anchor'),'middle');
 assert.equal(await ineligibleCard.locator('svg text').filter({hasText:'Next Steps'}).getAttribute('text-anchor'),'middle');
 const infoDownload=page.waitForEvent('download');await ineligibleCard.locator('[data-info-action="download"]').click();assert.equal((await infoDownload).suggestedFilename(),'constructed-infographic-ineligible.jpg');
 assert.ok((await ineligibleCard.locator('svg text').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('aria-label')).join(' '))).includes('...'));
 assert.ok(!(await ineligibleCard.locator('svg text').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('aria-label')).join(' '))).includes('Hello'));
 assert.ok((await eligibleCard.locator('svg text').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('aria-label')).join(' '))).includes('Failed To Register Vehicle'));
 const geometry=await page.evaluate(()=>({text:document.querySelector('.moConstructedText').getBoundingClientRect().toJSON(),images:document.querySelector('.moConstructedImages').getBoundingClientRect().toJSON()}));
 assert.ok(geometry.text.right<geometry.images.x);
 assert.equal(await eligibleCard.locator(':scope > h3').count(),0);
 assert.equal(await eligibleCard.evaluate(el=>getComputedStyle(el).borderTopWidth),'0px');
 assert.equal(await eligibleCard.locator('[data-info-edit], [data-info-box]').count(),0);
 assert.deepEqual(await eligibleCard.locator('.moInfographicTools button').allTextContents(),['Copy Image','Download as JPG']);
 assert.equal(await eligibleCard.locator('[data-info-step]').count(),0);
 assert.equal(await eligibleCard.locator('svg text').filter({hasText:'Next Steps'}).count(),0);
 await page.evaluate(()=>renderTextBuilder());
 assert.equal(await page.locator('#moTextBuilderConstructed').inputValue(),'Edited message for client');
 assert.equal(await ineligibleCard.locator('[data-info-step]').first().inputValue(),'Call the clerk');
 const encodings=await page.evaluate(async()=>{
 const m=textBuilderState.data.infographicDrafts.ineligible.model;
 const jpg=await textBuilderInfographicBlob(m,'image/jpeg');const png=await textBuilderInfographicBlob(m,'image/png');
 return {jpg:{type:jpg.type,bytes:Array.from(new Uint8Array(await jpg.arrayBuffer()).slice(0,3))},png:{type:png.type,bytes:Array.from(new Uint8Array(await png.arrayBuffer()).slice(0,4))},steps:m.boxes.filter(b=>b.kind==='step').map(b=>b.text)};
 });
 assert.equal(encodings.jpg.type,'image/jpeg');assert.deepEqual(encodings.jpg.bytes,[255,216,255]);assert.equal(encodings.png.type,'image/png');assert.deepEqual(encodings.png.bytes,[137,80,78,71]);assert.ok(encodings.steps.includes('Call the clerk'));
 const download=page.waitForEvent('download');await eligibleCard.locator('[data-info-action="download"]').click();assert.equal((await download).suggestedFilename(),'constructed-infographic-eligible.jpg');
 await page.context().grantPermissions(['clipboard-read','clipboard-write'],{origin:'https://www.courts.mo.gov'});
 await ineligibleCard.locator('[data-info-action="copy"]').click();
 await page.waitForFunction(()=>document.querySelector('[data-info-type="ineligible"] .moInfographicStatus').textContent==='Image copied.');
 assert.ok(await page.evaluate(async()=> (await navigator.clipboard.read()).some(item=>item.types.includes('image/png'))));
 await eligibleCard.locator('[data-info-action="copy"]').click();
 await page.waitForFunction(()=>document.querySelector('.moInfographicStatus').textContent==='Image copied.');
 assert.ok(await page.evaluate(async()=> (await navigator.clipboard.read()).some(item=>item.types.includes('image/png'))));
 await page.evaluate(()=>{Object.defineProperty(navigator,'clipboard',{configurable:true,value:{write:async items=>{const blob=await items[0].getType('image/png');window.copiedImage={type:blob.type,size:blob.size};}}});});
 await eligibleCard.locator('[data-info-action="copy"]').click();await page.waitForFunction(()=>window.copiedImage?.size>0);assert.equal(await page.evaluate(()=>window.copiedImage.type),'image/png');
 await page.evaluate(()=>{Object.defineProperty(navigator,'clipboard',{configurable:true,value:{write:async()=>{throw new Error('Permission denied');}}});});
 await eligibleCard.locator('[data-info-action="copy"]').click();await page.waitForFunction(()=>document.querySelector('.moInfographicStatus').textContent.includes('Download as JPG'));
 if(process.env.INFOGRAPHIC_TEST_SCREENSHOT) await page.screenshot({path:process.env.INFOGRAPHIC_TEST_SCREENSHOT});
 await action('resetImage','main');
 assert.equal(await page.locator('[data-info-type="eligible"] [data-info-step]').count(),0);
 assert.equal(await page.locator('[data-info-type="ineligible"] [data-info-step]').inputValue(),'Contact the Court clerk for the above');
 // Same message workspace also mounts in the legacy panel.
 await page.evaluate(()=>{appView='home';renderTextBuilder();});assert.equal(await page.locator('#moJsonTextBuilderBody .moInfographicCard').count(),2);
 await page.evaluate(()=>{textBuilderState={screen:'message',history:[],data:{workflow:'postResearch',researchType:'Can’tDo: Fresh Start Friday',staff:'Anna',ineligibleCases:'ST. LOUIS COUNTY MUNICIPAL - (314) 615-8760 | FRESH START FRIDAYS*\n- 123: Charge - warrant - hold placed on license'}};renderTextBuilder();});
 const fsf=page.locator('#moJsonTextBuilderBody [data-info-type="ineligible"]');
 const fsfHeading=await fsf.locator('text').evaluateAll(nodes=>nodes.find(node=>node.getAttribute('aria-label').includes('Fresh Start Fridays')).querySelectorAll('tspan').length);
 assert.equal(fsfHeading,2);
 assert.equal(await fsf.locator('text').evaluateAll(nodes=>nodes.filter(node=>(node.getAttribute('aria-label')||'').includes('FRESH START FRIDAYS*')).length),0);
 await page.evaluate(()=>{textBuilderState.data.researchType='Can’tDo: Out of Network';renderTextBuilder();});
 assert.equal(await page.locator('#moJsonTextBuilderBody text[aria-label="Out of TIC Network"]').count(),1);
 // Private-attorney names render once beneath the case table.
 await page.evaluate(()=>{appView='text';textBuilderBody.innerHTML='';textBuilderState={screen:'message',history:[],data:{workflow:'postResearch',researchType:'Can’tDo: Private Attorney',staff:'Anna',privateAttorneyCases:"FLORISSANT MUNICIPAL - (314) 921-3322\n- 250344738: Defective Equipment - warrant, attorney MICHELLE FUNKENBUSCH\n- 250344739: Other charge - warrant, attorney MICHELLE FUNKENBUSCH"}};renderTextBuilder();});
 const attorneyLabel=page.locator('text[aria-label="Attorney Name: Michelle Funkenbusch"]');
 assert.equal(await attorneyLabel.count(),1);
 assert.ok((await attorneyLabel.boundingBox()).y>(await page.locator('[data-info-table]').boundingBox()).y+(await page.locator('[data-info-table]').boundingBox()).height);
 // Edit source summaries without losing manually entered Next Steps or prose.
 await page.evaluate(()=>{appView='text';textBuilderBody.innerHTML='';textBuilderState={screen:'message',history:[],data:{workflow:'postResearch',researchType:'CanDo: Everything',staff:'Anna',courts:['Florissant'],eligibleCases:'FLORISSANT MUNICIPAL\\n- 123: Example - warrant'}};renderTextBuilder();});
 await page.locator('[data-info-step]').fill('Keep my next step');
 await page.locator('[data-tb-message="main"]').fill('Keep my message');
 await page.evaluate(()=>textBuilderSet('eligibleDropin'));await page.locator('[data-tb-input="eligibleCases"]').fill('FLORISSANT MUNICIPAL\n- 456: Updated case - warrant');await action('confirmEligible');
 assert.equal(await page.locator('[data-tb-action="chooseAddress"]').count(),2); // no automatic seatbelt screen
 await action('chooseAddress','Need Address');
 assert.equal(await page.locator('[data-info-step]').inputValue(),'Keep my next step');
 assert.equal(await page.locator('[data-tb-message="main"]').inputValue(),'Keep my message');
 assert.ok((await page.locator('[data-info-type="eligible"] svg').textContent()).includes('456: Updated case'));
 await action('resetMessage','main');assert.ok(!(await page.locator('[data-tb-message="main"]').inputValue()).includes('Keep my message'));
 const resetButtons=page.locator('.moTextBuilderResetActions button');
 assert.deepEqual(await resetButtons.allTextContents(),['Reset message','Reset image']);
 assert.ok((await resetButtons.nth(1).boundingBox()).x>(await resetButtons.first().boundingBox()).x);
 await page.locator('[data-info-action="addStep"]').click();
 await page.locator('[data-info-step]').last().fill('Extra step');
 await page.locator('[data-tb-message="main"]').fill('Keep my edited text');
 await action('resetImage','main');
 assert.equal(await page.locator('[data-info-step]').count(),1);
 assert.equal(await page.locator('[data-info-step]').inputValue(),"TIC will update you after the Court's decision");
 assert.equal(await page.locator('[data-tb-message="main"]').inputValue(),'Keep my edited text');
 assert.match(await page.locator('[data-info-type="eligible"] svg').textContent(),/456: Updated case/);
 // The root action clears previous workflow data and both Walk-In outputs share the reason selector.
 await page.evaluate(()=>{textBuilderState.screen='root';renderTextBuilder();});await action('chooseRoot','Walk-In Client');await action('chooseStaff','Anna');
 await page.locator('[data-tb-input="eligibleCases"]').fill('FLORISSANT MUNICIPAL\n- 100: Eligible case - warrant');await action('confirmEligible');
 assert.ok((await page.locator('#moJsonTitle').textContent()).includes("Can'tDo Reason(s)"));
 await action('toggleMultipleReason','Florissant - Ineligible');await action('toggleMultipleReason','Fresh Start Friday');await action('confirmMultipleReasons');
 await page.locator('[data-tb-input="multipleFreshStartFriday"]').fill('ST. LOUIS COUNTY MUNICIPAL - (314) 615-8760 | FRESH START FRIDAYS*\n- 200: Other case - warrant');await action('confirmMultipleReasonInput');
 await page.locator('[data-tb-input="multipleFlorissantSeatbelt"]').fill('FLORISSANT MUNICIPAL\n- 300: Seatbelt - warrant');await action('confirmMultipleReasonInput');
 assert.equal(await page.locator('.moInfographicCard').count(),2);
 assert.equal(await page.locator('[data-tb-message]').count(),2);
 const walkInSteps=page.locator('[data-info-type="ineligible"] [data-info-step]');
 assert.deepEqual(await walkInSteps.evaluateAll(nodes=>nodes.map(node=>node.value)),[
  'Contact the Court clerk for the above',
  "Attend StL County Municipal's virtual docket any Friday at 10am",
  'Follow up on the ineligible charges after we hear back on the Florissant cases we submit'
 ]);
 await page.locator('[data-info-delete-step]').nth(1).click();
 assert.equal(await walkInSteps.count(),2);
 await page.locator('[data-info-action="addStep"]').click();
 await walkInSteps.last().fill('Temporary step');
 await page.locator('[data-info-delete-step]').last().click();
 assert.equal(await walkInSteps.count(),2);
 assert.equal(await page.locator('[data-info-type="eligible"] [data-info-step]').count(),0);
 await action('resetImage','ineligible');
 assert.equal(await walkInSteps.count(),3);
 assert.ok((await page.locator('[data-tb-message="ineligible"]').inputValue()).includes('virtual court hearing'));
 assert.ok(!(await page.locator('[data-tb-message="ineligible"]').inputValue()).includes('300: Seatbelt'));
 await page.locator('[data-tb-message="ineligible"]').fill('Edited walk-in ineligible message');await action('copyEditedMessage','ineligible');assert.equal(await page.evaluate(()=>window.copiedText),'Edited walk-in ineligible message');
 await page.locator('[data-tb-message="eligible"]').fill('Edited walk-in eligible message');await action('copyEditedMessage','eligible');assert.equal(await page.evaluate(()=>window.copiedText),'Edited walk-in eligible message');
 await page.evaluate(()=>{textBuilderState.screen='root';renderTextBuilder();});await action('chooseRoot','Walk-In Client');await action('chooseStaff','Anna');await action('confirmEligible');await action('toggleMultipleReason','Out of Network');await action('confirmMultipleReasons');
 await page.locator('[data-tb-input="multipleOutOfNetwork"]').fill('OTHER MUNICIPAL COURT\n- 777: Other case - warrant');await action('confirmMultipleReasonInput');
 assert.equal(await page.locator('.moInfographicCard').count(),1);
 assert.equal(await page.locator('[data-tb-message="main"]').inputValue(),'This is Anna from Tap In, thank you for speaking with me today. The attached image is a summary of what we found.\n\nIf you have questions about the summary, feel free to text/call us.');
 await page.evaluate(()=>{textBuilderState.screen='root';renderTextBuilder();});
 await action('chooseRoot','Post-Research Reply');await action('chooseStaff','Anna');
 assert.deepEqual(await page.locator('[data-tb-action="chooseResearchType"]').allTextContents(),['Can Do Everything',"CanDo + Can'tDo","Can't Do Anything"]);
 await action('chooseResearchType',"Can'tDo: Multiple Reasons");
 await action('toggleMultipleReason','Only Upcoming Dates Found');await action('confirmMultipleReasons');
 await page.locator('[data-tb-input="multipleUpcomingDates"]').fill('Holt\n12/10/2026; 9:00 AM (for 777)');
 await action('confirmMultipleReasonInput');
 const upcomingGraphic=page.locator('[data-info-type="ineligible"] svg');
 assert.equal(await upcomingGraphic.locator('[data-info-table]').count(),1);
 const locationCell=upcomingGraphic.locator('text').filter({hasText:'Holt'});
 assert.deepEqual(await locationCell.locator('tspan').allTextContents(),['Holt','(660) 446-3380']);
 assert.match(await page.locator('[data-tb-message="main"]').inputValue(),/The attached image shows what we found./);
 await page.evaluate(()=>{textBuilderState.screen='root';renderTextBuilder();});
 await action('chooseRoot','Post-Research Reply');await action('chooseStaff','Anna');
 await action('chooseResearchType',"Can'tDo: Multiple Reasons");
 await action('toggleMultipleReason','Eligible Court - Not a Warrant');await action('confirmMultipleReasons');
 await page.locator('[data-tb-input="multipleEligibleNoWarrant"]').fill('FLORISSANT MUNICIPAL - (314) 921-3322\n- 888: Example - open (no warrant found)');
 await action('confirmMultipleReasonInput');
 const noWarrantImage=page.locator('[data-info-type="ineligible"] svg');
 assert.match(await noWarrantImage.textContent(),/Eligible Court - Not a Warrant/);
 assert.match(await page.locator('[data-tb-message="main"]').inputValue(),/we found no warrants for those cases/);
 await page.evaluate(()=>{textBuilderState.screen='root';renderTextBuilder();});
 await action('chooseRoot','Initial Text');
 assert.equal(await content.locator('[data-tb-action="chooseStaff"]').count(),0);
 assert.equal(await page.locator('[data-tb-action="resetImage"]').count(),0);
 const initial=page.locator('[data-info-type="initial"]');
 await initial.waitFor();
 assert.equal(await page.locator('[data-tb-message="main"]').inputValue(),`Thank you for contacting the Tap In Center. We assist in recalling warrants issued due to missing a court date in an eligible court. The attached image lists the eligible courts that work with our program. If a court is NOT listed, we cannot assist with your case.

Please follow this link to complete an intake form to apply for assistance if you have a warrant in one of these courts:

https://www.slcl.org/library-services/tap-in-center/intake-form

The Tap In Center operates every Tuesday from 6-8 pm at the Florissant Valley Library Branch (195 New Florissant Rd., South). Anyone is welcome to walk in during these hours, text/call 314-669-6185, or email TapInSTL@gmail.com for assistance.`);
 assert.equal(await initial.locator('svg text[aria-label="Courts Where We Can Assist"]').count(),1);
 const header=initial.locator('svg text[aria-label="Courts Where We Can Assist"]');
 assert.equal(await header.locator('tspan').count(),1);
 assert.equal(await header.getAttribute('font-weight'),'800');
 assert.match(await header.evaluate(node=>getComputedStyle(node).fontFamily),/TICInfographicBarlow/);
 assert.match(await initial.locator('svg text[aria-label="Bellerive Acres"]').evaluate(node=>getComputedStyle(node).fontFamily),/TICInfographicInter/);
 assert.equal(await initial.locator('svg text').count(),23);
 assert.equal(await initial.locator('svg text[aria-label="Municipal Courts"]').count(),1);
 assert.equal(await initial.locator('svg text[aria-label="Municipal Courts"]').getAttribute('font-size'),'25');
 const logoAsset=fs.readFileSync(path.join(__dirname,'../Tap In Center logo .png')).toString('base64');
 assert.equal(await initial.locator('svg image').getAttribute('href'),'data:image/png;base64,'+logoAsset);
 const centered=await page.evaluate(()=>{
  const model=textBuilderState.data.infographicDrafts.initial.model;
  const measure=textBuilderInfographicMeasure();
  return model.boxes.filter(box=>box.size===22||box.size===17).every(box=>{
   const block=model.rectangles.find(rect=>rect.fill==='#ffffff'&&box.x>=rect.x&&box.x+box.width<=rect.x+rect.width&&box.y>=rect.y&&box.y<rect.y+rect.height);
   return block && Math.abs(box.y+measure.inkCenter(textBuilderInfographicLines(box,measure),box.size,box.bold)-(block.y+block.height/2))<0.01;
  });
 });
 assert.ok(centered);
 assert.equal(await initial.locator('[data-info-action="addStep"]').count(),0);
 const initialDownload=page.waitForEvent('download');
 await initial.locator('[data-info-action="download"]').click();
 assert.equal((await initialDownload).suggestedFilename(),'initial-infographic.jpg');
 await content.locator('[data-tb-action="back"]').dispatchEvent('click');
 assert.equal(await content.locator('[data-tb-action="chooseRoot"][data-tb-value="Initial Text"]').count(),1);
 await action('chooseRoot','Follow-Up');await action('chooseFollowUp','New Court Date');await action('chooseStaff','Anna');
 await action('toggleCourt','Creve Coeur');await action('toggleCourt','Kirkwood');await action('confirmCourts');
 await page.locator('[data-tb-input="newCourtDate"]').fill('Creve Coeur Municipal: January 7\nKirkwood Municipal: January 8');
 await action('confirmNewCourtDate');
 assert.deepEqual(await page.locator('[data-tb-action="chooseCreveCoeurHearingType"]').allTextContents(),['In-Person','Virtual']);
 await action('chooseCreveCoeurHearingType','Virtual');
 await page.locator('[data-tb-input="creveCoeurMeetingId"]').fill('123 456 789');
 await action('confirmCreveCoeurMeetingId');
 const virtualMessage=await page.locator('[data-tb-message="main"]').inputValue();
 assert.ok(virtualMessage.includes('Creve Coeur Municipal: January 7\nThis hearing is VIRTUAL: Site: www.webex.com | Meeting ID: 123 456 789 | Password: CREVECOUERCOURT\n\nKirkwood Municipal: January 8'));
 assert.deepEqual(errors,[]);
 console.log('Browser checks passed: embedded Inter loading, font isolation, mixed flow, grouped previews, direct step editing, fixed positions, retained drafts, JPEG/PNG encoding, JPG download, clipboard success/failure, adding steps and panel rendering.');
 } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
