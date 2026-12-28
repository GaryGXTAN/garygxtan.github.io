const one = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const links=one('#links'), toggle=one('#toggle');
function menu(show) {
  links.classList.toggle('active',show);
  toggle.setAttribute('aria-expanded',String(show));
  toggle.setAttribute('aria-label',show?'Close menu':'Open menu');
}
toggle.addEventListener('click',()=>menu(!links.classList.contains('active')));
document.addEventListener('click',e=>{if (!toggle.contains(e.target)) menu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape' && links.classList.contains('active')){menu(false);toggle.focus()}});
document.addEventListener('focusin',e=>{if(!e.target.closest('header')) menu(false)});
const navLinks=all('nav a, .reach');
function currentSection(){
  const last=window.innerHeight+window.scrollY >= document.documentElement.scrollHeight-6;
  let current=navLinks[0];
  for (const a of navLinks) if(one(a.hash).getBoundingClientRect().top <= 125) current=a;
  if(last) current=navLinks.at(-1);
  if(!current.hasAttribute('aria-current')){
    navLinks.forEach(a=>a.removeAttribute('aria-current'));
    current.setAttribute('aria-current','location');
  }
}
currentSection();
window.addEventListener('scroll',currentSection,{passive:true});
window.addEventListener('resize',()=>{menu(false);currentSection()});
const modal=one('#detail');
all('[data-story]').forEach(button=>button.addEventListener('click',()=>{
  const image=button.closest('article').querySelector('img');
  one('#detail-title').textContent=button.closest('article').querySelector('.story-title').textContent;
  one('#details').replaceChildren(one('#'+button.dataset.story).content.cloneNode(true));
  one('img.art').src=image.src;
  one('img.art').dataset.key=button.dataset.story;
  const go=modal.querySelector('[data-explorer-view]');
  if(go)go.addEventListener('click',e=>{
    const view=document.getElementById(go.dataset.explorerView);
    if (!view) { modal.close(); return; }
    e.preventDefault();
    modal.close();
    view.click();
    if(location.hash!==go.hash) location.hash=go.hash;
    else one('#explorer').scrollIntoView({block:'start'});
    view.focus({preventScroll:true});
  });
  modal.showModal();
  modal.scrollTop=0;
}));
all('dialog').forEach(dialog=>{
  dialog.querySelector('.dismiss').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',e=>{
    const r=dialog.getBoundingClientRect();
    if(e.target===dialog && (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)) dialog.close();
  })
});
const groups=all('[data-list]');
groups.forEach(button=>{
  button.setAttribute('aria-controls',button.dataset.list);
  button.addEventListener('click',()=>{
    groups.forEach(b=>{b.setAttribute('aria-pressed',String(b===button));one('#'+b.dataset.list).hidden=b!==button});
    one('#announce').textContent='Showing '+button.textContent;
  });
});
const cites=["Tan, G., & Hsu, C. H. C. (2027). Trajectories in triadic stakeholder relations: A framework of sentiment, ambivalence, and balance. Tourism Management, 120, Article 105577. https://doi.org/10.1016/j.tourman.2026.105577","Tan, G., Mowen, A. J., & Pan, B. (2026). Validating mobility data for state park visitation monitoring and estimation. Journal of Park and Recreation Administration. Advance online publication. https://doi.org/10.18666/JPRA-2026-13668","Parkinson, C., Gong, Y., Tan, G., & Pan, B. (2025). Tourist monitoring compass: Linking measurement with constructs for nature-based tourism monitoring. Journal of Hospitality and Tourism Horizons, 1(4), 438–451. https://doi.org/10.1108/JHTH-04-2025-0070","Hsu, C. H. C., Tan, G., & Stantic, B. (2024). A fine-tuned tourism-specific generative AI concept. Annals of Tourism Research, 104, Article 103723. https://doi.org/10.1016/j.annals.2023.103723","Tan, G., & Hsu, C. H. C. (2024). Can host–tourist interaction pull the plug on tourist stereotypes? Exploring the power of emotional solidarity. Tourism Management Perspectives, 50, Article 101211. https://doi.org/10.1016/j.tmp.2023.101211","Diebold, G., Tan, G., & Calacci, D. (2026). When is data annotation participatory? Authority distribution and knowledge governance in AI data work. SSRN preprint. https://doi.org/10.2139/ssrn.7701540"];
all('[data-cite]').forEach(b=>b.addEventListener('click',async()=>{
  const citation=cites[Number(b.dataset.cite)];
  try {
    await navigator.clipboard.writeText(citation);
    b.querySelector('span').textContent='Copied';
    one('#announce').textContent='Citation copied to clipboard';
    window.setTimeout(()=>b.querySelector('span').textContent='Copy citation',2000);
  } catch {
    const txt=one('textarea');
    txt.value=citation; one('#cite-modal').showModal();txt.focus();txt.select();
  }
}));


