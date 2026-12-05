import { sb } from './supabase.js';
const $=i=>document.getElementById(i),v=i=>$(i).value,num=i=>parseFloat(v(i))||0;
const U=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const SEC=['Section A','Section B','Section C'],TABS=[['overview','Overview'],['sales','Sales'],['salespeople','Salespeople'],['customers','Customers'],['products','Products'],['money','Money']];
let B,ROLE,tab='overview',cart=[],P=[],C=[];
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
const today=()=>new Date().toISOString().slice(0,10),sum=(a,f)=>a.reduce((n,x)=>n+Number(f(x)||0),0);
let R='';window._loads=[];
const gridS='display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px;margin-bottom:18px';
const stat=(k,val,c)=>`<div class="card" style="margin:0"><div class="k">${k}</div><h2 style="margin:2px 0 0;${c?'color:'+c:''}">${val}</h2></div>`;

V.overview=async()=>{
 const q=t=>sb.from(t).select('*'),d=r=>r.data||[];
 const [s,st,cp,ex,sp,sup,cu,sf,pr]=await Promise.all([q('sales'),q('settlements'),q('customer_payments'),q('expenses'),q('salary_payments'),q('supplier_payments'),q('customers'),q('staff'),sb.from('products').select('*,stock_levels(qty)')]);
 const td=today(),mo=td.slice(0,7),dy=x=>String(x.created_at).slice(0,10);
 const sales=f=>sum(d(s).filter(x=>f(dy(x))),x=>x.total)+sum(d(st).filter(x=>f(dy(x))),x=>x.sold_value);
 const cash=sum(d(s),x=>x.paid)+sum(d(st),x=>x.cash)+sum(d(cp),x=>x.amount)-sum(d(ex),x=>x.amount)-sum(d(sp),x=>x.amount)-sum(d(sup),x=>x.amount);
 const tot=p=>sum(p.stock_levels,x=>x.qty),low=d(pr).filter(p=>p.reorder_level>0&&tot(p)<=p.reorder_level);
 const days=[...Array(7)].map((_,i)=>{const t=new Date(Date.now()-(6-i)*864e5).toISOString().slice(0,10);return[t.slice(5),sales(x=>x==t)]}),mx=Math.max(1,...days.map(x=>x[1]));
 const by=d(sf).map(p=>[p.name,sum(d(st).filter(x=>x.staff_id==p.id),x=>x.sold_value)]).filter(x=>x[1]>0),bm=Math.max(1,...by.map(x=>x[1]));
 return`<h1>Overview</h1><div style="${gridS}">${stat('Sales today',M(sales(x=>x==td)))}${stat('Sales this month',M(sales(x=>x.startsWith(mo))))}${stat('Cash position',M(cash))}${stat('Owed by customers',M(sum(d(cu),x=>x.balance)))}${stat('Salesperson shortages',M(sum(d(sf),x=>x.shortage)),sum(d(sf),x=>x.shortage)>0?'#d70015':'')}${stat('Stock value (cost)',M(sum(d(pr),p=>tot(p)*p.cost)))}${stat('Expenses this month',M(sum(d(ex).filter(x=>dy(x).startsWith(mo)),x=>x.amount)+sum(d(sp).filter(x=>dy(x).startsWith(mo)),x=>x.amount)))}</div>
 <div style="${gridS.replace('200px','300px')}"><div class="card" style="margin:0"><h2>Last 7 days</h2><div style="display:flex;align-items:flex-end;gap:10px;height:120px">${days.map(([l,x])=>`<div style="flex:1;text-align:center;font-size:11px;color:var(--mu);display:flex;flex-direction:column;justify-content:flex-end;height:100%"><i style="display:block;background:var(--grad);border-radius:6px 6px 0 0;margin-bottom:4px;height:${Math.max(2,x/mx*90)}px"></i>${l}</div>`).join('')}</div></div>
 <div class="card" style="margin:0"><h2>Sales by salesperson</h2>${by.length?by.map(([n,x])=>`<div style="display:flex;align-items:center;gap:10px;margin:7px 0;font-size:13px"><span style="width:90px;color:var(--mu)">${U(n)}</span><i style="display:block;height:10px;border-radius:5px;background:var(--grad);width:${x/bm*55}%"></i><span>${M(x)}</span></div>`).join(''):'<p class="k">Appears after the first evening balance.</p>'}</div></div>
 ${low.length?`<div class="card" style="margin-top:18px"><h2>Low stock</h2>${tbl(['Product','#In stock','#Reorder level'],low.map(p=>`<tr><td>${U(p.name)}</td><td class="n" style="color:#d70015">${tot(p)} ${p.unit}</td><td class="n">${p.reorder_level}</td></tr>`))}</div>`:''}`};

V.salespeople=async()=>{
 const [a,b,c]=await Promise.all([sb.from('staff').select('*').eq('role','Salesperson').order('name'),sb.from('rep_loads').select('staff_id,qty,product:products(id,name,price,unit)'),sb.from('products').select('id,name,unit').order('name')]);
 const reps=a.data||[],loads=b.data||[],prods=c.data||[];if(!reps.find(x=>x.id==R))R=reps[0]?.id||'';
 window._loads=loads.filter(l=>l.staff_id==R);const out=id=>sum(loads.filter(l=>l.staff_id==id),l=>l.qty);
 const sel=(id)=>reps.map(x=>`<option value="${x.id}" ${x.id==id?'selected':''}>${U(x.name)}</option>`).join('');
 return`<h1>Salespeople</h1>${reps.length?'':'<div class="card"><p>Add your salespeople under <b>Money → Staff</b> (role: Salesperson), then come back.</p></div>'}
 <div style="${gridS}">${reps.map(x=>stat(U(x.name),M(x.shortage),x.shortage>0?'#d70015':'').replace('</h2>',`</h2><div class="k">carried shortage · ${out(x.id)} units out</div>`)).join('')}</div>
 <div class="card"><h2>Dispatch or refill</h2><div class="row"><label>Salesperson<select id="dr">${sel(R)}</select></label><label>Product<select id="dp">${opts(prods,p=>`${p.name} (${p.unit})`)}</select></label><label>From<select id="ds">${secOpts()}</select></label><label>Qty<input id="dq" type="number" min="0"></label><label>Type<select id="dt"><option value="dispatch">Dispatch</option><option value="refill">Refill</option></select></label><button class="gold" onclick="dispatch()">Load</button></div></div>
 <div class="card"><h2>Evening balance</h2><div class="row"><label>Salesperson<select onchange="setRep(this.value)">${sel(R)}</select></label><label>Returned stock goes to<select id="rs">${secOpts()}</select></label></div>
 ${window._loads.length?tbl(['Product','#With rep','#Price','#Returned'],window._loads.map(l=>`<tr><td>${U(l.product.name)}</td><td class="n">${l.qty}</td><td class="n">${M(l.product.price)}</td><td class="n"><input id="rt_${l.product.id}" type="number" min="0" value="0" style="width:90px" oninput="calc()"></td></tr>`)):'<p class="k">No stock out with this salesperson.</p>'}
 <div class="row" style="margin-top:14px"><label>Cash handed in<input id="cash" type="number" oninput="calc()"></label><div style="flex:2" id="bal" class="k">Enter returns and cash.</div><button class="gold" onclick="settle()">Close balance</button></div></div>`};
window.setRep=id=>{R=id;go('salespeople')};
window.dispatch=async()=>{const q=num('dq');if(!v('dr')||!v('dp')||q<=0)return toast('Fill all fields');const {error}=await sb.rpc('dispatch_to_rep',{p_business:B.id,p_staff:v('dr'),p_product:v('dp'),p_section:+v('ds'),p_qty:q,p_kind:v('dt')});if(error)return toast(error.message);R=v('dr');toast('Stock loaded');go('salespeople')};
window.calc=()=>{let val=0;window._loads.forEach(l=>{val+=(l.qty-Math.min(l.qty,num('rt_'+l.product.id)))*l.product.price});const sh=val-num('cash');$('bal').innerHTML=`Sold value <b>${M(val)}</b> · `+(sh>0?`Shortage <b style="color:#d70015">${M(sh)}</b>`:sh<0?`Over by <b style="color:#1f8a43">${M(-sh)}</b> (reduces carried shortage)`:'Balanced')};
window.settle=async()=>{if(!window._loads.length)return toast('Nothing to balance');const ret=window._loads.map(l=>({product_id:l.product.id,qty:Math.min(l.qty,num('rt_'+l.product.id))}));
 const {error}=await sb.rpc('settle_rep',{p_business:B.id,p_staff:R,p_returns:ret,p_section:+v('rs'),p_cash:num('cash')});if(error)return toast(error.message);toast('Balance closed');go('salespeople')};

V.money=async()=>{
 const [s,e,p]=await Promise.all([sb.from('staff').select('*').order('name'),sb.from('expenses').select('*').order('created_at',{ascending:false}).limit(15),sb.from('salary_payments').select('*,staff(name)').order('created_at',{ascending:false}).limit(10)]);
 const staff=s.data||[],dd=x=>String(x.created_at).slice(0,10);
 return`<h1>Money</h1><div class="card"><h2>Record expense</h2><div class="row"><label>Category<select id="ec">${['Fuel','Transport','Rent','Utilities','Meals','Repairs','Other'].map(x=>`<option>${x}</option>`).join('')}</select></label><label>Amount<input id="ea" type="number"></label><label style="flex:2">Note<input id="en"></label><button class="gold" onclick="addExpense()">Save</button></div>
 ${tbl(['Date','Category','Note','#Amount'],(e.data||[]).map(x=>`<tr><td>${dd(x)}</td><td>${U(x.category)}</td><td>${U(x.note||'')}</td><td class="n">${M(x.amount)}</td></tr>`))}</div>
 <div class="card"><h2>Staff and salaries</h2>${tbl(['Name','Role','#Salary','#Carried shortage','Pay'],staff.map(x=>`<tr><td>${U(x.name)}</td><td>${x.role}</td><td class="n">${M(x.salary)}</td><td class="n" style="${x.shortage>0?'color:#d70015':''}">${M(x.shortage)}</td><td><input id="sd_${x.id}" type="number" placeholder="Deduct shortage" style="width:130px"> <button onclick="paySalary('${x.id}')" style="padding:5px 12px">Pay</button></td></tr>`))}
 <h2 style="margin-top:22px">Add staff</h2><div class="row"><label>Name<input id="sn"></label><label>Role<select id="sr"><option>Salesperson</option><option>Staff</option></select></label><label>Monthly salary<input id="ss" type="number"></label><button class="gold" onclick="addStaff()">Add</button></div></div>
 <div class="card"><h2>Salary history</h2>${tbl(['Date','Name','#Paid','#Shortage deducted'],(p.data||[]).map(x=>`<tr><td>${dd(x)}</td><td>${U(x.staff?.name||'')}</td><td class="n">${M(x.amount)}</td><td class="n">${M(x.shortage_deducted)}</td></tr>`))}</div>`};
window.addExpense=async()=>{const a=num('ea');if(a<=0)return toast('Enter an amount');const {error}=await sb.from('expenses').insert({business_id:B.id,category:v('ec'),amount:a,note:v('en')});if(error)return toast(error.message);toast('Expense saved');go('money')};
window.addStaff=async()=>{if(!v('sn').trim())return toast('Enter a name');const {error}=await sb.from('staff').insert({business_id:B.id,name:v('sn').trim(),role:v('sr'),salary:num('ss')});if(error)return toast(error.message);go('money')};
window.paySalary=async id=>{const {error}=await sb.rpc('pay_salary',{p_business:B.id,p_staff:id,p_deduct:num('sd_'+id)});if(error)return toast(error.message);toast('Salary paid');go('money')};

window.createBiz=async()=>{const b=$('nb').value.trim(),o=$('no').value.trim();if(!b||!o)return toast('Enter both names');const {error}=await sb.rpc('register_business',{p_name:b,p_owner:o});if(error)return toast(error.message);boot()};
boot();
