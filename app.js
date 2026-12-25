(()=>{'use strict';
const DB='ani-nur:progress:v1', VER=1, MAXDATE=8640000000000000, DAY=86400000, days=[1,3,7,14,30,60], grades=['Znovu','Těžké','Dobré','Snadné'];
const HOME=()=>({version:VER,cards:{},exam:null,attempts:[]});
const $=s=>document.querySelector(s),root=$('#view'),main=$('#main'),live=$('#live'),warning=$('#save-error');
const source=window.NUR_DATA||{},bank=[],byKey=new Map();
for(const type of ['official','historical']) for(const [i,c] of (Array.isArray(source[type])?source[type]:[]).entries()){
 if(!c||typeof c.q!=='string'||!c.q.trim()||c.id==null) continue;
 const id=String(c.id),key=type+':'+id;if(byKey.has(key))continue;
 const card={...c,id,key,type,index:i+1,topic:String(c.topic||'Ostatní'),short:String(c.short||''),long:String(c.long||''),sources:Array.isArray(c.sources)?c.sources:[]};bank.push(card);byKey.set(key,card);
}
const official=bank.filter(c=>c.type==='official'),kind=t=>t==='official'?'Oficiální':'Historická',sortCZ=(a,b)=>a.localeCompare(b,'cs'),topics=[...new Set(bank.map(c=>c.topic))].sort(sortCZ);
function el(tag,props={},...items){const n=document.createElement(tag);for(const [k,v] of Object.entries(props)){if(v==null)continue;if(k==='class')n.className=v;else if(k.startsWith('on'))n.addEventListener(k.slice(2),v);else n.setAttribute(k,String(v));}for(const item of items.flat(Infinity))if(item!=null)n.append(typeof item==='string'||typeof item==='number'?document.createTextNode(String(item)):item);return n}
const btn=(label,fn,cls='',attrs={})=>el('button',{type:'button',class:'btn '+cls,onclick:fn,...attrs},label);
const p=(s,cls='')=>el('p',{class:cls},s),box=(...children)=>el('section',{class:'box'},...children), title=(k,t,desc)=>el('div',{class:'intro'},el('h1',{},t),desc?p(desc,'lead'):null);
const message=t=>{live.textContent='';setTimeout(()=>{live.textContent=t},15)},norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),iso=d=>new Date(d).toLocaleString('cs-CZ',{day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit'}), clampInt=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b,stamp=x=>clampInt(x,0,MAXDATE);
const safeURL=x=>{try{const u=new URL(String(x));return /^https?:$/.test(u.protocol)?u.href:null}catch{return null}};
function creds(c){const list=el('ul',{class:'src'});for(const s of c.sources){if(!s)continue;const label=typeof s==='string'?s:String(s.label||s.url||'Zdroj'),url=typeof s==='object'&&s.url?safeURL(s.url):null;list.append(el('li',{},url?el('a',{href:url,target:'_blank',rel:'noopener noreferrer'},label+' ↗'):label))}return list.childElementCount?list:null}
const officialList='https://courses.fit.cvut.cz/NI-NUR/classification/index.html';
function provenance(c){return c.type==='official'?el('p',{class:'fine'},'Cvičná formulace oficiálního okruhu. Číslo odpovídá položce v ',el('a',{href:officialList,target:'_blank',rel:'noopener noreferrer'},'oficiálních podkladech ↗'),'.'):p('Autorská tréninková otázka podle historického zápisu FIT Wiki; situace a odpověď nejsou původní zadání ani oficiální řešení.','fine')}
function answer(c,focus=false){return el('div',{class:'answer'},el('h3',focus?{id:'study-answer',tabindex:'-1'}:{},'Krátká odpověď'),p(c.short,'prose'),el('details',{class:'detail'},el('summary',{},'Podrobná odpověď'),p(c.long,'prose')),el('details',{class:'detail source-panel'},el('summary',{},'Původ a zdroje'),provenance(c),creds(c)))}
function select(label,opts,value,fn){const sel=el('select',{onchange:()=>fn(sel.value)});for(const [id,name]of opts)sel.append(el('option',{value:id},name));sel.value=value;return el('label',{class:'field grow'},label,sel)}
const validObj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const validScenario=x=>Array.isArray(x)&&x.length===3&&x.every(t=>typeof t==='string'&&t.trim()&&t.length<=1500);
function validExam(x){
 if(x===null)return true;
 return validObj(x)&&Array.isArray(x.keys)&&x.keys.length===3&&new Set(x.keys).size===3&&x.keys.every(k=>byKey.get(k)?.type==='official')&&stamp(x.start)&&typeof x.marking==='boolean'&&Array.isArray(x.notes)&&x.notes.length===3&&x.notes.every(s=>typeof s==='string'&&s.length<=10000)&&Array.isArray(x.scores)&&x.scores.length===3&&x.scores.every((s,i)=>s===null||clampInt(s,0,i===2?20:15))&&(!Object.hasOwn(x,'scenario')||validScenario(x.scenario));
}
function validate(x){
 if(!validObj(x)||x.version!==VER||!validObj(x.cards)||!Array.isArray(x.attempts)||x.attempts.length>10000||!validExam(x.exam))return false;
 for(const[k,v]of Object.entries(x.cards))if(!byKey.has(k)||!validObj(v)||!clampInt(v.level,-1,days.length-1)||!clampInt(v.reps,1,100000000)||!clampInt(v.lapses,0,v.reps)||!stamp(v.last)||!stamp(v.due)||!clampInt(v.grade,0,3))return false;
 return x.attempts.every(a=>validObj(a)&&stamp(a.end)&&Array.isArray(a.points)&&a.points.length===3&&a.points.every((v,i)=>clampInt(v,0,i===2?20:15)));
}
function plan(v,g){let level=v?.level??-1,delta,label;
 if(g===0){level=-1;delta=600000;label='10 min'}
 else if(g===1&&level<0){delta=1800000;label='30 min'}
 else{if(g===2)level=Math.min(days.length-1,level+1);if(g===3)level=Math.min(days.length-1,level+2);delta=days[level]*DAY;label=days[level]+' '+(days[level]===1?'den':days[level]===3?'dny':'dní')}
 return {level,delta,label}
}
function selectQueue(cards,state,now=Date.now()){const due=[],fresh=[],wait=[];for(const c of cards){const rec=state.cards[c.key];if(!rec)fresh.push(c);else if(rec.due<=now)due.push(c);else wait.push(c)}const order=(a,b)=>state.cards[a.key].due-state.cards[b.key].due;due.sort(order);wait.sort(order);return{due,fresh,wait}}
let state=HOME(),locked=false,missing=false,baseRaw=null;
function warn(t){warning.className='shell floatwarn';warning.textContent=t}
function storageConflict(){locked=true;warn('Místní uložený postup se mezitím změnil nebo jej nelze načíst. Původní záznam zůstává nedotčen; tvá nová práce je zatím jen v paměti. Exportuj ji v Můj pokrok, než zavřeš stránku. Pro obnovení uložení použij potvrzený import nebo vymazání.')}
try{baseRaw=localStorage.getItem(DB);if(baseRaw!==null){const x=JSON.parse(baseRaw);if(!validate(x))throw Error();state=x}}catch{storageConflict()}
// Read the actual current value rather than a potentially delayed storage-event payload.
function reconcile(){
 if(locked)return false;
 try{const raw=localStorage.getItem(DB);if(raw===baseRaw)return false;
  if(missing){storageConflict();return false}
  const x=raw===null?HOME():JSON.parse(raw);if(!validate(x))throw Error();
  state=x;baseRaw=raw;return true;
 }catch{storageConflict();return false}
}
function persist(){
 if(locked)return false;
 try{const raw=JSON.stringify(state);localStorage.setItem(DB,raw);baseRaw=raw;missing=false;warning.textContent='';return true}
 catch{missing=true;warn('Prohlížeč neumožnil uložení. Pokrok zatím zůstává jen v této kartě. Před zavřením ho exportuj v Můj pokrok.');return false}
}
// On modern browsers all progress writes share an origin-scoped exclusive lock.
// On older browsers use a synchronous read-modify-write against the newest durable value.
function transact(change,done=()=>{},replace=false){
 const run=()=>{if(!replace)reconcile();else{try{baseRaw=localStorage.getItem(DB)}catch{}locked=false;missing=false}
  const applied=change();const saved=applied?persist():false;done(applied,saved);return applied};
 const locks=window.navigator?.locks;
 if(locks&&typeof locks.request==='function'){
  let entered=false;
  try{return locks.request(DB,{mode:'exclusive'},()=>{entered=true;return run()}).catch(err=>{if(!entered)return run();throw err})}catch(err){if(!entered)return run();throw err}
 }
 return run();
}
let view='practice',practiceType='official',practiceTopic='',bankType='',bankTopic='',search='',revealKey=null,pinKey=null,lastGradeAt=0,practiceTimer=null,grading=false,revealedRecord=null;
let studyMode='anki',randomPass=null,skipped=new Set();
const STUDY_KEY='ani-nur:study:v1',filterOpen={practice:false,bank:false};
const types=[['','Všechny otázky'],['official','Oficiální okruhy'],['historical','Historické / FIT Wiki']];
const subset=(t,topic)=>bank.filter(c=>(!t||c.type===t)&&(!topic||c.topic===topic));
const topicsFor=t=>[...new Set(subset(t,'').map(c=>c.topic))].sort(sortCZ);
function selectionKey(t,topic=''){return t+'|'+topic}
const selections=new Map(),groups=[];
function addOption(type,topic,label){const key=selectionKey(type,topic);selections.set(key,{type,topic,label});return [key,label+' ('+subset(type,topic).length+')']}
const mainOptions=types.map(([t,label])=>addOption(t,'',label));
for(const [type,label]of types.filter(([t])=>t)){
 const options=topicsFor(type).map(topic=>addOption(type,topic,topic));
 if(options.length)groups.push({label,options});
}
const commonTopics=topicsFor('').filter(t=>subset('official',t).length&&subset('historical',t).length);
if(commonTopics.length)groups.push({label:'Témata v obou sadách',options:commonTopics.map(t=>addOption('',t,t))});
const validKeys=xs=>Array.isArray(xs)&&new Set(xs).size===xs.length&&xs.every(x=>typeof x==='string'&&byKey.has(x));
function restorePass(raw){if(!validObj(raw)||!validKeys(raw.order)||!validKeys(raw.done)||raw.done.some(k=>!raw.order.includes(k)))return null;return {order:raw.order.slice(),done:raw.done.slice()}}
function restoreSession(){
 try{const x=JSON.parse(window.sessionStorage?.getItem(STUDY_KEY)||'null');if(!validObj(x))return;
  studyMode=x.mode==='random'?'random':'anki';
  if(selections.has(x.practice)){const y=selections.get(x.practice);practiceType=y.type;practiceTopic=y.topic}
  if(selections.has(x.bank)){const y=selections.get(x.bank);bankType=y.type;bankTopic=y.topic}
  if(typeof x.search==='string'&&x.search.length<=200)search=x.search;
  randomPass=restorePass(x.pass);skipped=validKeys(x.skipped)?new Set(x.skipped):new Set();
 }catch{}
}
function saveSession(){try{window.sessionStorage?.setItem(STUDY_KEY,JSON.stringify({mode:studyMode,practice:selectionKey(practiceType,practiceTopic),bank:selectionKey(bankType,bankTopic),search,pass:randomPass,skipped:[...skipped]}))}catch{}}
restoreSession();
function resetStudySession(){randomPass=null;skipped.clear();pinKey=revealKey=null;saveSession()}
function randomRemaining(cards){let changed=false;if(!randomPass){randomPass={order:[],done:[]};changed=true}
 const known=new Set(randomPass.order),missing=cards.filter(c=>!known.has(c.key));if(missing.length){randomPass.order.push(...choose(missing).map(c=>c.key));changed=true}
 if(changed)saveSession();const eligible=new Map(cards.map(c=>[c.key,c])),done=new Set(randomPass.done);
 return randomPass.order.filter(k=>eligible.has(k)&&!done.has(k)).map(k=>eligible.get(k))
}
function consumeRandom(c){if(randomPass?.order.includes(c.key)&&!randomPass.done.includes(c.key)){randomPass.done.push(c.key);saveSession()}}
function clearPractice(focus){pinKey=null;revealKey=null;saveSession();paint();if(focus)$('#'+focus)?.focus({preventScroll:true})}
function changeSelection(which,key,focus=true){if(grading)return;const x=selections.get(key);if(!x)return;
 if(which==='practice'){if(studyMode==='random'&&randomPass&&!randomPass.done.length&&key!==selectionKey(practiceType,practiceTopic))randomPass=null;practiceType=x.type;practiceTopic=x.topic;clearPractice(focus?'practice-filter':null)}
 else{bankType=x.type;bankTopic=x.topic;saveSession();paint();if(focus)$('#bank-filter')?.focus({preventScroll:true})}
}
function resetFilter(which){if(grading)return;const key=which==='practice'?'official|':'|';if(which==='bank')search='';filterOpen[which]=false;changeSelection(which,key,false);$('#'+which+'-filter-summary')?.focus({preventScroll:true})}
function filterBox(which){
 const prac=which==='practice',type=prac?practiceType:bankType,topic=prac?practiceTopic:bankTopic,active=selectionKey(type,topic),info=selections.get(active);
 const selector=el('select',{id:which+'-filter',onchange:()=>changeSelection(which,selector.value)});
 for(const [key,name]of mainOptions)selector.append(el('option',{value:key},name));
 for(const group of groups){const node=el('optgroup',{label:group.label});for(const [key,name]of group.options)node.append(el('option',{value:key},name));selector.append(node)}
 selector.value=active;const typeName=types.find(x=>x[0]===type)?.[1]||'Všechny otázky';
 const label=topic?typeName+' · '+topic:info?.label||typeName;
 const details=el('details',{class:'study-filters',ontoggle:()=>{if(details.isConnected!==false)filterOpen[which]=details.open}},
  el('summary',{id:which+'-filter-summary'},'Výběr ',el('span',{class:'filter-choice'},label)),
  el('div',{class:'filter-content'},el('label',{class:'field'},'Sada / téma',selector),btn('Obnovit výběr',()=>resetFilter(which),'quiet')));
 details.open=filterOpen[which];return details;
}
function setMode(mode){if(grading||mode===studyMode)return;studyMode=mode;clearPractice('mode-'+mode);message(mode==='anki'?'Intervalové opakování.':'Náhodná série vybraných otázek.')}
function focusCurrent(){($('#question-title')||$('#study-empty'))?.focus()}
function restartRandom(cards){if(grading)return;randomPass={order:choose(cards).map(c=>c.key),done:[]};clearPractice();focusCurrent();message('Nová náhodná série ve zvoleném výběru.')}
function studyAhead(cards){if(grading)return;studyMode='random';if(!randomRemaining(cards).length)randomPass={order:choose(cards).map(c=>c.key),done:[]};clearPractice();focusCurrent()}
function undoSkips(cards){if(grading)return;for(const c of cards)skipped.delete(c.key);clearPractice();focusCurrent()}
function skipCard(c){if(grading||pinKey!==c.key||view!=='practice')return;if(studyMode==='random')consumeRandom(c);else skipped.add(c.key);clearPractice();focusCurrent();message('Přeskočeno bez hodnocení.')}
const pos=c=>c.type==='official'?'O'+String(c.id).padStart(2,'0'):/^H\d+$/.test(c.id)?c.id:'H'+String(c.index).padStart(2,'0');
function questionHead(c,st){return el('header',{class:'qhead'},el('div',{class:'meta'},el('span',{},pos(c)+' · '+(c.type==='official'?'Oficiální okruh':'Historická inspirace')+' · '+c.topic),el('span',{class:'qstate'},st)),el('h2',{id:'question-title',tabindex:'-1'},c.q))}
const recordKey=(c)=>JSON.stringify(state.cards[c.key]||null);
function handleGrade(c,g){
 const now=Date.now();if(view!=='practice'||grading||revealKey!==c.key||pinKey!==c.key||now-lastGradeAt<350)return;lastGradeAt=now;grading=true;
 const expected=revealedRecord,mode=studyMode;let next;
 transact(()=>{
  if(recordKey(c)!==expected)return false;
  const old=state.cards[c.key];next=plan(old,g);state.cards[c.key]={level:next.level,reps:(old?.reps||0)+1,lapses:(old?.lapses||0)+(g===0?1:0),last:now,due:now+next.delta,grade:g};return true;
 },applied=>{if(applied&&mode==='random')consumeRandom(c);grading=false;revealKey=null;pinKey=null;paint();if(view==='practice')focusCurrent();message(applied?'Hodnocení: '+grades[g]+'. Další opakování za '+next.label+'.':'Tato kartička byla mezitím ohodnocena v jiné kartě prohlížeče. Záznam nebyl zdvojen.')});
}
function reveal(c){if(grading||pinKey!==c.key||revealKey===c.key)return;revealKey=c.key;revealedRecord=recordKey(c);paint();$('#study-answer')?.focus();message('Odpověď zobrazena. Nyní ohodnoť svou paměť.')}
function practice(){
 const cards=subset(practiceType,practiceTopic),random=studyMode==='random',anki=selectQueue(cards.filter(c=>!skipped.has(c.key)),state),queue=random?randomRemaining(cards):anki.due.concat(anki.fresh),curr=queue.find(c=>c.key===pinKey)||queue[0]||null;
 if(curr?.key!==pinKey){revealKey=null;pinKey=curr?.key||null}
 const skipCount=cards.filter(c=>skipped.has(c.key)).length,done=random?cards.length-queue.length:0;
 const nodes=[title('','Procvičování'),el('section',{class:'study-controls'},el('div',{class:'mode-group',role:'group','aria-label':'Režim učení'},btn('Anki – opakování',()=>setMode('anki'),'',{id:'mode-anki','aria-pressed':String(!random)}),btn('Náhodná série',()=>setMode('random'),'',{id:'mode-random','aria-pressed':String(random)})),filterBox('practice'),
 random?el('div',{class:'study-status random-status'},el('div',{},el('b',{},done+' / '+cards.length),' prošlých (i přeskočené) · ',el('b',{},queue.length),' zbývá'),queue.length?btn('Nová série',()=>restartRandom(cards),'quiet'):null,el('progress',{value:done,max:Math.max(1,cards.length),'aria-label':'Průchod náhodnou sérií'})):
 el('div',{class:'study-status'},el('span',{},el('b',{},anki.due.length),' k opakování · ',el('b',{},anki.fresh.length),' nových · '+anki.wait.length+' naplánovaných'),skipCount&&queue.length?btn('Vrátit přeskočené ('+skipCount+')',()=>undoSkips(cards),'quiet'):null),
 p(random?'Každá vybraná otázka jednou. Hodnocení se ukládá i pro Anki.':'Nejdřív splatné, potom nové. Hodnocení určí další opakování.','mode-hint'))];
 if(!curr){const future=!random&&anki.wait[0];nodes.push(box(el('h2',{id:'study-empty',tabindex:'-1'},random&&cards.length?'Série dokončena':cards.length?'Pro tuto chvíli hotovo':'Žádné otázky v tomto výběru'),p(random&&cards.length?'Pro nový průchod spusť další sérii.':future?'Další opakování: '+iso(state.cards[future.key].due)+'.'+(skipCount?' Můžeš také vrátit přeskočené.':''):cards.length?'Vrať přeskočené nebo změň režim.':'Změň výběr.','muted'),el('div',{class:'actions'},!cards.length?btn('Obnovit výběr',()=>resetFilter('practice')):random?btn('Nová série',()=>restartRandom(cards),'primary'):skipCount?btn('Vrátit přeskočené ('+skipCount+')',()=>undoSkips(cards),'primary'):btn('Procvičit s předstihem',()=>studyAhead(cards),'primary'),!random&&skipCount&&cards.length?btn('Procvičit s předstihem',()=>studyAhead(cards),'quiet'):null)));
 if(future)practiceTimer=setTimeout(()=>{wakeStudy()},Math.max(250,Math.min(2147480000,state.cards[future.key].due-Date.now()+30)));return nodes}
 const v=state.cards[curr.key],shown=revealKey===curr.key;
 const content=shown?el('div',{class:'body'},answer(curr,true),el('section',{class:'rating'},el('h3',{id:'grade-title',tabindex:'-1'},'Jak dobře si odpověď pamatuješ?'),el('div',{class:'grades'},grades.map((g,i)=>el('button',{type:'button',class:'grade',onclick:()=>handleGrade(curr,i)},el('b',{},g),el('small',{},plan(v,i).label)))),el('div',{class:'study-actions rating-footer'},p('Klávesnice 1–4','hint'),btn('Přeskočit bez hodnocení',()=>skipCard(curr),'quiet')))):
 el('div',{class:'body'},p('Odpověz nahlas vlastními slovy.','oral-hint'),el('div',{class:'study-actions'},btn('Přeskočit',()=>skipCard(curr),'quiet'),btn('Ukázat odpověď',()=>reveal(curr),'primary')),p('Mezerník: ukázat odpověď','hint'));
 nodes.push(el('article',{class:'qcard'},questionHead(curr,v?(v.due<=Date.now()?'K opakování':'S předstihem'):'Nová kartička'),content));return nodes;
}
function bankView(){
 const count=p('','fine result-count'),rows=el('div',{}),inp=el('input',{id:'bank-search',class:'input',type:'search',placeholder:'Např. Fittsův zákon, O15…',value:search,maxlength:200,autocomplete:'off'});
 function list(){const needle=norm(search.trim()),ls=subset(bankType,bankTopic).filter(c=>!needle||norm([pos(c),kind(c.type),c.topic,c.q,c.short,c.long].join(' ')).includes(needle));count.textContent='Nalezeno: '+ls.length+' z '+bank.length+' otázek.';rows.replaceChildren(...ls.map(c=>el('details',{class:'bankitem'},el('summary',{},el('span',{class:'bank-id'},pos(c)),el('span',{class:'bank-prompt'},c.q),el('small',{class:'bank-topic'},(c.type==='official'?'Oficiální':'Historická')+' · '+c.topic)),answer(c))));if(!ls.length)rows.append(p('Nic nenalezeno. Uprav hledání nebo výběr.','muted'))}
 inp.addEventListener('input',()=>{search=inp.value;saveSession();list()});list();return [title('','Přehled otázek'),el('section',{class:'bank-controls'},el('label',{class:'field'},'Hledat v otázkách a odpovědích',inp),filterBox('bank'),count),box(rows)];
}
// Autorské situace pro třetí položku, nikoli oficiální praktická zadání.
const cases=[
 [/fitts|motorick|motorik|cíl.*ukaz|pointing/,'Na mobilu je malé tlačítko „Odeslat“ těsně vedle „Smazat“. Uživatelé při chůzi často sáhnou vedle.','Urči, co problém způsobuje. Navrhni úpravu velikosti či rozestupů a popiš, jak porovnáš rychlost a chybovost.'],
 [/barv|zrak|vnímání|gestalt|kontrast|vizuál|vidění/i,'V rozvrhu jsou kolize odlišeny jen červenou a jednotlivé dny odděluje velmi slabá linka. Studenti kolizi často přehlédnou.','Pojmenuj relevantní princip vnímání. Ukaž dvě odlišné úpravy a ověř, zda jde kolizi rozpoznat i bez barvy.'],
 [/heurist|nielsen|norman|mentální|zpětn[áéou]+ vaz|odezv|konceptuál/i,'Po stisknutí „Rezervovat“ se tři sekundy nic nezmění. Student klikne znovu a vytvoří dvě rezervace.','Projdi cíle, akce a zpětnou vazbu. Urči problém pomocí daného principu, navrhni změnu a pozorovatelný ukazatel zlepšení.'],
 [/testov|evaluac|experiment|měření|výzkum|respondent|výzkumn|participant|validit/i,'Tým má dva návrhy vyhledávání učeben. Chce zjistit, ve kterém noví studenti správně najdou volnou učebnu.','Formuluj otázku, vyber vhodnou metodu a účastníky. Navrhni neutrální úkol, ukazatel úspěchu a jedno omezení výsledku.'],
 [/prototyp|wireframe|skic|design thinking|iterac|design proces/i,'Tým před implementací neví, zda studenti rozumějí potvrzení zápisu na zkoušku. Do pátku má prostor pro jednu iteraci návrhu.','Navrhni prototyp a jeho přesnost vzhledem k cíli, popiš krátké ověření a změnu, kterou by vyvolal konkrétní výsledek.'],
 [/persona|scénář|uživatelsk|požadavk|task anal|analýz.*úloh|kontext|stakeholder/i,'Knihovnice rezervuje místnost pro výuku na stolním počítači, host hledá volný sál krátce před akcí na telefonu.','Rozliš cíle a omezení obou rolí. Odvoď jeden ověřitelný požadavek a popiš, jak zjistíš, zda není jen tvým předpokladem.'],
 [/paměť|kognitiv|pozornost|hick|mentální.*zátěž|učení/i,'Systém zobrazí na jedné stránce kód kurzu. Na další jej student musí zpaměti přepsat mezi mnoha podobnými možnostmi.','Vysvětli mechanismus chyby, navrhni alternativu a ověř zlepšení na dokončení stejného úkolu.'],
 [/přístupnost|hendikep|handicap|accessib|inkluzi|univerzáln/i,'Zápis na konzultaci funguje kliknutím myší. Při navigaci klávesnicí ale nelze zjistit, který termín je vybraný.','Ukaž překážku z pohledu uživatele, navrhni odpovídající změnu a vysvětli, jak její účinek ověříš.'],
 [/navigac|architektur.*inform|menu|hierarch|třídění karet|card sort/i,'Na fakultním webu studenti hledají termíny pod „Studium“, ale správce je uložil pod „Provoz“.','Zmapuj očekávanou cestu, navrhni změnu struktury nebo názvů a ověř, zda lidé termíny najdou bez nápovědy.']
];
function legacyPractical(c){const match=cases.find(x=>x[0].test(c.q));return match?match.slice(1):['Ve studijním systému nováček nedokončí zápis semináře bez pomoci. Ve dvojici s vyučujícím popište, co na rozhraní vidíte a co zatím jen předpokládáte.','Aplikuj konkrétní pojem z vylosované otázky. Uveď pozorovatelný problém, doporučenou změnu a způsob jejího ověření.']}
function choose(arr){const x=arr.slice();for(let i=x.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[x[i],x[j]]=[x[j],x[i]]}return x}
function practical(c){return validScenario(c.practical)?c.practical.slice():[...legacyPractical(c),'Uveď konkrétní problém, správně aplikuj teorii a navrhni ověřitelnou změnu.']}
function sameExam(a,b){return !!(a&&b&&a.start===b.start&&a.keys.every((k,i)=>k===b.keys[i]))}
function startExam(){
 transact(()=>{if(state.exam||official.length<3)return false;const qs=choose(official).slice(0,3);
  state.exam={keys:qs.map(c=>c.key),start:Date.now(),notes:['','',''],scores:[null,null,null],marking:false,scenario:practical(qs[2])};return true;
 },applied=>{paint();if(applied)message('Simulace byla zahájena.')});
}
function finishExam(expected){
 transact(()=>{const x=state.exam;if(!sameExam(x,expected)||!x.marking||!x.scores.every((v,i)=>clampInt(v,0,i===2?20:15)))return false;
  state.attempts.push({end:Date.now(),points:x.scores.slice()});state.attempts=state.attempts.slice(-10000);state.exam=null;return true;
 },applied=>{paint();if(applied){$('#exam-result')?.focus();message('Výsledek vlastního hodnocení byl zapsán.')}else message('Rozepsaná simulace se mezitím změnila. Zkontroluj aktuální stav.')});
}
function examMutation(expected,change,done=()=>{},failed=()=>{}){
 return transact(()=>{const current=state.exam;if(!sameExam(current,expected)||current.marking!==expected.marking)return false;return change(current)},applied=>{if(applied)done();else{failed();paint();message('Rozepsaná simulace byla mezitím změněna v jiné kartě prohlížeče. Zkontroluj aktuální stav.')}});
}
const pendingInputs=new Map();let inputToken=0;
function examInput(expected,id,change,done=()=>{}){const token=++inputToken;pendingInputs.set(id,token);return examMutation(expected,change,()=>{if(pendingInputs.get(id)===token)pendingInputs.delete(id);refreshExamFields(null,id);done()},()=>{if(pendingInputs.get(id)===token)pendingInputs.delete(id)})}
function refreshExamFields(previous=null,skip=''){
 const x=state.exam;if(!x)return;
 for(let i=0;i<3;i++){const note=$('#exam-note-'+i),score=$('#exam-score-'+i);
  const noteId='exam-note-'+i,scoreId='exam-score-'+i,summary=$('#exam-note-summary-'+i);if(summary)summary.textContent='Moje poznámky '+(x.notes[i]?'(vyplněné)':'(nepovinné)');if(note&&noteId!==skip&&!pendingInputs.has(noteId)&&(!previous||previous.notes[i]!==x.notes[i])&&note.value!==x.notes[i])note.value=x.notes[i];
  const val=x.scores[i]===null?'':String(x.scores[i]);if(score&&scoreId!==skip&&!pendingInputs.has(scoreId)&&(!previous||previous.scores[i]!==x.scores[i])&&score.value!==val)score.value=val;
 }
 const submit=$('#exam-submit');if(submit)submit.disabled=!x.scores.every((v,i)=>clampInt(v,0,i===2?20:15));
}
function scoreLine(a){const n=a.points.reduce((v,k)=>v+k,0);return {n,text:n>=25?'Dosahuje bodového minima 25/50.':'Zatím pod bodovým minimem 25/50.'}}
function examView(){const x=state.exam,desc=title('','Simulace zkoušky');if(!x){
 const last=state.attempts.at(-1),sl=last&&scoreLine(last);
 return [desc,last?box(el('div',{class:'spread'},el('h2',{id:'exam-result',tabindex:'-1'},'Poslední vlastní hodnocení: '+sl.n+' / 50'),el('span',{class:'fine'},last.points[0]+'/15 · '+last.points[1]+'/15 · '+last.points[2]+'/20')),p(sl.text+' Nejde o výsledek skutečné zkoušky.','fine')):null,
 box(el('h2',{},'Ústní zkouška nanečisto'),p('Dvě otázky a jedna praktická analýza.','muted'),el('div',{class:'exam-format','aria-label':'Rozložení bodů'},el('span',{},el('b',{},'15'),' · otázka 1'),el('span',{},el('b',{},'15'),' · otázka 2'),el('span',{},el('b',{},'20'),' · analýza')),
 p('Minimum 25 / 50 bodů · vlastní hodnocení','exam-threshold'),btn('Spustit simulaci',startExam,'primary',official.length<3?{disabled:''}:{}),
 el('details',{class:'exam-rules'},el('summary',{},'Podmínky a formát'),p('Třetí úloha má autorskou tréninkovou situaci a vodítko k analýze po odkrytí. Bez časového limitu a automatického známkování. Výběr je tréninkový, ne předpověď skutečného losování. Simulace neovlivní intervaly kartiček.','fine'),el('p',{class:'fine'},'Oficiální minimum u zkoušky je 25 z 50 bodů, ale výsledek simulace nezaručuje splnění všech částí ani výslednou známku. ',el('a',{href:officialList,target:'_blank',rel:'noopener noreferrer'},'Oficiální podmínky ↗'))))];
 }
 const refs=x.keys.map(k=>byKey.get(k)),items=[],submit=btn('Uložit vlastní hodnocení',()=>finishExam(x),'primary',{id:'exam-submit'});
 function refreshSubmit(){const scores=state.exam?.scores;submit.disabled=!scores||!scores.every((v,i)=>clampInt(v,0,i===2?20:15))}
 for(let i=0;i<3;i++){const c=refs[i],max=i===2?20:15,scenario=i===2?(x.scenario||legacyPractical(c)):null;
 const note=el('textarea',{id:'exam-note-'+i,maxlength:10000,rows:3,placeholder:'Osnova odpovědi, klidně jen hesla…',oninput:e=>{const val=e.target.value;examInput(x,'exam-note-'+i,current=>{if(current.marking)return false;current.notes[i]=val;return true})}});
 note.value=x.notes[i];if(x.marking)note.readOnly=true;
 const noteDetails=el('details',{class:'exam-notes'},el('summary',{id:'exam-note-summary-'+i},'Moje poznámky '+(x.notes[i]?'(vyplněné)':'(nepovinné)')),el('label',{class:'field'},el('span',{class:'sr'},'Moje poznámky (nepovinné)'),note));noteDetails.open=!!x.notes[i];
 const score=el('input',{id:'exam-score-'+i,type:'number',inputmode:'numeric',min:0,max,step:1,value:x.scores[i]??'',oninput:e=>{const raw=e.target.value,n=Number(raw),val=raw!==''&&clampInt(n,0,max)?n:null;examInput(x,'exam-score-'+i,current=>{if(!current.marking)return false;current.scores[i]=val;return true},refreshSubmit)}});items.push(el('article',{class:'box exam-item'},el('div',{class:'spread exam-meta'},el('span',{},'Úloha '+(i+1)+' / 3 · '+pos(c)+' · '+c.topic),el('strong',{},max+' b.')),el('h2',{class:'examq'},c.q),scenario?el('aside',{class:'callout'},el('strong',{},'Tréninková situace (autorská)'),p(scenario[0]),p(scenario[1])):null,noteDetails,x.marking?answer(c):null,x.marking&&scenario?el('aside',{class:'callout'},el('strong',{},'Vodítko k praktické analýze (autorské)'),p(scenario[2]||'Pojmenuj konkrétní problém, správně použij teorii a navrhni proveditelné ověření.'),p('Nejde o oficiální bodovací klíč.','fine')):null,x.marking?el('label',{class:'field score'},'Vlastní body (0–'+max+')',score):null))}
 refreshSubmit();return [desc,...items,el('section',{class:'exam-footer'},p(x.marking?'Ohodnoť všechny tři otázky.':'Po odkrytí se poznámky uzamknou.','fine'),el('div',{class:'study-actions'},x.marking?submit:btn('Dokončit odpovědi a odkrýt řešení',()=>examMutation(x,current=>{if(current.marking)return false;current.marking=true;return true},()=>{paint();main.focus();message('Řešení odkryto. Ohodnoť všechny tři otázky.')}),'primary'),btn('Zahodit simulaci',()=>{if(confirm('Zahodit tento rozepsaný pokus? Kartičky a dokončené simulace zůstanou beze změny.')){examMutation(x,()=>{state.exam=null;return true},paint) }},'quiet danger')))];}
function exportData(){reconcile();const u=URL.createObjectURL(new Blob([JSON.stringify({app:'ani-nur-trener',exportedAt:new Date().toISOString(),data:state},null,2)],{type:'application/json'})),a=el('a',{href:u,download:'ani-nur-pokrok-'+new Date().toISOString().slice(0,10)+'.json'});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);message('Záloha je připravena ke stažení.')}
async function importData(file){if(!file)return;if(file.size>5000000){alert('Soubor je příliš velký (nejvýše 5 MB). Stávající pokrok se nezměnil.');return}try{const x=JSON.parse(await file.text());if(x.app!=='ani-nur-trener'||!validate(x.data))throw Error();if(!confirm('Nahradit zdejší pokrok touto zálohou? Ohodnocené kartičky: '+Object.keys(x.data.cards).length+', dokončené simulace: '+x.data.attempts.length+'.'))return;await transact(()=>{state=x.data;return true},(applied,saved)=>{resetStudySession();paint();message(saved?'Záloha načtena.':'Záloha načtena jen do paměti. Trvalé uložení selhalo.')},true)}catch{alert('Tato záloha je poškozená, neodpovídá verzi trenéru nebo obsahuje neznámou kartu. Stávající pokrok se nezměnil.')}}
const stat=(value,label)=>el('div',{class:'stat'},el('strong',{},value),el('span',{},label));
function progress(){const q=selectQueue(bank,state),all=Object.values(state.cards),reps=all.reduce((a,v)=>a+v.reps,0),file=el('input',{type:'file',accept:'application/json,.json',class:'hidden',onchange:e=>{importData(e.target.files?.[0]);e.target.value=''}});
 const units=types.filter(([t])=>t).map(([type,label])=>{
  const cards=subset(type,''),sum=selectQueue(cards,state),seen=cards.length-sum.fresh.length;
  return el('section',{class:'topic-group'},el('h3',{},label+' · '+seen+' / '+cards.length),...topicsFor(type).map(t=>{const ls=subset(type,t),q=selectQueue(ls,state),known=ls.length-q.fresh.length;return el('div',{class:'unit'},el('div',{class:'spread'},el('strong',{},t),el('span',{class:'fine'},known+' / '+ls.length+' · '+q.due.length+' k opakování')),el('progress',{value:known,max:ls.length,'aria-label':'Prošlé kartičky: '+label+' · '+t},known+' z '+ls.length))}));
 });
 const latest=state.attempts.slice(-5).reverse().map(a=>{const sl=scoreLine(a);return el('li',{},iso(a.end)+' · '+sl.n+'/50 ('+a.points.join(' + ')+')')});
 const summary=el('section',{class:'box progress-main'},el('div',{class:'spread'},el('div',{},el('strong',{class:'progress-number'},all.length+' / '+bank.length),p('Ohodnocené alespoň jednou','fine')),el('span',{class:'fine'},'Obě sady')),el('progress',{value:all.length,max:Math.max(bank.length,1),'aria-label':'Pokrytí banku otázek'}),el('div',{class:'progress-metrics'},stat(q.due.length,'K opakování teď'),stat(q.fresh.length,'Nové kartičky'),stat(reps,'Celkem hodnocení')));
 const reset=btn('Vymazat můj pokrok',()=>{if(!confirm('Opravdu vymazat všechny kartičky, rozepsanou zkoušku a vlastní výsledky ANI-NUR v tomto prohlížeči? Akci lze vrátit pouze importem vlastní zálohy.'))return;transact(()=>{state=HOME();return true},(applied,saved)=>{resetStudySession();paint();message(saved?'Místní pokrok ANI-NUR byl vymazán.':'Vymazání trvalého záznamu se nezdařilo; stav v paměti je prázdný.')},true)},'danger quiet');
 return [title('','Můj pokrok'),summary,
 el('details',{class:'box disclosure'},el('summary',{},'Pokrytí témat'),p('Prošlé = alespoň jednou ohodnocené, ne nutně zvládnuté.','fine'),...units),
 box(el('h2',{},'Simulace zkoušky'),p('Dokončené pokusy: '+state.attempts.length+'.'+(state.exam?' Jeden pokus je rozepsaný.':''),'fine'),latest.length?el('details',{class:'detail'},el('summary',{},'Posledních '+latest.length+' výsledků'),el('ul',{class:'plainlist'},latest)):null,state.exam?el('a',{href:'#exam'},'Pokračovat v simulaci ↗'):null),
 box(el('h2',{},'Záloha pokroku'),file,el('div',{class:'actions'},btn('Exportovat JSON',exportData,'primary'),btn('Importovat zálohu',()=>file.click())),
 el('details',{class:'detail'},el('summary',{},'Soukromí a vymazání'),p('Pokrok je uložený v tomto prohlížeči. Pro přenos na jiné zařízení použij JSON zálohu. V anonymním okně nebo po vymazání dat se může ztratit.','fine'),p('Souběžné zápisy v moderním prohlížeči se serializují; při konfliktu se místní kopie zachová k exportu. Ve starších prohlížečích doporučujeme upravovat pokrok jen v jedné kartě.','fine'),reset)),
 el('details',{class:'box disclosure'},el('summary',{},'Jak funguje opakování'),p('Jednoduché intervalové opakování inspirované Anki, nikoli FSRS. Nejdřív splatné otázky, potom nové. Náhodná série umožní procvičit i naplánované kartičky; přeskočení nic neukládá.','fine'),el('ul',{class:'plainlist fine'},el('li',{},'Znovu: 10 minut, od začátku stupnice.'),el('li',{},'Těžké: nová karta za 30 minut, jinak stejný interval.'),el('li',{},'Dobré: o jeden stupeň dál. Snadné: o dva. Stupnice 1, 3, 7, 14, 30, 60 dní.'))) ];
}
function paint(){if(practiceTimer){clearTimeout(practiceTimer);practiceTimer=null}document.querySelectorAll('nav a[data-view]').forEach(a=>{if(a.dataset.view===view)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});if(!bank.length){root.replaceChildren(box(el('h1',{},'Otázky se nepodařilo načíst'),p('Obnov stránku nebo ji zkus později. Uložený pokrok se tím nesmaže.')));return}
 const out=view==='bank'?bankView():view==='progress'?progress():view==='exam'?examView():practice();root.replaceChildren(...out.filter(Boolean))}
function route(move=false){const key=location.hash.slice(1);if(key==='main'&&move){main.focus();main.scrollIntoView();return}view=['practice','exam','bank','progress'].includes(key)?key:'practice';paint();if(move){main.focus({preventScroll:true});window.scrollTo(0,0)}}
function externalRefresh(){
 const previous=state;if(!reconcile())return;
 // Searching the catalog must not lose focus for unrelated progress updates.
 if(view==='bank')return;
 if(view==='exam'&&sameExam(previous.exam,state.exam)&&previous.exam.marking===state.exam.marking){
  refreshExamFields(previous.exam); // No destructive form rerender for another tab's keystroke.
 }else{if(view==='practice'&&pinKey&&JSON.stringify(previous.cards[pinKey]||null)!==JSON.stringify(state.cards[pinKey]||null)){pinKey=null;revealKey=null}paint()}
 message('Pokrok byl aktualizován z jiné karty prohlížeče.');
}
document.querySelector('.skip')?.addEventListener('click',e=>{e.preventDefault();main.focus();main.scrollIntoView()});
window.addEventListener('hashchange',()=>route(true));
window.addEventListener('storage',e=>{if(e.key===DB||e.key===null)externalRefresh()});
window.addEventListener('pageshow',()=>{externalRefresh();wakeStudy()});
function wakeStudy(){if(view==='practice'&&studyMode==='anki'&&!pinKey&&document.visibilityState!=='hidden'&&!document.activeElement?.closest?.('select,input,textarea'))paint()}
window.addEventListener('focus',wakeStudy);document.addEventListener('visibilitychange',wakeStudy);root.addEventListener('focusout',()=>{if(!pinKey&&studyMode==='anki')setTimeout(wakeStudy,0)});
document.addEventListener('keydown',e=>{if(view!=='practice'||e.repeat||e.ctrlKey||e.altKey||e.metaKey||!pinKey||e.target?.closest?.('input,textarea,select,summary,a,[contenteditable=true]'))return;const c=byKey.get(pinKey);if(!c)return;if(e.code==='Space'&&!revealKey&&!e.target?.closest?.('button')){e.preventDefault();reveal(c)}else if(/^[1-4]$/.test(e.key)&&revealKey===pinKey){e.preventDefault();handleGrade(c,Number(e.key)-1)}});
route();
})();