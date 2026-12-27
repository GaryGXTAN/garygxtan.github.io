(()=>{
'use strict';
const {months,sites,prefs,forecast}=window.jackson;
const $=id=>document.getElementById(id), fmt=x=>x.toLocaleString('en-US'), pct=(n,d)=>d?(n*100/d).toFixed(1)+'%':'—';
const names='January February March April May June July August September October November December'.split(' ');
const seasons=['Fall','Winter','Spring','Summer'];
const seasonOf=m=>[1,1,2,2,2,3,3,3,0,0,0,1][m-1];
let sel=9,area=0,scope=0,mixed=false;
const start=(n)=>names[months[n].m-1]+' '+months[n].y;
const choose=(a)=>a.map((t,i)=>'<option value="'+i+'">'+t+'</option>').join('');
$('period').innerHTML=choose(months.map((_,i)=>start(i)));
$('area').innerHTML=choose(['All six areas',...sites.map(s=>s.name)]);
const mapPos=s=>[(s.pt[0]+180)*262144/360-195*256,((1-Math.asinh(Math.tan(s.pt[1]*Math.PI/180))/Math.PI)/2*1024-371)*256];
const svg=(box,label,content)=>'<svg role="img" viewBox="'+box+'" aria-label="'+label+'">'+content+'</svg>';
const label=(x,y,t,c='',anchor='start')=>'<text class="'+c+'" x="'+x+'" y="'+y+'" text-anchor="'+anchor+'">'+t+'</text>';
const paths=window.valley;
const mg=$('map');
const geoBase='<image href="assets/relief.png" x="120" y="151" width="720" height="792"/>'+
 '<path d="'+paths.park+'" fill="#6e9580" fill-opacity=".15" fill-rule="evenodd" stroke="#577d6a" stroke-opacity=".7" stroke-dasharray="5 3" stroke-width="1.4"/>'+
 '<path d="'+paths.lake+'" fill="#89b7ca" fill-rule="evenodd" stroke="#689eb5" stroke-width=".7"/>'+
 '<path d="'+paths.road+'" stroke="white" stroke-width="4" fill="none"/><path d="'+paths.road+'" fill="none" stroke="#9e917c" stroke-width="1.8"/>'+
 '<g transform="translate(269 590) rotate(-74)">'+label(0,0,'TETON RANGE','gx-range','middle')+'</g>'+
 label(420,536,'GRAND TETON','gx-park','middle')+label(420,559,'NATIONAL PARK','gx-park','middle')+
 label(401,408,'Jackson','gx-water','middle')+label(401,430,'Lake','gx-water','middle')+
 '<path d="M438 408L526 405" stroke="#527b94" stroke-width="1.4"/>'+
 '<path d="M515 739L470 734" stroke="#26445a" stroke-width="1.5"/><rect x="510" y="735" width="10" height="10" fill="#26445a"/>'+label(459,751,'Jackson Hole Airport','gx-small','end')+
 '<circle cx="497" cy="869" r="7" stroke="#fff" stroke-width="2" fill="#162e40"/>'+label(513,879,'Jackson','gx-town')+
 '<g transform="translate(222 242)"><path d="M0 -11L7 13L0 9L-7 13Z" fill="#294254"/>'+label(0,-18,'N','gx-small','middle')+'</g>'+
 '<path d="M215 880v6h90v-6" stroke="#21384a" stroke-width="2" fill="none"/>'+label(260,871,'10 km','gx-small','middle');
mg.innerHTML=svg('176 175 652 748','The Jackson valley, from town to Headwaters. Select an area using a map label or the booking area list.',geoBase+'<g id="pins"></g>');
function map(){
 const M=months[sel],a=M.rows[area],max=11000;
 $('byStarts').setAttribute('aria-pressed',String(!mixed));$('byNights').setAttribute('aria-pressed',String(mixed));
 const offsets=[[-36,1], [36,2],[38,4],[30,6],[38,11],[39,10]];
 $('pins').innerHTML=sites.map((s,i)=>{
  const [x,y]=mapPos(s),[ox,oy]=offsets[i],left=ox<0,act=area===i+1,r=M.rows[i+1].n,ns=M.rows[i+1].nights;
  const signal=mixed?(ns[0]?ns[scope+1]/ns[0]:null):r?r/max:null,rad=signal===null?5:Math.max(2.5,Math.sqrt(signal)*24);
  const val=mixed?pct(ns[scope+1],ns[0]):fmt(r);
  const c=act?'#963317':mixed?(area?'#b68f6f':'#ab4825'):area?'#56829c':'#164f77';
  return '<g class="gx-site" data-area="'+(i+1)+'" transform="translate('+x+','+y+')"><title>'+s.name+' · '+val+(mixed?' shared nights':' starts')+'</title><rect x="'+(left?-192:-24)+'" y="-27" width="228" height="54" fill="transparent"/>'+
  '<path d="M0 0L'+(ox+(left?6:-6))+' '+oy+'" stroke="'+c+'" stroke-width="1.5"/>'+
  '<circle fill="'+(signal===null?'#f7f7f3':c)+'" fill-opacity=".9" stroke="'+(signal===null?'#71828c':'#fff')+'" stroke-width="2" r="'+rad+'"/>'+
  (act?'<circle r="'+(rad+4)+'" stroke="#aa411b" stroke-width="2" fill="none"/>':'')+
  label(ox,oy-2,s.name,act?'gx-picked':'gx-label',left?'end':'start')+label(ox,oy+20,val,'gx-mvalue',left?'end':'start')+'</g>'
 }).join('');
 $('mapArea').textContent=area?sites[area-1].name:'Grand Teton area';
 $('mapCaption').textContent=start(sel)+' · '+(mixed?'Circles show the percentage of nights with both groups.':'Circles show booking starts.');
 $('mapAll').hidden=!area;
}
function series(){
 const tracks=[
 ['Park visits',months.map(m=>m.visits),'NPS recreation visits'],
 ['Town shuttle',months.map(m=>m.town),'START Town Shuttle rides'],
 ['Air arrivals',months.map(m=>m.air),'Passengers arriving at Jackson Hole Airport'],
 ['Bookings',months.map(m=>m.rows[area].n),'Reservation starts'],
 ['Shared nights',months.map(m=>{let ns=m.rows[area].nights;return ns[0]?100*ns[scope+1]/ns[0]:null}),'Percent of eligible facility-nights with both origin groups']];
 let w=Math.max(276,$('timeChart').clientWidth),small=w<470,H=small?53:57, W0=small?102:147, last=w-14,step=(last-W0)/11;
 const xx=i=>W0+i*step;
 let g='<rect x="'+(xx(sel)-step*.44)+'" y="2" width="'+step*.88+'" height="'+(5*H+24)+'" fill="#e2edf3"/>';
 const tick=(v,j)=>v===null?'—':j===4?v.toFixed(1)+'%':fmt(v);
 tracks.forEach(([key,values,desc],j)=>{
  const base=H*(j+1)-6,mx=j===4?100:Math.max(1,...values),yy=v=>base-v/mx*(H-20),ink=j>=3?'#a44423':'#20597e';
  g+=label(0,base-H+21,key,'gx-row')+label(0,base-2,tick(values[sel],j),'gx-amount');
  g+='<line x1="'+(W0-5)+'" x2="'+(last+7)+'" y1="'+base+'" y2="'+base+'" stroke="#cad1d1"/>';
  
  let path='',down=false;
  values.forEach((v,i)=>{if(v===null){down=false;return}path+=(down?'L':'M')+xx(i)+','+yy(v);down=true});
  g+='<path d="'+path+'" fill="none" stroke="'+ink+'" stroke-width="2"/>';
  values.forEach((v,i)=>{if(v===null)return;g+='<circle cx="'+xx(i)+'" cy="'+yy(v)+'" r="'+(sel===i?4.7:2.5)+'" stroke="'+(sel===i?'white':ink)+'" stroke-width="'+(sel===i?1.6:.6)+'" fill="'+ink+'"/>'});
 });
 months.forEach((m,i)=>{
  const nm=names[m.m-1].slice(0,w<410?1:3);
  g+=label(xx(i),H*5+14,nm,i===sel?'gx-mo picked':'gx-mo','middle');
  g+='<rect x="'+(xx(i)-step/2)+'" y="0" width="'+step+'" height="'+(5*H+27)+'" fill="transparent" data-mo="'+i+'"><title>'+start(i)+' · '+tracks.map(([k,arr],j)=>k+' '+tick(arr[i],j)).join(' · ')+'</title></rect>';
 });
 $('timeChart').innerHTML=svg('0 0 '+w+' '+(H*5+30),'October 2024 to September 2025. Each series starts at zero with its own scale. Select a month.',g);
}
const issueList=[['Traffic management','road congestion','1.75',39],['Town parking','parking in town','2.32',47],['Trailhead parking','trailhead parking','2.55',40],['Respect for wildlife','human impacts on wildlife','2.78',45]];
const {counts,zones,mentions,terms,entries}=window.samples;
function issues(){
 const i=$('issue').selectedIndex,wasOpen=document.querySelector('.gx-words')?.open;
 const [a,b,c,d]=issueList[i-1]||[];
 const examples=['One visitor recalled that residents helped them find information.','One visitor suggested more frequent shuttles to reduce congestion.','One visitor worried that adding parking could make Jackson less walkable.','One visitor suggested a choice between more trailhead spaces and more shuttles.','One visitor described learning why feeding animals changes their behavior.'];
 const a1=i?'<p><strong>'+c+' <small>/ 5</small></strong> Residents rated '+a.toLowerCase()+'.</p><p><strong>'+d+'%</strong> of visitors called '+b+' a moderate or major problem.</p>':'<p><strong>3.72 <small>/ 5</small></strong> Residents’ satisfaction with the local welcome.</p><p><strong>4.18 <small>/ 5</small></strong> Visitors’ rating of residents’ friendliness.</p>';
 $('voices').innerHTML=a1+'<p class="survey-note">Residents (2025) and visitors (2023–24) answered different questions.</p><details class="gx-words"><summary>Explore visitor comments</summary><p>'+examples[i]+'</p><p class="survey-note">'+mentions[i]+' of '+entries+' published comments include '+terms[i].split('|').map(w=>'“'+w+'”').join(' or ')+'. Word counts do not measure sentiment.</p></details>';
 if(wasOpen)document.querySelector('.gx-words').open=true;
}
function lake(){
 const m=+$('mode').value,n=[102,166,152,186][m],sw=zones['Southwest Loop Trail'][m];
 $('tracknote').textContent='Summer 2025 · '+n+' tracks. '+sw+'% reached the Southwest Loop, compared with 34% overall.';
 $('zones').innerHTML=Object.entries(zones).map(([name,arr])=>'<div class="track"><span>'+name+'</span><span class="bars"><i style="width:'+arr[m]+'%"></i><i style="width:'+arr[4]+'%"></i></span><span>'+arr[m]+'% <small>'+arr[4]+'%</small></span></div>').join('');
 let str=label(1,23,'June – September','ax');
 counts.forEach(([y,v],i)=>{
  const x=4+i*32,b=160-v/1000;
  str+='<rect x="'+x+'" y="'+b+'" width="22" height="'+(160-b)+'" fill="'+(i===9?'#a34323':'#648195')+'"><title>'+y+' · '+fmt(v)+' crossings</title></rect>';
  if(i===0||i===4||i===9)str+=label(x+11,179,String(y),'ax','middle')+label(x+11,b-8,fmt(v),'ax',i===0?'start':i===9?'end':'middle')
 });
 $('annual').innerHTML=svg('-9 0 336 190','Southwest Jenny Lake Loop trail counter. '+counts.map(c=>c.join(' ')).join(', '),str);
}
function linkLake(){
 const notes=months.slice(8,11).map(m=>m.rows[5].nights);
 const total=notes.reduce((v,r)=>v+r[0],0),mixedN=notes.reduce((v,r)=>v+r[scope+1],0);
 const inStudy=sel>=8&&sel<=10;
 const night=months[sel].rows[5].nights;
 const current=inStudy?start(sel)+' · Both groups booked Jenny Lake on '+night[scope+1]+' of '+night[0]+' eligible nights.':'June–August 2025 · Both groups booked Jenny Lake on '+mixedN+' of '+total+' eligible nights.';
 $('bridge').innerHTML=current+' <button type="button" id="onLake">'+(area===5&&inStudy?'See on map':'Select on map')+' ↑</button>';
 $('onLake').onclick=()=>{area=5;if(!inStudy)sel=9;update();$('area').focus({preventScroll:true});document.querySelector('.gx-toolbar').scrollIntoView({block:'start'})};
}
$('mode').onchange=lake;lake();
function opinions(){
 const si=seasonOf(months[sel].m);
 $('seasonNote').textContent=seasons[si]+' preferences · Teton County, Wyoming';
 const seasonal=months.filter(v=>seasonOf(v.m)===si);
 const allVisits=seasonal.reduce((a,m)=>a+m.visits,0);
 const total=seasonal.reduce((a,m)=>a+m.rows[area].nights[0],0),shared=seasonal.reduce((a,m)=>a+m.rows[area].nights[scope+1],0);
 const place=area?'At '+sites[area-1].name:'Across all six booking areas';
 $('seasonLink').innerHTML='<strong>'+prefs[si][0]+'%</strong> of surveyed residents wanted less tourism in '+seasons[si].toLowerCase()+'. Grand Teton recorded <strong>'+fmt(allVisits)+'</strong> visits that season in FY 2025. '+(total?place+', <strong>'+shared+' of '+total+'</strong> eligible facility-nights had both booking groups.':place+', there were no eligible nights.')+' <span>These figures cannot explain residents’ views.</span>';
 const cols=['#315e7c','#dadfdd','#af4b26'];
 $('preferences').innerHTML='<div class="key">'+['Less','Same','More'].map((k,i)=>'<span><i style="background:'+cols[i]+'"></i>'+k+'</span>').join('')+'</div>'+prefs.map((r,i)=>{
  let tot=r.reduce((a,b)=>a+b,0);
  return '<button data-season="'+i+'" aria-pressed="'+(i===si)+'"><span>'+seasons[i]+'</span><span class="band">'+r.map((v,j)=>'<i style="width:'+v/tot*100+'%;background:'+cols[j]+'"></i>').join('')+'</span><b>'+r[0]+'%</b></button>'
 }).join('')+'<small>Right column shows the share wanting less tourism.</small>';
 const [l,u,h]=prefs[si];const scores=prefs.map(([n,z,p])=>[(p-n)/(p+n+z),(p+n-2*Math.abs(p-n))/(p+n+z)]);
 const x=n=>167+140*n,y=n=>100-80*n;
 let g='<path d="M27 100H307 M167 20V180" stroke="#8e999e" fill="none"/>'+label(27,14,'More mixed','ax')+label(27,194,'Less tourism','ax')+label(307,194,'More tourism','ax','end');
 const off=[[-12,18],[-13,-11],[54,-14],[12,5]];
 g+=scores.map(([s,a],i)=>'<g data-season="'+i+'"><path d="M'+x(s)+' '+y(a)+'l'+off[i][0]*.86+' '+(off[i][1]-5)*.85+'" stroke="#889da5"/><circle cx="'+x(s)+'" cy="'+y(a)+'" r="'+(si===i?5:3.5)+'" fill="'+(si===i?'#ad4520':'#346589')+'"/>'+label(x(s)+off[i][0],y(a)+off[i][1],seasons[i],si===i?'ax picked':'ax',i<=1?'end':'start')+'</g>').join('');
 $('quadrant').innerHTML=svg('0 0 335 204','Seasonal preference index and group ambivalence',g);
 const dec=n=>(n>0?'+':n<0?'−':'')+Math.abs(n).toFixed(2);
 $('scoreNote').textContent=seasons[si]+' · '+l+'% less, '+u+'% same, '+h+'% more. Direction '+dec(scores[si][0])+', ambivalence '+dec(scores[si][1])+'.';
}
function update(){
 const m=months[sel],row=m.rows[area],ns=row.nights,shared=ns[scope+1],local=row.local[scope];
 $('area').value=area;$('scope').value=scope;$('period').value=sel;
 $('dateStamp').textContent=start(sel);
 map();series();opinions();linkLake();
 const place=area?sites[area-1].name:'All six areas';
 const july=months[9].rows[area].nights,aug=months[10].rows[area].nights;

 const origin=['Jackson ZIPs','100 km','50 km'][scope];

 const difference=ns[0]&&sel!==0&&months[sel-1].rows[area].nights[0]?shared/ns[0]-months[sel-1].rows[area].nights[scope+1]/months[sel-1].rows[area].nights[0]:null;
 const note=$('changeNote');
 if((sel===9||sel===10)&&july[0]&&aug[0]){
  note.textContent='July '+pct(july[scope+1],july[0])+'  /  August '+pct(aug[scope+1],aug[0])+'  ·  '+origin;
 }else if(difference!==null){note.textContent=(difference>0?'+':'')+(difference*100).toFixed(1)+' percentage points from '+names[months[sel-1].m-1]+' · '+origin;}
 else{note.textContent='';}
 note.hidden=!note.textContent;
 $('originStats').innerHTML='<h5>Booking origins</h5><span>'+place+'</span>';
 $('origins').innerHTML=row.g?'<div class="states">'+row.states.map(([st,v])=>'<span><b>'+st+'</b> '+fmt(v)+'</span>').join('')+'</div><small>Top states by bookings. '+fmt(row.g)+' of '+fmt(row.n)+' bookings matched a ZIP. '+fmt(local)+' met the local definition.</small>':'<p class="survey-note">No matched reservation starts here in '+names[m.m-1]+'. Other series cover the valley.</p>';
 const ab=scope===0?'Jackson ZIPs and other US ZIPs':'both sides of the '+(scope===1?'100':'50')+' km cutoff';
 $('finding').innerHTML=ns[0]?'<p><b>'+shared+' of '+ns[0]+'</b> eligible facility-nights had bookings from '+ab+'.</p><small>Bookings cannot confirm residency, attendance or contact.</small>':'<p>No eligible nights in '+start(sel)+'.</p><small>Too few matched stays to estimate overlap.</small>';
 $('historical').textContent='Jackson · '+start(sel)+' mean daily high '+Math.round(m.temps[1]*9/5+32)+'°F / '+m.temps[1].toFixed(1)+'°C ('+m.temps[0]+' days)';
}
async function weather(){
 const out=$('forecast');
 function show(data,isLive){
  const p=data.period;
  const current=new Date(p.endTime).getTime()>Date.now();
  const ts=new Date(data.at).toLocaleString('en-US',{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit',timeZone:'America/Denver'});
  out.textContent=(isLive&&current?'Jackson forecast':'Saved forecast')+' · '+ts+' MT · '+(current?p.name:'Past period')+' '+p.temperature+'°'+p.temperatureUnit+' / '+Math.round((p.temperature-32)*5/9)+'°C, '+p.shortForecast;
 }
 out.textContent='Jackson forecast unavailable';
 try{
 const r=await fetch(forecast.url,{signal:AbortSignal.timeout(7500),referrerPolicy:'no-referrer'});
 if(!r.ok)return;
 const live=(await r.json()).properties;
 if(live?.periods?.length && new Date(live.periods[0].endTime).getTime()>Date.now())show({period:live.periods[0],at:live.generatedAt},true);
 }catch{}
}
$('area').onchange=e=>{area=+e.target.value;if(area===5)$('jl').open=true;update()};
$('period').onchange=e=>{sel=+e.target.value;update()};
$('scope').onchange=e=>{scope=+e.target.value;update()};
$('issue').onchange=issues;
$('byStarts').onclick=()=>{mixed=false;map()};$('byNights').onclick=()=>{mixed=true;map()};
$('clear').onclick=()=>{mixed=false;area=0;scope=0;sel=9;$('jl').open=false;$('mode').value='2';lake();$('issue').selectedIndex=0;document.querySelector('.gx-words').open=false;issues();update()};
$('mapAll').onclick=()=>{area=0;update()};
$('back-mo').onclick=()=>{sel=(sel+11)%12;update()};
$('next-mo').onclick=()=>{sel=(sel+1)%12;update()};
$('map').addEventListener('click',e=>{let target=e.target.closest('[data-area]');if(target){area=area===+target.dataset.area?0:+target.dataset.area;if(area===5)$('jl').open=true;update()}});
$('timeChart').addEventListener('click',e=>{let target=e.target.closest('[data-mo]');if(target){sel=+target.dataset.mo;update()}});
for(const box of [$('preferences'),$('quadrant')])box.addEventListener('click',e=>{let target=e.target.closest('[data-season]');if(target){const s=+target.dataset.season;sel=[0,2,5,8][s];update();$('preferences').querySelector('[data-season="'+s+'"]').focus({preventScroll:true})}});
let last=0;
new ResizeObserver(([e])=>{if(last!==e.contentRect.width){last=e.contentRect.width;series()}}).observe($('timeChart'));
update();issues();weather()
})();
