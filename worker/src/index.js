const FROM='agent_site@nicuolah.com';
const TO='olahnicu@gmail.com';
const SEG=new Set(['freelancer','companie','ghid']);
const CON=new Set(['email','telefon','whatsapp','videocall']);
const J=(b,s=200)=>new Response(JSON.stringify(b),{status:s,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}});
const C=(v,m)=>{if(Array.isArray(v))v=v.join(', ');return typeof v==='string'?v.trim().slice(0,m):''};
export default{async fetch(req,env){
const url=new URL(req.url);
if(url.pathname!=='/api/contact')return J({ok:false,error:'not_found'},404);
if(req.method!=='POST')return J({ok:false,error:'method_not_allowed'},405);
const o=req.headers.get('Origin');
if(o&&o!=='https://nicuolah.com'&&o!=='https://www.nicuolah.com')return J({ok:false,error:'bad_origin'},403);
if(!(req.headers.get('Content-Type')||'').includes('application/json'))return J({ok:false,error:'bad_content_type'},415);
const raw=await req.text();
if(!raw||raw.length>20000)return J({ok:false,error:'bad_size'},413);
let d;try{d=JSON.parse(raw)}catch{return J({ok:false,error:'bad_json'},400)}
if(!d||typeof d!=='object'||Array.isArray(d))return J({ok:false,error:'bad_json'},400);
if(C(d.firma_site,200)||C(d.website,200))return J({ok:true});
const f={segment:C(d.segment,30),prenume:C(d.prenume,80),nume:C(d.nume,80),email:C(d.email,254).toLowerCase(),domeniu:C(d.domeniu,160),task:C(d.task,2000),frecventa:C(d.frecventa,120),firma:C(d.firma,160),rol:C(d.rol,120),persoane:C(d.persoane,60),urgenta:C(d.urgenta,120),contact:C(d.contact,30),telefon:C(d.telefon,40),pagina:C(d.pagina,300),limba:C(d.limba,10)};
if(!f.limba)f.limba=f.pagina.includes('/en/')?'en':f.pagina.includes('/es/')?'es':'ro';
const miss=[];
if(!SEG.has(f.segment))miss.push('segment');
if(!f.prenume)miss.push('prenume');
if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email))miss.push('email');
if(!f.domeniu)miss.push('domeniu');
if(f.segment==='freelancer'&&!f.task)miss.push('task');
if(f.segment==='companie'&&!f.firma)miss.push('firma');
if(f.segment!=='ghid'&&!CON.has(f.contact))miss.push('contact');
if((f.contact==='telefon'||f.contact==='whatsapp')&&f.telefon.replace(/\D/g,'').length<7)miss.push('telefon');
if(f.telefon&&!/^[+0-9][0-9\s().-]{5,}$/.test(f.telefon))miss.push('telefon');
if(d.consent!==true)miss.push('consent');
if(f.pagina&&!f.pagina.startsWith('https://nicuolah.com/'))miss.push('pagina');
if(miss.length)return J({ok:false,error:'incomplete',fields:[...new Set(miss)]},400);
const lab={freelancer:'Freelancer / profesionist independent',companie:'Companie',ghid:'Cerere ghid gratuit'};
const text=['Mesaj nou din formularul nicuolah.com','','Tip cerere: '+lab[f.segment],'Prenume: '+f.prenume,'Nume: '+(f.nume||'-'),'Email: '+f.email,'Telefon: '+(f.telefon||'-'),'Firma: '+(f.firma||'-'),'Rol: '+(f.rol||'-'),'Domeniu: '+f.domeniu,'Nevoia / task repetitiv: '+(f.task||'-'),'Frecventa / timp: '+(f.frecventa||'-'),'Persoane implicate: '+(f.persoane||'-'),'Urgenta: '+(f.urgenta||'-'),'Contact preferat: '+(f.contact||'-'),'Newsletter: '+(d.newsletter===true?'Da':'Nu'),'Consimtamant prelucrare: Da','Limba paginii: '+f.limba,'Pagina: '+(f.pagina||'-'),'Data (UTC): '+new Date().toISOString()].join('\n');
try{const r=await env.EMAIL.send({from:{email:FROM,name:'Formular nicuolah.com'},to:[TO],replyTo:f.email,subject:'[Formular nicuolah.com] '+lab[f.segment]+' - '+f.prenume+(f.nume?' '+f.nume:''),text});return J({ok:true,messageId:r&&r.messageId?r.messageId:null})}catch(e){console.error('email_send_failed',e&&e.code?e.code:'unknown');return J({ok:false,error:'send_failed'},502)}
}};
