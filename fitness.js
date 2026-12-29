// Menu + Fitness app. Loaded after the Money script and shares its sign-in and helpers.
let F,fit=false,ft='o',sel=null;
document.head.insertAdjacentHTML('beforeend',`<style>body.fit{--bg:#edf2fa;--card:#fff;--ink:#14243d;--mute:#586b8a;--line:#d3ddec;--acc:#1d5fbf}@media(prefers-color-scheme:dark){body.fit{--bg:#0c1524;--card:#142238;--ink:#e6edf8;--mute:#93a6c4;--line:#253a5a;--acc:#6ea8ff}}[data-o]{cursor:pointer}</style>`);
const mGate=gate,mSetup=setup,home='<p><button class="ghost" data-h>Menu</button></p>';
gate=()=>{if(!fit){mGate();$('#app').insertAdjacentHTML('beforeend',home);return}
  $('#nav').hidden=true;$('#app').innerHTML='<h1>Fitness</h1><p><button data-x="in">Sign in with Google</button> <button class="ghost" data-x="set">Settings</button></p>'+home};
setup=()=>{mSetup();$('#app').insertAdjacentHTML('beforeend',home)};
function fsetup(){$('#nav').hidden=true;$('#app').innerHTML=`<h2>Connect your fitness sheet</h2><form id="fcfg"><label>Google OAuth client ID<input name="cid" required value="${esc(cfg.cid)}"></label><label>Fitness sheet URL<input name="url" required value="${cfg.fsid?'https://docs.google.com/spreadsheets/d/'+cfg.fsid:''}"></label><button>Save</button></form>`+home}
FORMS.fcfg=d=>{const m=d.url.match(/\/d\/([\w-]+)/);if(!m)throw new Error('That is not a Google Sheet URL');cfg={...cfg,cid:d.cid.trim(),fsid:m[1]};LS.cfg=JSON.stringify(cfg);tc=null;gate()};
function menu(){fit=false;document.body.classList.remove('fit');$('#nav').hidden=true;
  $('#app').innerHTML='<h1>Dashboard</h1><div class="cols"><button data-go="m" style="min-height:110px;font-size:22px;background:#1f6f5c;color:#fff">Money</button><button data-go="f" style="min-height:110px;font-size:22px;background:#1d5fbf;color:#fff">Fitness</button></div>'}
function enter(k){fit=k=='f';document.body.classList.toggle('fit',fit);
  if(!cfg.cid||!(fit?cfg.fsid:cfg.sid))return fit?fsetup():setup();
  tok?run(fit?fload:refresh):gate()}

async function fapi(p,o={}){
  const r=await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${cfg.fsid}/${p}`,{...o,headers:{Authorization:'Bearer '+tok,'Content-Type':'application/json'}});
  if(r.status==401){tok=null;throw new Error('expired')}
  const j=await r.json();if(!r.ok)throw new Error(j.error?.message||r.status);return j}
async function fload(){
  const j=await fapi('values:batchGet?valueRenderOption=UNFORMATTED_VALUE&dateTimeRenderOption=SERIAL_NUMBER&'+['Plan!A4:N300','Activities!A4:U3000','Laps!A4:G30000'].map(r=>'ranges='+encodeURIComponent(r)).join('&'));
  const [p,a,l]=j.valueRanges.map(x=>x.values||[]);
  F={p:p.filter(r=>r[0]),a:a.map((r,i)=>(r.row=i+4,r)).filter(r=>r[0]).sort((x,y)=>y[1]-x[1]),l};
  if(fit)fshow()}

const num=v=>typeof v=='number',f1=v=>num(v)?v.toFixed(1):'–';
const hms=s=>{s=Math.round(s);const h=s/3600|0,m=s%3600/60|0;return(h?h+':'+String(m).padStart(2,'0'):m)+':'+String(s%60).padStart(2,'0')};
const isRun=a=>/running/.test(a[2]),isRide=a=>/biking|cycling/.test(a[2]),isRoad=a=>a[2]=='running'||a[2]=='track_running';
const pace=(s,km)=>km?hms(s/km)+'/km':'–',linked=id=>F.a.find(a=>a[19]==id),total=(l,i)=>l.reduce((s,x)=>s+(+x[i]||0),0);
const tile=(a,b)=>`<div class="card tile"><span class="mute">${a}</span><b>${b}</b></div>`;
const bar=(x,t)=>`<div class="bar"><i style="width:${t?Math.min(100,x/t*100):0}%;background:var(--acc)"></i></div>`;
function graph(title,pts,bars){
  if(pts.length<2)return`<div class="card"><h2>${title}</h2><p class="mute">Not enough data yet.</p></div>`;
  const y=pts.map(p=>p[1]),lo=bars?0:Math.min(...y),hi=Math.max(...y),Y=v=>106-(v-lo)/(hi-lo||1)*100,w=340/pts.length;
  const g=bars?y.map((v,i)=>`<rect x="${i*w+w*.15}" y="${Y(v)}" width="${w*.7}" height="${106-Y(v)}" fill="var(--acc)"/>`).join(''):`<polyline fill="none" stroke="var(--acc)" stroke-width="2" vector-effect="non-scaling-stroke" points="${y.map((v,i)=>i/(y.length-1)*340+','+Y(v)).join(' ')}"/>`;
  return`<div class="card"><h2>${title}</h2><svg class="ch" viewBox="0 0 340 110" preserveAspectRatio="none" role="img" aria-label="${title}">${g}</svg><div class="row mute"><span>${dstr(pts[0][0])}</span><span>${Math.round(lo)} to ${Math.round(hi)}</span><span>${dstr(pts.at(-1)[0])}</span></div></div>`}

function sess(p){
  const a=linked(p[0]),st=a?'Done':p[2]<ser(today())?'Missed':'Planned';
  const goal=p[4]=='Cycling'?`${p[7]} min, about ${p[6]} km`:`${p[6]} km`+(num(p[8])?` at ${hms(p[8]*86400)}/km`:'')+(p[9]?` (${p[9]} × ${p[10]} km)`:'')+(num(p[12])?`, about ${hms(p[12]*86400)}`:'');
  return`<div class="row"${a?` data-o="${a[0]}"`:''}><span>${esc(p[3])} ${dstr(p[2])}: <b>${esc(p[5])}</b><br><span class="mute">${goal}${p[11]?`, HR cap ${p[11]}`:''}<br>${esc(p[13])}</span></span><span class="${st=='Missed'?'neg':'pos'}">${st}</span></div>`}
const arow=a=>`<div class="row" data-o="${a[0]}"><span>${esc(a[3])}<br><span class="mute">${dstr(Math.floor(a[1]))}, ${esc(a[2].replace(/_/g,' '))}</span></span><span class="r">${f1(a[4])} km<br><span class="mute">${hms(a[5])}${num(a[20])?', score '+Math.round(a[20]):''}</span></span></div>`;

function overview(){
  const t=ser(today()),mon=t-(t-2)%7,within=(d,s)=>d>=s&&d<s+7;
  const plan=F.p.filter(p=>within(p[2],mon)),pr=plan.filter(p=>p[4]=='Running'),runs=F.a.filter(a=>isRun(a)&&within(a[1],mon)),km=total(runs,4),goal=total(pr,6);
  const scored=F.a.filter(a=>num(a[20])).reverse(),roll=d=>{const x=scored.filter(a=>a[1]<d+1&&a[1]>=d-27);return x.length?total(x,20)/x.length:null};
  const now=roll(t),weeks=fn=>Array.from({length:12},(_,i)=>{const s=mon-77+i*7;return[s,fn(F.a.filter(a=>within(a[1],s)))]});
  return`<p class="mute">Fitness score, last four weeks</p><h1>${now?Math.round(now):'–'}</h1>
  <div class="tiles">${tile('Runs this week',`${runs.length} of ${pr.length}`)}${tile('Run distance',`${f1(km)} of ${f1(goal)} km`)}</div>${bar(km,goal)}
  <div class="card"><h2>This week</h2>${plan.map(sess).join('')||'<p class="mute">Nothing planned this week.</p>'}</div>
  <div class="cols">${graph('Fitness score',scored.map(a=>[Math.floor(a[1]),roll(Math.floor(a[1]))]))}${graph('Score per run',scored.map(a=>[Math.floor(a[1]),a[20]]))}${graph('Weekly run km',weeks(l=>total(l.filter(isRun),4)),1)}${graph('Weekly training load',weeks(l=>total(l,11)),1)}</div>`}
function plan(){
  const t=ser(today()),done=F.p.filter(p=>linked(p[0])),due=F.p.filter(p=>p[2]<=t),runs=F.p.filter(p=>p[4]=='Running');
  const km=runs.reduce((s,p)=>s+(+linked(p[0])?.[4]||0),0),goal=total(runs,6);
  return`<h2>Training plan</h2><div class="card">${done.length} of ${F.p.length} sessions done${bar(done.length,F.p.length)}${f1(km)} of ${f1(goal)} planned run km${bar(km,goal)}<span class="mute">${due.filter(p=>linked(p[0])).length} of ${due.length} sessions due so far are done.</span></div>`+
  [...new Set(F.p.map(p=>p[1]))].map(w=>`<div class="card"><h2>Week ${w}</h2>${F.p.filter(p=>p[1]==w).map(sess).join('')}</div>`).join('')}

function analyse(a,p,laps){
  const out=[],ride=p[4]=='Cycling',goal=ride?p[7]*60:p[6],got=ride?a[5]:a[4],d=got/goal-1;
  out.push(`${ride?'Time':'Distance'}: ${ride?hms(got)+' of '+p[7]+' min':f1(got)+' of '+goal+' km'}, ${Math.abs(d)<=.1?'on target':Math.round(Math.abs(d)*100)+'% '+(d>0?'over':'short')}.`);
  if(isRoad(a)&&num(p[8])){
    let s=a[5],km=a[4],what='Average pace';
    if(p[9]&&laps.length){s=km=0;what='Work pace (from your fastest splits)';
      for(const l of laps.filter(l=>l[2]>.2).sort((x,y)=>x[3]/x[2]-y[3]/y[2])){if(km>=p[9]*p[10]*.95)break;s+=l[3];km+=l[2]}}
    const x=Math.round(s/km-p[8]*86400);
    out.push(`${what}: ${pace(s,km)}, ${Math.abs(x)<=10?'on target':Math.abs(x)+' s/km '+(x>0?'slower':'faster')+' than goal'}.`)}
  if(p[11]&&num(a[7]))out.push(`Average heart rate ${a[7]}, ${a[7]<=p[11]?'within':'above'} the cap of ${p[11]}.`);
  const full=laps.filter(l=>l[2]>.9);
  if(isRoad(a)&&!p[9]&&full.length>3){const h=full.length>>1,pc=l=>total(l,3)/total(l,2),x=Math.round(pc(full.slice(-h))-pc(full.slice(0,h)));
    out.push(x?`Second half ${Math.abs(x)} s/km ${x>0?'slower':'faster'} than the first.`:'Even splits.')}
  return out}
function detail(a){
  const p=F.p.find(p=>p[0]==a[19]),laps=F.l.filter(l=>l[0]==a[0]),sport=isRun(a)?'Running':isRide(a)?'Cycling':'';
  const zones=a.slice(13,18).map(v=>+v||0),zt=zones.reduce((s,v)=>s+v,0);
  return`<p><button class="ghost" data-x="back">Back</button></p><h2>${esc(a[3])}</h2><p class="mute">${dstr(Math.floor(a[1]))}, ${esc(a[2].replace(/_/g,' '))}</p>
  <div class="tiles">${[['Distance',f1(a[4])+' km'],['Time',hms(a[5])],['Pace',pace(a[5],a[4])],['Avg / max HR',`${a[7]||'–'} / ${a[8]||'–'}`],['Ascent',num(a[6])?Math.round(a[6])+' m':'–'],['Training load',num(a[11])?Math.round(a[11]):'–'],['VO2max',a[12]||'–'],['Run score',num(a[20])?Math.round(a[20]):'–']].map(x=>tile(...x)).join('')}</div>
  <div class="card"><h2>Against the plan</h2>${sport?`<label>Linked session<select data-link="${a.row}"><option value="">Not linked</option>${F.p.filter(s=>s[4]==sport).map(s=>`<option value="${esc(s[0])}"${s[0]==a[19]?' selected':''}>Week ${s[1]}, ${dstr(s[2])}, ${esc(s[5])}</option>`).join('')}</select></label>`:''}${p?analyse(a,p,laps).map(x=>`<p>${x}</p>`).join(''):'<p class="mute">Link a session to see how this compares.</p>'}</div>
  ${zt?`<div class="card"><h2>Heart rate zones</h2>${zones.map((v,i)=>`<div>Zone ${i+1}: ${hms(v)}${bar(v,zt)}</div>`).join('')}</div>`:''}
  <div class="card"><h2>Splits</h2><table><tr><th>Lap</th><th>km</th><th>Time</th><th>Pace</th><th>HR</th></tr>${laps.map(l=>`<tr><td>${l[1]}</td><td>${l[2].toFixed(2)}</td><td>${hms(l[3])}</td><td>${pace(l[3],l[2])}</td><td>${l[5]||'–'}</td></tr>`).join('')}</table></div>`}

function fshow(){
  $('#nav').hidden=false;
  $('#nav').innerHTML='<button data-h>Menu</button>'+[['o','Overview'],['p','Plan'],['a','Activities']].map(([k,v])=>`<button data-f="${k}" class="${k==ft?'on':''}">${v}</button>`).join('');
  const a=sel&&F.a.find(a=>a[0]==sel);
  $('#app').innerHTML=(a?detail(a):ft=='o'?overview():ft=='p'?plan():`<h2>Activities</h2><div class="card">${F.a.map(arow).join('')||'<p class="mute">Run Garmin, then Sync now, in your sheet.</p>'}</div>`)+'<p><button class="ghost" data-x="ref">Refresh</button> <button class="ghost" data-x="set">Settings</button></p>'}
async function link(row,id){
  const put=(r,v)=>fapi(`values/Activities!T${r}?valueInputOption=RAW`,{method:'PUT',body:JSON.stringify({values:[[v]]})});
  for(const o of F.a)if(id&&o[19]==id&&o.row!=row)await put(o.row,'');
  await put(row,id);toast('Link saved');await fload()}

document.addEventListener('click',e=>{const t=e.target.closest('button,[data-o]');if(!t)return;const d=t.dataset;
  if('h' in d)menu();
  else if(d.go)enter(d.go);
  else if(d.f){ft=d.f;sel=null;fshow()}
  else if(d.o){sel=d.o;fshow();scrollTo(0,0)}
  else if(d.x=='back'){sel=null;fshow()}
  else if(d.x=='set')fsetup();
  else if(d.x=='ref')run(fload);
  else if(d.x=='in')run(async()=>{await signIn();await fload()})});
document.addEventListener('change',e=>{const r=e.target.dataset.link;if(r)run(()=>link(+r,e.target.value))});
menu();
