const FROM='agent_site@nicuolah.com';
const TO='olahnicu@gmail.com';
const GUIDE='https://nicuolah.com/ghid-unde-poate-intra-ai-in-munca-ta.pdf';
const SEG=new Set(['freelancer','companie','ghid']);
const J=(b,s=200)=>new Response(JSON.stringify(b),{status:s,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}});
const C=(v,m)=>{if(Array.isArray(v))v=v.join(', ');return typeof v==='string'?v.trim().slice(0,m):''};
const esc=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function autoreply(env,f){
if(!env.RESEND_API_KEY)throw new Error('RESEND_API_KEY missing');
const lang=['ro','en','es'].includes(f.limba)?f.limba:'ro';
const name=f.prenume||f.nume;
const ghid=f.segment==='ghid';
const T={
ro:{subject:ghid?'Ghidul tău: Unde poate intra AI în munca ta?':'Am primit cererea ta — nicuolah.com',hi:'Salut, '+name+'!',confirm:'Îți confirm că am primit cererea trimisă prin formularul de pe nicuolah.com.',guide:'Poți descărca ghidul „Unde poate intra AI în munca ta?” de aici:',next:ghid?'Dacă vrei, după ce îl parcurgi, îmi poți răspunde la acest email și stabilim o discuție telefonică despre situația ta concretă, planul posibil și prețul.':'Te voi contacta telefonic pentru a discuta situația ta concretă, planul posibil și prețul. Nu îți promit un rezultat anume înainte de această discuție.',sign:'Cu bine,\nNicu Olah\nnicuolah.com'},
en:{subject:ghid?'Your guide: Where can AI fit into your work?':'We received your request — nicuolah.com',hi:'Hello, '+name+'!',confirm:'This confirms that I received the request you sent through the form on nicuolah.com.',guide:'You can download the guide “Where can AI fit into your work?” here:',next:ghid?'If you like, after reading it, reply to this email and we can arrange a phone call about your specific situation, a possible plan and the price.':'I will contact you by phone to discuss your specific situation, a possible plan and the price. I make no promise about a specific outcome before that discussion.',sign:'Best regards,\nNicu Olah\nnicuolah.com'},
es:{subject:ghid?'Tu guía: ¿Dónde puede entrar la IA en tu trabajo?':'Recibimos tu solicitud — nicuolah.com',hi:'¡Hola, '+name+'!',confirm:'Te confirmo que recibí la solicitud enviada mediante el formulario de nicuolah.com.',guide:'Puedes descargar la guía «¿Dónde puede entrar la IA en tu trabajo?» aquí:',next:ghid?'Si quieres, después de leerla, responde a este correo y concertamos una llamada sobre tu situación concreta, el plan posible y el precio.':'Te contactaré por teléfono para hablar de tu situación concreta, el plan posible y el precio. No prometo ningún resultado concreto antes de esa conversación.',sign:'Un saludo,\nNicu Olah\nnicuolah.com'}}[lang];
const text=[T.hi,'',T.confirm,...(ghid?['',T.guide,GUIDE]:[]),'',T.next,'',T.sign].join('\n');
const html='<p>'+esc(T.hi)+'</p><p>'+esc(T.confirm)+'</p>'+(ghid?'<p>'+esc(T.guide)+'<br><a href="'+GUIDE+'">'+GUIDE+'</a></p>':'')+'<p>'+esc(T.next)+'</p><p>'+esc(T.sign).replace(/\n/g,'<br>')+'</p>';
const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{'Authorization':'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({from:'Nicu Olah <'+FROM+'>',to:[f.email],reply_to:TO,subject:T.subject,text,html})});
if(!r.ok)throw new Error('Resend '+r.status+': '+(await r.text()).slice(0,300));
}
export default{async fetch(req,env){
const url=new URL(req.url);
if(url.pathname!=='/api/contact')return J({ok:false,error:'not_found'},404);
if(req.method!=='POST')return J({ok:false,error:'method_not_allowed'},405);
const o=req.headers.get('Origin');
if(o&&o!=='https://nicuolah.com'&&o!=='https://www.nicuolah.com')return J({ok:false,error:'bad_origin'},403);
if(!(req.headers.get('Content-Type')||'').includes('application/json'))return J({ok:false,error:'bad_content_type'},415);
const raw=await req.text();
if(!raw||raw.length>30000)return J({ok:false,error:'bad_size'},413);
let d;try{d=JSON.parse(raw)}catch{return J({ok:false,error:'bad_json'},400)}
if(!d||typeof d!=='object'||Array.isArray(d))return J({ok:false,error:'bad_json'},400);
if(C(d.firma_site,200)||C(d.website,200))return J({ok:true});
const f={};
for(const k of ['segment','nume','prenume','email','telefon','canal_preferat','domeniu_sau_firma','sarcina_proces','timp_saptamanal','termen','rol','marime_echipa','frecventa','rol_decizie','utilizare_ai','categorie','stadiu','pagina','limba','referrer','utm_source','utm_medium','utm_campaign','utm_term','utm_content','versiune_formular','trimis_la_client'])f[k]=C(d[k],500);
f.email=f.email.toLowerCase();
if(!f.limba)f.limba=f.pagina.includes('/en/')?'en':f.pagina.includes('/es/')?'es':'ro';
const miss=[];
if(!SEG.has(f.segment))miss.push('segment');
if(!f.nume)miss.push('nume');
if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email))miss.push('email');
if(f.segment!=='ghid'){
for(const k of ['domeniu_sau_firma','sarcina_proces','termen','canal_preferat'])if(!f[k])miss.push(k);
if(!['email','telefon'].includes(f.canal_preferat))miss.push('canal_preferat');
if(f.canal_preferat==='telefon'&&f.telefon.replace(/\D/g,'').length<9)miss.push('telefon');
if(d.consimtamant_raspuns!==true&&d.consent!==true)miss.push('consimtamant_raspuns');
}
if(f.segment==='freelancer'&&!f.timp_saptamanal)miss.push('timp_saptamanal');
if(f.segment==='companie')for(const k of ['rol','marime_echipa','frecventa','rol_decizie'])if(!f[k])miss.push(k);
if(f.telefon&&!/^[+0-9][0-9\s().-]{5,}$/.test(f.telefon))miss.push('telefon');
if(f.pagina&&!f.pagina.startsWith('https://nicuolah.com/'))miss.push('pagina');
if(miss.length)return J({ok:false,error:'incomplete',fields:[...new Set(miss)]},400);
const lab={freelancer:'Profesionist independent',companie:'Companie / echipă',ghid:'Ghid gratuit'};
const yn=v=>v===true?'Da':v===false?'Nu':'—';
const L=[['Tip cerere',lab[f.segment]],['Nume',f.nume],['Prenume',f.prenume],['Email',f.email],['Telefon',f.telefon],['Canal preferat',f.canal_preferat],['Domeniu / firmă',f.domeniu_sau_firma],['Sarcină / proces',f.sarcina_proces],['Timp consumat săptămânal',f.timp_saptamanal],['Termen',f.termen],['Rol',f.rol],['Mărime echipă',f.marime_echipa],['Frecvență proces',f.frecventa],['Rol în decizie',f.rol_decizie],['Utilizare AI acum',f.utilizare_ai],['Categorie lucru',f.categorie],['Stadiu',f.stadiu],['Pagină sursă',f.pagina],['Limbă',f.limba],['Referrer',f.referrer],['UTM source',f.utm_source],['UTM medium',f.utm_medium],['UTM campaign',f.utm_campaign],['UTM term',f.utm_term],['UTM content',f.utm_content],['Versiune formular',f.versiune_formular],['Trimis la (client)',f.trimis_la_client],['Consimțământ răspuns',yn(d.consimtamant_raspuns??d.consent)],['Consimțământ noutăți',yn(d.consimtamant_noutati)],['Primit de server',new Date().toISOString()]];
const text=['Mesaj nou din formularul nicuolah.com','',...L.filter(([,v])=>v).map(([k,v])=>k+': '+v),...(C(d.mesaj,3000)?['','Mesaj:',C(d.mesaj,3000)]:[])].join('\n');
try{const r=await env.EMAIL.send({from:{email:FROM,name:'Formular nicuolah.com'},to:[TO],replyTo:f.email,subject:'Formular nicuolah.com — '+f.segment+' — '+f.nume,text});try{await autoreply(env,f)}catch(e){console.error('autoreply_failed',e&&e.message?e.message:e)}return J({ok:true,messageId:r?.messageId||null})}catch(e){console.error('contact_send_failed',e);return J({ok:false,error:'send_failed'},502)}
}};
