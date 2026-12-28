const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname, '../src/tampermonkey', file), 'utf8');
const ui = read('17-ui.js');
function setup(panel) {
  const listeners = {};
  const context = vm.createContext({
    textBuilderState:{screen:'courts',history:[],data:{workflow:'followUpNewCourtDate',staff:'Staff',courts:[]}},
    renderTextBuilder:()=>{},uiStatus:()=>{},appView:'text',
    textBuilderPanel:{addEventListener:(type,fn)=>listeners[type]=fn},
    dock:{addEventListener:(type,fn)=>listeners[type]=fn},
  });
  vm.runInContext(ui.slice(ui.indexOf('const TEXT_BUILDER_MULTIPLE_REASONS_PATH'),ui.indexOf('function textBuilderInitialState')),context);
  vm.runInContext(ui.slice(ui.indexOf('function textBuilderCourtLabel'),ui.indexOf('function textBuilderOptionBlockClass')),context);
  vm.runInContext(ui.slice(ui.indexOf('function textBuilderOptionalBlock'),ui.indexOf('function textBuilderHasCaseData')),context);
  vm.runInContext(ui.slice(ui.indexOf('function textBuilderFollowUpNewCourtDateMessage'),ui.indexOf('function textBuilderBuildMessage')),context);
  const source = panel ? ui : read('19-buttons.js');
  const start = source.indexOf(panel ? "textBuilderPanel.addEventListener('click'" : "dock.addEventListener('click',(e) => {const action = e?.target?.dataset?.tbAction;");
  const end = source.indexOf(panel ? '\n\n\n\nconst APP_VIEWS' : "\n\n  dock.addEventListener('input'",start);
  vm.runInContext(source.slice(start,end),context);
  return {context,click:(action,value)=>listeners.click({target:{dataset:{tbAction:action,tbValue:value}}})};
}
for (const panel of [false,true]) {
  test(`${panel?'panel':'dock'}: Florissant alone or combined supports Yes, summary, court date and Back/No`,()=>{
    for (const courts of [['Florissant'],['Kirkwood','Florissant']]) {
      const {context:c,click} = setup(panel);
      c.textBuilderState.data.courts = courts;
      click('confirmCourts');
      assert.equal(c.textBuilderScreenTitle(),'Text Builder - New Court Date, Florissant - Ineligible?');
      click('chooseNewCourtDateSeatbelt','Yes');
      assert.equal(c.textBuilderScreenTitle(),'Text Builder - Florissant - Ineligible');
      c.textBuilderState.data.newCourtDateSeatbeltSummary = 'Case 123: seatbelt';
      click('confirmNewCourtDateSeatbelt');
      assert.equal(c.textBuilderState.screen,'newCourtDateInput');
      c.textBuilderState.data.newCourtDate = 'December 1';
      click('confirmNewCourtDate');
      assert.equal(c.textBuilderState.screen,'message');
      assert.ok(c.textBuilderFollowUpNewCourtDateMessage().endsWith('\n\nAs a reminder, these ineligible Florissant charges must be handled separately:\n\nCase 123: seatbelt\n\nContact the Florissant clerk by phone or in person to discuss your options.'));
      click('back'); click('back'); click('back');
      click('chooseNewCourtDateSeatbelt','No');
      assert.equal(c.textBuilderState.screen,'newCourtDateInput');
      assert.ok(!c.textBuilderFollowUpNewCourtDateMessage().includes('ineligible Florissant charges'));
    }
  });
  test(`${panel?'panel':'dock'}: other courts skip the prompt and blank summaries omit reminder`,()=>{
    const {context:c,click} = setup(panel);
    c.textBuilderState.data.courts = ['Kirkwood'];
    click('confirmCourts');
    assert.equal(c.textBuilderState.screen,'newCourtDateInput');
    c.textBuilderState.data.courts = ['Florissant'];
    c.textBuilderState.data.newCourtDateSeatbeltSummary = ' \n ';
    assert.ok(!c.textBuilderFollowUpNewCourtDateMessage().includes('ineligible Florissant charges'));
  });
}

for (const panel of [false,true]) {
  test(`${panel?'panel':'dock'}: Creve Coeur virtual instructions follow only its date entry`,()=>{
    const {context:c,click}=setup(panel);
    c.textBuilderState.data.courts=['Kirkwood','Creve Coeur'];
    click('confirmCourts');
    c.textBuilderState.data.newCourtDate='Kirkwood Municipal: January 5\r\n\r\nCreve Coeur Municipal: January 7\n';
    click('confirmNewCourtDate');
    assert.equal(c.textBuilderState.screen,'creveCoeurHearingType');
    click('chooseCreveCoeurHearingType','Virtual');
    assert.equal(c.textBuilderState.screen,'creveCoeurMeetingIdInput');
    click('confirmCreveCoeurMeetingId');
    assert.equal(c.textBuilderState.screen,'creveCoeurMeetingIdInput');
    c.textBuilderState.data.creveCoeurMeetingId='123 456 789';
    click('confirmCreveCoeurMeetingId');
    assert.equal(c.textBuilderState.screen,'message');
    const message=c.textBuilderFollowUpNewCourtDateMessage();
    assert.ok(message.includes('Kirkwood Municipal: January 5\n\nCreve Coeur Municipal: January 7\nThis hearing is VIRTUAL: Site: www.webex.com | Meeting ID: 123 456 789 | Password: CREVECOUERCOURT'));
    assert.ok(message.includes('attend the Creve Coeur hearing virtually and appear in person for your other court dates'));
    click('back');click('back');
    click('chooseCreveCoeurHearingType','In-Person');
    assert.equal(c.textBuilderState.screen,'message');
    const inPerson=c.textBuilderFollowUpNewCourtDateMessage();
    assert.ok(inPerson.includes('Kirkwood Municipal: January 5\n\nCreve Coeur Municipal: January 7\n\nYou MUST appear in-person'));
    assert.ok(!inPerson.includes('Meeting ID'));
  });
}
test('a single Creve Coeur court can use an unlabeled date entry; mixed courts require its name for virtual details',()=>{
  const {context:c,click}=setup(false);
  c.textBuilderState.data.courts=['Creve Coeur','Kirkwood'];
  click('confirmCourts');
  c.textBuilderState.data.newCourtDate='January 5';
  click('confirmNewCourtDate');click('chooseCreveCoeurHearingType','Virtual');
  assert.equal(c.textBuilderState.screen,'creveCoeurHearingType');
  c.textBuilderState.data.courts=['Creve Coeur'];
  click('chooseCreveCoeurHearingType','Virtual');
  c.textBuilderState.data.creveCoeurMeetingId='123456';
  click('confirmCreveCoeurMeetingId');
  assert.ok(c.textBuilderFollowUpNewCourtDateMessage().includes('January 5\nThis hearing is VIRTUAL'));
});
