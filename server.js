const express=require('express'),{DatabaseSync}=require('node:sqlite'),multer=require('multer'),path=require('path'),crypto=require('crypto'),fs=require('fs');
const notify=require('./lib/notify');
const E=process.env,PORT=E.PORT||3000,PROD=E.NODE_ENV==='production',ROOT=__dirname;
const DBP=E.DB_PATH||path.join(ROOT,'exphones.db'),UP=E.UPLOAD_DIR||path.join(ROOT,'uploads'),BK=E.BACKUP_DIR||path.join(ROOT,'backups');
const PASS=E.ADMIN_PASSWORD||'admin123',BASE=(E.BASE_URL||`http://localhost:${PORT}`).replace(/\/$/,''),DEMO=!E.FLW_SECRET_KEY&&E.DEMO_PAYMENTS==='1';
if(PROD&&(PASS==='#gids_IZAK3737'||PASS.length<8)){console.error('Set a strong ADMIN_PASSWORD (at least 8 characters) before running in production.');process.exit(1)}
[UP,BK].forEach(d=>fs.mkdirSync(d,{recursive:true}));
const db=new DatabaseSync(DBP),app=express();
db.exec(`CREATE TABLE IF NOT EXISTS products(id INTEGER PRIMARY KEY,name TEXT,description TEXT,price REAL,category TEXT,brand TEXT,stock INTEGER DEFAULT 0,image TEXT DEFAULT '');
CREATE TABLE IF NOT EXISTS orders(id INTEGER PRIMARY KEY,name TEXT,email TEXT,phone TEXT,address TEXT,items TEXT,total REAL,status TEXT DEFAULT 'pending',created TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS ads(id INTEGER PRIMARY KEY,title TEXT,text TEXT,link TEXT,image TEXT DEFAULT '',active INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS visits(id INTEGER PRIMARY KEY,day TEXT,page TEXT,visitor TEXT);
CREATE TABLE IF NOT EXISTS customers(id INTEGER PRIMARY KEY,name TEXT,email TEXT UNIQUE,phone TEXT,salt TEXT,hash TEXT,created TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,customer_id INTEGER);
CREATE TABLE IF NOT EXISTS categories(id INTEGER PRIMARY KEY,name TEXT UNIQUE);
CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY,value TEXT);
CREATE TABLE IF NOT EXISTS zones(id INTEGER PRIMARY KEY,name TEXT,fee REAL DEFAULT 0);
CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY,order_id INTEGER,status TEXT,note TEXT DEFAULT '',created TEXT);
CREATE TABLE IF NOT EXISTS resets(token_hash TEXT PRIMARY KEY,customer_id INTEGER,expires INTEGER);`);
for(const a of ['ALTER TABLE products ADD COLUMN old_price REAL DEFAULT 0','ALTER TABLE products ADD COLUMN flash INTEGER DEFAULT 0',"ALTER TABLE products ADD COLUMN images TEXT DEFAULT '[]'",
 'ALTER TABLE orders ADD COLUMN customer_id INTEGER','ALTER TABLE orders ADD COLUMN delivery_fee REAL DEFAULT 0',"ALTER TABLE orders ADD COLUMN zone TEXT DEFAULT ''","ALTER TABLE orders ADD COLUMN pay_method TEXT DEFAULT 'cod'","ALTER TABLE orders ADD COLUMN pay_status TEXT DEFAULT 'unpaid'",
 'ALTER TABLE orders ADD COLUMN tx_ref TEXT','ALTER TABLE orders ADD COLUMN code TEXT','ALTER TABLE sessions ADD COLUMN created INTEGER DEFAULT 0'])try{db.exec(a)}catch{}
db.exec("UPDATE products SET images=json_array(image) WHERE image!='' AND (images IS NULL OR images='[]')");
db.exec("INSERT OR IGNORE INTO categories(name) SELECT DISTINCT category FROM products WHERE category!=''");
if(!db.prepare('SELECT COUNT(*) c FROM categories').get().c)db.exec("INSERT INTO categories(name) VALUES('Phones'),('Accessories')");
if(!db.prepare('SELECT COUNT(*) c FROM products').get().c){
 const s=db.prepare('INSERT INTO products(name,description,price,category,brand,stock) VALUES(?,?,?,?,?,?)');
 [['Nova X1 Pro','6.7" AMOLED, 256GB, 50MP triple camera and a two-day battery.',899,'Phones','Nova',25],['Nova X1 Lite','6.4" display, 128GB, 48MP camera. Everyday performance for less.',499,'Phones','Nova',40],
  ['Orbit S24','6.1" compact flagship, 128GB, fast wireless charging.',749,'Phones','Orbit',18],['Orbit Fold Z','Foldable 7.6" inner screen, 512GB, stylus support.',1599,'Phones','Orbit',7],
  ['Pulse A5','6.5" 90Hz display, 64GB, 5000mAh battery. Great first smartphone.',229,'Phones','Pulse',60],['Armor Case Pro','Drop-tested 3m shockproof case with raised camera lip.',29,'Accessories','Shield',120],
  ['Glass Guard 2-Pack','9H tempered glass screen protectors, easy-align frame.',19,'Accessories','Shield',200],['FastCharge 65W','GaN wall charger with two USB-C ports and one USB-A.',45,'Accessories','Volt',80],
  ['AirBuds Studio','Noise-cancelling earbuds, 30-hour battery with case.',119,'Accessories','Pulse',45],['PowerBank 20K','20,000mAh power bank with 45W fast charging.',59,'Accessories','Volt',70]].forEach(p=>s.run(...p));
 db.prepare('INSERT INTO ads(title,text,link) VALUES(?,?,?)').run('Holiday sale: up to 20% off','Selected phones and accessories while stock lasts.','#/');
}
if(db.prepare('PRAGMA user_version').get().user_version<2){db.exec('UPDATE products SET old_price=ROUND(price*1.3),flash=1 WHERE id IN (2,5,7,9)');db.exec('PRAGMA user_version=2')}

// ---------- helpers
const h=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sha=s=>crypto.createHash('sha256').update(String(s)).digest('hex');
const same=(a,b)=>crypto.timingSafeEqual(Buffer.from(sha(a)),Buffer.from(sha(b)));
const day=(o=0)=>new Date(Date.now()-o*864e5).toISOString().slice(0,10);
const DEF={store_name:'Exphones',currency:'$',currency_code:'USD',free_shipping_min:'0',flat_fee:'0',notify_email:E.ADMIN_EMAIL||''};
const cfg=()=>{const o={...DEF};db.prepare('SELECT key,value FROM settings').all().forEach(r=>o[r.key]=r.value);return o};
const hits=new Map();
const rl=(q,name,max,ms)=>{const k=name+'|'+q.ip,n=Date.now(),a=(hits.get(k)||[]).filter(t=>n-t<ms);a.push(n);hits.set(k,a);return a.length<=max};
setInterval(()=>{const n=Date.now();for(const[k,a]of hits)if(!a.some(t=>n-t<36e5))hits.delete(k)},6e5).unref();
const tooMany=r=>r.status(429).json({error:'Too many attempts. Please wait a few minutes and try again.'});
app.disable('x-powered-by');if(PROD||E.TRUST_PROXY)app.set('trust proxy',1);
app.use((q,r,n)=>{
 if(E.FORCE_HTTPS==='1'&&!q.secure)return r.redirect(301,'https://'+q.get('host')+q.originalUrl);
 r.set({'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'strict-origin-when-cross-origin','Permissions-Policy':'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy':"default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"});
 if(q.secure)r.set('Strict-Transport-Security','max-age=15552000');n()});
app.use(express.json({limit:'100kb'}));
app.use('/uploads',express.static(UP));
app.use('/admin',express.static(path.join(ROOT,'admin')));
app.use(express.static(path.join(ROOT,'public')));
const EXT={'image/jpeg':'.jpg','image/png':'.png','image/webp':'.webp','image/gif':'.gif'};
const up=multer({storage:multer.diskStorage({destination:UP,filename:(q,f,cb)=>cb(null,crypto.randomBytes(8).toString('hex')+EXT[f.mimetype])}),limits:{fileSize:5e6,files:4},fileFilter:(q,f,cb)=>cb(null,!!EXT[f.mimetype])});
const tokens=new Map();
const auth=(q,r,n)=>{const t=q.get('x-token'),e=t&&tokens.get(t);if(e&&e>Date.now())return n();if(t)tokens.delete(t);r.status(401).json({error:'Please log in again.'})};
const sess=id=>{const t=crypto.randomBytes(24).toString('hex');db.prepare('INSERT INTO sessions(token,customer_id,created) VALUES(?,?,?)').run(sha(t),id,Date.now());return t};
const cust=q=>{const t=q.get('x-ctoken');return(t&&db.prepare('SELECT c.id,c.name,c.email,c.phone FROM sessions s JOIN customers c ON c.id=s.customer_id WHERE s.token=? AND s.created>?').get(sha(t),Date.now()-30*864e5))||null};
const hashpw=(p,s)=>crypto.scryptSync(p,s,64).toString('hex');
const payReady=()=>!!E.FLW_SECRET_KEY||DEMO;
const STAT=['pending','processing','shipped','fulfilled','cancelled'];
const LABEL={pending:'Order placed',processing:'Being prepared',shipped:'Out for delivery',fulfilled:'Delivered',cancelled:'Cancelled'};
const ev=(id,status,note='')=>db.prepare('INSERT INTO events(order_id,status,note,created) VALUES(?,?,?,?)').run(id,status,note,new Date().toISOString());
const restock=o=>JSON.parse(o.items).forEach(i=>db.prepare('UPDATE products SET stock=stock+? WHERE id=?').run(i.qty,i.id));
const pub=o=>({id:o.id,status:o.status,pay_method:o.pay_method,pay_status:o.pay_status,total:o.total,delivery_fee:o.delivery_fee||0,zone:o.zone||'',created:o.created,items:JSON.parse(o.items),events:db.prepare('SELECT status,note,created FROM events WHERE order_id=? ORDER BY id').all(o.id)});

// ---------- notifications
function notifyPlaced(o){
 const c=cfg(),link=`${BASE}/#/track/${o.id}/${o.code}`,m=n=>c.currency+n,items=JSON.parse(o.items);
 const rows=items.map(i=>`${i.qty} × ${h(i.name)}`).join('<br>');
 notify.email(o.email,`${c.store_name}: order #${o.id} confirmed`,notify.tpl(h(c.store_name),`<p>Hi ${h(o.name)}, thank you for your order!</p><p>${rows}</p><p>Total: <b>${h(m(o.total))}</b> (${o.pay_method==='online'?'paid online':'pay on delivery'})</p><p><a href="${link}">Track your order</a></p>`),`Order #${o.id} confirmed. Total ${m(o.total)}. Track it: ${link}`);
 notify.sms(o.phone,`${c.store_name}: order #${o.id} received. Total ${m(o.total)}. Track: ${link}`);
 const ae=c.notify_email||E.ADMIN_EMAIL;if(ae)notify.email(ae,`New order #${o.id} (${m(o.total)})`,notify.tpl(h(c.store_name),`<p>New order #${o.id} from ${h(o.name)} (${h(o.phone)}).</p><p>${rows}</p><p>Total ${h(m(o.total))} · ${o.pay_method==='online'?'paid online':'pay on delivery'}</p>`),`New order #${o.id} total ${m(o.total)}`);
}
function statusMail(o){
 if(!['processing','shipped','fulfilled','cancelled'].includes(o.status))return;const c=cfg(),link=`${BASE}/#/track/${o.id}/${o.code}`,msg=`Order #${o.id} update: ${LABEL[o.status]}.`;
 notify.email(o.email,`${c.store_name}: ${msg}`,notify.tpl(h(c.store_name),`<p>Hi ${h(o.name)},</p><p>${msg}</p><p><a href="${link}">Track your order</a></p>`),`${msg} Track: ${link}`);
 notify.sms(o.phone,`${c.store_name}: ${msg} ${link}`);
}
// ---------- payments (Flutterwave)
async function initPay(o,c){
 const ref=`EXP-${o.id}-${crypto.randomBytes(4).toString('hex')}`;db.prepare("UPDATE orders SET tx_ref=?,pay_status='awaiting' WHERE id=?").run(ref,o.id);
 if(!E.FLW_SECRET_KEY)return `/pay/demo?ref=${ref}`;
 const r=await fetch('https://api.flutterwave.com/v3/payments',{method:'POST',headers:{Authorization:'Bearer '+E.FLW_SECRET_KEY,'Content-Type':'application/json'},
  body:JSON.stringify({tx_ref:ref,amount:o.total,currency:c.currency_code,redirect_url:BASE+'/api/pay/callback',customer:{email:o.email,name:o.name,phonenumber:o.phone},customizations:{title:c.store_name,description:'Order #'+o.id}})});
 const d=await r.json();if(d.status!=='success'||!d.data||!d.data.link)throw Error('Payment provider error');return d.data.link;
}
async function verify(o,id){
 try{const r=await fetch(`https://api.flutterwave.com/v3/transactions/${encodeURIComponent(id)}/verify`,{headers:{Authorization:'Bearer '+E.FLW_SECRET_KEY}}),d=await r.json(),t=d.data;
  return d.status==='success'&&!!t&&t.status==='successful'&&t.tx_ref===o.tx_ref&&+t.amount>=o.total&&t.currency===cfg().currency_code}catch{return false}
}
function markPaid(o){
 o=db.prepare('SELECT * FROM orders WHERE id=?').get(o.id);if(o.pay_status==='paid')return;
 db.prepare("UPDATE orders SET pay_status='paid' WHERE id=?").run(o.id);
 if(o.status==='cancelled'){ev(o.id,'cancelled','Payment arrived after the order was cancelled. Refund or recreate this order.');const ae=cfg().notify_email||E.ADMIN_EMAIL;if(ae)notify.email(ae,`Late payment for cancelled order #${o.id}`,`<p>Order #${o.id} was cancelled but a payment arrived. Please refund or recreate it.</p>`);return}
 ev(o.id,'pending','Payment received');notifyPlaced({...o,pay_status:'paid'});
}
function failOrder(o){
 o=db.prepare('SELECT * FROM orders WHERE id=?').get(o.id);if(o.status==='cancelled'||o.pay_status==='paid')return;
 restock(o);db.prepare("UPDATE orders SET status='cancelled',pay_status='failed' WHERE id=?").run(o.id);ev(o.id,'cancelled','Payment was not completed');
}
const done=(r,o,ok)=>r.redirect(`/#/track/${o.id}/${o.code}/${ok?'paid':'failed'}`);
app.get('/api/pay/callback',async(q,r)=>{
 try{const o=db.prepare('SELECT * FROM orders WHERE tx_ref=?').get(String(q.query.tx_ref||''));if(!o)return r.redirect('/#/');
  const ok=q.query.status!=='cancelled'&&!!q.query.transaction_id&&await verify(o,q.query.transaction_id);if(ok)markPaid(o);else failOrder(o);done(r,o,ok)}catch{r.redirect('/#/')}});
app.post('/api/pay/webhook',async(q,r)=>{
 if(!E.FLW_WEBHOOK_HASH||!same(q.get('verif-hash')||'',E.FLW_WEBHOOK_HASH))return r.sendStatus(401);
 try{const t=(q.body||{}).data||{},o=t.tx_ref&&db.prepare('SELECT * FROM orders WHERE tx_ref=?').get(String(t.tx_ref));if(o&&t.id&&await verify(o,t.id))markPaid(o)}catch{}r.sendStatus(200)});
app.get('/pay/demo',(q,r)=>{
 if(!DEMO)return r.sendStatus(404);const ref=String(q.query.ref||'');if(!/^[\w-]+$/.test(ref))return r.sendStatus(400);const o=db.prepare('SELECT * FROM orders WHERE tx_ref=?').get(ref);if(!o)return r.sendStatus(404);
 const a='display:block;padding:14px;color:#fff;border-radius:8px;text-decoration:none;margin:8px 0';
 r.type('html').send(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Demo payment</title><body style="font-family:Arial;max-width:420px;margin:12vh auto;padding:20px;text-align:center"><h2>Demo payment</h2><p>This is a <b>test</b> payment page. No real money moves.</p><p>Order #${o.id}: <b>${h(cfg().currency)}${o.total}</b></p><a href="/api/pay/demo?ref=${ref}&result=success" style="${a};background:#0a8a4a">Simulate successful payment</a><a href="/api/pay/demo?ref=${ref}&result=fail" style="${a};background:#c62828">Simulate failed payment</a></body>`)});
app.get('/api/pay/demo',(q,r)=>{
 if(!DEMO)return r.sendStatus(404);const o=db.prepare('SELECT * FROM orders WHERE tx_ref=?').get(String(q.query.ref||''));if(!o)return r.sendStatus(404);
 const ok=q.query.result==='success';if(ok)markPaid(o);else failOrder(o);done(r,o,ok)});
setInterval(()=>{try{db.prepare("SELECT * FROM orders WHERE pay_status='awaiting' AND created<datetime('now','-60 minutes')").all().forEach(failOrder)}catch{}},9e5).unref();

// ---------- storefront API
app.get('/api/config',(q,r)=>{const c=cfg();r.json({store_name:c.store_name,currency:c.currency,currency_code:c.currency_code,free_shipping_min:+c.free_shipping_min||0,flat_fee:+c.flat_fee||0,zones:db.prepare('SELECT id,name,fee FROM zones ORDER BY name').all(),pay_online:payReady()})});
app.get('/api/zones',(q,r)=>r.json(db.prepare('SELECT id,name,fee FROM zones ORDER BY name').all()));
app.get('/api/products',(q,r)=>{const sold={};db.prepare('SELECT items FROM orders').all().forEach(o=>JSON.parse(o.items).forEach(i=>sold[i.id]=(sold[i.id]||0)+i.qty));
 r.json(db.prepare('SELECT * FROM products ORDER BY id DESC').all().map(p=>{let im=[];try{im=JSON.parse(p.images||'[]')}catch{}if(!im.length&&p.image)im=[p.image];return{...p,images:im,image:im[0]||'',sold:sold[p.id]||0}}))});
app.get('/api/products/:id',(q,r)=>{const p=db.prepare('SELECT * FROM products WHERE id=?').get(q.params.id);p?r.json(p):r.status(404).json({error:'Product not found'})});
app.get('/api/categories',(q,r)=>r.json(db.prepare('SELECT c.id,c.name,(SELECT COUNT(*) FROM products p WHERE p.category=c.name) count FROM categories c ORDER BY c.name').all()));
app.get('/api/ads',(q,r)=>r.json(db.prepare('SELECT * FROM ads WHERE active=1 ORDER BY id DESC').all()));
app.post('/api/track',(q,r)=>{const{page,visitor}=q.body||{};if(page&&visitor&&rl(q,'visit',600,36e5))db.prepare('INSERT INTO visits(day,page,visitor) VALUES(?,?,?)').run(day(),String(page).slice(0,80),String(visitor).slice(0,40));r.json({ok:1})});
app.post('/api/orders',async(q,r)=>{
 if(!rl(q,'ord',20,36e5))return tooMany(r);
 try{
  const b=q.body||{},items=b.items,name=String(b.name||'').trim().slice(0,100),email=String(b.email||'').trim().slice(0,120),phone=String(b.phone||'').trim().slice(0,30),address=String(b.address||'').trim().slice(0,300);
  if(name.length<2||!/^\S+@\S+\.\S+$/.test(email)||address.length<5||!Array.isArray(items)||!items.length||items.length>30)return r.status(400).json({error:'Please fill in all required fields.'});
  const c=cfg(),zones=db.prepare('SELECT * FROM zones').all();let zone=null;
  if(zones.length){zone=zones.find(z=>z.id==b.zone);if(!zone)return r.status(400).json({error:'Please choose a delivery area.'})}
  const method=b.method==='online'?'online':'cod';if(method==='online'&&!payReady())return r.status(400).json({error:'Online payment is not available right now.'});
  const merged=new Map();for(const it of items)merged.set(+it.id,(merged.get(+it.id)||0)+Math.max(1,Math.min(99,parseInt(it.qty)||1)));
  const get=db.prepare('SELECT * FROM products WHERE id=?'),lines=[];let sub=0;
  for(const[id,n]of merged){const p=get.get(id);if(!p)return r.status(400).json({error:'A product in your cart no longer exists.'});if(p.stock<n)return r.status(400).json({error:`Only ${p.stock} left of ${p.name}.`});lines.push({id:p.id,name:p.name,price:p.price,qty:n});sub+=p.price*n}
  sub=Math.round(sub*100)/100;let fee=zone?+zone.fee:+c.flat_fee||0;if(+c.free_shipping_min>0&&sub>=+c.free_shipping_min)fee=0;const total=Math.round((sub+fee)*100)/100,code=crypto.randomBytes(8).toString('hex');let id;
  db.exec('BEGIN');
  try{lines.forEach(l=>db.prepare('UPDATE products SET stock=stock-? WHERE id=?').run(l.qty,l.id));
   id=Number(db.prepare('INSERT INTO orders(name,email,phone,address,items,total,customer_id,delivery_fee,zone,pay_method,pay_status,code) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').run(name,email,phone,address,JSON.stringify(lines),total,cust(q)?.id??null,fee,zone?zone.name:'',method,method==='online'?'awaiting':'unpaid',code).lastInsertRowid);
   ev(id,'pending','Order placed');db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}
  const o=db.prepare('SELECT * FROM orders WHERE id=?').get(id);let pay_url=null;
  if(method==='online'){try{pay_url=await initPay(o,c)}catch{failOrder(o);return r.status(502).json({error:'Could not start the payment. Please try again or choose pay on delivery.'})}}else notifyPlaced(o);
  r.json({id,total,code,delivery_fee:fee,pay_url});
 }catch(e){console.error(e);r.status(500).json({error:'Could not place the order. Please try again.'})}
});
app.get('/api/order-status',(q,r)=>{
 if(!rl(q,'trk',30,9e5))return tooMany(r);
 const o=db.prepare('SELECT * FROM orders WHERE id=?').get(+q.query.id||0),em=String(q.query.email||'').toLowerCase().trim(),code=String(q.query.code||'');
 if(o&&((code&&o.code&&same(code,o.code))||(em&&o.email.toLowerCase()===em)))return r.json(pub(o));
 r.status(404).json({error:'We could not find that order. Check the order number and email.'})});

// ---------- customer accounts
app.post('/api/register',(q,r)=>{
 if(!rl(q,'reg',10,36e5))return tooMany(r);const{name,email,phone,password}=q.body||{};
 if(!name||String(name).trim().length<2||!/^\S+@\S+\.\S+$/.test(email||'')||(password||'').length<8)return r.status(400).json({error:'Enter your name, a valid email and a password of at least 8 characters.'});
 const em=email.toLowerCase().trim();if(db.prepare('SELECT 1 FROM customers WHERE email=?').get(em))return r.status(400).json({error:'An account with this email already exists. Please log in.'});
 const salt=crypto.randomBytes(16).toString('hex'),id=db.prepare('INSERT INTO customers(name,email,phone,salt,hash) VALUES(?,?,?,?,?)').run(String(name).trim(),em,String(phone||'').slice(0,30),salt,hashpw(password,salt)).lastInsertRowid;
 r.json({token:sess(id),user:{id:Number(id),name:String(name).trim(),email:em,phone:phone||''}})});
app.post('/api/login',(q,r)=>{
 if(!rl(q,'login',10,9e5))return tooMany(r);const{email,password}=q.body||{};const c=db.prepare('SELECT * FROM customers WHERE email=?').get(String(email||'').toLowerCase().trim());
 if(!c||!crypto.timingSafeEqual(Buffer.from(hashpw(String(password||''),c.salt),'hex'),Buffer.from(c.hash,'hex')))return r.status(401).json({error:'Wrong email or password.'});
 r.json({token:sess(c.id),user:{id:c.id,name:c.name,email:c.email,phone:c.phone}})});
app.get('/api/me',(q,r)=>{const u=cust(q);u?r.json(u):r.status(401).json({error:'Not logged in'})});
app.post('/api/logout',(q,r)=>{db.prepare('DELETE FROM sessions WHERE token=?').run(sha(q.get('x-ctoken')||''));r.json({ok:1})});
app.get('/api/my/orders',(q,r)=>{const u=cust(q);if(!u)return r.status(401).json({error:'Please log in.'});r.json(db.prepare('SELECT * FROM orders WHERE customer_id=? ORDER BY id DESC').all(u.id).map(o=>({...o,items:JSON.parse(o.items)})))});
app.post('/api/forgot',(q,r)=>{
 if(!rl(q,'forgot',5,36e5))return tooMany(r);const c=db.prepare('SELECT * FROM customers WHERE email=?').get(String((q.body||{}).email||'').toLowerCase().trim());
 if(c){const t=crypto.randomBytes(24).toString('hex'),link=`${BASE}/#/reset/${t}`,s=cfg().store_name;db.prepare('DELETE FROM resets WHERE customer_id=?').run(c.id);db.prepare('INSERT INTO resets(token_hash,customer_id,expires) VALUES(?,?,?)').run(sha(t),c.id,Date.now()+36e5);
  notify.email(c.email,`${s}: reset your password`,notify.tpl(h(s),`<p>Hi ${h(c.name)}, use this link within 1 hour to choose a new password:</p><p><a href="${link}">Reset my password</a></p><p>If you didn't ask for this, ignore this email.</p>`),`Reset your password (valid 1 hour): ${link}`)}
 r.json({ok:1,message:'If that email has an account, a reset link is on its way.'})});
app.post('/api/reset',(q,r)=>{
 if(!rl(q,'reset',10,36e5))return tooMany(r);const{token,password}=q.body||{};if(String(password||'').length<8)return r.status(400).json({error:'Use a password of at least 8 characters.'});
 const row=db.prepare('SELECT * FROM resets WHERE token_hash=?').get(sha(String(token||'')));if(!row||row.expires<Date.now())return r.status(400).json({error:'This reset link is invalid or has expired.'});
 const salt=crypto.randomBytes(16).toString('hex');db.prepare('UPDATE customers SET salt=?,hash=? WHERE id=?').run(salt,hashpw(password,salt),row.customer_id);
 db.prepare('DELETE FROM resets WHERE customer_id=?').run(row.customer_id);db.prepare('DELETE FROM sessions WHERE customer_id=?').run(row.customer_id);r.json({ok:1})});

// ---------- admin API
app.post('/api/admin/login',(q,r)=>{
 if(!rl(q,'adm',10,9e5))return tooMany(r);if(!same((q.body||{}).password||'',PASS))return r.status(401).json({error:'Wrong password.'});
 const t=crypto.randomBytes(24).toString('hex');tokens.set(t,Date.now()+12*36e5);r.json({token:t})});
const pf=q=>{const b=q.body;return[b.name||'',b.description||'',+b.price||0,b.category||'Accessories',b.brand||'',parseInt(b.stock)||0,+b.old_price||0,b.flash==='1'?1:0]};
const imgs=(q,old=[])=>{let o=[];try{o=JSON.parse(q.body.order||'[]')}catch{}const fl=q.files||[],out=[];
 for(const t of o){if(out.length>=4)break;if(typeof t!=='string')continue;if(t.startsWith('new:')){const f=fl[+t.slice(4)];if(f)out.push('/uploads/'+f.filename)}else if(old.includes(t))out.push(t)}return out};
const rmFiles=(old,out)=>old.filter(u=>!out.includes(u)).forEach(u=>fs.unlink(path.join(UP,path.basename(u)),()=>{}));
app.post('/api/admin/products',auth,up.array('images',4),(q,r)=>{const im=imgs(q);const i=db.prepare('INSERT INTO products(name,description,price,category,brand,stock,old_price,flash,image,images) VALUES(?,?,?,?,?,?,?,?,?,?)').run(...pf(q),im[0]||'',JSON.stringify(im));r.json({id:Number(i.lastInsertRowid)})});
app.put('/api/admin/products/:id',auth,up.array('images',4),(q,r)=>{const row=db.prepare('SELECT images FROM products WHERE id=?').get(q.params.id);if(!row)return r.status(404).json({error:'Product not found'});
 let old=[];try{old=JSON.parse(row.images||'[]')}catch{}const im=imgs(q,old);
 db.prepare('UPDATE products SET name=?,description=?,price=?,category=?,brand=?,stock=?,old_price=?,flash=?,image=?,images=? WHERE id=?').run(...pf(q),im[0]||'',JSON.stringify(im),q.params.id);rmFiles(old,im);r.json({ok:1})});
app.delete('/api/admin/products/:id',auth,(q,r)=>{db.prepare('DELETE FROM products WHERE id=?').run(q.params.id);r.json({ok:1})});
app.post('/api/admin/categories',auth,(q,r)=>{const n=String((q.body||{}).name||'').trim().slice(0,40);if(!n)return r.status(400).json({error:'Enter a category name.'});
 if(db.prepare('SELECT 1 FROM categories WHERE name=? COLLATE NOCASE').get(n))return r.status(400).json({error:'That category already exists.'});db.prepare('INSERT INTO categories(name) VALUES(?)').run(n);r.json({ok:1})});
app.delete('/api/admin/categories/:id',auth,(q,r)=>{const c=db.prepare('SELECT name FROM categories WHERE id=?').get(q.params.id);if(!c)return r.json({ok:1});
 if(db.prepare('SELECT 1 FROM products WHERE category=?').get(c.name))return r.status(400).json({error:'Move or delete the products in this category first.'});db.prepare('DELETE FROM categories WHERE id=?').run(q.params.id);r.json({ok:1})});
app.get('/api/admin/orders',auth,(q,r)=>r.json(db.prepare('SELECT * FROM orders ORDER BY id DESC').all().map(o=>({...o,items:JSON.parse(o.items)}))));
app.put('/api/admin/orders/:id',auth,(q,r)=>{
 const o=db.prepare('SELECT * FROM orders WHERE id=?').get(q.params.id);if(!o)return r.status(404).json({error:'Order not found'});const s=(q.body||{}).status;
 if(!STAT.includes(s))return r.status(400).json({error:'Invalid status'});if(s===o.status)return r.json({ok:1});
 if(o.status==='cancelled')return r.status(400).json({error:'Cancelled orders cannot be reopened. Ask the customer to place a new order.'});
 if(o.pay_status==='awaiting'&&s!=='cancelled')return r.status(400).json({error:'This order is waiting for the customer to pay.'});
 if(s==='cancelled')restock(o);let ps=o.pay_status;if(o.pay_method==='cod'){if(s==='fulfilled')ps='paid';else if(o.status==='fulfilled')ps='unpaid'}
 db.prepare('UPDATE orders SET status=?,pay_status=? WHERE id=?').run(s,ps,o.id);ev(o.id,s,String((q.body||{}).note||'').slice(0,200));statusMail({...o,status:s});r.json({ok:1})});
app.get('/api/admin/ads',auth,(q,r)=>r.json(db.prepare('SELECT * FROM ads ORDER BY id DESC').all()));
app.post('/api/admin/ads',auth,up.single('image'),(q,r)=>{const b=q.body;db.prepare('INSERT INTO ads(title,text,link,image) VALUES(?,?,?,?)').run(b.title||'',b.text||'',b.link||'#/',q.file?'/uploads/'+q.file.filename:'');r.json({ok:1})});
app.put('/api/admin/ads/:id',auth,(q,r)=>{db.prepare('UPDATE ads SET active=? WHERE id=?').run(q.body.active?1:0,q.params.id);r.json({ok:1})});
app.delete('/api/admin/ads/:id',auth,(q,r)=>{db.prepare('DELETE FROM ads WHERE id=?').run(q.params.id);r.json({ok:1})});
app.get('/api/admin/settings',auth,(q,r)=>r.json({...cfg(),pay_mode:E.FLW_SECRET_KEY?'live':DEMO?'demo':'off',mail:!!E.SMTP_HOST,sms:!!(E.AT_API_KEY&&E.AT_USERNAME)}));
app.put('/api/admin/settings',auth,(q,r)=>{const b=q.body||{};for(const k of Object.keys(DEF)){if(b[k]===undefined)continue;let v=String(b[k]).trim().slice(0,100);if(k==='free_shipping_min'||k==='flat_fee')v=String(Math.max(0,+v||0));
 db.prepare('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(k,v)}r.json({ok:1})});
app.post('/api/admin/zones',auth,(q,r)=>{const n=String((q.body||{}).name||'').trim().slice(0,60);if(!n)return r.status(400).json({error:'Enter an area name.'});db.prepare('INSERT INTO zones(name,fee) VALUES(?,?)').run(n,Math.max(0,+(q.body||{}).fee||0));r.json({ok:1})});
app.delete('/api/admin/zones/:id',auth,(q,r)=>{db.prepare('DELETE FROM zones WHERE id=?').run(q.params.id);r.json({ok:1})});
function backup(){const f=path.join(BK,'exphones-'+new Date().toISOString().replace(/[:.]/g,'-')+'.db');db.exec(`VACUUM INTO '${f.replace(/'/g,"''")}'`);
 fs.readdirSync(BK).filter(x=>x.endsWith('.db')).sort().slice(0,-14).forEach(x=>fs.unlinkSync(path.join(BK,x)));return f}
app.get('/api/admin/backup',auth,(q,r)=>{try{r.download(backup(),'exphones-backup.db')}catch(e){r.status(500).json({error:'Backup failed: '+e.message})}});
app.get('/api/admin/stats',auth,(q,r)=>{
 const c=s=>db.prepare(s).get(),days=[...Array(7)].map((_,i)=>day(6-i)),per=db.prepare('SELECT COUNT(*) views,COUNT(DISTINCT visitor) visitors FROM visits WHERE day=?');
 r.json({customers:c('SELECT COUNT(*) n FROM customers').n,views:c('SELECT COUNT(*) n FROM visits').n,visitors:c('SELECT COUNT(DISTINCT visitor) n FROM visits').n,today:per.get(day()).views,
  orders:c('SELECT COUNT(*) n FROM orders').n,pending:c("SELECT COUNT(*) n FROM orders WHERE status='pending'").n,inprogress:c("SELECT COUNT(*) n FROM orders WHERE status IN ('processing','shipped')").n,fulfilled:c("SELECT COUNT(*) n FROM orders WHERE status='fulfilled'").n,
  revenue:c("SELECT COALESCE(SUM(total),0) n FROM orders WHERE status='fulfilled'").n,daily:days.map(d=>({day:d,...per.get(d)})),pages:db.prepare('SELECT page,COUNT(*) views FROM visits GROUP BY page ORDER BY views DESC LIMIT 6').all()})});
app.use((e,q,r,n)=>r.status(400).json({error:e.message||'Upload failed'}));
module.exports={app,db};
if(require.main===module){
 app.listen(PORT,()=>console.log(`Exphones store: ${BASE}\nAdmin dashboard: ${BASE}/admin\nPayments: ${E.FLW_SECRET_KEY?'Flutterwave (live)':DEMO?'DEMO mode':'cash on delivery only'} | Email: ${E.SMTP_HOST?'on':'off'} | SMS: ${E.AT_API_KEY?'on':'off'}`));
 const bk=()=>{try{backup()}catch(e){console.error('Backup failed:',e.message)}};setTimeout(bk,6e4).unref();setInterval(bk,864e5).unref();
}
