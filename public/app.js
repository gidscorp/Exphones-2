let CUR='$';const $=s=>document.querySelector(s),app=$('#app'),money=n=>CUR+Number(n).toLocaleString(undefined,{maximumFractionDigits:2});
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let P=[],ads=[],CFG={zones:[]},user=null,ct=localStorage.exp_ct||'',cart=JSON.parse(localStorage.getItem('exp_cart')||'{}'),F={q:'',cat:'',brand:'',min:'',max:'',disc:0,sort:'new'},adT,cdT;
const vid=localStorage.exp_v||(localStorage.exp_v=Math.random().toString(36).slice(2));
const save=()=>{localStorage.setItem('exp_cart',JSON.stringify(cart));const n=Object.values(cart).reduce((a,b)=>a+b,0);$('#cc').textContent=n||''};
const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove('on'),2000)};
const pic=(p,one)=>{const im=p.images&&p.images.length?p.images:(p.image?[p.image]:[]);if(!im.length)return p.category==='Phones'?'📱':p.category==='Accessories'?'🎧':'📦';
 if(one||im.length<2)return `<img src="${esc(im[0])}" alt="${esc(p.name)}" loading="lazy">`;
 return `<div class="ss">${im.map((u,i)=>`<img class="${i?'':'on'}" src="${esc(u)}" alt="${i?'':esc(p.name)}">`).join('')}</div>`};
setInterval(()=>document.querySelectorAll('.ss').forEach(s=>{const im=[...s.children];if(im.length<2)return;const i=im.findIndex(x=>x.classList.contains('on'));im[i].classList.remove('on');im[(i+1)%im.length].classList.add('on')}),2800);
function gallery(p){const im=p.images&&p.images.length?p.images:[];window.gs=i=>{$('#gm').innerHTML=`<img src="${esc(im[i])}" alt="${esc(p.name)}">`;document.querySelectorAll('.th button').forEach((b,j)=>b.classList.toggle('on',j==i))};
 return `<div class="gal"><div class="pic" id="gm">${im.length?`<img src="${esc(im[0])}" alt="${esc(p.name)}">`:pic(p)}</div>${im.length>1?`<div class="th">${im.map((u,i)=>`<button class="${i?'':'on'}" onclick="gs(${i})" aria-label="Show image ${i+1}"><img src="${esc(u)}" alt=""></button>`).join('')}</div>`:''}</div>`}
const off=p=>p.old_price>p.price?Math.round((1-p.price/p.old_price)*100):0;
const priceH=p=>`<div class="pr"><b>${money(p.price)}</b>${off(p)?`<s>${money(p.old_price)}</s><em>-${off(p)}%</em>`:''}</div>`;
async function api(u,o={}){const h={'Content-Type':'application/json'};if(ct)h['x-ctoken']=ct;const r=await fetch(u,{...o,headers:h,body:o.body?JSON.stringify(o.body):undefined}),d=await r.json().catch(()=>({error:'The server sent an unexpected response ('+r.status+'). Please try again.'}));if(!r.ok)throw Error(d.error||'Something went wrong');return d}
window.add=(id,n=1)=>{const p=P.find(x=>x.id==id);if(!p||p.stock<1)return;cart[id]=Math.min((cart[id]||0)+n,p.stock);save();toast(p.name+' added to cart')};
const add=window.add;
function mini(p,fl){return `<article class="pc"><a class="pi" href="#/product/${p.id}">${pic(p)}</a><button class="plus" aria-label="Add ${esc(p.name)} to cart" ${p.stock<1?'disabled':''} onclick="add(${p.id})">+</button>${fl?`<div class="st">${p.stock} item${p.stock==1?'':'s'} in stock</div>`:''}<a class="pn" href="#/product/${p.id}">${esc(p.name)}</a>${priceH(p)}</article>`}
function home(){
 const top=[...P].sort((a,b)=>b.sold-a.sold||b.id-a.id).slice(0,10),fl=P.filter(p=>p.flash&&p.stock>0);
 const cats=[...new Set(P.map(p=>p.category))],brands=[...new Set(P.map(p=>p.brand).filter(Boolean))];
 const tiles=cats.map(c=>({l:c,h:'#/catalog/cat/'+encodeURIComponent(c),p:P.find(x=>x.category===c&&x.image),e:c==='Phones'?'📱':'🎧'})).concat(brands.map(b=>({l:b,h:'#/catalog/brand/'+encodeURIComponent(b),p:P.find(x=>x.brand===b&&x.image),e:'📦'}))).slice(0,6);
 app.innerHTML=`${ads.length?`<div class="car" id="car">${ads.map(a=>`<a class="slide" href="${esc(a.link||'#/')}" aria-label="${esc(a.title)}">${a.image?`<img src="${esc(a.image)}" alt="${esc(a.title)}">`:`<div class="ph"><h2>${esc(a.title)}</h2><p>${esc(a.text)}</p><span>Shop now →</span></div>`}</a>`).join('')}</div><div class="dots" id="dots">${ads.map(()=>'<i></i>').join('')}</div>`:''}
 <section class="sec"><div class="sh"><h2>Find all your essentials in one place</h2></div><div class="tiles">${tiles.map(t=>`<a class="tile" href="${t.h}">${t.p?`<img src="${esc(t.p.image)}" alt="">`:`<span class="te">${t.e}</span>`}<b>${esc(t.l)}</b></a>`).join('')}</div></section>
 <section class="sec"><div class="sh"><h2>Top selling items</h2><a class="go" href="#/catalog" aria-label="See all products">→</a></div><div class="hs">${top.map(p=>mini(p)).join('')}</div></section>
 ${fl.length?`<section class="sec flash"><div class="sh"><h2>Flash Sales</h2><span class="cd" id="cd"></span><a class="go" href="#/catalog" aria-label="See all products">→</a></div><div class="hs">${fl.map(p=>mini(p,1)).join('')}</div></section>`:''}`;
 const car=$('#car');if(car){const d=[...document.querySelectorAll('#dots i')],set=()=>{const i=Math.round(car.scrollLeft/(car.firstElementChild.offsetWidth+12));d.forEach((x,j)=>x.classList.toggle('on',j===i));return i};set();car.onscroll=set;
  if(ads.length>1)adT=setInterval(()=>car.scrollTo({left:((set()+1)%ads.length)*(car.firstElementChild.offsetWidth+12),behavior:'smooth'}),5000)}
 if(fl.length){const tick=()=>{const e=$('#cd');if(!e)return;const n=new Date,end=new Date(n);end.setHours(24,0,0,0);const s=Math.floor((end-n)/1000),p=x=>String(x).padStart(2,'0');e.textContent=`⏱ ${p(s/3600|0)}h : ${p(s%3600/60|0)}m : ${p(s%60)}s`};tick();cdT=setInterval(tick,1000)}}
function card(p){return `<article class="card"><a class="pic" href="#/product/${p.id}" aria-label="${esc(p.name)}">${pic(p)}</a><div class="cb"><span class="tag">${esc(p.brand)}</span><h3><a href="#/product/${p.id}">${esc(p.name)}</a></h3><p>${esc(p.description)}</p>
<div class="row">${priceH(p)}<button class="btn" ${p.stock<1?'disabled':''} onclick="add(${p.id})">${p.stock<1?'Sold out':'Add to cart'}</button></div></div></article>`}
function catalog(c,b){F.cat=c||'';F.brand=b||'';F.min=F.min||'';F.disc=F.disc||0;
 const cats=[...new Set(P.map(p=>p.category))],brands=[...new Set(P.map(p=>p.brand).filter(Boolean))];
 const pr=P.map(p=>p.price),LO=pr.length?Math.floor(Math.min(...pr)):0,HI=pr.length?Math.ceil(Math.max(...pr)):0,ST=HI>100000?100:1;
 const opt=(a,v)=>`<option value="">All</option>`+a.map(x=>`<option ${x===v?'selected':''}>${esc(x)}</option>`).join('');
 const lo=()=>F.min===''?LO:Math.max(LO,+F.min),hi=()=>F.max===''?HI:Math.min(HI,+F.max);
 app.innerHTML=`<h1 style="margin-top:6px">${esc(F.cat||F.brand||'All products')}</h1>
 <div class="tools"><button class="btn alt ftoggle" id="ft">Filters</button><label class="sortl">Sort by <select id="fs"><option value="new">Newest</option><option value="lo" ${F.sort=='lo'?'selected':''}>Price: low to high</option><option value="hi" ${F.sort=='hi'?'selected':''}>Price: high to low</option></select></label></div>
 <div class="layout"><aside class="filters" id="fl" aria-label="Filters"><div class="fh"><button id="fx" aria-label="Close filters">←</button><span>Filter</span></div><div class="fb">
 <div class="f1"><label for="fc">Category</label><select id="fc">${opt(cats,F.cat)}</select></div>
 <div class="f1"><label for="fb">Brand</label><select id="fb">${opt(brands,F.brand)}</select></div>
 <div class="f1"><h4>Price (${esc(CUR.trim())})</h4><div class="rng"><div class="tr"></div><div class="fill" id="rf"></div><input type="range" id="rmin" min="${LO}" max="${HI}" step="${ST}" aria-label="Minimum price"><input type="range" id="rmax" min="${LO}" max="${HI}" step="${ST}" aria-label="Maximum price"></div>
 <div class="mm"><div><label for="fmn">MIN.</label><input id="fmn" type="number" inputmode="numeric" min="0"></div><div><label for="fmx">MAX.</label><input id="fmx" type="number" inputmode="numeric" min="0"></div></div></div>
 <div class="f1"><h4>Discount Percentage</h4>${[[0,'Any discount'],[50,'50% or more'],[40,'40% or more'],[30,'30% or more'],[20,'20% or more'],[10,'10% or more']].map(([d,l])=>`<label class="rd"><input type="radio" name="dc" value="${d}" ${F.disc==d?'checked':''}><span>${l}</span></label>`).join('')}</div>
 </div><div class="ff"><button class="btn alt" id="fr">Reset</button><button class="btn show" id="fshow">Show</button></div></aside><section><div id="res"></div></section></div>`;
 const ok=p=>(!F.cat||p.category===F.cat)&&(!F.brand||p.brand===F.brand)&&p.price>=lo()&&p.price<=hi()&&off(p)>=F.disc&&(!F.q||(p.name+p.description+p.brand).toLowerCase().includes(F.q.toLowerCase()));
 const fill=()=>{const sp=(HI-LO)||1;$('#rf').style.left=(lo()-LO)/sp*100+'%';$('#rf').style.width=Math.max(0,hi()-lo())/sp*100+'%'};
 const setUI=t=>{$('#rmin').value=lo();$('#rmax').value=hi();if(t){$('#fmn').value=lo();$('#fmx').value=hi()}fill()};
 const draw=()=>{const L=P.filter(ok);if(F.sort==='lo')L.sort((a,b)=>a.price-b.price);if(F.sort==='hi')L.sort((a,b)=>b.price-a.price);
  $('#res').innerHTML=L.length?`<p class="tag">${L.length} product${L.length>1?'s':''}</p><div class="grid">${L.map(card).join('')}</div>`:'<div class="empty"><h3>No matches</h3><p>Try changing the price range or resetting the filters.</p></div>';
  $('#fshow').textContent=`Show (${L.length})`};
 setUI(1);draw();
 ['rmin','rmax'].forEach(id=>$('#'+id).oninput=()=>{let a=+$('#rmin').value,b=+$('#rmax').value;if(a>b){if(id==='rmin')a=b;else b=a}F.min=a<=LO?'':a;F.max=b>=HI?'':b;setUI(1);draw()});
 $('#fmn').oninput=e=>{F.min=e.target.value===''?'':+e.target.value;setUI(0);draw()};$('#fmx').oninput=e=>{F.max=e.target.value===''?'':+e.target.value;setUI(0);draw()};
 ['fmn','fmx'].forEach(id=>$('#'+id).onchange=()=>setUI(1));
 $('#fc').onchange=e=>{F.cat=e.target.value;draw()};$('#fb').onchange=e=>{F.brand=e.target.value;draw()};$('#fs').onchange=e=>{F.sort=e.target.value;draw()};
 document.querySelectorAll('[name=dc]').forEach(r=>r.onchange=()=>{F.disc=+r.value;draw()});
 const close=()=>{$('#fl').classList.remove('open');window.scrollTo(0,0)};$('#fshow').onclick=close;$('#fx').onclick=close;$('#ft').onclick=()=>$('#fl').classList.add('open');
 $('#fr').onclick=()=>{F={...F,cat:'',brand:'',min:'',max:'',disc:0,sort:'new'};catalog()}}
function product(id){const p=P.find(x=>x.id==id);if(!p){app.innerHTML='<div class="empty"><h3>Product not found</h3><a class="btn" href="#/">Back home</a></div>';return}
 const rel=P.filter(x=>x.category===p.category&&x.id!==p.id).slice(0,4);
 app.innerHTML=`<p><a href="#/catalog">← All products</a></p><div class="pd">${gallery(p)}<div><span class="tag">${esc(p.brand)} · ${esc(p.category)}</span><h1>${esc(p.name)}</h1>
 <div style="font-size:1.5rem">${priceH(p)}</div><p>${esc(p.description)}</p><p class="stock ${p.stock<1?'out':''}">${p.stock<1?'Out of stock':p.stock<10?'Only '+p.stock+' left':'In stock'}</p>
 <div style="display:flex;gap:12px;flex-wrap:wrap"><div class="qty"><button onclick="q(-1)" aria-label="Less">−</button><span id="qn">1</span><button onclick="q(1)" aria-label="More">+</button></div>
 <button class="btn" ${p.stock<1?'disabled':''} onclick="add(${p.id},+$('#qn').textContent)">Add to cart</button><a class="btn alt" href="#/cart">View cart</a></div></div></div>
 ${rel.length?`<h2>More ${esc(p.category.toLowerCase())}</h2><div class="grid">${rel.map(card).join('')}</div>`:''}`;
 window.q=d=>{const e=$('#qn');e.textContent=Math.max(1,Math.min(p.stock||1,+e.textContent+d))}}
function cartPage(){const L=Object.keys(cart).map(id=>({p:P.find(x=>x.id==id),n:cart[id]})).filter(x=>x.p);
 if(!L.length){app.innerHTML='<div class="empty"><h2>Your cart is empty</h2><p>Find a phone or accessory you like.</p><a class="btn" href="#/catalog">Browse products</a></div>';return}
 const t=L.reduce((a,x)=>a+x.p.price*x.n,0);
 app.innerHTML=`<h1>Your cart</h1><div class="two"><div class="box">${L.map(({p,n})=>`<div class="line"><div class="pic">${pic(p,1)}</div><div><a href="#/product/${p.id}"><b>${esc(p.name)}</b></a><div class="tag">${money(p.price)} each</div>
 <div class="qty" style="margin-top:6px"><button onclick="cq(${p.id},-1)" aria-label="Less">−</button><span>${n}</span><button onclick="cq(${p.id},1)" aria-label="More">+</button></div></div>
 <div style="text-align:right"><b>${money(p.price*n)}</b><br><a href="#" onclick="cq(${p.id},-99);return false">Remove</a></div></div>`).join('')}</div>
 <div class="box sum"><h3>Order summary</h3><div><span>Subtotal</span><span>${money(t)}</span></div><div><span>Shipping</span><span>Free</span></div><div class="t"><span>Total</span><span>${money(t)}</span></div><a class="btn" style="width:100%;margin-top:12px" href="#/checkout">Checkout</a></div></div>`}
window.cq=(id,d)=>{const p=P.find(x=>x.id==id);cart[id]=Math.min((cart[id]||0)+d,p.stock);if(cart[id]<1)delete cart[id];save();cartPage()};
function checkout(){const L=Object.keys(cart).map(id=>({p:P.find(x=>x.id==id),n:cart[id]})).filter(x=>x.p);if(!L.length){location.hash='#/cart';return}
 const sub=L.reduce((a,x)=>a+x.p.price*x.n,0),u=user||{},zones=CFG.zones||[],fm=+CFG.free_shipping_min||0;
 const fee=zid=>{if(fm>0&&sub>=fm)return 0;const z=zones.find(x=>x.id==zid);return z?+z.fee:+CFG.flat_fee||0};
 app.innerHTML=`<h1>Checkout</h1><div class="two"><form class="box f" id="cf">${user?'':'<div class="note">Have an account? <a href="#/account" onclick="sessionStorage.next=\'#/checkout\'"><b>Log in or create one</b></a> to track your orders, or continue as a guest.</div>'}<h3>Delivery details</h3>
 <label for="n">Full name</label><input id="n" required value="${esc(u.name)}"><label for="e">Email</label><input id="e" type="email" required value="${esc(u.email)}"><label for="ph">Phone</label><input id="ph" type="tel" value="${esc(u.phone)}">
 <label for="ad">Delivery address</label><textarea id="ad" rows="3" required></textarea>
 ${zones.length?`<label for="zn">Delivery area</label><select id="zn" required><option value="">Choose your area</option>${zones.map(z=>`<option value="${z.id}">${esc(z.name)} (${+z.fee?money(z.fee):'Free'})</option>`).join('')}</select>`:''}
 <h3 style="margin-top:20px">Payment</h3><label class="pm"><input type="radio" name="pm" value="cod" checked> Pay on delivery</label>${CFG.pay_online?'<label class="pm"><input type="radio" name="pm" value="online"> Pay online (mobile money or card)</label>':''}
 <p id="err" style="color:#c62828"></p><button class="btn" id="pb" style="width:100%"></button></form>
 <div class="box sum"><h3>Your items</h3>${L.map(({p,n})=>`<div><span>${n} × ${esc(p.name)}</span><span>${money(p.price*n)}</span></div>`).join('')}<div><span>Subtotal</span><span>${money(sub)}</span></div><div><span>Delivery</span><span id="df"></span></div><div class="t"><span>Total</span><span id="tt"></span></div><p class="tag" id="fh"></p></div></div>`;
 const pm=()=>document.querySelector('[name=pm]:checked').value;
 const upd=()=>{const f=fee($('#zn')?$('#zn').value:null);$('#df').textContent=f?money(f):'Free';$('#tt').textContent=money(sub+f);$('#pb').textContent=(pm()==='online'?'Pay now · ':'Place order · ')+money(sub+f);$('#fh').textContent=fm>0&&sub<fm?`Spend ${money(fm-sub)} more for free delivery.`:''};
 upd();if($('#zn'))$('#zn').onchange=upd;document.querySelectorAll('[name=pm]').forEach(x=>x.onchange=upd);
 $('#cf').onsubmit=async e=>{e.preventDefault();$('#pb').disabled=true;$('#err').textContent='';
  try{const r=await api('/api/orders',{method:'POST',body:{name:$('#n').value,email:$('#e').value,phone:$('#ph').value,address:$('#ad').value,zone:$('#zn')?$('#zn').value:null,method:pm(),items:L.map(x=>({id:x.p.id,qty:x.n}))}});
   cart={};save();if(r.pay_url){location.href=r.pay_url;return}
   app.innerHTML=`<div class="empty"><h2>Thank you. Order #${r.id} is placed.</h2><p>Total: ${money(r.total)} · pay on delivery. We've sent you a confirmation.</p><a class="btn" href="#/track/${r.id}/${r.code}">Track your order</a> <a class="btn alt" href="#/">Continue shopping</a></div>`;P=await api('/api/products')}
  catch(x){$('#err').textContent=x.message;$('#pb').disabled=false}}}
function setUser(d){ct=d.token;localStorage.exp_ct=ct;user=d.user;acc()}
window.logout=async()=>{try{await api('/api/logout',{method:'POST'})}catch{}ct='';user=null;localStorage.removeItem('exp_ct');acc();location.hash==='#/'?route():location.hash='#/'};
function acc(){$('#acc').classList.toggle('in',!!user);drawer()}
async function account(){if(!user)return authView();let L=[];try{L=await api('/api/my/orders')}catch{}
 app.innerHTML=`<h1>My account</h1><div class="two"><div class="box"><h3>Order history</h3>${L.length?L.map(o=>`<div class="o"><div><b>Order #${o.id}</b><span class="pill ${o.status}">${o.status}</span><div class="tag">${esc(o.created.slice(0,10))}${o.code?` · <a href="#/track/${o.id}/${o.code}">Track order</a>`:''}</div>${o.items.map(i=>`<div>${i.qty} × ${esc(i.name)}</div>`).join('')}</div><b>${money(o.total)}</b></div>`).join(''):'<p class="tag">No orders yet.</p>'}</div>
 <div class="box"><h3>${esc(user.name)}</h3><p class="tag">${esc(user.email)}<br>${esc(user.phone)}</p><button class="btn alt" onclick="logout()">Log out</button></div></div>`}
window.authView=(m='login')=>{const r=m==='reg';
 app.innerHTML=`<div class="box auth f"><div class="tabs"><button class="${r?'':'on'}" onclick="authView('login')">Log in</button><button class="${r?'on':''}" onclick="authView('reg')">Create account</button></div><form id="af">${r?'<label for="an">Full name</label><input id="an" required autocomplete="name"><label for="aph">Phone (optional)</label><input id="aph" type="tel" autocomplete="tel">':''}
 <label for="ae">Email</label><input id="ae" type="email" required autocomplete="email"><label for="ap">Password${r?' (min 8 characters)':''}</label><input id="ap" type="password" required minlength="${r?8:1}" autocomplete="${r?'new-password':'current-password'}">${r?'':'<p style="margin:8px 0 0"><a href="#/forgot">Forgot password?</a></p>'}<p id="err" style="color:#c62828"></p><button class="btn" style="width:100%">${r?'Create account':'Log in'}</button></form></div>`;
 $('#af').onsubmit=async e=>{e.preventDefault();try{const b={email:$('#ae').value,password:$('#ap').value};if(r){b.name=$('#an').value;b.phone=$('#aph').value}
  setUser(await api(r?'/api/register':'/api/login',{method:'POST',body:b}));const to=sessionStorage.next||'#/account';sessionStorage.removeItem('next');location.hash===to?route():location.hash=to}catch(x){$('#err').textContent=x.message}}};
const authView=window.authView;
function drawer(){const cats=[...new Set(P.map(p=>p.category))];$('#dr').innerHTML=`<div class="dh"><span>${user?'Hi, '+esc(user.name.split(' ')[0]):'Welcome to Exphones'}</span><button class="ib" onclick="dc()" aria-label="Close menu"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg></button></div><a href="#/">Home</a><a href="#/catalog">All products</a>${cats.map(c=>`<a href="#/catalog/cat/${encodeURIComponent(c)}">${esc(c)}</a>`).join('')}<a href="#/cart">Cart</a><a href="#/track">Track an order</a><a href="#/account">${user?'My account':'Log in / Create account'}</a>${user?'<a href="#" onclick="logout();dc();return false">Log out</a>':''}`}
window.dc=()=>{$('#dr').classList.remove('open');$('#scrim').classList.remove('on')};
$('#mb').onclick=()=>{$('#dr').classList.add('open');$('#scrim').classList.add('on')};$('#scrim').onclick=dc;
function route(){clearInterval(adT);clearInterval(cdT);dc();const h=location.hash.replace('#/','').split('/'),d=x=>x?decodeURIComponent(x):'';window.scrollTo(0,0);
 fetch('/api/track',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({page:h[0]||'home',visitor:vid})}).catch(()=>{});
 switch(h[0]){case 'catalog':catalog(h[1]==='cat'?d(h[2]):'',h[1]==='brand'?d(h[2]):'');break;case 'product':product(h[1]);break;case 'cart':cartPage();break;case 'checkout':checkout();break;case 'account':account();break;case 'track':track(h[1],h[2],h[3]);break;case 'forgot':forgot();break;case 'reset':reset(h[1]);break;default:home()}}
$('#sf').onsubmit=e=>{e.preventDefault();F.q=$('#q').value;location.hash==='#/catalog'?route():location.hash='#/catalog'};
(async()=>{save();try{[P,ads,CFG]=await Promise.all([api('/api/products'),api('/api/ads'),api('/api/config')]);CUR=CFG.currency||'$'}catch{app.innerHTML='<div class="empty"><h3>Store is unavailable</h3><p>Please try again shortly.</p></div>';return}
 if(ct){try{user=await api('/api/me')}catch{ct='';localStorage.removeItem('exp_ct')}}acc();route();addEventListener('hashchange',route)})();

// search suggestions
const sg=$('#sg'),qi=$('#q');let sgI=-1,sgL=[];
const hl=(n,t)=>{const i=n.toLowerCase().indexOf(t);return i<0?esc(n):esc(n.slice(0,i))+'<mark>'+esc(n.slice(i,i+t.length))+'</mark>'+esc(n.slice(i+t.length))};
function sugg(){const t=qi.value.trim().toLowerCase();if(!t){sg.hidden=true;return}
 const sc=p=>{const n=p.name.toLowerCase();return n.startsWith(t)?0:n.split(' ').some(w=>w.startsWith(t))?1:(n+' '+p.brand+' '+p.category).toLowerCase().includes(t)?2:9};
 sgL=P.map(p=>[sc(p),p]).filter(x=>x[0]<9).sort((a,b)=>a[0]-b[0]).slice(0,6).map(x=>x[1]);
 sg.innerHTML=sgL.length?sgL.map((p,i)=>`<a role="option" href="#/product/${p.id}" class="${i==sgI?'on':''}"><span class="si">${pic(p,1)}</span><span class="sn">${hl(p.name,t)}<small>${esc(p.category)} · ${money(p.price)}${p.stock<1?' · Sold out':''}</small></span></a>`).join('')+`<a href="#/catalog" class="all">See all results for "${esc(qi.value)}"</a>`:`<div class="none">No products match "${esc(qi.value)}"</div>`;sg.hidden=false}
qi.addEventListener('input',()=>{sgI=-1;sugg()});qi.addEventListener('focus',sugg);
qi.addEventListener('keydown',e=>{if(sg.hidden)return;const n=sgL.length;
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();sgI=(sgI+(e.key==='ArrowDown'?1:-1)+n+1)%(n+1)-(0);if(sgI>=n)sgI=-1;sg.querySelectorAll('a').forEach((a,i)=>a.classList.toggle('on',i==sgI))}
 else if(e.key==='Enter'&&sgI>=0){e.preventDefault();sg.hidden=true;location.hash='#/product/'+sgL[sgI].id}
 else if(e.key==='Escape')sg.hidden=true});
sg.addEventListener('click',e=>{const a=e.target.closest('a');if(!a)return;sg.hidden=true;if(a.classList.contains('all')){F.q=qi.value;if(location.hash==='#/catalog'){e.preventDefault();route()}}});
$('#sf').addEventListener('submit',()=>{sg.hidden=true});
document.addEventListener('click',e=>{if(!e.target.closest('.search'))sg.hidden=true});

const SL=['pending','processing','shipped','fulfilled'],SLB={pending:'Order placed',processing:'Preparing',shipped:'Out for delivery',fulfilled:'Delivered',cancelled:'Cancelled'};
function trackView(o,flag){const dn=o.status==='cancelled'?-1:SL.indexOf(o.status),PS={paid:'Paid',unpaid:'To pay on delivery',awaiting:'Awaiting payment',failed:'Payment failed'};
 app.innerHTML=`<div class="box" style="max-width:720px;margin:0 auto"><h1 style="margin-top:0">Order #${o.id}</h1>${flag==='paid'?'<div class="note">Payment received. Thank you!</div>':''}${flag==='failed'?'<div class="note" style="background:#fde3e1">Payment was not completed, so the order was cancelled. You can place a new order any time.</div>':''}
 ${o.status==='cancelled'?'<p><span class="pill cancelled" style="margin:0">Cancelled</span></p>':`<ol class="steps">${SL.map((s,i)=>`<li class="${i<=dn?'on':''}">${SLB[s]}</li>`).join('')}</ol>`}
 <p class="tag">Payment: ${o.pay_method==='online'?'Online':'On delivery'} · ${PS[o.pay_status]||esc(o.pay_status)}</p>
 <div class="sum">${o.items.map(i=>`<div><span>${i.qty} × ${esc(i.name)}</span><span>${money(i.price*i.qty)}</span></div>`).join('')}<div><span>Delivery${o.zone?' ('+esc(o.zone)+')':''}</span><span>${o.delivery_fee?money(o.delivery_fee):'Free'}</span></div><div class="t"><span>Total</span><span>${money(o.total)}</span></div></div>
 <h3>History</h3>${o.events.map(e=>`<div class="o"><div><b>${SLB[e.status]||esc(e.status)}</b><div class="tag">${esc(e.note)}</div></div><span class="tag">${esc(e.created.slice(0,16).replace('T',' '))}</span></div>`).join('')}<p><a class="btn alt" href="#/">Continue shopping</a></p></div>`}
async function track(id,code,flag){
 if(id&&code){try{trackView(await api(`/api/order-status?id=${encodeURIComponent(id)}&code=${encodeURIComponent(code)}`),flag)}catch(e){app.innerHTML=`<div class="empty"><h3>${esc(e.message)}</h3><a class="btn" href="#/track">Try again</a></div>`}return}
 app.innerHTML=`<form class="box f auth" id="tf"><h2 style="margin-top:0">Track your order</h2><label for="ti">Order number</label><input id="ti" inputmode="numeric" required><label for="te">Email used at checkout</label><input id="te" type="email" required value="${esc(user?user.email:'')}"><p id="err" style="color:#c62828"></p><button class="btn" style="width:100%">Track order</button></form>`;
 $('#tf').onsubmit=async e=>{e.preventDefault();try{trackView(await api(`/api/order-status?id=${encodeURIComponent($('#ti').value.replace(/\D/g,''))}&email=${encodeURIComponent($('#te').value)}`))}catch(x){$('#err').textContent=x.message}}}
function forgot(){app.innerHTML=`<form class="box f auth" id="ff"><h2 style="margin-top:0">Forgot your password?</h2><p class="tag">Enter your email and we'll send you a reset link.</p><label for="fe2">Email</label><input id="fe2" type="email" required><p id="err" style="color:#c62828"></p><button class="btn" style="width:100%">Send reset link</button></form>`;
 $('#ff').onsubmit=async e=>{e.preventDefault();try{const d=await api('/api/forgot',{method:'POST',body:{email:$('#fe2').value}});$('#ff').innerHTML=`<h2 style="margin-top:0">Check your email</h2><p>${esc(d.message)}</p><a class="btn" href="#/account">Back to log in</a>`}catch(x){$('#err').textContent=x.message}}}
function reset(t){app.innerHTML=`<form class="box f auth" id="rf"><h2 style="margin-top:0">Choose a new password</h2><label for="rp">New password (min 8 characters)</label><input id="rp" type="password" minlength="8" required autocomplete="new-password"><p id="err" style="color:#c62828"></p><button class="btn" style="width:100%">Save new password</button></form>`;
 $('#rf').onsubmit=async e=>{e.preventDefault();try{await api('/api/reset',{method:'POST',body:{token:t,password:$('#rp').value}});$('#rf').innerHTML=`<h2 style="margin-top:0">Password updated</h2><p>You can now log in with your new password.</p><a class="btn" href="#/account">Log in</a>`}catch(x){$('#err').textContent=x.message}}}
