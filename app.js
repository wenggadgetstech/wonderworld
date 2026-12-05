import { sb } from './supabase.js';
const $=i=>document.getElementById(i),v=i=>$(i).value,num=i=>parseFloat(v(i))||0;
const U=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const SEC=['Section A','Section B','Section C'],TABS=[['overview','Overview'],['sales','Sales'],['salespeople','Salespeople'],['customers','Customers'],['products','Products'],['finance','Finance'],['reports','Reports'],['settings','Settings']];
let B,ROLE,tab='overview',cart=[],P=[],C=[];
const M=n=>(B.settings.currency||'UGX')+' '+Math.round(n).toLocaleString();
const toast=t=>{$('toast').textContent=t;$('toast').style.display='block';setTimeout(()=>$('toast').style.display='none',3500)};
const opts=(a,f)=>a.map(x=>`<option value="${x.id}">${U(f(x))}</option>`).join('');
const secOpts=()=>SEC.map((s,i)=>`<option value="${i}">${s}</option>`).join('');
const tbl=(h,r)=>r.length?`<div class="wrap"><table><tr>${h.map(x=>`<th class="${x[0]=='#'?'n':''}">${x.replace('#','')}</th>`).join('')}</tr>${r.join('')}</table></div>`:'<p class="k">Nothing here yet.</p>';

async function boot(){
 const {data:{session}}=await sb.auth.getSession();if(!session)return location.href='index.html';window._me=session.user.id;
 let {data:m}=await sb.from('members').select('role,name,business:businesses(*)').limit(1);
 if(!m||!m.length){const {data:adm}=await sb.rpc('is_admin');if(adm===true)return location.href='admin.html';const p=JSON.parse(localStorage.getItem('pending')||'null');
  if(!p){$('nav').innerHTML='';$('main').innerHTML=`<h1>Set up your business</h1><div class="card"><p class="k">No business is linked to this account yet. Create one to start your 30-day free trial. Staff: ask your owner to add your email under Settings, then reload this page.</p><div class="row"><label>Business name<input id="nb"></label><label>Your name<input id="no"></label><button class="gold" onclick="createBiz()">Create business</button></div></div>`;return}
  const {error}=await sb.rpc('register_business',{p_name:p.biz,p_owner:p.name});if(error)return toast(error.message);
  localStorage.removeItem('pending');return boot()}
 B=m[0].business;ROLE=m[0].role;document.documentElement.dataset.grad=B.settings.grad||'gold';$('lg').textContent='● '+B.name;
 const {data:s}=await sb.from('subscriptions').select('*').eq('business_id',B.id).single();
 const live=s&&!s.suspended&&(new Date(s.trial_ends)>new Date()||(s.paid_until&&new Date(s.paid_until)>new Date()));
 if(!live){$('nav').innerHTML='';$('main').innerHTML=`<h1>Your free trial has ended</h1><div class="card"><p>Monthly UGX 35,000 · Annual UGX 360,000. Quote business code <b>${U(B.code)}</b> to Katic Media to activate.</p></div>`;return}
 $('nav').innerHTML=TABS.filter(([k])=>allowed(k)).map(([k,l])=>`<a data-k="${k}">${l}</a>`).join('');
 $('nav').onclick=e=>{if(e.target.dataset.k)go(e.target.dataset.k)};const al=TABS.filter(([k])=>allowed(k));go(al.some(t=>t[0]==tab)?tab:al[0][0])}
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

const dsp=d=>String(d).slice(0,10);
const head=(t,no,d)=>`<div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap"><div><div style="font-size:26px;font-weight:700;color:var(--g2)">${U(B.name)}</div><div style="color:#6e6e73;font-size:13px">${U((B.profile||{}).addr||'')}<br>${U((B.profile||{}).phone||'')}</div></div><div style="text-align:right"><div style="font-size:24px;font-weight:700">${t}</div>${no}<br>${d}</div></div><hr style="border:0;border-top:2px solid var(--g2);margin:16px 0">`;
window.paper=h=>{$('doc').innerHTML=`<div class="paper">${h}<div class="noprint row" style="margin-top:24px"><button class="gold" onclick="window.print()">Print / Save PDF</button><button onclick="document.getElementById('doc').style.display='none'">Close</button></div></div>`;$('doc').style.display='block'};
window.showDoc=async(type,id)=>{const Q=type=='Q',[r,i]=await Promise.all([sb.from(Q?'quotations':'sales').select('*,customer:customers(name)').eq('id',id).single(),sb.from(Q?'quotation_items':'sale_items').select('qty,price,product:products(name,unit)').eq(Q?'quotation_id':'sale_id',id)]);
 const x=r.data,items=i.data||[],rt=x.kind=='retail';
 paper(head(Q?'QUOTATION':'INVOICE',x.quote_no||x.invoice_no,dsp(x.created_at))+`<p><b>Customer:</b> ${U(x.customer?.name||'Walk-in')}</p>`+tbl(['Item','Unit','#Qty','#Price','#Amount'],items.map(l=>`<tr><td>${U(l.product.name)}</td><td>${rt&&l.product.unit=='carton'?'piece':l.product.unit}</td><td class="n">${l.qty}</td><td class="n">${M(l.price)}</td><td class="n">${M(l.qty*l.price)}</td></tr>`))+`<p style="text-align:right;font-size:18px"><b>Total ${M(x.total)}</b>${Q?`<br><span style="font-size:13px">Valid until ${dsp(x.valid_until)}</span>`:`<br>Paid ${M(x.paid)} \u00b7 Balance due ${M(x.total-x.paid)}`}</p>`)};
V.sales=async()=>{
 const [a,b,qs,iv]=await Promise.all([sb.from('products').select('id,name,unit,price,retail_price').order('name'),sb.from('customers').select('id,name').order('name'),
  sb.from('quotations').select('*,customer:customers(name)').order('created_at',{ascending:false}).limit(30),sb.from('sales').select('*,customer:customers(name)').order('created_at',{ascending:false}).limit(30)]);
 P=a.data||[];C=b.data||[];const t=cart.reduce((x,l)=>x+l.q*l.pr,0);
 return`<h1>Sales</h1><p class="k" style="margin-top:-10px">Quotations convert to invoices. For counter sales use the <a href="pos.html" style="color:var(--g2)">POS app</a>.</p>
 <div class="card"><h2>New quotation</h2><div class="row"><label>Customer<select id="qc"><option value="">Walk-in</option>${opts(C,c=>c.name)}</select></label><label>Type<select id="qk"><option value="wholesale">Wholesale</option><option value="retail">Retail (pieces / litres)</option></select></label><label>Valid for (days)<input id="qv" type="number" value="14"></label></div>
 <div class="row"><label style="flex:2">Product<select id="qp">${opts(P,p=>`${p.name} (${p.unit})`)}</select></label><label>Qty<input id="qq" type="number" value="1"></label><label>Price (blank = list)<input id="qpr" type="number"></label><button class="gold" onclick="addLine()">Add</button></div>
 ${tbl(['Product','#Qty','#Price','#Total',''],cart.map((l,i)=>`<tr><td>${U(l.name)}</td><td class="n">${l.q}</td><td class="n">${M(l.pr)}</td><td class="n">${M(l.q*l.pr)}</td><td><button onclick="delLine(${i})" style="padding:5px 12px">Remove</button></td></tr>`))}
 <div class="row" style="margin-top:14px"><div style="flex:1"><div class="k">Total</div><h2 style="margin:0">${M(t)}</h2></div><button class="gold" onclick="saveQuote()">Save quotation</button></div></div>
 <div class="card"><h2>Quotations</h2>${tbl(['No.','Date','Customer','Type','#Total','Status',''],(qs.data||[]).map(x=>`<tr><td>${x.quote_no}</td><td>${dsp(x.created_at)}</td><td>${U(x.customer?.name||'Walk-in')}</td><td>${x.kind}</td><td class="n">${M(x.total)}</td><td>${x.status}</td><td style="white-space:nowrap"><button onclick="showDoc('Q','${x.id}')" style="padding:5px 12px">Print</button>${x.status=='Open'?` <select id="cs_${x.id}" style="width:105px">${secOpts()}</select> <input id="cp_${x.id}" type="number" placeholder="Paid (blank = full)" style="width:130px"> <button class="gold" onclick="convertQuote('${x.id}')" style="padding:5px 12px">Make invoice</button> <button onclick="cancelQuote('${x.id}')" style="padding:5px 12px">Cancel</button>`:''}</td></tr>`))}</div>
 <div class="card"><h2>Invoices</h2>${tbl(['No.','Date','Customer','#Total','#Paid','#Balance',''],(iv.data||[]).map(x=>`<tr><td>${x.invoice_no}</td><td>${dsp(x.created_at)}</td><td>${U(x.customer?.name||'Walk-in')}</td><td class="n">${M(x.total)}</td><td class="n">${M(x.paid)}</td><td class="n">${M(x.total-x.paid)}</td><td><button onclick="showDoc('I','${x.id}')" style="padding:5px 12px">Print</button></td></tr>`))}</div>`};
window.addLine=()=>{const p=P.find(x=>x.id==v('qp')),q=num('qq');if(!p||q<=0)return toast('Pick a product and quantity');cart.push({id:p.id,name:p.name,q,pr:num('qpr')||(v('qk')=='retail'?p.retail_price||p.price:p.price)});go('sales')};
window.delLine=i=>{cart.splice(i,1);go('sales')};
window.saveQuote=async()=>{if(!cart.length)return toast('Add at least one line');const {error}=await sb.rpc('create_quotation',{p_business:B.id,p_customer:v('qc')||null,p_kind:v('qk'),p_valid_days:parseInt(v('qv'))||14,p_items:cart.map(l=>({product_id:l.id,qty:l.q,price:l.pr}))});if(error)return toast(error.message);cart.length=0;toast('Quotation saved');go('sales')};
window.convertQuote=async id=>{const p=$('cp_'+id).value;const {error}=await sb.rpc('convert_quote',{p_business:B.id,p_quote:id,p_section:+v('cs_'+id),p_paid:p===''?null:parseFloat(p)});if(error)return toast(error.message);toast('Invoice created');go('sales')};
window.cancelQuote=async id=>{const {error}=await sb.from('quotations').update({status:'Cancelled'}).eq('id',id);if(error)return toast(error.message);go('sales')};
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
 return`<h1>Salespeople</h1>${reps.length?'':'<div class="card"><p>Add your salespeople under <b>Finance → Staff</b> (role: Salesperson), then come back.</p></div>'}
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

V.finance=async()=>{
 const [s,e,p]=await Promise.all([sb.from('staff').select('*').order('name'),sb.from('expenses').select('*').order('created_at',{ascending:false}).limit(15),sb.from('salary_payments').select('*,staff(name)').order('created_at',{ascending:false}).limit(10)]);
 const staff=s.data||[],dd=x=>String(x.created_at).slice(0,10);
 return`<h1>Finance</h1><div class="card"><h2>Record expense</h2><div class="row"><label>Category<select id="ec">${['Fuel','Transport','Rent','Utilities','Meals','Repairs','Other'].map(x=>`<option>${x}</option>`).join('')}</select></label><label>Amount<input id="ea" type="number"></label><label style="flex:2">Note<input id="en"></label><button class="gold" onclick="addExpense()">Save</button></div>
 ${tbl(['Date','Category','Note','#Amount'],(e.data||[]).map(x=>`<tr><td>${dd(x)}</td><td>${U(x.category)}</td><td>${U(x.note||'')}</td><td class="n">${M(x.amount)}</td></tr>`))}</div>
 <div class="card"><h2>Staff and salaries</h2>${tbl(['Name','Role','#Salary','#Carried shortage','Pay'],staff.map(x=>`<tr><td>${U(x.name)}</td><td>${x.role}</td><td class="n">${M(x.salary)}</td><td class="n" style="${x.shortage>0?'color:#d70015':''}">${M(x.shortage)}</td><td><input id="sd_${x.id}" type="number" placeholder="Deduct shortage" style="width:130px"> <button onclick="paySalary('${x.id}')" style="padding:5px 12px">Pay</button></td></tr>`))}
 <h2 style="margin-top:22px">Add staff</h2><div class="row"><label>Name<input id="sn"></label><label>Role<select id="sr"><option>Salesperson</option><option>Staff</option></select></label><label>Monthly salary<input id="ss" type="number"></label><button class="gold" onclick="addStaff()">Add</button></div></div>
 <div class="card"><h2>Salary history</h2>${tbl(['Date','Name','#Paid','#Shortage deducted'],(p.data||[]).map(x=>`<tr><td>${dd(x)}</td><td>${U(x.staff?.name||'')}</td><td class="n">${M(x.amount)}</td><td class="n">${M(x.shortage_deducted)}</td></tr>`))}</div>`};
window.addExpense=async()=>{const a=num('ea');if(a<=0)return toast('Enter an amount');const {error}=await sb.from('expenses').insert({business_id:B.id,category:v('ec'),amount:a,note:v('en')});if(error)return toast(error.message);toast('Expense saved');go('finance')};
window.addStaff=async()=>{if(!v('sn').trim())return toast('Enter a name');const {error}=await sb.from('staff').insert({business_id:B.id,name:v('sn').trim(),role:v('sr'),salary:num('ss')});if(error)return toast(error.message);go('finance')};
window.paySalary=async id=>{const {error}=await sb.rpc('pay_salary',{p_business:B.id,p_staff:id,p_deduct:num('sd_'+id)});if(error)return toast(error.message);toast('Salary paid');go('finance')};

const GR={gold:['#e0b84a','#a8741f','Gold'],ocean:['#2fa8e0','#0a4fc4','Ocean'],emerald:['#3fcf8e','#0e7a4f','Emerald']};
const ACCESS={Manager:['overview','sales','salespeople','customers','products','finance','reports'],Accountant:['overview','customers','finance','reports'],Cashier:['sales','customers'],Storekeeper:['products','salespeople']};
const allowed=k=>k=='settings'?ROLE=='Owner':!ACCESS[ROLE]||ACCESS[ROLE].includes(k);
let RF=new Date(Date.now()-29*864e5).toISOString().slice(0,10),RT=today();

V.reports=async()=>{
 const r=t=>sb.from(t).select('*').gte('created_at',RF).lte('created_at',RT+'T23:59:59'),d=x=>x.data||[];
 const [s,st,ex,sp,it,sf]=await Promise.all([r('sales'),r('settlements'),r('expenses'),r('salary_payments'),
  sb.from('sale_items').select('qty,price,sales!inner(created_at,kind),product:products(name,cost,pack)').gte('sales.created_at',RF).lte('sales.created_at',RT+'T23:59:59'),sb.from('staff').select('id,name')]);
 const revS=sum(d(s),x=>x.total),revR=sum(d(st),x=>x.sold_value),exp=sum(d(ex),x=>x.amount),sal=sum(d(sp),x=>x.amount);
 const cogs=sum(d(it),l=>l.qty*(l.product?.cost||0)/(l.sales.kind=='retail'?(l.product?.pack||1):1)),gp=revS-cogs;
 const dd=x=>String(x.created_at).slice(0,10),days={};
 d(s).forEach(x=>{(days[dd(x)]=days[dd(x)]||[0,0])[0]+=Number(x.total)});d(st).forEach(x=>{(days[dd(x)]=days[dd(x)]||[0,0])[1]+=Number(x.sold_value)});
 const prod={};d(it).forEach(l=>{const n=l.product?.name||'?',o=prod[n]=prod[n]||[0,0];o[0]+=Number(l.qty);o[1]+=l.qty*l.price});
 const cat={};d(ex).forEach(x=>cat[x.category||'Other']=(cat[x.category||'Other']||0)+Number(x.amount));
 const row=(a,b,bold)=>`<tr><td>${bold?'<b>'+a+'</b>':a}</td><td class="n">${bold?'<b>'+b+'</b>':b}</td></tr>`;
 return`<h1>Reports</h1><div class="card"><div class="row"><label>From<input id="rf" type="date" value="${RF}"></label><label>To<input id="rt" type="date" value="${RT}"></label><button class="gold" onclick="setRange(document.getElementById('rf').value,document.getElementById('rt').value)">Run</button><button onclick="printReport()">Print</button></div>
 <div class="row"><button onclick="setRange(today(),today())" style="padding:5px 12px">Today</button><button onclick="setRange(ago(6),today())" style="padding:5px 12px">7 days</button><button onclick="setRange(ago(29),today())" style="padding:5px 12px">30 days</button><button onclick="setRange(today().slice(0,8)+'01',today())" style="padding:5px 12px">This month</button></div></div>
 <div class="card" id="rep"><h2>Summary, ${RF} to ${RT}</h2>${tbl(['Item','#Amount'],[row('Counter and invoice sales',M(revS)),row('Cost of those goods (current product cost)','−'+M(cogs)),row('Gross profit on those sales',M(gp),1),row('Expenses','−'+M(exp)),row('Salaries paid','−'+M(sal)),row('Result before salesperson sales',M(gp-exp-sal),1),row('Salesperson sales (sold value)',M(revR)),row('Salesperson shortages',M(sum(d(st),x=>x.shortage)))])}
 <p class="k">Salesperson sales are shown separately because their cost of goods is not tracked yet, so the result line excludes them.</p>
 <h2 style="margin-top:22px">Sales by day</h2>${tbl(['Date','#Counter and invoices','#Salespeople','#Total'],Object.keys(days).sort().map(k=>`<tr><td>${k}</td><td class="n">${M(days[k][0])}</td><td class="n">${M(days[k][1])}</td><td class="n">${M(days[k][0]+days[k][1])}</td></tr>`))}
 <h2 style="margin-top:22px">Top products</h2>${tbl(['Product','#Quantity','#Revenue'],Object.entries(prod).sort((a,b)=>b[1][1]-a[1][1]).slice(0,10).map(([n,o])=>`<tr><td>${U(n)}</td><td class="n">${o[0]}</td><td class="n">${M(o[1])}</td></tr>`))}
 <h2 style="margin-top:22px">Salespeople</h2>${tbl(['Name','#Sold value','#Cash handed in','#Shortage'],d(sf).map(p=>{const z=d(st).filter(x=>x.staff_id==p.id);return[p.name,sum(z,x=>x.sold_value),sum(z,x=>x.cash),sum(z,x=>x.shortage)]}).filter(x=>x[1]||x[2]).map(x=>`<tr><td>${U(x[0])}</td><td class="n">${M(x[1])}</td><td class="n">${M(x[2])}</td><td class="n">${M(x[3])}</td></tr>`))}
 <h2 style="margin-top:22px">Expenses by category</h2>${tbl(['Category','#Amount'],Object.entries(cat).sort((a,b)=>b[1]-a[1]).map(([k,x])=>`<tr><td>${U(k)}</td><td class="n">${M(x)}</td></tr>`))}</div>`};
window.today=today;window.ago=n=>new Date(Date.now()-n*864e5).toISOString().slice(0,10);
window.setRange=(a,b)=>{if(a&&b){RF=a;RT=b}go('reports')};
window.printReport=()=>paper(head('REPORT','',RF+' to '+RT)+$('rep').innerHTML);

V.settings=async()=>{
 if(ROLE!='Owner')return'<h1>Settings</h1><p class="k">Only the business owner can change settings.</p>';
 const [m,s]=await Promise.all([sb.from('members').select('user_id,name,role').order('name'),sb.from('subscriptions').select('*').eq('business_id',B.id).single()]);
 const pf=B.profile||{},st=B.settings||{},sub=s.data||{},f=(id,l,x)=>`<label>${l}<input id="${id}" value="${U(x||'')}"></label>`,roles=['Owner',...Object.keys(ACCESS)];
 const live=sub.paid_until&&new Date(sub.paid_until)>new Date(),end=live?sub.paid_until:sub.trial_ends;
 return`<h1>Settings</h1><div class="card"><h2>Business profile</h2><p class="k">Printed on quotations, invoices and receipts.</p><div class="row">${f('st_n','Business name',B.name)}${f('st_a','Address',pf.addr)}${f('st_p','Phone',pf.phone)}${f('st_e','Email',pf.email)}</div>
 <div class="row">${f('st_t','Tax ID (TIN)',pf.tin)}${f('st_c','Currency code (e.g. UGX)',st.currency)}<label>Trade type<select id="st_mode">${[['both','Wholesale and retail'],['wholesale','Wholesale only'],['retail','Retail only']].map(([k,l])=>`<option value="${k}" ${(st.mode||'both')==k?'selected':''}>${l}</option>`).join('')}</select></label></div>
 <div class="row">${f('st_k','Bank / mobile money details',pf.bank)}${f('st_m','Terms printed on documents',pf.terms)}</div><button class="gold" onclick="saveProfile()">Save profile</button></div>
 <div class="card"><h2>Appearance</h2><div class="row">${Object.entries(GR).map(([k,g])=>`<div onclick="setGrad('${k}')" style="flex:1;min-width:140px;cursor:pointer;border-radius:16px;padding:46px 14px 12px;background:linear-gradient(135deg,${g[0]},${g[1]});color:#fff;font-weight:600;outline:${(st.grad||'gold')==k?'3px solid var(--tx)':'0'};outline-offset:2px">${g[2]}</div>`).join('')}</div></div>
 <div class="card"><h2>Team and access</h2>${tbl(['Name','Role',''],(m.data||[]).map(x=>`<tr><td>${U(x.name||'')}${x.user_id==window._me?' <span class="k">(you)</span>':''}</td><td><select onchange="setMemberRole('${x.user_id}',this.value)">${roles.map(r=>`<option ${r==x.role?'selected':''}>${r}</option>`).join('')}</select></td><td>${x.user_id==window._me?'':`<button onclick="delMember('${x.user_id}')" style="padding:5px 12px">Remove</button>`}</td></tr>`))}
 <h2 style="margin-top:22px">Add a team member</h2><p class="k">They must first choose <b>Staff member? Create your login</b> on the sign-in page. Then enter their email here.</p><div class="row">${f('me','Their email','')}${f('mn','Their name','')}<label>Role<select id="mr">${roles.slice(1).map(r=>`<option>${r}</option>`).join('')}</select></label><button class="gold" onclick="addMember()">Add</button></div>
 <p class="k">Owner: everything. ${Object.entries(ACCESS).map(([r,a])=>`${r}: ${a.join(', ')}`).join('. ')}.</p></div>
 <div class="card"><h2>Plan and billing</h2><p>${live?'Active on the '+sub.plan+' plan until '+String(end).slice(0,10):sub.suspended?'Account suspended':'Free trial until '+String(end).slice(0,10)}</p><p class="k">Monthly UGX 35,000 · Annual UGX 360,000. To pay, quote your business code <b>${U(B.code)}</b> to Katic Media.</p></div>`};
window.saveProfile=async()=>{const g=i=>$(i).value.trim(),name=g('st_n')||B.name,profile={addr:g('st_a'),phone:g('st_p'),email:g('st_e'),tin:g('st_t'),bank:g('st_k'),terms:g('st_m')},settings={...B.settings,currency:(g('st_c')||'UGX').toUpperCase(),mode:v('st_mode')};
 const {error}=await sb.from('businesses').update({name,profile,settings}).eq('id',B.id);if(error)return toast(error.message);B={...B,name,profile,settings};$('lg').textContent='● '+name;toast('Saved');go('settings')};
window.setGrad=async k=>{const settings={...B.settings,grad:k},{error}=await sb.from('businesses').update({settings}).eq('id',B.id);if(error)return toast(error.message);B={...B,settings};document.documentElement.dataset.grad=k;go('settings')};
window.addMember=async()=>{if(!v('me').trim()||!v('mn').trim())return toast('Enter their email and name');const {error}=await sb.rpc('add_member',{p_business:B.id,p_email:v('me').trim(),p_name:v('mn').trim(),p_role:v('mr')});if(error)return toast(error.message);toast('Team member added');go('settings')};
window.setMemberRole=async(uid,role)=>{const {error}=await sb.from('members').update({role}).eq('business_id',B.id).eq('user_id',uid);if(error)toast(error.message);else toast('Role updated');go('settings')};
window.delMember=async uid=>{if(!confirm('Remove this person from the business?'))return;const {error}=await sb.from('members').delete().eq('business_id',B.id).eq('user_id',uid);if(error)return toast(error.message);go('settings')};

window.createBiz=async()=>{const b=$('nb').value.trim(),o=$('no').value.trim();if(!b||!o)return toast('Enter both names');const {error}=await sb.rpc('register_business',{p_name:b,p_owner:o});if(error)return toast(error.message);boot()};
boot();
