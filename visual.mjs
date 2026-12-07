// Shape-based tasks avoid relying on color alone.
export const visualCategories=['Visual','Spatial','Reaction'];
const int=(rng,n)=>Math.floor(rng()*n);
export const directions=['↑','→','↓','←'];
export const directionNames=['Up','Right','Down','Left'];
export function visualTask(category,difficulty,level,rng=Math.random){
 const base={category,difficulty};
 if(category==='Visual'){
  const size=level+2, shapes=['●','■','▲','◆','✚'], target=int(rng,size*size), common=int(rng,shapes.length), odd=(common+1+int(rng,shapes.length-1))%shapes.length;
  return {...base,kind:'grid',prompt:'Select the cell with a different shape.',size,cells:Array.from({length:size*size},(_,i)=>i===target?shapes[odd]:shapes[common]),answer:String(target)};
 }
 if(category==='Spatial'){
  const start=int(rng,4),turns=1+int(rng,level),clockwise=rng()<0.5,shift=clockwise?turns:-turns;
  return {...base,kind:'choice',prompt:'Rotate the arrow '+turns*90+'° '+(clockwise?'clockwise':'counterclockwise')+'. Which direction will it point?',arrow:directions[start],arrowLabel:directionNames[start],options:directionNames,answer:directionNames[(start+shift+8)%4]};
 }
 if(category==='Reaction'){
  return {...base,kind:'reaction',prompt:'Wait for GO, then press the indicated button.',delay:1000+int(rng,2501),options:level===1?['GO']:level===2?['Left','Right']:level===3?['Left','Middle','Right']:['Up','Right','Down','Left'],answer:null};
 }
 throw Error('Unknown visual challenge');
}
export function reactionOutcome(expected,selected,started,now){
 if(started===null)return {correct:false,seconds:0,early:true};
 const seconds=Math.max(0,(now-started)/1000);
 return {correct:expected===selected,seconds,early:false};
}
export function reactionStats(rows){
 const valid=rows.filter(r=>r.correct===true&&!r.skipped&&!r.early&&Number.isFinite(r.seconds)&&r.seconds>=0).map(r=>r.seconds*1000).sort((a,b)=>a-b);
 const mid=Math.floor(valid.length/2);
 return {valid:valid.length,early:rows.filter(r=>r.early).length,medianMs:valid.length?(valid.length%2?valid[mid]:(valid[mid-1]+valid[mid])/2):null};
}
