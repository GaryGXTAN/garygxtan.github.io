// Local, reproducible counterfactual. No devices, reservations or reported encounters.
(function(global){
 'use strict';
 const geo=global.JLGeo;
 const end=780,step=5, B=5, names=['East shore','South Loop','Southwest Loop','West dock','Hidden Falls'];
 const baseZones={plaza:0,south:1,sw:2,link:3,falls:4,boarding:0,boat:B};
 const routes={};
 for(const [id,points] of Object.entries(geo.paths)){
  let lengths=[0];
  for(let i=1;i<points.length;i++)lengths.push(lengths[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]));
  const len=lengths.at(-1);
  routes[id]={len,at(t){
   const x=Math.max(0,Math.min(1,t))*len;
   let l=0,h=lengths.length-1;
   while(l+1<h){const m=(l+h)>>1;if(lengths[m]<x)l=m;else h=m}
   const f=(x-lengths[l])/(lengths[h]-lengths[l]||1);
   return [points[l][0]+(points[h][0]-points[l][0])*f,points[l][1]+(points[h][1]-points[l][1])*f];
  }};
 }
 function rand(seed){
  return ()=>{seed=seed+0x6D2B79F5|0;let a=Math.imul(seed^seed>>>15,1|seed);a=a+Math.imul(a^a>>>7,61|a)^a;return ((a^a>>>14)>>>0)/4294967296}
 }
 const rng=rand(83172), people=[];
 function add(type,n){
  for(let i=0;i<n;i++){
   let u=rng(),v=rng(),r=type==='resident';
   let start=r?Math.round(120*(u+v)):Math.round(45+200*(u+v));
   people.push({type,start,id:people.length,speed:.85+rng()*.30,stay:rng(),offset:rng(),rank:rng(),choice:rng()})
  }
 }
 add('east',186);add('short',36);add('walk',116);add('walkBoat',57);add('boatWalk',45);add('round',166);add('resident',48);
 const clients=people.filter(p=>['walkBoat','boatWalk','round'].includes(p.type)).sort((a,b)=>a.rank-b.rank);
 function plan(p,mode,resTime){
  const resident=p.type==='resident';
  const t0=p.start+(resident?resTime:0);
  let t=t0, legs=[];
  const foot=(id,rev=false,minutes,pause=0)=>{
   const z=baseZones[id],r=routes[id];
   const d=minutes||Math.round(r.len/(56*p.speed));
   legs.push({id,z,t,d,rev});t+=d;
   if(pause)rest(id,rev?0:1,z,pause);
  };
  function rest(id,pos,z,d){if(d>0){legs.push({id,z,t,d,pos});t+=d}}
  function sailing(back){
   const starts=back?6:0,left=Math.ceil((t-starts)/12)*12+starts;
   rest('boat',back?1:0,back?3:0,left-t);
   foot('boat',back,10);
  }
  const stroll=()=>foot('plaza',false,Math.round(36+32*p.stay));
  const out=()=>{foot('south');foot('sw')};
  const home=()=>{foot('sw',true);foot('south',true)};
  const sailOut=()=>{foot('boarding');sailing(false);foot('link')};
  const sailHome=()=>{foot('link',true);sailing(true);foot('boarding',true)};
  if(mode==='skip')return null;
  if(mode==='east')stroll();
  else{
   rest('south',0,0,Math.round(4+9*p.offset));
   if(mode==='short'){foot('south',false,0,Math.round(5+p.stay*14));foot('south',true)}
   else{
    if(mode==='boatWalk'||mode==='round')sailOut();else out();
    if(mode==='west'){foot('link',true,0,12);foot('link')}
    else{foot('falls',false,0,Math.round(10+p.stay*24));foot('falls',true)}
    if(mode==='walkBoat'||mode==='round')sailHome();else home();
   }
   rest('south',0,0,5);
  }
  // Sample once per simulated minute. Exact segment endpoints keep the paths connected.
  const xy=new Float32Array((t-t0+1)*2), zone=new Uint8Array(t-t0+1);
  for(let a of legs){
   const r=routes[a.id];
   for(let k=0;k<=a.d;k++){
    let i=a.t-t0+k, f=a.pos!==undefined?a.pos:(a.rev?1-k/a.d:k/a.d);
    let [x,y]=r.at(f);xy[i*2]=x;xy[i*2+1]=y;zone[i]=a.z;
   }
  }
  return {t0,t,xy,zone,id:p.id,group:resident?2:mode===p.type?0:1,mode,spread:p.offset};
 }
 function scenario({service=50,hike=65,stay=25,locals=24,shift=135}={}){
  const moved=clients.slice(0,Math.round((1-service/100)*clients.length)).sort((a,b)=>a.choice-b.choice);
  const n=moved.length,w=Math.round(n*hike/100),e=Math.min(n-w,Math.round(n*Math.min(stay,100-hike)/100));
  const switched=new Map(moved.map((p,i)=>[p.id,i<w?'walk':i<w+e?'east':'skip']));
  const agents=[];
  for(let p of people){
   if(p.type==='resident'&&p.id-606>=locals)continue;
   const z=plan(p,p.type==='resident'?['walk','east','west','east','walk','short'][p.id%6]:switched.get(p.id)||p.type,shift);if(z)agents.push(z)
  }
  const near=[];
  const sites=names.map((name,z)=>({name,z,peak:0,reached:0,series:[],seen:new Set(),unique:[],peakAt:0}));
  const residentList=agents.filter(a=>a.group===2);
  for(let time=0;time<=end;time+=step){
   const rs=names.map(()=>[]),hits=[],count=[0,0,0,0,0],pairs=[0,0,0,0,0];
   for(let r of residentList){
    let i=time-r.t0;if(i<0||time>=r.t)continue;
    const z=r.zone[i];if(z!==B)rs[z].push([r.xy[2*i],r.xy[2*i+1]]);
   }
   for(let p of agents){
    let i=time-p.t0;if(p.group===2||i<0||time>=p.t)continue;
    const z=p.zone[i];if(z===B)continue;
    count[z]++;
    for(let r of rs[z]){
     if((r[0]-p.xy[i*2])**2+(r[1]-p.xy[i*2+1])**2<=2500){
      sites[z].seen.add(p.id);hits.push(p.id);pairs[z]++;break
     }
    }
   }
   near.push(new Set(hits));
   for(let a of sites){
    const v=count[a.z];a.series.push(v);a.unique.push(pairs[a.z]);
    if(v>a.peak){a.peak=v;a.peakAt=time}
   }
  }
  for(let a of sites){a.reached=a.seen.size;delete a.seen}
  return {agents,sites,near,w,e,skip:n-w-e,kept:268-n,moved:n,settings:{service,hike,stay,locals,shift}}
 }
 global.JL={scenario,names,step,end,routes};
})(window);
