const progressionBar=document.createElement('nav');
progressionBar.id='moTextBuilderProgression';
progressionBar.hidden=true;
progressionBar.setAttribute('aria-label','Text Builder progression');
dock.querySelector('#moJsonHeader').after(progressionBar);
GM_addStyle(`
#moTextBuilderProgression[hidden]{display:none}
#moTextBuilderProgression{flex:none;display:flex;gap:6px;align-items:center;overflow:auto;padding:6px 12px;background:var(--mo-surface-2);border-bottom:1px solid var(--mo-border);color:var(--mo-muted)}
#moTextBuilderProgression button{flex:none;white-space:nowrap;cursor:pointer;border:1px solid var(--mo-border);border-radius:999px;background:var(--mo-surface);color:var(--mo-text);font:650 11.67px system-ui;padding:4px 9px}
#moTextBuilderProgression button:focus-visible{outline:2px solid var(--mo-primary);outline-offset:-2px}
`);
const progressionSteps=[];
const progressionDrafts=new Map();
let intent=null;
function progressionFieldKey(field){
 const {workflow,researchType,addressMode,newCourtDateSeatbelt}=textBuilderState.data;
 return JSON.stringify([workflow,researchType,field,field==='address'?addressMode:null,
  field==='newCourtDateSeatbeltSummary'?newCourtDateSeatbelt:null]);
}
const normalizeTitle=title=>title.replace(/^Text Builder - /,'').replace(/ \(select all Courts.*\)$/,'');
const reasonLabel=reason=>({
 'Out of Network':'Network','Repeat Attempt':'Repeat','Private Attorney':'PA','Initial Warrant':'Initial',
 'Fresh Start Friday':'FSF','Florissant Seatbelt':'Seatbelt',[TEXT_BUILDER_ELIGIBLE_NO_WARRANT_REASON]:'Not a Warrant'
})[reason]||reason||'Reason';
const currentLabel=()=>{
 const {action,label}=intent||{};
 const {screen,data}=textBuilderState;
 if(screen==='message'||screen==='legalAidMessage')return '';
 if(action==='confirmCourts'){
  const selected=data.courts||[];
  return selected.length>1?'Courts ('+selected.length+')':selected[0]||'';
 }
 if(screen==='eligibleDropin') return 'CanDo Drop-In';
 if(screen==='multipleReasonInput') return reasonLabel(textBuilderSelectedReasons()[data.multipleReasonIndex]?.label);
 if(screen==='address'||screen==='addressInput') return screen==='addressInput' ? 'Address Entry' : 'Address';
 if(action==='confirmMultipleReasons'){
  const n=textBuilderSelectedReasons().length;
  return n===1?reasonLabel(textBuilderSelectedReasons()[0].label):'Reasons ('+n+')';
 }
 if(action?.startsWith('choose')) return label==='Post-Research Reply'?'PR Reply':label;
 return normalizeTitle(textBuilderScreenTitle());
};

function goToProgressionStep(index){
 const step=textBuilderState.history[index];
 if(!step)return;
 textBuilderState.screen=step.screen;
 textBuilderState.data=structuredClone(step.data);
 textBuilderState.history.length=index;
 progressionSteps.length=index;
 renderTextBuilder();
}
function paintProgression(){
 progressionBar.replaceChildren();
 for(const [index,label] of progressionSteps.entries()){
  if(!label)continue;
  const sep=document.createElement('span');
  sep.textContent='›';
  sep.setAttribute('aria-hidden','true');
  const button=document.createElement('button');
  button.type='button';
  button.textContent=label;
  button.addEventListener('click',()=>goToProgressionStep(index));
  progressionBar.append(sep,button);
 }
 progressionBar.hidden=appView!=='text'||!progressionBar.childElementCount;
 if(!progressionBar.hidden)progressionBar.scrollLeft=progressionBar.scrollWidth;
}
const renderWithoutProgression=renderTextBuilder;
renderTextBuilder=function(){
 for(const [key,value] of progressionDrafts){
  const [, ,field]=JSON.parse(key);
  if(key===progressionFieldKey(field))textBuilderState.data[field]=value;
 }
 renderWithoutProgression();
 if(appView==='text')paintProgression();
};
const advanceWithoutProgression=textBuilderSet;
textBuilderSet=function(screen,patch){
 const label=currentLabel();
 progressionSteps[textBuilderState.history.length]=label;
 advanceWithoutProgression(screen,patch);
 if(appView==='text'&&label&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  progressionBar.lastElementChild?.animate([{opacity:0},{opacity:1}],{duration:220});
 }
};
const backWithoutProgression=textBuilderBack;
textBuilderBack=function(){
 if(appView==='text'&&textBuilderState.history.length)goToProgressionStep(textBuilderState.history.length-1);
 else backWithoutProgression();
};
const resetWithoutProgression=resetTextBuilder;
resetTextBuilder=function(){
 resetWithoutProgression();
 progressionSteps.length=0;
 progressionDrafts.clear();
 paintProgression();
};
const renderAppWithoutProgression=render;
render=function(){
 if(appView!=='text')progressionBar.hidden=true;
 renderAppWithoutProgression();
};
dock.addEventListener('click',event=>{
 const button=event.target.closest('[data-tb-action]');
 intent=button?{action:button.dataset.tbAction,label:button.textContent.trim()}:null;
},true);
dock.addEventListener('input',event=>{
 const field=event.target.dataset.tbInput;
 if(appView==='text'&&field)progressionDrafts.set(progressionFieldKey(field),event.target.value);
});
