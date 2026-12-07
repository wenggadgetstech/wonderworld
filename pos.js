import { sb } from './supabase.js';
const $=i=>document.getElementById(i),num=i=>parseFloat($(i).value)||0;
const U=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const toast=t=>{$('toast').textContent=t;$('toast').style.display='block';setTimeout(()=>$('toast').style.display='none',3500)};
const EMBED=location.search.includes('embed');if(EMBED)document.body.classList.add('embed');else location.replace('app.html#pos');
let B,P=[],C=[],H=[],cart=[],kind='retail',heldId=null;
const M=n=>(B.settings.currency||'UGX')+' '+Math.round(n).toLocaleString();
const pr=p=>kind=='retail'?(p.retail_price||p.price):p.price,tot=()=>cart.reduce((a,l)=>a+l.q*l.pr,0);
const sec=()=>$('sc').value,stock=p=>{const q=Number((p.stock_levels.find(s=>s.warehouse_id==sec())||{}).qty||0);return kind=='retail'?q*(p.pack||1):q};

async function boot(){
 const {data:{session}}=await sb.auth.getSession();if(!session)return top.location.href='index.html';
 const {data:m}=await sb.from('members').select('business:businesses(*,subscriptions(*))').limit(1);if(!m||!m.length)return top.location.href='app.html';
 B=m[0].business;document.documentElement.dataset.grad=B.settings.grad||'gold';$('lg').textContent='● POS · '+B.name;
 const s=Array.isArray(B.subscriptions)?B.subscriptions[0]:B.subscriptions,now=new Date();
 if(!s||s.suspended||!(new Date(s.trial_ends)>now||(s.paid_until&&new Date(s.paid_until)>now)))return top.location.href='app.html';
 await reload();$('q').oninput=tiles;$('sc').onchange=tiles;$('kr').onclick=()=>setKind('retail');$('kw').onclick=()=>setKind('wholesale');
 $('hold').onclick=hold;$('pay').onclick=pay;$('out').onclick=async()=>{await sb.auth.signOut();top.location.href='index.html'};const md=B.settings.mode||'both';if(md!='both')document.querySelector('.seg').style.display='none';setKind(md=='wholesale'?'wholesale':'retail')}
async function reload(){const [a,b,c,w]=await Promise.all([sb.from('products').select('*,stock_levels(warehouse_id,qty)').order('name'),sb.from('customers').select('id,name').order('name'),sb.from('held_sales').select('*').order('created_at'),sb.from('warehouses').select('id,name').eq('active',true).order('created_at')]);{const cur=$('sc').value;$('sc').innerHTML=(w.data||[]).map(x=>`<option value="${x.id}">${U(x.name)}</option>`).join('')||'<option value="">Set up a warehouse in Settings</option>';if(cur)$('sc').value=cur}
 P=a.data||[];C=b.data||[];H=c.data||[];$('cu').innerHTML='<option value="">Walk-in (cash)</option>'+C.map(x=>`<option value="${x.id}">${U(x.name)}</option>`).join('');renderHeld();tiles()}
function setKind(k){kind=k;$('kr').classList.toggle('on',k=='retail');$('kw').classList.toggle('on',k=='wholesale');
 cart.forEach(l=>{const p=P.find(x=>x.id==l.id);if(p)l.pr=pr(p)});tiles();renderCart()}
function tiles(){const q=$('q').value.toLowerCase();$('tiles').innerHTML=P.filter(p=>p.name.toLowerCase().includes(q)).map(p=>`<button class="tile" data-id="${p.id}"><b>${U(p.name)}</b>${M(pr(p))}<br><span>${stock(p)} ${kind=='retail'&&p.unit=='carton'?'pieces':p.unit+'s'} in stock</span></button>`).join('')||'<p class="k">No products.</p>';
 [...$('tiles').children].forEach(t=>t.onclick=()=>add(t.dataset.id))}
function add(id){const p=P.find(x=>x.id==id),l=cart.find(x=>x.id==id);if(l)l.q++;else cart.push({id,name:p.name,q:1,pr:pr(p)});renderCart()}
function renderCart(){$('cart').innerHTML=(cart.length?`<table>${cart.map((l,i)=>`<tr><td>${U(l.name)}<br><span class="k">${M(l.pr)}</span></td><td style="width:84px"><input type="number" min="0" value="${l.q}" data-i="${i}" class="qi"></td><td class="n">${M(l.q*l.pr)}</td><td><button data-d="${i}" style="padding:2px 10px;background:#2c2c2e">×</button></td></tr>`).join('')}</table>`:'<p class="k">Tap a product to add it.</p>')+`<div class="row" style="margin-top:10px"><div class="k" style="flex:1">Total</div><h2 style="margin:0">${M(tot())}</h2></div>`;
 [...document.querySelectorAll('.qi')].forEach(e=>e.onchange=()=>{const l=cart[+e.dataset.i];l.q=parseFloat(e.value)||0;if(l.q<=0)cart.splice(+e.dataset.i,1);renderCart()});
 [...document.querySelectorAll('[data-d]')].forEach(e=>e.onclick=()=>{cart.splice(+e.dataset.d,1);renderCart()})}
function renderHeld(){$('hn').textContent=H.length?`(${H.length})`:'';$('held').innerHTML=H.length?H.map(h=>`<div class="row" style="align-items:center;border-bottom:1px solid var(--ln);padding:8px 0;margin:0"><div style="flex:1"><b>${U(h.label||'Held sale')}</b><br><span class="k">${new Date(h.created_at).toTimeString().slice(0,5)} · ${h.items.length} items · ${M(h.items.reduce((a,l)=>a+l.q*l.pr,0))}</span></div><button class="gold" data-r="${h.id}" style="padding:5px 14px">Resume</button><button data-x="${h.id}" style="padding:5px 12px;background:#2c2c2e">Delete</button></div>`).join(''):'<p class="k">No held receipts.</p>';
 [...document.querySelectorAll('[data-r]')].forEach(e=>e.onclick=()=>resume(e.dataset.r));[...document.querySelectorAll('[data-x]')].forEach(e=>e.onclick=()=>drop(e.dataset.x))}
async function hold(){if(!cart.length)return toast('Cart is empty');
 const row={business_id:B.id,label:$('hl').value.trim()||'Held sale',customer_id:$('cu').value||null,kind,warehouse_id:sec()||null,items:cart};
 const {error}=heldId?await sb.from('held_sales').update(row).eq('id',heldId):await sb.from('held_sales').insert(row);if(error)return toast(error.message);
 cart=[];heldId=null;$('hl').value='';$('pd').value='';await reload();renderCart();toast('Receipt held')}
function resume(id){if(cart.length&&!confirm('Replace the current cart?'))return;const h=H.find(x=>x.id==id);cart=h.items;heldId=id;$('hl').value=h.label||'';$('cu').value=h.customer_id||'';$('sc').value=h.warehouse_id||'';setKind(h.kind)}
async function drop(id){if(!confirm('Delete this held receipt?'))return;await sb.from('held_sales').delete().eq('id',id);if(heldId==id)heldId=null;await reload()}
async function pay(){if(!cart.length)return toast('Cart is empty');const t=tot(),given=$('pd').value===''?t:num('pd');
 const {data:id,error}=await sb.rpc('complete_sale',{p_business:B.id,p_customer:$('cu').value||null,p_kind:kind,p_warehouse:sec(),p_paid:given,p_method:$('pm').value,p_items:cart.map(l=>({product_id:l.id,qty:l.q,price:l.pr}))});
 if(error)return toast(error.message);
 const {data:s}=await sb.from('sales').select('invoice_no,created_at').eq('id',id).single();
 if(heldId){await sb.from('held_sales').delete().eq('id',heldId);heldId=null}
 receipt(s,cart,t,given);cart=[];$('pd').value='';$('hl').value='';await reload();renderCart()}
function receipt(s,items,t,given){const rt=kind=='retail';
 $('doc').innerHTML=`<div class="paper rcpt"><div style="text-align:center">${(B.profile||{}).logo_url?`<img src="${U(B.profile.logo_url)}" alt="" style="max-height:50px;max-width:200px;object-fit:contain;display:block;margin:0 auto 6px">`:''}<b style="font-size:17px">${U(B.name)}</b><br>${U((B.profile||{}).phone||'')}<br>${new Date(s.created_at).toLocaleString()}<br>${s.invoice_no}</div><hr>
 ${items.map(l=>`<div style="display:flex;justify-content:space-between"><span>${U(l.name)} ×${l.q}</span><span>${M(l.q*l.pr)}</span></div>`).join('')}<hr>
 <div style="display:flex;justify-content:space-between"><b>Total</b><b>${M(t)}</b></div><div style="display:flex;justify-content:space-between"><span>Paid</span><span>${M(Math.min(given,t))}</span></div>
 ${given>t?`<div style="display:flex;justify-content:space-between"><span>Change</span><span>${M(given-t)}</span></div>`:''}${given<t?`<div style="display:flex;justify-content:space-between"><span>On account</span><span>${M(t-given)}</span></div>`:''}
 <p style="text-align:center;margin-top:12px">Thank you!</p><div class="noprint row"><button class="gold" onclick="window.print()">Print receipt</button><button onclick="document.getElementById('doc').style.display='none'">New sale</button></div></div>`;$('doc').style.display='block'}
window.addEventListener('message',e=>{if(e.origin===location.origin&&e.data==='refresh'&&B)reload()});
if(EMBED)boot();
