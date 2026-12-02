/* desfazer e refazer gerais */
let UH=[],UR=[],ULast=null,UTime=0,UOwner=null;
function stateStorageOwner(){
 const owner=SY.uid||null,auth=FB.auth;
 if(auth&&'currentUser' in auth&&!FB.err&&(auth.currentUser?.uid||null)!==owner)return null;
 try{
  const storedOwner=JSON.parse(localStorage.getItem('hub-sync')||'null')?.uid||null;
  // O save grava o estado inteiro. Uma outra aba pode ter escrito dados desde a última leitura.
  if(storedOwner!==owner||(localStorage.getItem('hub-v1')||'')!==LAST_SAVED_DATA)return null;
 }catch(e){return null}
 return JSON.stringify([owner,FB.on]);
}
function updU(){const a=$('#ub'),b=$('#rb');if(a)a.disabled=!UH.length;if(b)b.disabled=!UR.length}
function undoReset(){UH=[];UR=[];ULast=pickJSON();UTime=0;UOwner=SY.uid||null;updU()}
function track(){if(UOwner!==(SY.uid||null)){undoReset();return}if(ULast===null)return;const cur=pickJSON();if(cur===ULast)return;const now=Date.now();
 if(now-UTime>900||!UH.length){UH.push(ULast);let tot=UH.reduce((a,s)=>a+s.length,0);while(UH.length>40||tot>12e6)tot-=UH.shift().length}
 UTime=now;ULast=cur;UR=[];updU()}
function restoreUndo(redoing){
 const from=redoing?UR:UH,to=redoing?UH:UR,action=redoing?'refazer':'desfazer';
 if(!from.length){toast('Nada para '+action);return}
 if(UOwner!==(SY.uid||null)||stateStorageOwner()===null){
  toast('Os dados locais ou a conta mudaram. Reabra o Meu Hub para conferir as alterações.');
  return;
 }
 const current={...S,fk:S.fk&&{...S.fk}},previous=ULast;
 applyState(JSON.parse(from.at(-1)));
 S.history=current.history;
 auditLog(redoing?'redo':'undo');
 const rendered=render({save:false,commit:()=>{
  ULast=pickJSON();
  if(!save())return false;
  from.pop();to.push(previous);UTime=0;
  return true;
 }});
 if(rendered===false){
  S=current;applyTheme();applyA11y();ULast=previous;
  toast('Não foi possível '+action+'. Tente novamente após liberar espaço.');
  return;
 }
 toast(redoing?'Refeito.':'Desfeito. Ctrl+Shift+Z refaz.');
}
function undo(){restoreUndo(false)}
function redo(){restoreUndo(true)}
function genRec(){if(!finInit().rec.length)return 0;const clean=pickJSON()===ULast,n=genRec0();if(n&&clean)ULast=pickJSON();return n}
document.addEventListener('keydown',e=>{if(!(e.ctrlKey||e.metaKey)||e.altKey)return;const k=e.key.toLowerCase();if(k!=='z'&&k!=='y')return;const t=e.target;if(/INPUT|TEXTAREA|SELECT/.test(t.tagName)||t.isContentEditable)return;e.preventDefault();if(k==='y'||e.shiftKey)redo();else undo()});
undoReset();
