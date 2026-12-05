import { sb } from './supabase.js';
const $=i=>document.getElementById(i),v=i=>$(i).value,num=i=>parseFloat(v(i))||0;
const U=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const SEC=['Section A','Section B','Section C'],TABS=[['products','Products'],['customers','Customers'],['sales','Sales']];
let B,ROLE,tab='products',cart=[],P=[],C=[];
const M=n=>(B.settings.currency||'UGX')+' '+Math.round(n).toLocaleString();
const toast=t=>{$('toast').textContent=t;$('toast').style.display='block';setTimeout(()=>$('toast').style.display='none',3500)};
const opts=(a,f)=>a.map(x=>`<option value="${x.id}">${U(f(x))}</option>`).join('');
const secOpts=()=>SEC.map((s,i)=>`<option value="${i}">${s}</option>`).join('');
const tbl=(h,r)=>r.length?`<div class="wrap"><table><tr>${h.map(x=>`<th class="${x[0]=='#'?'n':''}">${x.replace('#','')}</th>`).join('')}</tr>${r.join('')}</table></div>`:'<p class="k">Nothing here yet.</p>';

async function boot(){
 const {data:{session}}=await sb.auth.getSession();if(!session)return location.href='index.html';
 let {data:m}=await sb.from('members').select('role,name,business:businesses(*)').limit(1);
 if(!m||!m.length){const {data:adm}=await sb.rpc('is_admin');if(adm===true)return location.href='admin.html';const p=JSON.parse(localStorage.getItem('pending')||'null');
  if(!p){$('nav').innerHTML='';$('main').innerHTML=`<h1>Set up your business</h1><div class="card"><p class="k">No business is linked to this account yet. Create one to start your 30-day free trial.</p><div class="row"><label>Business name<input id="nb"></label><label>Your name<input id="no"></label><button class="gold" onclick="createBiz()">Create business</button></div></div>`;return}
  const {error}=await sb.rpc('register_business',{p_name:p.biz,p_owner:p.name});if(error)return toast(error.message);
  localStorage.removeItem('pending');return boot()}
 B=m[0].business;ROLE=m[0].role;document.documentElement.dataset.grad=B.settings.grad||'gold';$('lg').textContent='● '+B.name;
 const {data:s}=await sb.from('subscriptions').select('*').eq('business_id',B.id).single();
 const live=s&&!s.suspended&&(new Date(s.trial_ends)>new Date()||(s.paid_until&&new Date(s.paid_until)>new Date()));
 if(!live){$('nav').innerHTML='';$('main').innerHTML=`<h1>Your free trial has ended</h1><div class="card"><p>Monthly UGX 35,000 · Annual UGX 360,000. Quote business code <b>${U(B.code)}</b> to Katic Media to activate.</p></div>`;return}
 $('nav').innerHTML=TABS.map(([k,l])=>`<a data-k="${k}">${l}</a>`).join('');
 $('nav').onclick=e=>{if(e.target.dataset.k)go(e.target.dataset.k)};go(tab)}
$('out').onclick=async()=>{await sb.auth.signOut();location.href='index.html'};
window.go=async k=>{tab=k;[...$('nav').children].forEach(a=>a.classList.toggle('on',a.dataset.k==k));$('main').innerHTML=await V[k]()};

const V={};
V.products=async()=>{const {data}=await sb.from('products').select('*,stock_levels(section,qty)').order('name');P=data||[];
 const q=(p,s)=>p.stock_levels.find(x=>x.section==s)?.qty??0,t=p=>p.stock_levels.reduce((a,x)=>a+Number(x.qty),0);
 return`<h1>Products</h1><div class="card">${tbl(['Product','Unit',...SEC.map(s=>'#'+s),'#Total','#Wholesale','#Retail'],P.map(p=>`<tr><td>${U(p.name)}${p.reorder_level>0&&t(p)<=p.reorder_level?' <span class="k" style="color:#d70015">low stock</span>':''}</td><td>${p.unit}</td>${[0,1,2].map(s=>`<td class="n">${q(p,s)}</td>`).join('')}<td class="n"><b>${t(p)}</b></td><td class="n">${M(p.price)}</td><td class="n">${M(p.retail_price)}</td></tr>`))}</div>
 <div class="card"><h2>New product</h2><div class="row"><label style="flex:2">Name<input id="pn"></label><label>Unit<select id="pu"><option>carton</option><option>litre</option></select></label><label>Cost<input id="pc" type="number"></label><label>Wholesale<input id="pw" type="number"></label><label>Retail (per piece / litre)<input id="pr" type="number"></label><label>Pieces per carton<input id="pk" type="number" value="1"></label><label>Reorder level<input id="pm" type="number"></label></div>
 <div class="row">${SEC.map((s,i)=>`<label>Opening stock, ${s}<input id="s${i}" type="number" value="0"></label>`).join('')}<button class="gold" onclick="addProduct()">Add product</button></div></div>`};
window.addProduct=async()=>{if(!v('pn').trim())return toast('Enter a name');
 const {data,error}=await sb.from('products').insert({business_id:B.id,name:v('pn').trim(),unit:v('pu'),cost:num('pc'),price:num('pw'),retail_price:num('pr')||num('pw'),pack:num('pk')||1,reorder_level:num('pm')}).select().single();
 if(error)return toast(error.message);
 await sb.from('stock_levels').insert([0,1,2].map(s=>({business_id:B.id,product_id:data.id,section:s,qty:num('s'+s)})));go('products')};

V.customers=async()=>{const {data}=await sb.from('customers').select('*').order('name');C=data||[];
 return`<h1>Customers</h1><div class="card"><div class="row"><label>Name<input id="cn"></label><label>Phone<input id="cp"></label><button class="gold" onclick="addCust()">Add</button></div>
 ${tbl(['Customer','Phone','#Owes','Receive payment'],C.map(c=>`<tr><td>${U(c.name)}</td><td>${U(c.phone||'')}</td><td class="n">${M(c.balance)}</td><td><input id="cy_${c.id}" type="number" placeholder="Amount" style="width:110px"> <button onclick="pay('${c.id}')" style="padding:5px 12px">Record</button></td></tr>`))}</div>`};
window.addCust=async()=>{if(!v('cn').trim())return toast('Enter a name');const {error}=await sb.from('customers').insert({business_id:B.id,name:v('cn').trim(),phone:v('cp')});if(error)return toast(error.message);go('customers')};
window.pay=async id=>{const a=num('cy_'+id);if(a<=0)return toast('Enter an amount');const {error}=await sb.rpc('record_payment',{p_business:B.id,p_customer:id,p_amount:a});if(error)return toast(error.message);go('customers')};

V.sales=async()=>{const [a,b]=await Promise.all([sb.from('products').select('*,stock_levels(section,qty)').order('name'),sb.from('customers').select('id,name').order('name')]);P=a.data||[];C=b.data||[];
 const t=cart.reduce((x,l)=>x+l.q*l.pr,0);
 return`<h1>Sales</h1><div class="card"><div class="row"><label>Customer<select id="sc"><option value="">Walk-in (cash)</option>${opts(C,c=>c.name)}</select></label><label>Sale type<select id="sk"><option value="wholesale">Wholesale</option><option value="retail">Retail (pieces / litres)</option></select></label><label>Take stock from<select id="ss">${secOpts()}</select></label></div>
 <div class="row"><label style="flex:2">Product<select id="sp">${opts(P,p=>`${p.name} (${p.unit})`)}</select></label><label>Qty<input id="sq" type="number" value="1"></label><label>Price (blank = list)<input id="spr" type="number"></label><button class="gold" onclick="addLine()">Add</button></div></div>
 <div class="card"><h2>Cart</h2>${tbl(['Product','#Qty','#Price','#Total',''],cart.map((l,i)=>`<tr><td>${U(l.name)}</td><td class="n">${l.q}</td><td class="n">${M(l.pr)}</td><td class="n">${M(l.q*l.pr)}</td><td><button onclick="cart.splice(${i},1);go('sales')" style="padding:5px 12px">Remove</button></td></tr>`))}
 <div class="row" style="margin-top:14px"><div style="flex:1"><div class="k">Total</div><h2 style="margin:0">${M(t)}</h2></div><label>Amount paid (blank = paid in full)<input id="sd" type="number"></label><button class="gold" onclick="sell()">Complete sale</button></div></div>`};
window.cart=cart;
window.addLine=()=>{const p=P.find(x=>x.id==v('sp')),q=num('sq');if(!p||q<=0)return toast('Pick a product and quantity');
 const r=v('sk')=='retail';cart.push({id:p.id,name:p.name,q,pr:num('spr')||(r?p.retail_price||p.price:p.price)});go('sales')};
window.sell=async()=>{if(!cart.length)return toast('Cart is empty');const t=cart.reduce((x,l)=>x+l.q*l.pr,0);
 const {error}=await sb.rpc('complete_sale',{p_business:B.id,p_customer:v('sc')||null,p_kind:v('sk'),p_section:+v('ss'),p_paid:v('sd')===''?t:num('sd'),p_items:cart.map(l=>({product_id:l.id,qty:l.q,price:l.pr}))});
 if(error)return toast(error.message);cart.length=0;toast('Sale recorded');go('sales')};
window.createBiz=async()=>{const b=$('nb').value.trim(),o=$('no').value.trim();if(!b||!o)return toast('Enter both names');const {error}=await sb.rpc('register_business',{p_name:b,p_owner:o});if(error)return toast(error.message);boot()};
boot();
