import { sb } from './supabase.js';
const $=i=>document.getElementById(i);
const U=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const toast=t=>{$('toast').textContent=t;$('toast').style.display='block';setTimeout(()=>$('toast').style.display='none',3500)};
const day=d=>d?new Date(d).toISOString().slice(0,10):'';
let ROWS=[],REV=0;
function status(s){const n=Date.now(),pu=s.paid_until?Date.parse(s.paid_until):0,te=Date.parse(s.trial_ends);
 if(s.suspended)return['Suspended','#d70015',0];if(pu>n)return[s.plan+' · '+Math.ceil((pu-n)/864e5)+'d left','#1f8a43',1];
 if(te>n)return['Trial · '+Math.ceil((te-n)/864e5)+'d left','#1f8a43',1];return['Expired','#d70015',0]}
async function boot(){
 const {data:{session}}=await sb.auth.getSession();if(!session)return location.href='index.html';
 const {data:ok}=await sb.rpc('is_admin');if(!ok)return location.href='app.html';
 await load()}
async function load(){
 const [b,s,h]=await Promise.all([sb.from('businesses').select('id,name,code,created_at').order('created_at',{ascending:false}),
  sb.from('subscriptions').select('*'),sb.from('billing_history').select('amount')]);
 if(b.error)return toast(b.error.message);
 const sm=Object.fromEntries((s.data||[]).map(x=>[x.business_id,x]));
 ROWS=(b.data||[]).map(x=>({...x,sub:sm[x.id]||{trial_ends:x.created_at}}));REV=(h.data||[]).reduce((a,x)=>a+Number(x.amount),0);draw()}
function draw(){
 const q=($('q')?.value||'').toLowerCase(),list=ROWS.filter(r=>(r.name+r.code).toLowerCase().includes(q));
 const act=ROWS.filter(r=>status(r.sub)[2]).length,paid=ROWS.filter(r=>r.sub.paid_until&&Date.parse(r.sub.paid_until)>Date.now()&&!r.sub.suspended).length;
 const card=(k,v)=>`<div class="card"><div class="k">${k}</div><h2 style="margin:2px 0 0">${v}</h2></div>`;
 $('main').innerHTML=`<h1>Admin console</h1>
 <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:14px">${card('Businesses',ROWS.length)}${card('Active (trial or paid)',act)}${card('Paying',paid)}${card('Payments recorded','UGX '+REV.toLocaleString())}</div>
 <div class="card"><div class="row"><label>Search by name or code<input id="q" value="${U($('q')?.value||'')}" oninput="draw()"></label><button onclick="load()">Refresh</button></div>
 <div class="wrap"><table><tr><th>Business</th><th>Code</th><th>Registered</th><th>Status</th><th>Trial ends</th><th>Paid until</th><th>Actions</th></tr>
 ${list.map(r=>{const st=status(r.sub);return`<tr><td>${U(r.name)}</td><td>${U(r.code)}</td><td>${day(r.created_at)}</td><td style="color:${st[1]};font-weight:600">${st[0]}</td><td>${day(r.sub.trial_ends)}</td><td>${day(r.sub.paid_until)||'—'}</td>
 <td style="white-space:nowrap"><input id="d_${r.id}" type="number" value="14" style="width:64px"> <button onclick="act('${r.id}','extend')" style="padding:5px 12px">Extend trial</button>
 <button onclick="act('${r.id}','monthly')" style="padding:5px 12px">Paid monthly</button> <button onclick="act('${r.id}','annual')" style="padding:5px 12px">Paid annual</button>
 <button onclick="act('${r.id}','suspend')" style="padding:5px 12px">${r.sub.suspended?'Activate':'Suspend'}</button></td></tr>`}).join('')||'<tr><td colspan="7" class="k">No businesses yet.</td></tr>'}</table></div>
 <p class="k">Monthly UGX 35,000 · Annual UGX 360,000. Extending adds days to the trial. Recording a payment adds one month or one year, stacked on any time already paid.</p></div>`;
 const q2=$('q');if(q2&&q){q2.focus();q2.setSelectionRange(q.length,q.length)}}
window.draw=draw;window.load=load;
window.act=async(id,a)=>{const r=ROWS.find(x=>x.id==id);
 if((a=='monthly'||a=='annual'||a=='suspend')&&!confirm(`${a=='suspend'?(r.sub.suspended?'Activate':'Suspend'):'Record '+a+' payment for'} ${r.name}?`))return;
 const {error}=await sb.rpc('admin_subscription',{p_business:id,p_action:a,p_days:parseInt($('d_'+id).value)||14});
 if(error)return toast(error.message);toast('Updated');await load()};
$('out').onclick=async()=>{await sb.auth.signOut();location.href='index.html'};
boot();
