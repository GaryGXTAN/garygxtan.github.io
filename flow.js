// A scenario is deterministic. Animation and inspection read the same itineraries.
(()=>{
'use strict';
const $=id=>document.getElementById(id),all=s=>[...document.querySelectorAll(s)];
const {names,step,end,scenario}=window.JL,G=window.JLGeo;
const x=m=>382+m/5,y=m=>245+m/5,xy=p=>[x(p[0]).toFixed(1),y(p[1]).toFixed(1)].join(','),line=a=>'M'+a.map(xy).join(' ');
const pressed=(el,b)=>el.setAttribute('aria-pressed',String(b));
const setRange=r=>r.style.setProperty('--pct',(100*r.value/r.max)+'%');
const text=(id,value)=>$(id).textContent=value;
const clock=t=>{const a=360+Math.floor(t),h=Math.floor(a/60);return (h%12||12)+':'+String(a%60).padStart(2,'0')+' '+(h<12?'am':'pm')};
const delta=n=>n>0?'+'+n:n<0?'−'+Math.abs(n):'0';
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
let firstVisit=0,lastVisit=780;
let active=2,service=50,localTime=280,diff=false,mix=false,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,rate=1,base,trial,visible=false,frame=0,last=0,prevT=-1,baseShift;
const canvas=$('fleets'),ctx=canvas.getContext('2d'), key=['#235e87','#bd4e18','#06705c'];
const mainPaths=['south','sw','falls','link','boarding','plaza'];
const lakeMap=G.water.map(p=>line(p)+'Z').join('');
const pins=[
 [739,339,655,429],[490,553,483,494],[209,343,360,306],[373,44,329,104],[144,208,207,134]
];
$('land').innerHTML='<defs><linearGradient id="lakeBlue" x1="0%" x2="25%" y1="0%" y2="100%"><stop stop-color="#93bdd0"/><stop offset="1" stop-color="#bcdae0"/></linearGradient><clipPath id="shoreMask"><path d="'+lakeMap+'"/></clipPath></defs>'+
 '<path d="'+lakeMap+'" fill="url(#lakeBlue)" stroke="#6698ab" stroke-width="1.6"/><g clip-path="url(#shoreMask)" fill="none" stroke="#eaf7f5" opacity=".29">'+[8,16,24].map((w,i)=>'<path d="'+lakeMap+'" stroke-width="'+w+'" opacity="'+(.85-i*.22)+'"/>').join('')+'</g>'+
 '<path class="guides" d="'+G.trails.map(line).join('')+'"/>'+
 mainPaths.map((k,i)=>'<path d="'+line(G.paths[k])+'" fill="none" stroke="#fffff6" stroke-opacity=".98" stroke-width="8"/><path d="'+line(G.paths[k])+'" fill="none" stroke="#738e90" stroke-width="2.3"/>').join('')+
 '<path class="shuttle-path" d="'+line(G.paths.boat)+'"/>'+
 '<text class="lakeName" x="577" y="140" text-anchor="middle">Jenny Lake</text>'+
 '<text class="boattext" id="boatTitle" transform="translate(507,235) rotate(43)" text-anchor="middle">Shuttle</text>'+
 '<text class="spire" transform="translate(95 358) rotate(-69)" text-anchor="middle">TETON RANGE</text>'+
 '<text x="138" y="54" class="tiny" text-anchor="middle">Inspiration Point</text><path d="M146 60L179 83" stroke-width="1" stroke="#546c70"/>'+
 '<text x="692" y="498" class="tiny">Visitor center</text><path d="M689 487l-22 -46" stroke="#66777c" stroke-width="1.4"/>'+
 '<g transform="translate(804,58)"><path d="M0 -11L-8 13 0 9 8 13Z" fill="#264859"/><text text-anchor="middle" class="distance" y="-19">N</text></g>'+
 '<path d="M40 566v7h100v-7" fill="none" stroke="#183748" stroke-width="2.7"/><text class="distance" x="90" y="560" text-anchor="middle">500 m</text>'+
 pins.map(([tx,ty,px,py])=>'<path d="M'+px+' '+py+'L'+tx+' '+ty+'" stroke="#455f6b" stroke-width="1.3"/><circle cx="'+px+'" cy="'+py+'" r="3" fill="#28455c"/>').join('');
$('locationPins').innerHTML=pins.map(([px,py],i)=>'<button class="pin" style="left:'+px/8.6+'%;top:'+py/6.2+'%" data-pick="'+i+'">'+names[i]+'<strong id="pinNum'+i+'"></strong></button>').join('');
$('siteTable').innerHTML=names.map((n,i)=>'<button class="sim-site" data-pick="'+i+'"><span>'+n+'</span><span></span><span></span><span></span></button>').join('');
const fi=()=>Math.floor(localTime/step),series=s=>mix?s.unique:s.series,measure=s=>mix?s.reached:s.peak;
let graphX,graphY;
function chart(){
 const a=series(base.sites[active]),b=series(trial.sites[active]);
 const w=clamp($('spark').clientWidth||530,310,700),h=128,top=Math.max(5,Math.ceil(Math.max(...a,...b)/10)*10);
 graphX=i=>29+(w-55)*i/(a.length-1);graphY=v=>101-84*v/top;
 const row=v=>'<path d="M29 '+graphY(v)+'H'+(w-25)+'" stroke="#c4cecc" stroke-width="1"/><text x="22" text-anchor="end" y="'+(graphY(v)+4)+'">'+v+'</text>';
 const path=arr=>arr.map((v,i)=>(i?'L':'M')+graphX(i).toFixed(1)+' '+graphY(v).toFixed(1)).join('');
 $('spark').innerHTML='<svg role="img" aria-label="Normal and simulated visitor counts for '+names[active]+' by time of day. Change the time using the playback slider." viewBox="0 0 '+w+' '+h+'">'+row(0)+row(top)+row(top/2)+
 '<path d="'+path(b)+'L'+(w-26)+' 101H29Z" fill="#b6552920"/><path d="'+path(b)+'" stroke="#ad4b23" stroke-width="2.2" fill="none"/><path d="'+path(a)+'" stroke="#2e6584" stroke-dasharray="4 4" stroke-width="1.7" fill="none"/>'+
 [0,36,72,108,156].map((t,i)=>'<text x="'+graphX(t)+'" y="121" text-anchor="middle">'+['6 am','9 am','Noon','3 pm','7 pm'][i]+'</text>').join('')+
 '<g id="cursor"><path d="M0 9V102" stroke="#24475c" stroke-width="1"/><circle id="baseNow" r="4.2" stroke-width="1.5" stroke="white" fill="#2c6586"/><circle id="caseNow" r="4.2" stroke-width="1.5" stroke="white" fill="#ae4b22"/></g></svg>';
 prevT=-1;
}
function sync(){
 const t=fi(),i=Math.min(t,Math.floor(end/step));
 if(prevT===i)return;
 prevT=i;
 $('cursor').setAttribute('transform','translate('+graphX(i)+' 0)');
 const a=series(base.sites[active])[i],b=series(trial.sites[active])[i];
 $('caseNow').setAttribute('cy',graphY(b));$('baseNow').setAttribute('cy',graphY(a));
 text('spotTime',clock(i*step)+' · '+a+' → '+b);
 trial.sites.forEach((s,k)=>{
  const n=series(s)[i],d=n-series(base.sites[k])[i],node=$('pinNum'+k);
  node.textContent=diff?delta(d):n;
  node.className=diff?d>0?'increase':d<0?'decrease':'':'';
 });
}
function select(){
 all('#flow [data-pick]').forEach(p=>pressed(p,+p.dataset.pick===active));
 const a=base.sites[active],b=trial.sites[active],v=measure(a),w=measure(b),d=w-v;
 text('spotName',names[active]);
 text('spotMetric',mix?'Potential encounters':'Peak load');
 const metric=mix?' within 50 m of residents':(w?' at '+clock(b.peakAt):' at peak');
 const change=d?Math.abs(d)+(d<0?' fewer':' more')+' than normal':'same as normal';
 $('takeaway').innerHTML='<b>'+w+'</b> visitor'+(w===1?'':'s')+metric+' · '+change+'.';
 chart();sync();
}
function compare(){
 pressed($('seeLoad'),!mix);pressed($('seeMix'),mix);
 text('whatCount',mix?'Visitors within 50 m of a resident, counted once per zone.':'Peak visitor count in each zone, sampled every five minutes.');
 pressed($('mapNow'),!diff);pressed($('mapDiff'),diff);text('mapNow',mix?'Near residents':'Visitor count');
 text('pinKey',(diff?'Change from normal':mix?'Visitors within 50 m of residents':'Visitors by zone')+' · Five-minute intervals. '+(mix?'Rings mark proximity.':'Select a zone to see the daily pattern.'));
 all('.sim-site').forEach((row,i)=>{
  const a=measure(base.sites[i]),b=measure(trial.sites[i]),d=b-a;
  const n=row.children;n[1].textContent=a;n[2].textContent=b;n[3].textContent=delta(d);n[3].className=d>0?'up':d<0?'down':'';
  row.setAttribute('aria-label',names[i]+', normal '+a+', scenario '+b+', change '+delta(d));
 });
 select();
}
function build(){
 const hike=+$('simWalk').value,stay=+$('simEast').value,shift=+$('resTime').value;
 if(baseShift!==shift){baseShift=shift;base=scenario({service:100,shift})}
 trial=service===100?base:scenario({service,hike,stay,shift});
 const {moved,w,e,skip}=trial;
 firstVisit=Math.max(0,Math.min(...trial.agents.map(p=>p.t0))-1);
 lastVisit=Math.max(...trial.agents.map(p=>p.t),...base.agents.map(p=>p.t));
 text('walkOut',hike+'%');text('eastOut',stay+'%');
 for(let el of [$('simWalk'),$('simEast')]){setRange(el);el.disabled=!moved}
 text('nMove',moved+' of 268');
 text('dist',moved?w+' hike · '+e+' stay east · '+skip+' skip the visit':'All 268 riders keep their planned boat trips.');
 $('land').classList.toggle('no-ferry',!service);
 text('boatTitle',service?'Shuttle boat':'Service paused');
 all('[data-service]').forEach(b=>pressed(b,+b.dataset.service===service));
 compare();draw();
}
function dot(x,y,r,fill,outline,lw){
 ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();
 if(outline){ctx.strokeStyle=outline;ctx.lineWidth=lw;ctx.stroke()}
}
function boat(px,py,direction){
 ctx.save();ctx.translate(px,py);ctx.rotate(direction?-.75-Math.PI/2:.82);
 ctx.lineWidth=1.8;ctx.strokeStyle='#fffefa';ctx.fillStyle='#153f5f';
 ctx.beginPath();ctx.moveTo(-11,-5.4);ctx.lineTo(5,-5.4);ctx.lineTo(13,0);ctx.lineTo(5,5.4);ctx.lineTo(-11,5.4);ctx.closePath();ctx.stroke();ctx.fill();
 ctx.fillStyle='#f8faf6';ctx.fillRect(-5,-3,8,6);ctx.restore();
}
function draw(){
 ctx.setTransform(canvas.width/860,0,0,canvas.height/620,0,0);ctx.clearRect(0,0,860,620);
 const t=localTime,j=fi(),small=canvas.clientWidth<520;
 const riders=[],boats=new Map();
 for(let a of trial.agents){
  if(t<a.t0||t>=a.t)continue;
  const f=t-a.t0,i=Math.floor(f),z=a.zone[i],u=f-i;
  const px=x(a.xy[2*i]*(1-u)+a.xy[2*i+2]*u),py=y(a.xy[2*i+1]*(1-u)+a.xy[2*i+3]*u);
  if(z===5){
   const moving=a.xy[i*2+2]<a.xy[i*2];boats.set(moving,[px,py]);continue
  }
  const onSpot=a.xy[i*2]===a.xy[i*2+2]&&a.xy[i*2+1]===a.xy[i*2+3],m=onSpot?Math.sqrt(a.spread)*12:Math.sqrt(a.spread)*3.6;
  const dx=m*Math.sin(a.id*2.4),dy=m*Math.cos(a.id*2.4);
  const h=Math.max(0,i-1),moving=!onSpot&&a.zone[h]===z;
  riders.push({x:px+dx,y:py+dy,tail:moving?[x(a.xy[2*h])+dx,y(a.xy[2*h+1])+dy]:null,kind:a.group,k:z,near:mix&&trial.near[j].has(a.id)&&a.zone[j*step-a.t0]===z});
 }
 if(!mix){
  ctx.save();ctx.globalAlpha=.14;
  for(let p of riders)if(p.kind!==2){
   const color=p.kind===0?'42,92,123':'193,76,17';
   const grad=ctx.createRadialGradient(p.x,p.y,2,p.x,p.y,19);
   grad.addColorStop(0,'rgba('+color+',1)');grad.addColorStop(1,'rgba('+color+',0)');dot(p.x,p.y,19,grad);
  }ctx.restore();
 }
 // Short tapered wakes show direction along the trails without drawing full trip histories.
 for(const p of riders)if(p.tail&&(!mix||p.near||p.kind===2)){
  const [tx,ty]=p.tail,dx=p.x-tx,dy=p.y-ty,D=Math.hypot(dx,dy);
  if(D<5)continue;
  const w=2.3/D,q=Math.min(1,12/D);
  ctx.beginPath();ctx.moveTo(p.x-w*dy,p.y+w*dx);ctx.lineTo(p.x-q*dx,p.y-q*dy);
  ctx.lineTo(p.x+w*dy,p.y-w*dx);ctx.fillStyle=key[p.kind];ctx.globalAlpha=.58;ctx.fill();
 }
 ctx.globalAlpha=1;
 for(const p of riders)if(p.kind!==2){
  const r=small?4.05:3.05;
  if(p.near)dot(p.x,p.y,r+4,'#ffffffc0','#006b57',1.7);
  ctx.globalAlpha=(mix&&!p.near) ? .41 : .93;
  dot(p.x,p.y,r,key[p.kind],'#fffefa',1);
 }
 ctx.globalAlpha=1;
 for(const p of riders)if(p.kind===2){
  dot(p.x,p.y,small?6.3:5.2,'#fffef5','#086a58',1.8);dot(p.x,p.y,small?4:3.4,key[2]);
 }
 for(let [back,[px,py]] of boats)boat(px,py,back);
 text('clock',clock(t));$('simTime').value=Math.floor(t);$('simTime').setAttribute('aria-valuetext',clock(t));setRange($('simTime'));sync()
}
function animate(ts){
 frame=0;if(!playing||document.hidden||!visible||$('flow').hidden){last=0;return}
 if(!last||ts-last>=1000/32){
  if(last)localTime+=Math.min(120,ts-last)/1000*rate*4.5;
  if(localTime>=end||localTime>lastVisit+8)localTime=firstVisit;
  last=ts;draw();
 }
 frame=requestAnimationFrame(animate);
}
function refresh(){
 if(frame)cancelAnimationFrame(frame);last=0;frame=0;
 if(playing&&visible&&!document.hidden&&!$('flow').hidden)frame=requestAnimationFrame(animate);
 $('simRun').setAttribute('aria-label',playing?'Pause animation':'Play animation');
 $('simRun').innerHTML='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="'+(playing?'M3 2h3.5v12H3ZM9.5 2h3.5v12H9.5Z':'M3.5 1L15 8 3.5 15Z')+'"/></svg>';
 text('simSpeed',rate+'×');
}
function jump(t){localTime=clamp(t,0,end);playing=false;refresh();draw()}
function switchTo(data){
 $('observations').hidden=!data;$('flow').hidden=data;
 pressed($('toData'),data);pressed($('toFlow'),!data);
 if(!data){chart();draw()}
 refresh();
}
$('toFlow').onclick=()=>switchTo(false);
$('toData').onclick=()=>switchTo(true);
$('mapToFlow').onclick=()=>{switchTo(false);$('explorer').scrollIntoView({block:'start'});$('toFlow').focus({preventScroll:true})};
$('toStudy').onclick=()=>{
 switchTo(true);
 $('area').value='5';$('area').dispatchEvent(new Event('change'));
 $('jl').open=true;$('jl').scrollIntoView({block:'start'});$('jl').querySelector('summary').focus({preventScroll:true});
};
$('simRun').onclick=()=>{playing=!playing;refresh()};
$('simSpeed').onclick=()=>{rate=rate===1?3:rate===3?6:1;refresh()};
$('simTime').oninput=e=>jump(+e.target.value);
$('spark').onclick=e=>{const r=$('spark').getBoundingClientRect(),w=clamp(r.width,310,700);jump(Math.round(((e.clientX-r.left)*w/r.width-29)/(w-55)*end/step)*step)};
all('#flow [data-pick]').forEach(el=>el.onclick=()=>{active=+el.dataset.pick;select()});
all('#flow [data-service]').forEach(el=>el.onclick=()=>{service=+el.dataset.service;build()});
for(const [id,other] of [['simWalk','simEast'],['simEast','simWalk']]){
 $(id).oninput=()=>{if(+$(id).value+ +$(other).value>100)$(other).value=100-$(id).value;build()}
}
$('resTime').onchange=build;
$('mapNow').onclick=()=>{diff=false;compare()};
$('mapDiff').onclick=()=>{diff=true;compare()};
$('seeMix').onclick=()=>{mix=true;compare();draw()};
$('seeLoad').onclick=()=>{mix=false;compare();draw()};
$('simReset').onclick=()=>{
 service=50;localTime=280;diff=false;rate=1;active=2;mix=false;
 $('simWalk').value=65;$('simEast').value=25;$('resTime').value=135;
 playing=!matchMedia('(prefers-reduced-motion: reduce)').matches;build();refresh();
};
build();refresh();
new IntersectionObserver(e=>{visible=e[0].isIntersecting;refresh()},{threshold:0}).observe($('simMap'));
new ResizeObserver(()=>{if(!$('flow').hidden){chart();draw()}}).observe($('spark'));
document.addEventListener('visibilitychange',refresh);
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',e=>{if(e.matches){playing=false;refresh()}});
})();
