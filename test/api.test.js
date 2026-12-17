const test=require('node:test'),assert=require('node:assert/strict'),os=require('os'),path=require('path'),fs=require('fs');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'exp-'));
delete process.env.FLW_SECRET_KEY;
Object.assign(process.env,{DB_PATH:':memory:',UPLOAD_DIR:path.join(tmp,'up'),BACKUP_DIR:path.join(tmp,'bk'),ADMIN_PASSWORD:'testpass123',DEMO_PAYMENTS:'1'});
const{app,db}=require('../server'),notify=require('../lib/notify');
let base,srv,AT;
test.before(async()=>{srv=app.listen(0);await new Promise(r=>srv.once('listening',r));base='http://127.0.0.1:'+srv.address().port});
test.after(()=>srv.close());
const j=async(u,o={})=>{const fd=o.body instanceof FormData,r=await fetch(base+u,{...o,headers:{...(fd?{}:{'Content-Type':'application/json'}),...(o.headers||{})},body:o.body&&!fd?JSON.stringify(o.body):o.body});let d;try{d=await r.json()}catch{}return{s:r.status,d,r}};
const admin=async()=>AT||(AT=(await j('/api/admin/login',{method:'POST',body:{password:'testpass123'}})).d.token);
const H=async()=>({'x-token':await admin()});
const order=(items,extra={})=>j('/api/orders',{method:'POST',body:{name:'Jane Doe',email:'jane@example.com',phone:'0772000000',address:'Plot 5, Main Street',items,...extra}});
const stock=id=>db.prepare('SELECT stock FROM products WHERE id=?').get(id).stock;

test('catalog and config are public',async()=>{
 const p=await j('/api/products');assert.equal(p.s,200);assert.equal(p.d.length,10);assert.ok(Array.isArray(p.d[0].images));
 const c=await j('/api/config');const z=await j('/api/zones');assert.equal(z.s,200);assert.ok(Array.isArray(z.d));assert.equal(c.d.pay_online,true);assert.equal(c.d.currency,'$')});
test('customer accounts',async()=>{
 const reg=b=>j('/api/register',{method:'POST',body:b});
 assert.equal((await reg({name:'Sam',email:'sam@example.com',password:'short'})).s,400);
 const ok=await reg({name:'Sam Doe',email:'sam@example.com',password:'longenough1'});assert.equal(ok.s,200);assert.ok(ok.d.token);
 assert.equal((await reg({name:'Sam Doe',email:'SAM@example.com',password:'longenough1'})).s,400);
 assert.equal((await j('/api/login',{method:'POST',body:{email:'sam@example.com',password:'wrongwrong'}})).s,401);
 const l=await j('/api/login',{method:'POST',body:{email:'sam@example.com',password:'longenough1'}});assert.equal(l.s,200);
 const me=await j('/api/me',{headers:{'x-ctoken':l.d.token}});assert.equal(me.d.email,'sam@example.com');
 assert.equal((await j('/api/me')).s,401)});
test('orders: validation, stock, delivery fee and free shipping',async()=>{
 const h=await H();
 await j('/api/admin/zones',{method:'POST',headers:h,body:{name:'Kampala',fee:10}});
 await j('/api/admin/settings',{method:'PUT',headers:h,body:{free_shipping_min:500}});
 const zone=(await j('/api/config')).d.zones[0].id;
 assert.equal((await order([{id:6,qty:2}])).s,400,'zone required when zones exist');
 assert.equal((await order([{id:6,qty:2}],{zone,email:'bad'})).s,400);
 const a=await order([{id:6,qty:2}],{zone});assert.equal(a.s,200);assert.equal(a.d.total,68);assert.equal(a.d.delivery_fee,10);assert.equal(stock(6),118);
 const b=await order([{id:1,qty:1}],{zone});assert.equal(b.d.delivery_fee,0);assert.equal(b.d.total,899);
 const c=await order([{id:1,qty:999}],{zone});assert.equal(c.s,400);assert.match(c.d.error,/Only/);
 assert.equal((await order([{id:6,qty:1},{id:6,qty:1}],{zone})).d.total,68,'duplicate lines are merged')});
test('order tracking by code and by email',async()=>{
 const zone=(await j('/api/config')).d.zones[0].id,o=await order([{id:7,qty:1}],{zone});
 const byCode=await j(`/api/order-status?id=${o.d.id}&code=${o.d.code}`);assert.equal(byCode.s,200);assert.equal(byCode.d.events[0].status,'pending');
 assert.equal((await j(`/api/order-status?id=${o.d.id}&email=JANE@example.com`)).s,200);
 assert.equal((await j(`/api/order-status?id=${o.d.id}&email=other@example.com`)).s,404)});
test('admin status workflow, cash collected, cancel restocks',async()=>{
 const h=await H(),zone=(await j('/api/config')).d.zones[0].id,o=await order([{id:8,qty:1}],{zone}),put=(id,s)=>j('/api/admin/orders/'+id,{method:'PUT',headers:h,body:{status:s}});
 for(const s of['processing','shipped','fulfilled'])assert.equal((await put(o.d.id,s)).s,200);
 const t=(await j(`/api/order-status?id=${o.d.id}&code=${o.d.code}`)).d;assert.equal(t.status,'fulfilled');assert.equal(t.pay_status,'paid');assert.equal(t.events.length,4);
 const before=stock(9),x=await order([{id:9,qty:3}],{zone});assert.equal(stock(9),before-3);
 assert.equal((await put(x.d.id,'cancelled')).s,200);assert.equal(stock(9),before);assert.equal((await put(x.d.id,'processing')).s,400);
 assert.equal((await j('/api/admin/orders')).s,401)});
test('online payment (demo provider): success, failure, and unpaid orders cannot be fulfilled',async()=>{
 const h=await H(),zone=(await j('/api/config')).d.zones[0].id,go=(ref,res)=>fetch(`${base}/api/pay/demo?ref=${ref}&result=${res}`,{redirect:'manual'});
 const o=await order([{id:10,qty:1}],{zone,method:'online'});assert.match(o.d.pay_url,/^\/pay\/demo\?ref=EXP-/);
 const ref=o.d.pay_url.split('ref=')[1];
 assert.equal((await j('/api/admin/orders/'+o.d.id,{method:'PUT',headers:h,body:{status:'processing'}})).s,400);
 const r=await go(ref,'success');assert.equal(r.status,302);assert.match(r.headers.get('location'),/paid$/);
 assert.equal(db.prepare('SELECT pay_status FROM orders WHERE id=?').get(o.d.id).pay_status,'paid');
 const before=stock(5),f=await order([{id:5,qty:2}],{zone,method:'online'});assert.equal(stock(5),before-2);
 await go(f.d.pay_url.split('ref=')[1],'fail');assert.equal(stock(5),before);assert.equal(db.prepare('SELECT status FROM orders WHERE id=?').get(f.d.id).status,'cancelled')});
test('password reset flow',async()=>{
 await j('/api/forgot',{method:'POST',body:{email:'sam@example.com'}});
 const mail=notify.outbox.filter(m=>/reset/i.test(m.subject)).pop(),token=mail.text.match(/#\/reset\/(\w+)/)[1];
 assert.equal((await j('/api/reset',{method:'POST',body:{token,password:'short'}})).s,400);
 assert.equal((await j('/api/reset',{method:'POST',body:{token,password:'brandnewpass1'}})).s,200);
 assert.equal((await j('/api/login',{method:'POST',body:{email:'sam@example.com',password:'longenough1'}})).s,401);
 assert.equal((await j('/api/login',{method:'POST',body:{email:'sam@example.com',password:'brandnewpass1'}})).s,200);
 assert.equal((await j('/api/reset',{method:'POST',body:{token,password:'anotherpass12'}})).s,400,'token is single use')});
test('uploads accept images only and keep the first as cover',{skip:!require('multer').MulterError},async()=>{
 const h=await H(),fd=new FormData();fd.append('name','Test Phone');fd.append('price','10');fd.append('description','x');fd.append('order',JSON.stringify(['new:0','new:1']));
 fd.append('images',new Blob([Buffer.from([137,80,78,71])],{type:'image/png'}),'a.png');fd.append('images',new Blob(['<script>alert(1)</script>'],{type:'text/html'}),'evil.html');
 const r=await j('/api/admin/products',{method:'POST',headers:h,body:fd});assert.equal(r.s,200);
 const p=(await j('/api/products')).d.find(x=>x.id===r.d.id);assert.equal(p.images.length,1);assert.match(p.images[0],/\.png$/);
 const img=await fetch(base+p.images[0]);assert.equal(img.status,200);assert.equal(img.headers.get('x-content-type-options'),'nosniff')});
test('settings and database backup',async()=>{
 const h=await H(),b=await fetch(base+'/api/admin/backup',{headers:h});assert.equal(b.status,200);
 assert.equal(Buffer.from(await b.arrayBuffer()).subarray(0,15).toString(),'SQLite format 3')});
test('security headers and admin brute-force lockout',async()=>{
 const r=await fetch(base+'/');assert.equal(r.headers.get('x-frame-options'),'DENY');assert.ok(r.headers.get('content-security-policy'));assert.equal(r.headers.get('x-powered-by'),null);
 let locked=false;for(let i=0;i<15&&!locked;i++)locked=(await j('/api/admin/login',{method:'POST',body:{password:'nope'+i}})).s===429;assert.ok(locked)});
