import {visualCategories,visualTask} from './visual.mjs';
import {extra,writtenAliases,explanations} from './question-bank.mjs';
export const levels=['easy','medium','hard','expert'];
export const categories=['Arithmetic','Logic','Pattern','Memory','Attention','AI','Programming','Medical',...visualCategories,'Personal'];
const q=(category,difficulty,prompt,answer,options)=>({category,difficulty,prompt,answer,...(options?{options}:{}),kind:options?'choice':'text',...(Object.hasOwn(writtenAliases,prompt)?{aliases:[...writtenAliases[prompt]]}:{})});
const facts={
Logic:[['All cats are mammals. Is every cat a mammal?','Yes',['Yes','No']],['If A implies B and A is true, is B true?','Yes',['Yes','No','Unknown']],['If A implies B and B is true, must A be true?','No',['Yes','No']],['Exactly one of A and B is true. A is false. Is B true?','Yes',['Yes','No']]],
AI:[['What does ML stand for?','Machine learning',['Machine learning','Memory logic']],['Which split estimates generalization?','Test',['Training','Test']],['What does regularization primarily reduce?','Overfitting',['Overfitting','Data size']],['Which technique estimates gradients through a discrete stochastic node without differentiating the node?','REINFORCE',['REINFORCE','Batch normalization','Max pooling']]],
Programming:[['Python: len([1,2,3])?','3'],['Python: 7 // 2?','3'],['Average lookup complexity of a Python dict?','O(1)',['O(1)','O(n)','O(log n)']],['Python: what does a generator yield lazily?','Values',['Values','Threads','Processes']]],
Medical:[['Which organ pumps blood?','Heart',['Heart','Liver']],['Which cells primarily carry oxygen?','Red blood cells',['Red blood cells','Platelets']],['Which hormone lowers blood glucose?','Insulin',['Insulin','Glucagon']],['Which acid-base disorder has primary low bicarbonate?','Metabolic acidosis',['Metabolic acidosis','Respiratory acidosis','Metabolic alkalosis']]]};
export function shuffle(a,rng=Math.random){a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
// Return null for generated or personal categories, which have no fixed built-in bank.
export function fixedBankSize(category,difficulty){const index=levels.indexOf(difficulty);return Object.hasOwn(facts,category)&&index>=0?1+extra[category][index].length:null}
export function questions(category,difficulty,count,custom=[],rng=Math.random){
if(!categories.includes(category)||!levels.includes(difficulty)||!Number.isInteger(count)||count<1||count>20)throw Error('Invalid session settings');
const n=levels.indexOf(difficulty)+1;
if(category==='Personal')return shuffle(custom.filter(x=>x.difficulty===difficulty),rng).slice(0,count);
if(facts[category]){let [p,a,o]=facts[category][n-1];const bank=[q(category,difficulty,p,a,o),...extra[category][n-1].map(line=>{const [prompt,answer,...wrong]=line.split('|');return q(category,difficulty,prompt,answer,[answer,...wrong])})];return shuffle(bank,rng).slice(0,count)}
if(visualCategories.includes(category))return Array.from({length:count},()=>visualTask(category,difficulty,n,rng));
let out=[];for(let i=0;i<count;i++){let a=1+Math.floor(rng()*10*n),b=2+Math.floor(rng()*5*n);
if(category==='Arithmetic')out.push(q(category,difficulty,n<3?a+' + '+b:a+' × '+b,String(n<3?a+b:a*b)));
if(category==='Pattern')out.push(q(category,difficulty,[a,a+b,a+2*b,a+3*b].join(', ')+', ?',String(a+4*b)));
if(category==='Memory'){let code=Array.from({length:n+3},()=>Math.floor(rng()*10)).join('');out.push({...q(category,difficulty,'Enter the digits you memorized',code),stimulus:code})}
if(category==='Attention'){let chars=Array.from({length:8+n*4},()=>rng()<.3?'A':'B').join(' ');out.push(q(category,difficulty,'Count A: '+chars,String(chars.split(' ').filter(x=>x==='A').length)))}
}return out}
export const convertibleCategories=['Logic','AI','Programming','Medical','Spatial','Personal'];
// Convert copies of MCQs only; preserve the source bank and all interactive tasks.
export function convertChoices(items){return items.map(item=>{if(item.kind!=='choice')return item;const {options,...rest}=item;return {...rest,kind:'text'}})}
const normalizeAnswer=value=>value.trim().toLowerCase();
export function validateAliases(aliases,answer,options=[],kind='text'){
 if(!Array.isArray(aliases)||aliases.length>10||(kind==='reflection'&&aliases.length))throw Error('Provide at most 10 alternative answers for scored questions.');
 const seen=new Set([answer,...options].filter(v=>typeof v==='string').map(normalizeAnswer));
 return aliases.map(value=>{if(typeof value!=='string'||!value.trim()||value.trim().length>500)throw Error('Each alternative answer must contain 1–500 characters.');const clean=value.trim(),key=normalizeAnswer(clean);if(seen.has(key))throw Error('Alternative answers must be distinct from the expected answer, other alternatives and MCQ options.');seen.add(key);return clean});
}
export function grade(question,answer){if(question.kind==='reflection')return null;const actual=String(answer).trim().toLowerCase();if(actual===String(question.answer).trim().toLowerCase())return true;return question.kind==='text'&&actual!==''&&Array.isArray(question.aliases)&&question.aliases.some(v=>typeof v==='string'&&normalizeAnswer(v)===actual)}
export function summarize(rows){let scored=rows.filter(x=>x.correct!==null);return {total:rows.length,scored:scored.length,correct:scored.filter(x=>x.correct).length,seconds:rows.reduce((a,x)=>a+x.seconds,0)}}

// Review data is transient; only summarize() output is persisted by the app.
export function reviewItem(question,outcome,submitted=''){
 const status=outcome.skipped?'Skipped':outcome.early?'Too early':outcome.correct===null?'Unscored':outcome.correct?'Correct':'Incorrect';
 const result={prompt:question.prompt,status};
 if(question.kind==='reflection')return {...result,explanation:'Reflection responses are not scored or retained.'};
 if(question.kind==='reaction')return {...result,explanation:outcome.skipped?'Trial skipped.':outcome.early?'Wait for the GO cue before responding.':outcome.correct?'Correct response to the cue.':'The selected button did not match the cue.'};
 const cell=index=>'Row '+(Math.floor(index/question.size)+1)+', column '+(index%question.size+1);
 if(question.kind==='grid')return {...result,expected:cell(Number(question.answer)),...(!outcome.skipped&&submitted!==''?{submitted:cell(Number(submitted))}:{}),explanation:'The target is the only cell containing a different shape.'};
 result.expected=String(question.answer);
 // Personal prompts may contain sensitive information; never echo their submitted answers.
 if(question.category!=='Personal'&&!outcome.skipped)result.submitted=String(submitted);
 if(question.kind==='text'&&question.aliases?.length)result.alternatives=[...question.aliases];
 if(question.category==='Personal')return result;
 if(question.category==='Arithmetic')result.explanation=question.prompt+' = '+question.answer;
 else if(question.category==='Pattern'){const values=question.prompt.split(',').map(Number);result.explanation='Add '+(values[1]-values[0])+' to each number to obtain the next number.'}
 else if(question.category==='Memory')result.explanation='The expected answer is the digit sequence originally displayed.';
 else if(question.category==='Attention')result.explanation='Count only the A symbols, ignoring B symbols.';
 else if(question.category==='Spatial'){result.prompt='Starting arrow: '+question.arrowLabel+'. '+question.prompt;result.explanation='Rotate from '+question.arrowLabel+' as instructed to reach '+question.answer+'.'}
 else if(Object.hasOwn(explanations,question.prompt))result.explanation=explanations[question.prompt];
 return result;
}
