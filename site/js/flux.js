'use strict';
/* InsightFlux multi-page site: 3D scroll scene, themes, forms, assistant and home stage.
   Interactive examples live in demos.js. */
const CONFIG={
  whatsapp:'918608672282',email:'insightfluxa@gmail.com',phone:'+91 86086 72282',
  root:document.documentElement.dataset.root||'',            /* path back to the folder that holds js/firebase-helper.js */
  firebase:['https://www.gstatic.com/firebasejs/10.8.0/firebase-app-compat.js','https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore-compat.js']
};
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)), mix=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const wa=t=>`https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(t)}`;
const REDUCED=matchMedia('(prefers-reduced-motion: reduce)').matches;
const PHONE=matchMedia('(max-width:520px) and (orientation:portrait),(max-height:500px) and (orientation:landscape)');
const root=document.documentElement, stage=$('#stage'), hero=$('#hero'), toast=$('#toast');
let toastTimer;
function say(m){toast.textContent=m;toast.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('show'),1700)}

/* ───────────── Primary Palette (Palette 002: Crimson Red, Jet Black, Warm Ivory, Charcoal, Burgundy) ───────────── */
const lin=h=>[1,3,5].map(i=>Math.pow(parseInt(h.substr(i,2),16)/255,2.2));
const THEMES={ /* blocks: ivory, crimson, jet black, burgundy, warm soft, bright crimson, charcoal */
  violet:{name:'Crimson',C:['#F5F0E6','#B5122A','#111111','#800020','#E8DDD5','#D63248','#343434'],lo:[.24,.20,.20],hi:[.94,.91,.86],rim:[1.1,.22,.28],back:[.75,.12,.18],env:[.34,.28,.28],fog:[.96,.94,.90],sh:[.067,.067,.067],bar:'#F5F0E6'}
};
const theme='violet';
const themeHooks=[];

/* ───────────── Header and drawer ───────────── */
const burger=$('#burger'),drawer=$('#drawer');
function setMenu(open,back){
  root.classList.toggle('menu-open',open);burger.setAttribute('aria-expanded',open);burger.setAttribute('aria-label',open?'Close menu':'Open menu');
  drawer.setAttribute('aria-hidden',!open);document.body.style.overflow=open?'hidden':'';
  if(open){drawer.getBoundingClientRect();$('a',drawer).focus({preventScroll:true})}else if(back)burger.focus({preventScroll:true});
}
burger.addEventListener('click',()=>setMenu(!root.classList.contains('menu-open')));
addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(root.classList.contains('menu-open'))setMenu(false,true);else if($('#bot').classList.contains('open'))setBot(false);else if(document.activeElement.closest?.('.dd'))document.activeElement.blur()});
addEventListener('resize',()=>{if(innerWidth>1180&&root.classList.contains('menu-open'))setMenu(false)},{passive:true});
drawer.addEventListener('click',e=>{if(e.target.closest('a'))setMenu(false)});

/* In-page links to a pinned 3D chapter land where its object has assembled */
document.addEventListener('click',e=>{
  const a=e.target.closest('a[href^="#"]');if(!a||a.hash.length<2)return;const t=document.getElementById(a.hash.slice(1));if(!t||!t.classList.contains('chapter'))return;
  e.preventDefault();scrollTo({top:t.getBoundingClientRect().top+scrollY+Math.max(0,t.offsetHeight-innerHeight)*.25,behavior:REDUCED?'auto':'smooth'});
});

/* ───────────── Reveal, counters ───────────── */
$$('.stag').forEach(g=>[...g.children].forEach((c,i)=>{c.classList.add('rv');c.style.setProperty('--i',i)}));
$$('.word span').forEach((s,i)=>s.style.setProperty('--i',i));
const seen=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;seen.unobserve(e.target);e.target.classList.add('in');
  const n=e.target.querySelector?.('[data-count]');if(n&&!REDUCED){const to=+n.dataset.count,suf=n.dataset.suffix||'',t0=performance.now();(function f(t){const k=clamp((t-t0)/1300),v=1-Math.pow(1-k,4);n.textContent=Math.round(to*v)+suf;if(k<1)requestAnimationFrame(f)})(t0)}
}),{rootMargin:'0px 0px -8% 0px'});
$$('.rv').forEach(e=>seen.observe(e));

/* ───────────── Home stage scaling ───────────── */
let stageScale=1;
function layout(){
  if(!stage)return;
  const phone=PHONE.matches;
  stage.classList.toggle('is-phone',phone);
  if(phone){
    stage.classList.remove('is-mobile');
    stage.removeAttribute('style');stageScale=1;
  }else{
    const w=document.documentElement.clientWidth,h=innerHeight,mobile=w/h<1.05;
    const bh=mobile?1366:1024,ideal=Math.round(bh*w/h);
    const bw=clamp(ideal,mobile?600:1400,mobile?1450:2600),s=Math.min(w/bw,h/bh);
    stage.classList.toggle('is-mobile',mobile);
    stage.style.width=bw+'px';stage.style.height=bh+'px';
    stage.style.transform=`translate(-50%,0) scale(${s})`;
    stageScale=s;
  }
}
layout();addEventListener('resize',layout,{passive:true});

let backArt=null;                                       /* image painted inside the spotlight */
const spot=stage&&(()=>{
  const SPOTLIGHT_R=185;
  const stack=$('.hero-stack'),canvas=$('.hero-mask-canvas'),ctx=canvas.getContext('2d'),hint=$('.tap-hint');
  const mouse={x:-9999,y:-9999},eased={x:-9999,y:-9999};
  let W=0,H=0,k=1,inside=false,preview=false,full=false,r=0,dirty=true;
  function resizeCanvas(){
    W=stack.offsetWidth;H=stack.offsetHeight;
    k=clamp((devicePixelRatio||1)*stageScale,1,2);       /* sharp on high-DPI, bounded memory */
    canvas.width=Math.round(W*k);canvas.height=Math.round(H*k);dirty=true;
  }
  new ResizeObserver(resizeCanvas).observe(stack);addEventListener('resize',resizeCanvas,{passive:true});resizeCanvas();
  function locate(e){                                    /* rendered px → the stack's own unscaled px */
    const b=stack.getBoundingClientRect();
    return [(e.clientX-b.left)*stack.offsetWidth/b.width,(e.clientY-b.top)*stack.offsetHeight/b.height];
  }
  stack.addEventListener('pointermove',e=>{
    if(e.pointerType==='touch')return;
    [mouse.x,mouse.y]=locate(e);
    if(!inside){inside=true;if(r<4){eased.x=mouse.x;eased.y=mouse.y}}
  });
  stack.addEventListener('pointerleave',()=>{inside=false;mouse.x=-9999;mouse.y=-9999});
  function toggleFull(x,y){
    full=!full;if(full){eased.x=x;eased.y=y}
    hint.setAttribute('aria-pressed',full);hint.textContent=full?'Tap to hide the AI layer':'Tap to reveal the AI layer';
  }
  stack.addEventListener('pointerup',e=>{if(e.pointerType==='touch')toggleFull(...locate(e))});
  hint.addEventListener('click',()=>toggleFull(W*.5,H*.4));
  function draw(){
    ctx.setTransform(k,0,0,k,0,0);ctx.clearRect(0,0,W,H);
    if(r<1||!backArt)return;
    const {x,y}=eased,grad=ctx.createRadialGradient(x,y,0,x,y,r);
    grad.addColorStop(0,'rgba(255,255,255,1)');
    grad.addColorStop(0.62,'rgba(255,255,255,1)');
    grad.addColorStop(0.8,'rgba(255,255,255,0.5)');
    grad.addColorStop(1,'rgba(255,255,255,0)');
    ctx.globalCompositeOperation='source-over';ctx.fillStyle=grad;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
    const iw=backArt.naturalWidth||backArt.width,ih=backArt.naturalHeight||backArt.height,s=Math.min(W/iw,H/ih);
    ctx.globalCompositeOperation='source-in';ctx.drawImage(backArt,(W-iw*s)/2,(H-ih*s)/2,iw*s,ih*s);
    ctx.globalCompositeOperation='source-over';
  }
  return{
    refresh(){dirty=true},
    setPreview(v){preview=v;if(v&&r<4){eased.x=W*.45;eased.y=H*.3}},
    tick(dt,time){
      let tx=eased.x,ty=eased.y,tr=0;
      if(full)tr=Math.hypot(W,H)*1.700;
      else if(inside){tx=mouse.x;ty=mouse.y;tr=SPOTLIGHT_R}
      else if(preview){tr=SPOTLIGHT_R;const t=REDUCED?.6:time;tx=W*(.5+.27*Math.sin(t*.8));ty=H*(.38+.2*Math.sin(t*1.300))}
      const f=REDUCED?1:1-Math.pow(.9,dt*60),fr=REDUCED?1:1-Math.pow(full?.95:.88,dt*60);
      const nx=mix(eased.x,tx,f),ny=mix(eased.y,ty,f),nr=Math.abs(tr-r)<.4?tr:mix(r,tr,fr);
      if(!dirty&&nr===r&&(r===0||Math.abs(nx-eased.x)+Math.abs(ny-eased.y)<.05))return; /* at rest: no work */
      eased.x=nx;eased.y=ny;r=nr;draw();dirty=!backArt&&r>0;
    }
  };
})();

/* ───────────── Home stage: hero art, spotlight, gallery, product card ───────────── */
if(stage){
  const front=$('[data-hero-front]'),back=$('[data-hero-back]');
  front.onerror=()=>front.style.visibility='hidden';front.onload=()=>front.style.visibility='';
  front.src='assets/art/hero-violet.webp';
  const im=new Image();im.onload=()=>{back.src=im.src;backArt=im;spot.refresh()};im.src='assets/art/reveal-violet.webp';
  const play=$('.play'),eye=$('.eye'),on=b=>b.getAttribute('aria-pressed')==='true';
  const awake=()=>hero.classList.toggle('awake',on(play)||on(eye));
  play.addEventListener('click',()=>{const v=!on(play);play.setAttribute('aria-pressed',v);play.classList.toggle('active',v);awake();say(v?'Intelligence activated':'Intelligence paused')});
  eye.addEventListener('click',()=>{const v=!on(eye);eye.setAttribute('aria-pressed',v);spot.setPreview(v);awake();say(v?'Previewing the AI layer':'Preview paused')});
  const av=$$('.avatar'),tone=[[0,1],[-14,1.15],[14,1.35],[0,.2],[-8,1.7]];let cur=0;
  const choose=i=>{cur=(i+av.length)%av.length;av.forEach((b,n)=>b.classList.toggle('active',n===cur));hero.style.setProperty('--hero-hue',tone[cur][0]+'deg');hero.style.setProperty('--hero-sat',tone[cur][1])};
  av.forEach((b,i)=>{b.addEventListener('pointerenter',()=>choose(i));b.addEventListener('focus',()=>choose(i))});choose(0);
  $('.shuffle').addEventListener('click',()=>{choose(cur+1);say($('.tag',av[cur]).textContent)});
  const prod=$$('.thumb svg'),tabs=$$('.indicators button'),name=$('[data-product-name]');let p=0;
  const show=i=>{p=(i+prod.length)%prod.length;prod.forEach((s,n)=>s.toggleAttribute('hidden',n!==p));name.textContent=tabs[p].dataset.name;name.href=tabs[p].dataset.href;tabs.forEach((b,n)=>{b.classList.toggle('active',n===p);b.setAttribute('aria-pressed',n===p)});
    if(!REDUCED)prod[p].animate([{opacity:0,transform:'translateY(16px) scale(.85)'},{opacity:1,transform:'none'}],{duration:450,easing:'cubic-bezier(.16,1,.3,1)'})};
  $('.next').addEventListener('click',()=>show(p+1));tabs.forEach((b,i)=>b.addEventListener('click',()=>show(i)));show(0);
}

/* ───────────── Forms: saved to the Firestore collections the admin portal reads ───────────── */
const loadScript=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.append(s)});
let dbReady;
function getDb(){
  return dbReady||(dbReady=(async()=>{
    for(const u of CONFIG.firebase)await loadScript(u);
    await loadScript(CONFIG.root+'js/firebase-helper.js');
    for(let i=0;i<60&&!window.db;i++)await new Promise(r=>setTimeout(r,100));
    if(!window.db)throw Error('no database');return window.db;
  })().catch(e=>{dbReady=null;throw e}));
}
async function save(collection,data){
  const db=await getDb(),stamp=window.firebase?.firestore?.FieldValue?.serverTimestamp?.();
  await Promise.race([db.collection(collection).add(stamp?{...data,createdAt:stamp}:data),new Promise((_,no)=>setTimeout(()=>no(Error('timeout')),10000))]);
}
$$('form[data-collection]').forEach(form=>{
  const status=$('.status',form),btn=$('button[type=submit]',form),label=btn.innerHTML;
  form.noValidate=true;
  form.addEventListener('focusin',()=>getDb().catch(()=>{}),{once:true});
  const check=f=>{
    let m='';const v=f.value.trim();
    if(f.required&&!v)m='Please fill this in.';
    else if(v&&f.type==='email'&&!/^\S+@\S+\.\S{2,}$/.test(v))m='Check the email address, for example name@company.com.';
    else if(v&&f.type==='tel'&&v.replace(/\D/g,'').length<10)m='Enter a phone number with at least 10 digits.';
    else if(v&&f.type==='url'&&!/^https?:\/\/\S+\.\S+/.test(v))m='Start the link with https://';
    const e=f.closest('label').querySelector('.err');if(e)e.textContent=m;f.toggleAttribute('aria-invalid',!!m);if(m)f.setAttribute('aria-invalid','true');return !m;
  };
  const fields=$$('input,select,textarea',form).filter(f=>f.name&&f.name!=='website');
  fields.forEach(f=>f.addEventListener('blur',()=>{if(f.value||f.hasAttribute('aria-invalid'))check(f)}));
  form.addEventListener('submit',async e=>{
    e.preventDefault();
    const bad=fields.filter(f=>!check(f));if(bad.length)return bad[0].focus();
    if(form.website?.value)return;                               /* filled only by bots */
    const data={id:Date.now()};fields.forEach(f=>data[f.name]=f.value.trim()||'N/A');
    if(form.dataset.source)data.source=form.dataset.source;
    data.date=new Date().toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'});
    btn.disabled=true;btn.textContent='Sending…';status.hidden=true;
    const text=form.dataset.subject+'\n\n'+fields.filter(f=>f.value.trim()).map(f=>f.closest('label').firstChild.textContent.trim()+': '+f.value.trim()).join('\n');
    try{
      await save(form.dataset.collection,data);
      status.className='status';status.innerHTML=`Thank you, ${esc(data.name)}. ${form.dataset.done} <a href="${wa(text)}" target="_blank" rel="noopener">Send a copy on WhatsApp</a> if it is urgent.`;form.reset();
    }catch(err){
      status.className='status bad';status.innerHTML=`We could not send this just now, and your details are still in the form. Send them on <a href="${wa(text)}" target="_blank" rel="noopener">WhatsApp</a> or by <a href="mailto:${CONFIG.email}?subject=${encodeURIComponent(form.dataset.subject)}&body=${encodeURIComponent(text)}">email</a>, or try again.`;
    }
    status.hidden=false;btn.disabled=false;btn.innerHTML=label;status.scrollIntoView({block:'nearest',behavior:REDUCED?'auto':'smooth'});
  });
});
{ /* arrive with context: ?service= ?plan= ?brief= ?role= */
  const q=new URLSearchParams(location.search),c=$('#contact-form');
  if(c){
    const o=[...c.service.options].find(o=>o.dataset.key===q.get('service'));if(o)c.service.value=o.value;
    const plan={starter:'Starter Dev','custom-app':'Custom App Dev',enterprise:'Enterprise Platform'}[q.get('plan')];
    let brief='';try{if(q.get('brief')==='saved')brief=sessionStorage.getItem('if_brief')||''}catch(e){}
    if(plan&&!brief)brief=`I am interested in the ${plan} package.\n`;
    if(brief)c.message.value=brief;
  }
  $$('[data-role]').forEach(b=>b.addEventListener('click',()=>{const f=$('#apply-form');f.role.value=b.dataset.role;f.scrollIntoView({behavior:REDUCED?'auto':'smooth',block:'center'});setTimeout(()=>f.name.focus?.({preventScroll:true}),REDUCED?0:700)}));
}
function sendBrief(text){try{sessionStorage.setItem('if_brief',text)}catch(e){}location.href='contact.html?brief=saved'}

/* ───────────── Insight AI: answers from the site's own FAQ ───────────── */
const FAQ=[
  ['What services do you offer?','We build custom software, websites and ecommerce stores, iOS and Android apps, AI automations, and Power BI and Tableau dashboards. <a href="services.html">See every service</a>.',/service|offer|do you do|provide|build|website|web|app|software|seo/],
  ['How much does a project cost?','Starter projects begin at ₹1,999 and custom apps at ₹9,999. Enterprise work is quoted. <a href="pricing.html">Compare packages</a> or use the planner there.',/cost|price|pricing|much|budget|rate|charge|₹|rupee/],
  ['How long will it take?','Business websites usually launch in 1–2 weeks. Custom MVPs and web apps take 3–6 weeks depending on scope. AI and analytics work ships in weekly sprints.',/long|time|week|deliver|deadline|fast|when/],
  ['What are your payment terms?','Standard projects are 50% in advance and 50% before final delivery. Large projects can use milestones. <a href="terms.html#s4">Read the payment terms</a>.',/pay|advance|milestone|refund|cancel|invoice term/],
  ['Which products do you have?','<a href="billing-software.html">Billing Software</a>, <a href="inventory-management.html">Inventory Management</a>, <a href="crm.html">CRM</a>, and customized <a href="custom-web-app.html">web</a> and <a href="mobile-app.html">mobile apps</a>. Each page has an example you can try.',/product|billing|inventory|stock|crm|gst/],
  ['How do AI automations work?','We connect AI agents to the tools you already use, so they can read, sort, draft and update records, with your team approving the important steps. <a href="ai-automation.html">Watch one run</a>.',/\bai\b|automat|agent|llm|chatbot|bot/],
  ['Do you offer training or workshops?','Yes: Data Analytics, Power BI, AI and LLM Engineering, and Full-Stack Development. <a href="careers.html#training">Apply here</a>.',/train|workshop|course|learn|intern|class/],
  ['Are you hiring?','We list open roles in Coimbatore and remote on the <a href="careers.html#roles">careers page</a>.',/job|hiring|career|vacanc|role|work with/],
  ['How can I reach your team?',`Call or WhatsApp <a href="tel:+918608672282">${CONFIG.phone}</a>, email <a href="mailto:${CONFIG.email}">${CONFIG.email}</a>, or use the <a href="contact.html">contact form</a>. Monday to Saturday, 9:00 AM to 7:00 PM IST.`,/contact|call|reach|phone|email|whatsapp|talk|address|where|location|office/]
];
const bot=$('#bot'),botLog=$('.bot-m',bot),botBtn=$('#bot-open');
function botSay(html,me){const p=document.createElement('p');if(me)p.className='me';p.innerHTML=html;botLog.append(p);botLog.scrollTop=botLog.scrollHeight}
function botChips(){$$('.chip',botLog).forEach(c=>c.remove());FAQ.slice(0,6).forEach(f=>{const b=document.createElement('button');b.type='button';b.className='chip';b.textContent=f[0];b.onclick=()=>ask(f[0]);botLog.append(b)})}
function ask(q){
  $$('.chip',botLog).forEach(c=>c.remove());botSay(esc(q),true);const s=q.toLowerCase(),order=[1,2,3,7,6,5,4,8,0];
  const hit=FAQ.find(f=>f[0]===q)||FAQ[order.find(i=>FAQ[i][2].test(s))];
  setTimeout(()=>botSay(hit?hit[1]:`I do not have an answer for that. Our team will: <a href="${wa(q)}" target="_blank" rel="noopener">ask it on WhatsApp</a> or use the <a href="contact.html">contact form</a>.`),REDUCED?0:380);
}
function setBot(open){bot.classList.toggle('open',open);bot.setAttribute('aria-hidden',!open);botBtn.setAttribute('aria-expanded',open);if(open){if(!botLog.children.length){botSay('Hello, I am Insight AI. I answer common questions about InsightFlux. What would you like to know?');botChips()}setTimeout(()=>$('input',bot).focus(),60)}else botBtn.focus()}
botBtn.addEventListener('click',()=>setBot(!bot.classList.contains('open')));$('.bot-h button',bot).addEventListener('click',()=>setBot(false));
$('form',bot).addEventListener('submit',e=>{e.preventDefault();const i=$('input',bot),v=i.value.trim();if(v){i.value='';ask(v)}});

/* legal pages: highlight the current section */
{const links=$$('.toc a');if(links.length){const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)links.forEach(a=>a.classList.toggle('on',a.hash==='#'+e.target.id))}),{rootMargin:'-20% 0px -70% 0px'});$$('.legal-doc section').forEach(s=>io.observe(s))}}

/* ════════ 3D SCENE: a small WebGL2 renderer. 864 bevelled blocks, one studio light rig, one object per chapter ════════ */
const N=864;
const rnd=(()=>{let s=7;return()=>(s=(s*16807)%2147483647)/2147483647})();
const M={white:0,violet:1,deep:2,cyan:3,lavender:4,light:5,silver:6};
/* each formation returns [x,y,z, material, halfX,halfY,halfZ, rotY, rotX] per block */
const HIDE=(x=0,y=0,z=0)=>[x,y,z,M.white,0,0,0,0,0];
const FORMATIONS={
  drift:()=>Array.from({length:N},(_,i)=>{const near=i%6===0,m=rnd(); /* bold blocks stay around the figure, pale dust sits behind the copy */
    const x=near?1.300+(rnd()-.5)*5.600:(rnd()-.5)*28,y=(rnd()-.5)*(near?8:15),s=near?.05+Math.pow(rnd(),2.500)*.22:.018+rnd()*.03;
    return[x,y,near?-6+rnd()*5:-9+rnd()*9,near?(m<.3?M.white:m<.5?M.lavender:m<.72?M.light:m<.9?M.violet:M.cyan):(m<.5?M.lavender:M.white),s,s,s,rnd()*6.300,rnd()*6.300]}),
  vortex:()=>Array.from({length:N},(_,i)=>{const t=i/N,a=t*46+rnd()*.7,R=.7+Math.pow(t,1.300)*3.300+(rnd()-.5)*.9,s=.05+Math.pow(rnd(),2.200)*.19,m=rnd();
    return[Math.cos(a)*R,(t-.5)*6.600+(rnd()-.5)*.7,Math.sin(a)*R,m<.38?M.white:m<.6?M.lavender:m<.76?M.light:m<.88?M.violet:m<.94?M.deep:M.cyan,s,s,s,rnd()*6.300,rnd()*6.300]}),
  core:()=>Array.from({length:N},(_,i)=>{
    if(i<540){const y=1-2*(i+.5)/540,r=Math.sqrt(1-y*y),a=i*2.399963,x=Math.cos(a)*r,z=Math.sin(a)*r;
      const band=Math.sin(x*4+y*5.500)+Math.sin(z*5-y*3),lift=band>.9?.24:band>.2?.1:0,R=2+lift;
      return[x*R,y*R,z*R,band>1.350?M.cyan:band>.75?M.violet:band>.1?M.light:band>-.7?M.white:M.lavender,.118,.118,.1,Math.atan2(x,z),-Math.asin(y)]}
    const o=i<740,j=o?i-540:i-740,n=o?200:124,a=j/n*Math.PI*2,R=o?3.100:3.650,t=o?.42:-.62,x=Math.cos(a)*R,z=Math.sin(a)*R,big=j%(o?25:31)===0;
    const s=big?.17:.042;return[x,z*Math.sin(t),z*Math.cos(t),big?(o?M.violet:M.cyan):o?M.silver:M.light,s,s,s,-a,0]}),
  bars:()=>Array.from({length:N},(_,i)=>{const c=i%12,r=(i/12|0)%12,l=i/144|0;
    const trend=(c+(11-r))/22,h=clamp(Math.round(trend*4.200+Math.sin(c*1.100+r*.6)*1.100+Math.cos(r*1.700)*.7+1),1,6);
    const x=(c-5.500)*.6,z=(r-5.500)*.6;if(l>=h)return HIDE(x,-2.500+h*.62,z);
    const top=l===h-1;return[x,-2.450+l*.62,z,top?(h>=6?M.cyan:h>=4?M.violet:h>=3?M.light:M.lavender):M.white,.25,.285,.25,0,0]}),
  window:()=>Array.from({length:N},(_,i)=>{const c=i%36,r=i/36|0;let m=M.white,d=.06;
    const bars=[3,5,4,7,6,9,8,11];
    if(r<2){m=M.deep;d=.13;if(r===0&&(c===1||c===3||c===5)){m=[M.cyan,M.light,M.white][(c-1)/2];d=.2}}
    else if(c<8){m=M.lavender;d=.09;if(r>=4&&r%3===1&&c>0&&c<7){m=r===7?M.violet:M.light;d=r===7?.24:.13}}
    else if(r>=4&&r<=7&&c>=10&&c<=33&&(c-10)%9<6){const k=(c-10)/9|0;m=[M.violet,M.cyan,M.light][k];d=.22}
    else if(r>=10&&r<=21&&c>=10&&c<=33){const b=(c-10)/3|0;if((c-10)%3<2&&21-r<bars[b]){m=b===7?M.cyan:b%2?M.violet:M.light;d=.16+bars[b]*.02}}
    const x=(c-17.500)*.2,y=(11.500-r)*.2;return[x,y+.15,d-Math.cos(x*.42)*.9+.6,m,.09,.09,d,-x*.17,0]}),
  invoice:()=>Array.from({length:N},(_,i)=>{const c=i%24,r=i/24|0;let m=M.white,d=.05;
    if(r>=2&&r<=5&&c>=2&&c<=9){m=M.violet;d=.17}
    else if((r===2||r===4)&&c>=15&&c<=21){m=M.lavender;d=.1}
    else if(r===8&&c>=2&&c<=21){m=M.deep;d=.12}
    else if(r>=11&&r<=22&&r%3===2){if(c>=2&&c<=[10,12,9,11][(r-11)/3|0]){m=M.light;d=.11}if(c>=17&&c<=21){m=M.lavender;d=.11}}
    else if(r===25&&c>=2&&c<=21){m=M.lavender;d=.08}
    else if(r>=28&&r<=31&&c>=13&&c<=21){m=M.cyan;d=.2}
    else if((r===28||r===30)&&c>=2&&c<=8){m=M.deep;d=.1}
    const x=(c-11.500)*.172,y=(17.500-r)*.172;if(r===35&&c%4>1)return HIDE(x,y,0);
    return[x,y+.2,d+Math.sin(y*.75)*.22,m,.079,.079,d,0,0]}),
  rack:()=>{const out=[],cell=.44;
    for(let k=0;k<5;k++)for(const z of[-.72,.72])out.push([(k-2)*1.900,-.1,z,M.deep,.05,2.800,.05,0,0]);
    for(let l=0;l<4;l++)out.push([0,-2.700+l*1.420,0,M.silver,3.850,.045,.76,0,0]);
    for(let l=0;l<4;l++)for(let b=0;b<4;b++)for(let c=0;c<4;c++)for(let z=0;z<3;z++){
      const h=clamp(Math.round(rnd()*2.600+.5-(l===3?.8:0)),0,3),tone=rnd();
      for(let y=0;y<h;y++)out.push([(b-1.500)*1.900+(c-1.500)*.43,-2.700+l*1.420+.045+.195+y*.395,(z-1)*cell,tone<.36?M.white:tone<.58?M.lavender:tone<.78?M.light:tone<.92?M.violet:M.cyan,.2,.19,.2,(rnd()-.5)*.1,0])}
    while(out.length<N)out.push(HIDE((rnd()-.5)*7,-2.600,0));return out.slice(0,N)},
  ribbon:()=>Array.from({length:N},(_,i)=>{const u=(i/12|0)/72*Math.PI*2,v=(i%12-5.500)*.21,t=u*1.500,R=2.700+v*Math.cos(t);
    const e=i%12;return[Math.cos(u)*R,Math.sin(u)*R*.98,v*Math.sin(t)*1.250,e===0||e===11?M.cyan:(e+(i/12|0))%7===0?M.deep:e<4?M.violet:e<8?M.light:M.white,.088,.088,.088,0,u]}),
  field:()=>Array.from({length:N},(_,i)=>{const c=i%36,r=i/36|0,h=rnd();
    return[(c-17.500)*.66,-1.700,(r-15)*.66,h<.62?M.white:h<.8?M.lavender:h<.92?M.light:h<.97?M.violet:M.cyan,.29,.29,.29,0,0]}),
};
/* voxel relief: draw flat shapes, read them back as blocks with a material and depth */
const ink=(m,d)=>`rgb(${m*32+16},${Math.round(d*400)},0)`;
function relief(w,h,cell,draw,{x=0,y=0,min=0}={}){
  const c=document.createElement('canvas'),K=8;c.width=w*K;c.height=h*K;const g=c.getContext('2d',{willReadFrequently:true});g.scale(K,K);
  const poly=(col,p)=>{g.fillStyle=col;g.beginPath();p.forEach(([a,b],i)=>i?g.lineTo(a,b):g.moveTo(a,b));g.fill()},rect=(col,a,b,q,r)=>{g.fillStyle=col;g.fillRect(a,b,q,r)},disc=(col,a,b,r)=>{g.fillStyle=col;g.beginPath();g.arc(a,b,r,0,7);g.fill()},line=(col,lw,p)=>{g.strokeStyle=col;g.lineWidth=lw;g.lineJoin='miter';g.beginPath();p.forEach(([a,b],i)=>i?g.lineTo(a,b):g.moveTo(a,b));g.stroke()};
  draw({g,poly,rect,disc,line});const d=g.getImageData(0,0,w*K,h*K).data,out=[];
  for(let r=0;r<h;r++)for(let q=0;q<w;q++){const p=((r*K+4)*w*K+q*K+4)*4;if(d[p+3]>120&&out.length<N){const z=Math.max(.03,d[p+1]/400);out.push([(q-(w-1)/2)*cell+x,((h-1)/2-r)*cell+y,z-.1,Math.min(6,d[p]>>5),cell*.45,cell*.45,z,0,0])}}
  return out;
}
/* leftovers become an orbit and a little dust, so no block is wasted */
function fill(out,{ring=0,R=4.1,rz=2.3,y=-.35,dust=60}={}){
  const k=Math.min(N-out.length,ring);
  for(let i=0;i<k;i++){const a=i/k*Math.PI*2,X=Math.cos(a)*R,Z=Math.sin(a)*rz,big=i%50===0,s=big?.15:.045+.03*Math.sin(a*2);out.push([X,y+X*.2-Z*.42,Z,big?M.cyan:a>2&&a<4.5?M.violet:M.light,s,s,s,-a,0])}
  for(let i=0;i<dust&&out.length<N;i++){const s=.03+rnd()*.05;out.push([(rnd()-.5)*8,(rnd()-.4)*6,(rnd()-.5)*4-1,rnd()<.2?M.cyan:M.light,s,s,s,rnd()*6,rnd()*6])}
  while(out.length<N)out.push(HIDE((rnd()-.5)*5,-2.6,0));return out.slice(0,N);
}
Object.assign(FORMATIONS,{
  mark:()=>fill(relief(32,33,.165,({g})=>{g.lineCap='round';g.lineWidth=7;for(const[x,a,b,m]of[[3.5,12.5,27,M.light],[12.1,5.3,33,M.violet],[20.8,0,26.8,M.deep]]){g.strokeStyle=ink(m,.26);g.beginPath();g.moveTo(x,a+3.5);g.lineTo(x,b-3.5);g.stroke()}g.fillStyle=ink(M.cyan,.3);g.beginPath();g.arc(28.7,18.8,3,0,7);g.fill()},{y:.45}),{ring:300}),
  phone:()=>fill(relief(17,33,.18,({rect:r})=>{
    r(ink(M.deep,.2),0,0,17,33);r(ink(M.white,.23),1,2,15,28);r(ink(M.violet,.29),1,2,15,5);r(ink(M.white,.33),3,4,6,1);
    r(ink(M.soft??M.lavender,.3),2,9,13,6);r(ink(M.cyan,.36),3,11,5,2);
    for(const[y,w]of[[17,9],[20,7],[23,10]]){r(ink(M.light,.29),2,y,2,2);r(ink(M.lavender,.27),5,y,w,1)}
    r(ink(M.deep,.27),1,27,15,3);for(const x of[3,8,13])r(ink(x===8?M.cyan:M.white,.32),x,28,1,1)},{y:.25}),{ring:220,R:3.3,rz:2}),
  crm:()=>Array.from({length:N},(_,i)=>{const c=i%36,r=i/36|0,k=c/9|0,q=c%9;let m=M.white,d=.05;
    const cards=[5,4,2,3][k];
    if(q===8&&k<4)return HIDE((c-17.5)*.2,(11.5-r)*.2,0);
    if(r<2){m=[M.lavender,M.light,M.violet,M.deep][k];d=.15}
    else if(r>=3&&(r-3)%4<3&&((r-3)/4|0)<cards&&q>0&&q<7){const n=(r-3)/4|0,hot=k===2&&n===1;m=k===3?M.cyan:hot?M.violet:(r-3)%4===0?M.light:M.lavender;d=hot?.42:.17}
    return[(c-17.5)*.2,(11.5-r)*.2+.2,d,m,.09,.09,d,0,0]}),
  envelope:()=>fill(relief(36,23,.185,({rect,line,disc,poly})=>{rect(ink(M.white,.1),0,0,36,23);poly(ink(M.lavender,.16),[[0,0],[36,0],[18,14]]);line(ink(M.violet,.24),1.5,[[0,.4],[18,14],[36,.4]]);line(ink(M.lavender,.13),1,[[0,23],[13,11]]);line(ink(M.lavender,.13),1,[[36,23],[23,11]]);disc(ink(M.cyan,.4),18,13.5,3.2)},{y:.3}),{ring:0,dust:90}),
  shield:()=>fill(relief(26,31,.185,({poly,line})=>{const s=(k,ox=13,oy=14)=>[[13,0],[26,4],[26,15],[22,23],[13,31],[4,23],[0,15],[0,4]].map(([a,b])=>[(a-ox)*k+ox,(b-oy)*k+oy]);poly(ink(M.violet,.2),s(1));poly(ink(M.white,.16),s(.82));poly(ink(M.lavender,.18),s(.66));line(ink(M.cyan,.42),3.2,[[7.5,14.5],[11.8,19],[19,9.5]])},{y:.2}),{ring:230,R:3.7}),
  donut:()=>{const cuts=[0,.38,.63,.84,1],H=[1.05,.62,.4,.8],mt=[M.violet,M.light,M.lavender,M.cyan];
    return Array.from({length:N},(_,i)=>{const l=i<432?0:1,j=i%432,t=(j/6|0),u=(t+.5)/72,s=cuts.findIndex((c,k)=>u>=c&&u<cuts[k+1]),mid=(cuts[s]+cuts[s+1])/2*Math.PI*2,a=u*Math.PI*2,R=1.45+(j%6)*.38,out=s===0?.42:.06,h=H[s];
      return[Math.cos(a)*R+Math.cos(mid)*out,-2.3+h*.5*(1+2*l),Math.sin(a)*R+Math.sin(mid)*out,l?mt[s]:mt[s]===M.lavender?M.white:mt[s],.17,h*.485,Math.max(.05,R*.0415),-a,0]})},
  stairs:()=>{const out=[];for(let s=0;s<9;s++)for(let y=0;y<=s;y++)for(let z=0;z<9;z++)if(z===0||z===8||y===s||y===s-1||s===8){const top=y===s;out.push([(s-4)*.7,-2.45+y*.58,(z-4)*.42,top?(s===8?M.cyan:s>5?M.violet:s>2?M.light:M.lavender):M.white,.33,.27,.195,0,0])}return fill(out,{dust:80})},
  packs:()=>{const out=[];[[-2.35,4,M.lavender],[2.35,7,M.deep],[0,11,M.violet]].forEach(([cx,h,m])=>{for(let y=0;y<h;y++)for(let i=0;i<16;i++){const top=y===h-1;out.push([cx+(i%4-1.5)*.46,-2.6+y*.46,((i/4|0)-1.5)*.46,top?M.cyan:y%3===2?M.white:m,.212,.212,.212,0,0])}});return fill(out,{ring:200,R:4.2,y:-.2,dust:40})},
  kit:()=>{const out=[];for(let i=0;i<729;i++){const p=[i%9,(i/9|0)%9,i/81|0],b=p.map(v=>v/3|0),pos=p.map((v,k)=>(v-4)*.44+(b[k]-1)*.34),k=(b[0]+b[1]*2+b[2])%5;out.push([pos[0],pos[1]+.1,pos[2],[M.white,M.violet,M.lavender,M.light,M.deep][k],.2,.2,.2,0,0])}out[728][3]=M.cyan;return fill(out,{dust:135})},
  team:()=>fill([...relief(17,20,.2,({disc,rect,poly})=>{disc(ink(M.lavender,.3),8.5,4.8,4.3);poly(ink(M.violet,.34),[[1,20],[1,14.5],[4,11],[13,11],[16,14.5],[16,20]]);rect(ink(M.cyan,.42),7,12,3,3)},{y:-.1}),...[-1,1].flatMap(s=>relief(13,16,.2,({disc,poly})=>{disc(ink(M.white,.24),6.5,3.8,3.4);poly(ink(s<0?M.light:M.deep,.26),[[0,16],[0,11.5],[2.5,8.7],[10.5,8.7],[13,11.5],[13,16]])},{x:s*2.6,y:-.5}).map(b=>(b[2]-=1.1,b)))],{ring:180,R:4,y:-.6}),
});
/* camera and rig per object; [from,to] pairs are scrubbed while its chapter is pinned */
const RIG=(yaw,pitch,dist,o={})=>({yaw,pitch,dist,sy:0,ground:1,float:0,wave:0,...o});
const BEATS={
  drift:RIG([0,.12],[.03,.06],[15,12],{ground:0,float:1}),
  vortex:RIG([-.3,.7],[.1,.2],[16.5,14],{ground:.5,float:1}),
  core:RIG([-.7,.35],[.14,.3],[16.5,14.5],{sy:.02,float:.12}),
  bars:RIG([-.95,-.4],[.62,.4],[22,20.5],{sy:-.02}),
  window:RIG([.75,.28],[.2,.08],[18,16]),
  invoice:RIG([-.8,-.25],[.12,.05],[17.5,16]),
  rack:RIG([.85,.35],[.3,.16],[19.5,18],{sy:.02}),
  ribbon:RIG([-.7,.5],[.1,.22],[18.5,17],{sy:.02,float:.05}),
  field:RIG([-.35,.1],[.36,.27],[17,15],{sy:-.34,ground:0,wave:1}),
  mark:RIG([-.65,-.2],[.16,.08],[19,17],{sy:.03}),
  phone:RIG([-.85,-.3],[.14,.06],[17.5,16]),
  crm:RIG([.8,.3],[.2,.1],[18.5,16.5]),
  envelope:RIG([-.75,-.2],[.2,.1],[18.5,17]),
  shield:RIG([-.8,-.2],[.12,.06],[18,16.5]),
  donut:RIG([-.5,.5],[.72,.5],[18,16.5],{sy:.05}),
  stairs:RIG([-.8,-.35],[.4,.24],[19.5,18]),
  packs:RIG([-.6,-.1],[.36,.2],[20,18.5]),
  kit:RIG([-.9,.1],[.42,.26],[19.5,18]),
  team:RIG([-.55,-.1],[.14,.06],[18,16.5])
};

const scene=(()=>{
  const cv=$('#scene');
  const gl=cv.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'high-performance'});
  if(!gl)return null;                                   /* page stays complete without 3D */
  const VS=`#version 300 es
  precision highp float;
  layout(location=0) in vec3 aN; layout(location=1) in vec3 aS;
  layout(location=2) in vec4 p0; layout(location=3) in vec4 s0; layout(location=4) in float x0;
  layout(location=5) in vec4 p1; layout(location=6) in vec4 s1; layout(location=7) in float x1;
  layout(location=8) in vec4 seed;
  uniform mat4 uVP,uLVP; uniform float uT,uTime,uFloat,uWave; uniform vec3 C[7];
  out vec3 vN,vP; out vec4 vL; flat out vec3 vC; flat out vec3 vM; out float vEdge;
  const vec3 Q[7]=vec3[7](vec3(.42,0.,0.),vec3(.2,0.,.06),vec3(.16,0.,0.),vec3(.2,0.,.4),vec3(.38,0.,0.),vec3(.22,0.,.05),vec3(.2,1.,0.)); /* rough, metal, glow */
  void main(){
    float t=smoothstep(seed.w*.5,seed.w*.5+.5,uT),arc=sin(t*3.14159);
    vec3 p=mix(p0.xyz,p1.xyz,t)+(seed.xyz-.5)*arc*2.6;
    vec3 h=mix(s0.xyz,s1.xyz,t)*(1.-.22*arc);
    float ry=mix(s0.w,s1.w,t)+arc*(seed.x-.5)*3.+uFloat*sin(uTime*.35+seed.y*6.3)*1.1;
    float rx=mix(x0,x1,t)+arc*(seed.z-.5)*3.+uFloat*sin(uTime*.28+seed.z*6.3)*.9;
    p+=uFloat*.16*sin(uTime*.6+seed.xyz*40.);
    p.y+=uWave*(sin(p.x*.62+uTime*.9)*.42+cos(p.z*.7-uTime*.6+p.x*.25)*.38);
    float r=min(.05,min(h.x,min(h.y,h.z))*.42);
    vec3 v=aS*(h-r)+aN*r;
    float cy=cos(ry),sy=sin(ry),cx=cos(rx),sx=sin(rx);
    mat3 R=mat3(cy,0.,-sy,0.,1.,0.,sy,0.,cy)*mat3(1.,0.,0.,0.,cx,sx,0.,-sx,cx);
    vP=p+R*v; vN=R*aN;
    int a=int(p0.w+.5),b=int(p1.w+.5);
    vC=mix(C[a],C[b],t); vM=mix(Q[a],Q[b],t);
    vL=uLVP*vec4(vP+vN*.03,1.); vL.xyz=vL.xyz*.5+.5;
    gl_Position=uVP*vec4(vP,1.);
  }`;
  const SHADOW=`
  uniform highp sampler2DShadow uShadow;
  float shade(vec3 l,float rad){
    if(l.x<0.||l.x>1.||l.y<0.||l.y>1.)return 1.;
    float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832,s=0.;
    for(int i=0;i<8;i++){float k=float(i),q=sqrt((k+.5)/8.)*rad,a=k*2.39996+n;s+=texture(uShadow,vec3(l.xy+vec2(cos(a),sin(a))*q,l.z-.0016));}
    return s/8.;
  }`;
  const FS=`#version 300 es
  precision highp float;
  in vec3 vN,vP; in vec4 vL; flat in vec3 vC; flat in vec3 vM; out vec4 o;
  uniform vec3 uEye,uKey,uLo,uHi,uRim,uBack,uEnv,uFog; uniform float uDist;
  ${SHADOW}
  float box(vec3 r,vec3 d,vec3 u,vec2 s,float b){ /* rectangular softbox seen in a reflection */
    float f=dot(r,d); if(f<=0.)return 0.; vec3 w=normalize(cross(u,d)); vec2 q=abs(vec2(dot(r,w),dot(r,cross(d,w)))/f)-s;
    return smoothstep(b,-b,q.x)*smoothstep(b,-b,q.y);
  }
  vec3 env(vec3 r,float rough){
    vec3 c=mix(uEnv,mix(vec3(.95),uFog,.6),smoothstep(-.5,.7,r.y)); float b=.06+rough*.8;
    c+=vec3(1.5)*box(r,normalize(vec3(-.55,.75,.5)),vec3(0,1,0),vec2(.42,.3),b);
    c+=uRim*box(r,normalize(vec3(.95,.12,.25)),vec3(0,1,0),vec2(.25,.8),b);
    c+=uBack*box(r,normalize(vec3(-.5,.05,-.9)),vec3(0,1,0),vec2(.3,.8),b);
    return c;
  }
  void main(){
    vec3 N=normalize(vN),V=normalize(uEye-vP),R=reflect(-V,N);
    float nv=max(dot(N,V),0.),nl=max(dot(N,uKey),0.),sh=nl>0.?shade(vL.xyz,.0035):1.;
    vec3 amb=mix(uLo,uHi,N.y*.5+.5);
    vec3 dif=vC*(amb*.78+vec3(1.,.97,.93)*nl*sh*.82+uRim*.5*max(dot(N,normalize(vec3(.9,.1,.4))),0.)*.45);
    float f=.04+.96*pow(1.-nv,5.)*(1.-vM.x*.6);
    vec3 H=normalize(V+uKey); float g=mix(260.,18.,vM.x);
    float spec=pow(max(dot(N,H),0.),g)*(g+8.)*.03*nl*sh;
    vec3 e=env(R,vM.x)*mix(.55,1.,sh);
    vec3 col=mix(dif+e*f+spec*.35,e*vC*.95+spec*.5,vM.y)+vC*vM.z;
    float fog=smoothstep(uDist+1.,uDist+16.,distance(uEye,vP));
    col=col/(1.+max(col-.72,0.)*.55);
    col=pow(clamp(col,0.,1.),vec3(1./2.2));
    col=mix(col,uFog,fog*.88);
    o=vec4(col,1.);
  }`;
  const GVS=`#version 300 es
  precision highp float; layout(location=0) in vec2 a; uniform mat4 uVP,uLVP; out vec4 vL; out vec2 vQ;
  void main(){vec3 p=vec3(a.x*11.,-2.86,a.y*11.);vQ=a;vL=uLVP*vec4(p,1.);vL.xyz=vL.xyz*.5+.5;gl_Position=uVP*vec4(p,1.);}`;
  const GFS=`#version 300 es
  precision highp float; in vec4 vL; in vec2 vQ; out vec4 o; uniform float uA; uniform vec3 uSh;
  ${SHADOW}
  void main(){float s=(1.-shade(vL.xyz,.012))*.55+(1.-shade(vL.xyz,.045))*.45;
    float a=s*.34*uA*smoothstep(1.,.35,length(vQ)); o=vec4(uSh*a,a);}`;
  function program(v,f){
    const p=gl.createProgram();
    for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);
      if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}
    gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name]=gl.getUniformLocation(p,a.name)}
    return{p,u};
  }
  let main,depth,floor;
  try{main=program(VS,FS);depth=program(VS,'#version 300 es\nprecision lowp float;void main(){}');floor=program(GVS,GFS)}
  catch(e){console.warn('3D scene disabled:',e.message);return null}

  /* bevelled box: every vertex stores its normal and the corner it belongs to */
  const K=2,verts=[],idx=[];
  const steps=[];for(let i=0;i<K;i++)steps.push([-Math.tan((1-i/(K-1))*Math.PI/4),-1]);for(let i=0;i<K;i++)steps.push([Math.tan(i/(K-1)*Math.PI/4),1]);
  for(let ax=0;ax<3;ax++)for(const s of[-1,1]){
    const base=verts.length/6,u=(ax+1)%3,v=(ax+2)%3,n=steps.length;
    for(const[a,sa]of steps)for(const[b,sb]of steps){const p=[0,0,0],q=[0,0,0];p[ax]=s;p[u]=a;p[v]=b;q[ax]=s;q[u]=sa;q[v]=sb;const l=Math.hypot(...p);verts.push(p[0]/l,p[1]/l,p[2]/l,...q)}
    for(let i=0;i<n-1;i++)for(let j=0;j<n-1;j++){const a=base+i*n+j,b=a+n;s>0?idx.push(a,b,a+1,b,b+1,a+1):idx.push(a,a+1,b,b,a+1,b+1)}
  }
  const buf=(t,d)=>{const b=gl.createBuffer();gl.bindBuffer(t,b);gl.bufferData(t,d,gl.STATIC_DRAW);return b};
  const vbo=buf(gl.ARRAY_BUFFER,new Float32Array(verts)),ibo=buf(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(idx));
  const forms={},form=n=>forms[n]||(forms[n]=buf(gl.ARRAY_BUFFER,new Float32Array(FORMATIONS[n]().flat())));
  const seeds=buf(gl.ARRAY_BUFFER,Float32Array.from({length:N*4},rnd));
  const attr=(l,n,st,of,div)=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,st,of);gl.vertexAttribDivisor(l,div)};
  const vaos={},vao=(a,b)=>{                            /* one VAO per object-to-object morph */
    const key=a+'>'+b;if(vaos[key])return vaos[key];const fa=form(a),fb=form(b),v=gl.createVertexArray();gl.bindVertexArray(v);
    gl.bindBuffer(gl.ARRAY_BUFFER,vbo);attr(0,3,24,0,0);attr(1,3,24,12,0);
    [fa,fb].forEach((b,k)=>{gl.bindBuffer(gl.ARRAY_BUFFER,b);attr(2+k*3,4,36,0,1);attr(3+k*3,4,36,16,1);attr(4+k*3,1,36,32,1)});
    gl.bindBuffer(gl.ARRAY_BUFFER,seeds);attr(8,4,16,0,1);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo);return vaos[key]=v};
  const gvao=gl.createVertexArray();gl.bindVertexArray(gvao);buf(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]));attr(0,2,0,0,0);gl.bindVertexArray(null);

  const SM=innerWidth<700?1024:2048,tex=gl.createTexture(),fbo=gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D,tex);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,SM,SM);
  for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,tex,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);

  /* matrices (column-major) */
  const norm=v=>{const l=Math.hypot(...v);return v.map(a=>a/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const look=e=>{const z=norm(e),x=norm(cross([0,1,0],z)),y=cross(z,x);return[x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1]};
  const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)o[c*4+r]+=a[k*4+r]*b[c*4+k];return o};
  const KEY=norm([-.55,.95,.62]),E=8.500;
  const LVP=mul([1/E,0,0,0,0,1/E,0,0,0,0,-2/40,0,0,0,-1,1],look(KEY.map(v=>v*20)));

  let ratio=Math.min(devicePixelRatio||1,1.600),W=0,H=0,slow=0,pace=.016;
  function size(){const w=Math.round(cv.clientWidth*ratio),h=Math.round(cv.clientHeight*ratio);if(w!==W||h!==H){W=cv.width=w;H=cv.height=h}}
  const flat=t=>{const T=THEMES[t];return[...T.C.flatMap(lin),...T.lo,...T.hi,...T.rim,...T.back,...T.env,...T.fog,...T.sh]};
  const tint=Float32Array.from(flat(theme));let tintTo=flat(theme),tinting=false;
  themeHooks.push(t=>{tintTo=flat(t);tinting=true});
  let lost=false;
  cv.addEventListener('webglcontextlost',()=>{lost=true;cv.style.display='none'});
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);

  return function render(A,B,t,hold,time,px,py,dt){
    if(lost)return;
    if(dt<.1){pace=mix(pace,dt,.04);if(++slow>50&&pace>.0195&&ratio>.85){ratio=Math.max(.85,ratio*.86);slow=0}} /* adaptive resolution */
    size();
    if(tinting){let d=0;for(let k=0;k<tint.length;k++){tint[k]+=(tintTo[k]-tint[k])*(REDUCED?1:Math.min(1,dt*5));d+=Math.abs(tintTo[k]-tint[k])}tinting=d>.01}
    const a={...BEATS[A.form],sx:A.sx},b={...BEATS[B.form],sx:B.sx},home=A.form==='drift',e=t*t*(3-2*t);
    const at=k=>mix(mix(a[k][0],a[k][1],hold),b[k][0],e),of=k=>mix(a[k],b[k],e);
    const aspect=W/H,tall=aspect<1.05;
    const yaw=at('yaw')+px*.09,pitch=at('pitch')+py*.05,dist=at('dist')*(tall?clamp(1.080/aspect,1,2.350):Math.max(PHONE.matches?1.250:1,1.550/aspect));
    const wide=PHONE.matches&&!tall,sx=tall?0:of('sx')+(wide&&home?.75*(1-e):0),sy=tall?mix(home?(PHONE.matches?-.5:0):a.wave?0:.42,b.wave?0:.42,e):of('sy');
    const eye=[Math.sin(yaw)*Math.cos(pitch)*dist,Math.sin(pitch)*dist,Math.cos(yaw)*Math.cos(pitch)*dist];
    const f=1/Math.tan(.262),n=.5,F=90;
    const VP=mul([f/aspect,0,0,0,0,f,0,0,-sx,-sy,(F+n)/(n-F),-1,0,0,2*F*n/(n-F),0],look(eye));
    const draw=(pr,vp)=>{gl.useProgram(pr.p);const u=pr.u;gl.uniformMatrix4fv(u.uVP,false,vp);if(u.uLVP)gl.uniformMatrix4fv(u.uLVP,false,LVP);
      gl.uniform1f(u.uT,t);gl.uniform1f(u.uTime,time);gl.uniform1f(u.uFloat,of('float'));gl.uniform1f(u.uWave,of('wave'));gl.uniform3fv(u['C[0]'],tint.subarray(0,21));
      if(u.uEye){gl.uniform3fv(u.uEye,eye);gl.uniform3fv(u.uKey,KEY);gl.uniform1f(u.uDist,dist);['uLo','uHi','uRim','uBack','uEnv','uFog'].forEach((n,k)=>gl.uniform3fv(u[n],tint.subarray(21+k*3,24+k*3)));gl.uniform1i(u.uShadow,0)}
      gl.bindVertexArray(vao(A.form,B.form));gl.drawElementsInstanced(gl.TRIANGLES,idx.length,gl.UNSIGNED_SHORT,0,N)};
    gl.disable(gl.BLEND);gl.depthMask(true);
    gl.bindTexture(gl.TEXTURE_2D,null);gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.viewport(0,0,SM,SM);gl.clear(gl.DEPTH_BUFFER_BIT);if(!home||t>0)draw(depth,LVP);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindTexture(gl.TEXTURE_2D,tex);gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);draw(main,VP);
    const g=of('ground');
    if(g>.01){gl.enable(gl.BLEND);gl.depthMask(false);gl.disable(gl.CULL_FACE);gl.useProgram(floor.p);gl.uniformMatrix4fv(floor.u.uVP,false,VP);gl.uniformMatrix4fv(floor.u.uLVP,false,LVP);gl.uniform1f(floor.u.uA,g);gl.uniform3fv(floor.u.uSh,tint.subarray(39,42));gl.uniform1i(floor.u.uShadow,0);gl.bindVertexArray(gvao);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.enable(gl.CULL_FACE)}
  };
})();
if(!scene)$('#scene').style.display='none';

const flyers=$$('.fly').map(el=>({el,v:el.dataset.fly.split(',').map(Number)}));
let flown=-1;
function flyStage(q){
  if(!stage)return;                                    /* the hero composition opens up around the camera */
  if(Math.abs(q-flown)<.0005)return;flown=q;
  stage.classList.toggle('flown',q>=.995);
  for(const{el,v}of flyers){
    if(q<=0){el.style.translate=el.style.rotate=el.style.opacity='';continue}
    const e=q*q*(1.600-.6*q);
    el.style.translate=`${v[0]*e}px ${v[1]*e}px ${v[2]*e}px`;
    if(v[3])el.style.rotate=`y ${v[3]*e}deg`;
    el.style.opacity=1-smooth(el===hero?.45:.3,el===hero?.98:.8,q);
  }
}
/* ───────────── Scroll timeline: one rAF drives everything ───────────── */
const sections=$$('[data-form]').map((el,i)=>({el,form:el.dataset.form,sx:{l:-.42,r:.42}[el.dataset.side]||0,copy:$('.copy',el),start:0,end:0,o:-1,first:i===0}));
const sheets=$$('.sheet,.foot').map(el=>({el,a:0,b:0})),word=$('.word'),topBar=$('.top'),viewport=$('.viewport');
let vh=1,wordTop=0;
function measure(){
  vh=innerHeight;const at=el=>el.getBoundingClientRect().top+scrollY;
  for(const s of sections){s.start=at(s.el);s.end=s.start+Math.max(0,s.el.offsetHeight-vh)}
  for(const s of sheets){s.a=at(s.el);s.b=s.a+s.el.offsetHeight}
  wordTop=word?at(word):0;
}
measure();addEventListener('resize',measure,{passive:true});addEventListener('load',measure);new ResizeObserver(measure).observe(document.body);
let quiet=null;
let y=scrollY,last=performance.now(),px=0,py=0,mx=0,my=0,enter=stage||REDUCED||scrollY>50?1:0,stuck=null;
const START={form:'drift',sx:0};
addEventListener('pointermove',e=>{if(e.pointerType!=='touch'){mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5}},{passive:true});
function frame(now){
  const dt=Math.min(.1,(now-last)/1000);last=now;const time=now/1000;
  y=REDUCED||Math.abs(scrollY-y)<.3?scrollY:mix(y,scrollY,1-Math.exp(-dt*10));
  px=mix(px,mx,1-Math.exp(-dt*3));py=mix(py,my,1-Math.exp(-dt*3));
  const st=scrollY>24;if(st!==stuck){stuck=st;topBar.classList.toggle('stuck',st)}

  /* floating buttons step aside for the home composition and for text panels on small screens */
  const q=(stage&&y<vh*.6)||(innerWidth<=640&&sections.some(s=>s.copy&&(y<40||s.o>.05)&&y>s.start-vh*.6&&y<s.end+vh*.3));
  if(q!==quiet){quiet=q;root.classList.toggle('quiet',q&&!bot.classList.contains('open'))}
  if(stage){
    if(PHONE.matches||REDUCED){flyStage(0);if(!PHONE.matches)viewport.classList.toggle('away',y>vh*.8);else viewport.classList.remove('away')}
    else{viewport.classList.remove('away');flyStage(clamp(y/vh))}
    if(y<sections[0].end+vh)spot.tick(dt,time);
  }
  for(const c of sections){
    if(!c.copy)continue;
    const a=c.first?1:smooth(c.start-vh*.55,c.start-vh*.08,y),b=smooth(c.end+vh*.08,c.end+vh*.5,y),o=a*(1-b);
    if(o===c.o)continue;c.o=o;c.copy.style.opacity=o;
    if(!REDUCED)c.copy.style.transform=o===1?'none':`translateZ(${b*220-(1-a)*160}px) rotateX(${(1-a)*-16+b*12}deg)`;
  }
  if(word&&!REDUCED&&y>wordTop-vh)word.style.setProperty('--p',smooth(wordTop-vh,Math.min(wordTop-vh*.62,root.scrollHeight-vh-4),y).toFixed(3));

  if(scene&&sections.length&&!sheets.some(s=>y>=s.a+60&&y+vh<=s.b)){   /* nothing to draw behind a full-height sheet */
    let i=0;while(i<sections.length-1&&y>=sections[i+1].start)i++;
    const s=sections[i],nx=sections[i+1]||s,hold=s.end>s.start?clamp((y-s.start)/(s.end-s.start)):0;
    let t=nx!==s?clamp((y-Math.max(s.end,nx.start-vh))/Math.max(1,nx.start-Math.max(s.end,nx.start-vh))):0;
    if(REDUCED)t=Math.round(t);
    const live=REDUCED?0:time,ax=REDUCED?0:px,ay=REDUCED?0:py;
    if(enter<1){enter=t>0?1:Math.min(1,enter+dt/1.7);scene(START,s,enter,hold,live,ax,ay,dt)}   /* objects assemble when a page opens */
    else scene(s,nx,t,REDUCED?.6:hold,live,ax,ay,dt);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
if(location.hash){const t=document.getElementById(location.hash.slice(1));if(t?.classList.contains('chapter'))addEventListener('load',()=>scrollTo(0,t.getBoundingClientRect().top+scrollY+Math.max(0,t.offsetHeight-innerHeight)*.25))}

/* ───────────── Entrance (Web Animations API, runs once) ───────────── */
(()=>{
    if(!root.classList.contains('intro')||!Element.prototype.animate)return root.classList.remove('intro');
  if(!stage||scrollY>innerHeight*.5)return root.classList.remove('intro');   /* reloaded mid-page */
  const TYPE='cubic-bezier(.16,1,.3,1)',SOFT='cubic-bezier(.22,.61,.36,1)',near=innerWidth<640?.6:1,d=v=>(v*near).toFixed(2)+'px';
  let all=[];
  const run=(sel,frames,dur,at,stagger=0,easing=SOFT)=>$$(sel).forEach((el,i)=>{
    if(el.getClientRects().length)all.push(el.animate(frames,{duration:dur*1000,delay:(at+i*stagger)*1000,easing,fill:'both'}))});
  const fade=from=>[{opacity:0,transform:from},{opacity:1,transform:'none'}],plain=[{opacity:0},{opacity:1}];
  run('.headline-line',[{clipPath:'inset(0 -.12em 100% -.12em)'},{clipPath:'inset(-.34em -.12em -.34em -.12em)'}],.95,.22,.11,TYPE);
  run('.headline-line>span',[{transform:'translateY(.9em)'},{transform:'none'}],.95,.22,.11,TYPE);
  run('.lead',fade(`translateY(${d(14)})`),.7,.42,0,TYPE);run('.trust',plain,.6,.6);
  run('.hero',fade(`translateY(${d(26)}) scale(.985)`),1.050,.48,0,TYPE);
  run('.feature',fade(`translateX(${d(14)})`),.55,.56,.07);
  run('.ghost',plain,.9,.66,.09);
  run('.glass-card',fade(`translateY(${d(18)})`),.78,.74,0,TYPE);
  run('.products-card',plain,.72,.86);run('.pill',[{transform:`translateX(${d(18)})`},{transform:'none'}],.72,.86,0,TYPE);
  run('.avatar',fade('scale(.9)'),.55,.96,.06,TYPE);
  run('.social',fade(`translateY(${d(9)})`),.5,1.100,.05);run('.cue',plain,.5,1.250);
  const finish=()=>{root.classList.remove('intro');all.forEach(a=>a.cancel());all=[]};
  Promise.all(all.map(a=>a.finished)).then(finish,finish);
})();

/* Theme locked to primary palette */
