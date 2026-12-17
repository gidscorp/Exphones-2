// Email (SMTP via nodemailer) and SMS (Africa's Talking). Both are optional: if not configured they just log.
const E=process.env;let tx=null;
try{if(E.SMTP_HOST){const m=require('nodemailer');tx=m.createTransport({host:E.SMTP_HOST,port:+E.SMTP_PORT||587,secure:+E.SMTP_PORT===465,auth:E.SMTP_USER?{user:E.SMTP_USER,pass:E.SMTP_PASS}:undefined})}}catch(e){console.error('SMTP setup failed:',e.message)}
const outbox=[];
const tpl=(name,body)=>`<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;line-height:1.5"><h2 style="color:#2447f5">${name}</h2>${body}<hr><small style="color:#888">${name}</small></div>`;
async function email(to,subject,html,text=''){
 if(!to)return;outbox.push({to,subject,text});if(outbox.length>50)outbox.shift();
 if(!tx){console.log(`[email not sent: SMTP not configured] to=${to} subject="${subject}" ${text}`);return}
 try{await tx.sendMail({from:E.SMTP_FROM||E.SMTP_USER,to,subject,html,text})}catch(e){console.error('Email failed:',e.message)}
}
const phone=p=>{p=String(p||'').replace(/[\s()-]/g,'');if(p.startsWith('+'))return p;if(!E.SMS_COUNTRY_CODE)return p;return p.startsWith('0')?E.SMS_COUNTRY_CODE+p.slice(1):/^\d{9,15}$/.test(p)?E.SMS_COUNTRY_CODE+p:p};
async function sms(to,message){
 const n=phone(to);if(!E.AT_API_KEY||!E.AT_USERNAME||!/^\+\d{8,15}$/.test(n))return;
 try{const r=await fetch(E.AT_SANDBOX==='1'?'https://api.sandbox.africastalking.com/version1/messaging':'https://api.africastalking.com/version1/messaging',
  {method:'POST',headers:{apiKey:E.AT_API_KEY,Accept:'application/json','Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({username:E.AT_USERNAME,to:n,message}).toString()});
  if(!r.ok)console.error('SMS failed with status',r.status)}catch(e){console.error('SMS failed:',e.message)}
}
module.exports={email,sms,tpl,outbox};
