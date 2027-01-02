const FROM='agent_site@nicuolah.com';
const TO='olahnicu@gmail.com';
const SEG=new Set(['freelancer','companie','ghid']);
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
if(!raw||raw.length>30000)return J({ok:false,error:'bad_size'},413);
let d;try{d=JSON.parse(raw)}catch{return J({ok:false,error:'bad_json'},400)}
if(!d||typeof d!=='object'||Array.isArray(d))return J({ok:false,error:'bad_json'},400);
if(C(d.firma_site,200)||C(d.website,200))return J({ok:true});
const f={};
for(const k of ['segment','nume','prenume','email','telefon','canal_preferat','domeniu_sau_firma','sarcina_proces','timp_saptamanal','termen','rol','marime_echipa','frecventa','rol_decizie','utilizare_ai','categorie','stadiu','limba','pagina','referrer','utm_source','utm_medium','utm_campaign','versiune_formular','trimis_la'])f[k]=C(d[k],k==='sarcina_proces'?3000:400);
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
const lab={freelancer:'Freelancer / profesionist independent',companie:'Companie',ghid:'Cerere ghid gratuit'};
const yn=v=>v===true?'Da':'Nu';
const L=[['Tip cerere',lab[f.segment]],['Nume',f.nume],['Prenume',f.prenume],['Email',f.email],['Telefon',f.telefon],['Canal preferat',f.canal_preferat],['Domeniu / firma',f.domeniu_sau_firma],['Nevoia / sarcina sau procesul repetitiv',f.sarcina_proces],['Timp saptamanal',f.timp_saptamanal],['Frecventa',f.frecventa],['Termen',f.termen],['Rol',f.rol],['Marime echipa',f.marime_echipa],['Rol decizie',f.rol_decizie],['Utilizare AI',f.utilizare_ai],['Scor',d.scor],['Categorie',f.categorie],['Stadiu',f.stadiu],['Taguri',Array.isArray(d.taguri)?d.taguri.join(', '):C(d.taguri,400)],['Consimtamant raspuns',yn(d.consimtamant_raspuns)],['Newsletter',yn(d.consimtamant_newsletter)],['Limba paginii',f.limba],['Pagina',f.pagina],['Referrer',f.referrer],['UTM source',f.utm_source],['UTM medium',f.utm_medium],['UTM campaign',f.utm_campaign],['Versiune formular',f.versiune_formular],['Trimis la (client)',f.trimis_la]];
const text='Mesaj nou din formularul nicuolah.com\n\n'+L.filter(x=>x[1]!==''&&x[1]!==undefined&&x[1]!==null).map(x=>x[0]+': '+x[1]).join('\n')+'\nData server (UTC): '+new Date().toISOString();
try{const r=await env.EMAIL.send({from:{email:FROM,name:'Formular nicuolah.com'},to:[TO],replyTo:f.email,subject:'[Formular nicuolah.com] '+lab[f.segment]+' - '+f.nume,text});return J({ok:true,messageId:r&&r.messageId?r.messageId:null})}catch(e){console.error('email_send_failed',e&&e.code?e.code:'unknown');return J({ok:false,error:'send_failed'},502)}
}};
