(()=>{
'use strict';
const find=id=>document.getElementById(id);
const group=s=>Array.from(document.querySelectorAll(s));
const signs=[-1,-1,1],initial=[...signs];
const names=['Residents on tourists','Residents on tourism development','Tourists on tourism development'];
const pretty=n=>(n<0?'−':n>0?'+':'')+Math.abs(n).toFixed(3);
const polarity=n=>n>0?'pos':'neg';
const sign=n=>n>0?'+':'−';
let view='puzzle',guessed=null,ix=68,swap=0,choice=null;
const modes=group('[data-mode]');
const state=(s,a)=>(a>0?'Mixed ':'Predominant ')+(s>0?'goodwill':'discontent');
function network(values,editable){
 values.forEach((v,k)=>{
  const key=v>0?'Good':'Bad',line=find('edge'+k),mark=find('sign'+k);
  line.setAttribute('stroke',v>0?'#086e74':'#b34b25');
  line.setAttribute('stroke-dasharray',v>0?'none':'6 7');
  line.setAttribute('marker-end','url(#to'+key+')');
  line.setAttribute('stroke-width',view==='series'?String(2.45+3.15*Math.abs(v)):'3.4');
  mark.className='sign '+polarity(v);
  mark.disabled=!editable;
  mark.textContent=sign(v);
  let desc=names[k]+', '+(v>0?'positive':'negative')+(editable?'. Select to reverse the sign.':'');
  mark.setAttribute('aria-label',desc);mark.title=desc;
 });
}
const original=find('situation').textContent;
function renderQuiz(){
 const answered=guessed!==null,hypothetical=initial.some((v,i)=>v!==signs[i]);
 const balance=signs.reduce((a,b)=>a*b,1)>0,negative=signs.filter(v=>v<0).length;
 network(signs,answered);
 find('setting').textContent=hypothetical?'What if? · Hypothetical changes':'Observed · November 2019';
 const lean=v=>v>0?'positive':'negative';
 find('situation').textContent=hypothetical?'Imagine residents’ posts lean '+lean(signs[0])+' about tourists and '+lean(signs[1])+' about tourism development. Tourists’ posts about development lean '+lean(signs[2])+'.':original;
 find('quiz').hidden=answered;
 find('result').hidden=!answered;
 if(!answered){
  find('equation').textContent='A line points to the subject of the posts. A minus means negative posts outnumber positive ones.';
  return;
 }
 const messages=[
  'All three views are positive. This triangle and the original one are both balanced, even though the two tell very different stories.',
  'One negative sign makes the product negative. The way residents see tourists no longer matches the pattern of their views on development.',
  'Two negative signs and one positive sign give a positive product. The views fit together even though two are unfavorable.',
  'Residents and tourists both criticize development, yet residents also criticize tourists. All three negative signs yield an imbalanced triangle.'
 ];
 find('explain').textContent=(!hypothetical?(guessed===1?'Yes. ':'The surprise is that it’s balanced. '):'')+messages[negative];
 find('equation').innerHTML='<b>'+signs.map(s=>'('+sign(s)+')').join(' × ')+' = '+(balance?'+1 · Balanced':'−1 · Imbalanced')+'</b>';
 const help=find('explain').nextElementSibling;
 help.textContent=negative===0?'You found a second way to balance the triangle. Now try a single change.':'Flip the signs. Can you make all three views positive and end up balanced again?';
}
group('[data-guess]').forEach(b=>b.onclick=()=>{guessed=Number(b.dataset.guess);renderQuiz();find('sign0').focus({preventScroll:true})});
[0,1,2].forEach(i=>find('sign'+i).onclick=()=>{signs[i]*=-1;renderQuiz()});
find('reset').onclick=()=>{guessed=null;signs.splice(0,3,...initial);renderQuiz();group('[data-guess]')[0].focus({preventScroll:true})};
function sampleText(p,u,n){
 const s=(p-n)/20,a=(p+n-2*Math.abs(p-n))/20;
 return {s,a,label:state(s,a),summary:p+' positive, '+u+' neutral, '+n+' negative'};
}
function renderMix(){
 const revealed=choice!==null,f=1+swap;
 const counts=[[f,16-2*f,4+f],[7,2,11]];
 const old=find('piles');
 old.replaceChildren();
 counts.forEach(([p,u,n],k)=>{
  const side=k?'B':'A',b=document.createElement('button'),v=sampleText(p,u,n);
  const token=(cls,ch,n)=>('<span class="token '+cls+'">'+ch+'</span>').repeat(n);
  b.className='sample'+(k===choice?' chosen':'');
  b.disabled=revealed;
  b.setAttribute('aria-label','Set '+side+', '+v.summary+(revealed?', sentiment '+pretty(v.s)+', ambivalence '+pretty(v.a)+', '+v.label:''));
  b.innerHTML='<span class="toprow"><b>Set '+side+'</b><span>'+v.summary+'</span></span><span class="tokens" aria-hidden="true">'+token('pos','+',p)+token('neutral','•',u)+token('neg','−',n)+'</span>'+
   (revealed?'<span class="scoreline">S '+pretty(v.s)+' &nbsp; A '+pretty(v.a)+' · '+v.label+'</span>':'');
  b.onclick=()=>{choice=k;renderMix();find('swap').focus({preventScroll:true})};
  old.appendChild(b);
 });
 find('mixnext').hidden=find('rebalance').hidden=!revealed;
 find('swap').disabled=swap===6;
 find('undo').disabled=swap===0;
 find('mixq').textContent=revealed?'Sentiment stays at −0.20. What happens to ambivalence?':'Select the set in which praise and criticism coexist more strongly.';
 let msg='';
 if(revealed)msg=swap===0?((choice===1?'Exactly. ':'Look again at B. ')+'Set B has more posts on both sides. In A, most posts are neutral. The same net score hides that difference.'):
 swap===1?'A is at the boundary. Six negative posts to two positive ones is a 3 to 1 ratio. Swap one more pair to see the classification change.':
 swap===6?'The two sets now match. The balance of praise and criticism changed even though the gap stayed at four posts.':
 'A now shows mixed discontent. Both praise and criticism grew, while negative posts still outnumber positive ones by four.';
 find('mixanswer').textContent=msg;
}
find('swap').onclick=()=>{swap=Math.min(6,swap+1);renderMix()};
find('undo').onclick=()=>{swap=Math.max(0,swap-1);renderMix()};
find('mixreset').onclick=()=>{swap=0;choice=null;renderMix()};
const date=i=>new Date(Date.UTC(2017,7+i,1)).toLocaleDateString('en-US',{month:'short',year:'numeric',timeZone:'UTC'});
const history=find('history');
const base=95;
history.innerHTML='<path stroke="#c7dae5" stroke-width="1" d="M0 16.6H960 M0 55.8H960 M0 114.6H960"/><path stroke="#8da9be" stroke-width="1" d="M0 95H960"/>'+months.map((v,i)=>{
 const h=Math.abs(v[6])*196;
 const opt=new Option(date(i),i);
 find('month').appendChild(opt);
 return '<g><title>'+date(i)+' · '+pretty(v[6])+'</title><rect class="back" x="'+(i*10)+'" y="0" fill="transparent" width="10" height="124"/><rect class="bar '+(v[6]<0?'less':'')+'" x="'+(i*10+1.3)+'" y="'+(v[6]>0?base-h:base)+'" width="7.4" height="'+h+'" rx="1.3"/></g>';
}).join('');
find('years').innerHTML=[['Aug 2017',0],['2019',17],['2021',41],['2023',65],['Jul 2025',96]].map(([y,i])=>'<span style="left:'+100*i/96+'%">'+y+'</span>').join('');
function month(i){
 ix=Math.min(95,Math.max(0,i));const r=months[ix],bi=r[6];
 find('prev').disabled=ix===0;find('next').disabled=ix===95;find('month').value=ix;
 group('[data-i]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.i)===ix)));
 group('#history g').forEach((g,j)=>{g.classList.toggle('selected',ix===j);g.querySelector('.back').classList.toggle('focusbar',j===ix)});
 const S=[r[0],r[2],r[4]];
 network(S,false);
 find('when').textContent=date(ix)+' · Hong Kong · Observed posts';
 find('balanceTitle').textContent=(bi>0?'Balanced':'Imbalanced')+' · Intensity '+pretty(bi);
 const compare='The two resident evaluations stayed negative throughout the study. The tourists’ view of development determined which of the two patterns appeared.';
 const message=ix===27?'The strongest balance in the series. Residents’ posts were sharply negative on both topics, while tourists’ posts leaned positive. Compare April 2023, when the signs were identical.':
 ix===68?'The same three signs as in November 2019. Tourists’ posts were nearly evenly split this time. Balance was about 138 times stronger in November 2019.':
 ix===69?'A month after April’s narrow positive margin, tourists’ posts leaned negative. This one sign change tipped the triangle into imbalance.':
 bi<0?'One of nine imbalanced months. Both groups expressed discontent with tourism development. Residents’ evaluations of tourists also leaned negative.':
 'One of 87 balanced months. '+compare;
 find('storytext').textContent=message;
 find('readings').innerHTML=S.map((v,k)=>'<p><b>'+names[k]+'</b><span class="'+polarity(v)+'">'+state(v,r[k*2+1])+'</span> · S '+pretty(v)+' · A '+pretty(r[k*2+1])+'</p>').join('');
 find('equation').textContent='S is sentiment. A is ambivalence. Thicker lines show stronger net sentiment. Multiply the three S values to get balance intensity.';
}
history.onclick=e=>{const bounds=history.getBoundingClientRect();month(Math.floor(96*(e.clientX-bounds.left)/bounds.width))};
find('month').onchange=e=>month(Number(e.target.value));
find('prev').onclick=()=>month(ix-1);
find('next').onclick=()=>month(ix+1);
group('[data-i]').forEach(b=>b.onclick=()=>month(Number(b.dataset.i)));
function setmode(next){
 view=next;
 modes.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===view)));
 find('sign-pane').hidden=view==='mixed';
 find('mix-pane').hidden=view!=='mixed';
 find('timeline').hidden=find('monthstory').hidden=view!=='series';
 find('play').hidden=view!=='puzzle';
 if(view==='puzzle')renderQuiz();
 if(view==='mixed')renderMix();
 if(view==='series')month(ix);
}
modes.forEach(b=>b.onclick=()=>setmode(b.dataset.mode));
group('[data-continue]').forEach(b=>b.onclick=()=>{setmode(b.dataset.continue);find('study').scrollIntoView({block:'start'});modes.find(m=>m.dataset.mode===view).focus({preventScroll:true})});
group('a[href="#study"]').forEach(a=>a.addEventListener('click',()=>setmode('puzzle')));
find('detail').addEventListener('click',e=>{if(e.target.closest('a[href="#study"]'))setmode('puzzle')});
setmode('puzzle');
})();