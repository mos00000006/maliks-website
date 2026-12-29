(()=>{
 const entry=document.querySelector('#pb-member'),host=document.createElement('div');
 document.body.append(host);
 const root=host.attachShadow({mode:'open'});
 root.innerHTML=`<style>
*{box-sizing:border-box}
dialog{margin:auto;padding:0;border:0;border-radius:20px;color:#082b4b;background:white;width:min(408px,calc(100vw - 28px));max-width:none;max-height:calc(100dvh - 28px);overflow:auto;overscroll-behavior:contain;box-shadow:0 20px 80px #00183340;font:15px/1.4 var(--mk-body,Arial,sans-serif)}
dialog::backdrop{background:rgb(3 27 52 / .56);backdrop-filter:blur(4px)}
header{display:flex;align-items:center;gap:10px;padding:18px 24px 0;border-top:4px solid #ffd000}
header img{width:36px;height:36px}
h2,h3,p{margin:0}
h2{font-size:16px;letter-spacing:-.45px}h3{font:800 24px/1.2 var(--mk-title,Arial,sans-serif);letter-spacing:-.9px}
form{padding:17px 25px 21px;display:grid;grid-template-columns:minmax(0,1fr);gap:14px}
p,small,details{color:#506579;overflow-wrap:anywhere}h3+p{margin-top:-7px}p{font-size:14px}
button,input{font:inherit;border-radius:10px;padding:11px 14px;width:100%;border:1px solid #c3d4e1;color:#092c4e;background:white}
button{font-weight:750;cursor:pointer}button:hover{background:#eef6fd}button:disabled{opacity:.6}button[type=submit]{background:#ffd400;border:0;min-height:46px}button[type=submit]:hover{background:#ffca00}
input{margin-top:6px;font-size:16px;font-weight:450;background:#f8fbfe}input:focus,button:focus-visible,summary:focus-visible{outline:2px solid #0866af;outline-offset:2px}
label{font-weight:700;font-size:14px}header button{margin-left:auto;width:36px;height:36px;padding:0;background:#f1f5f9;font-size:22px;border:none;border-radius:50%}
article{display:grid;gap:4px;padding:12px;background:#eff6fb;margin:6px 0;border-radius:10px;overflow-wrap:anywhere;font-weight:700}article br{display:none}small{font-weight:450}
#msg:not(:empty){display:block;padding:0 24px 18px;color:#9c3616;font-size:14px}#remove{color:#962927;font-size:14px;border:none}
details{font-size:13px;border-top:1px solid #e6edf4;padding-top:12px}summary{cursor:pointer;font-weight:600}details[open] summary{margin-bottom:8px}
.guest{border:0;color:#075da3;padding:6px;font-size:14px;margin:-5px 0}
@media(max-height:500px){header{padding-top:8px}form{gap:10px;padding:10px 20px}h3{font-size:20px}}
</style><dialog aria-labelledby="ttl"><header><img src="/powerbuild-logo.png" alt=""><h2 id="ttl">My PowerBuild</h2><button type="button" aria-label="Close">×</button></header><form></form><div id="msg" role="status"></div></dialog>
`;
 const $=s=>root.querySelector(s),dialog=$('dialog'),form=$('form'),msg=$('#msg');
 let token='',challenge='',profile=null,busy=false;
 const api='https://maliks-sales-assistant.moyanamoses006.workers.dev/account';
 function clear(){token='';profile=null;challenge='';entry.title='Register or sign in';entry.setAttribute('aria-label',entry.title);entry.querySelector('span').textContent='Sign in / Register'}
 clear();
 window.pbMember={attach(f){if(token)f.set('session',token)},name(){return profile?.name||''}};
 async function request(action,data={}){
 const res=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,token,...data}),signal:AbortSignal.timeout(16000)});
 const out=await res.json();
 if(res.status===401){clear();start()}
 if(!res.ok)throw Error(out.error||'Please try again.');
 return out;
 }
 async function run(task){
 if(busy)return;
 busy=true;msg.textContent='Please wait…';
 try{await task();msg.textContent=''}catch(e){msg.textContent=e.message}finally{busy=false}
 }
 function start(){
 form.innerHTML=`<h3>Sign in or register</h3><p>Track your quotes in one place. We’ll send a sign-in code to your email.</p><label>Email address<input type="email" required autocomplete="email" maxlength="254" placeholder="you@example.com"></label><button type="submit">Email me a code</button><button class="guest" type="button">Continue as guest</button><details><summary>How we use your details</summary>If you’re new, verifying your email creates an account. We store your email, optional name and quote links. Resend delivers the code. You can delete your profile at any time.</details>`;
 $('form button[type=button]').onclick=()=>dialog.close();
 form.onsubmit=e=>{e.preventDefault();run(async()=>{
 const email=$('input').value.trim();
 challenge=(await request('start',{email})).challenge;
 form.innerHTML=`<h3>Check your email</h3><p></p><label>8-digit code<input required pattern="[0-9]{8}" maxlength="8" inputmode="numeric" autocomplete="one-time-code"></label><button type="submit">Verify and continue</button><button type="button">Change email or request a new code</button>`;
 $('p').textContent='Enter the code sent to '+email+' within 10 minutes.';
 $('form button[type=button]').onclick=()=>{if(!busy){msg.textContent='';start()}};
 form.onsubmit=e=>{e.preventDefault();run(async()=>{token=(await request('verify',{challenge,code:$('input').value})).token;await home()})}
 })}
 }
 async function home(data){
 profile=data||await request('me');
 entry.title='My account';entry.setAttribute('aria-label',entry.title);entry.querySelector('span').textContent='My account';
 form.innerHTML=`<p></p><label>Your name<input autocomplete="name" maxlength="80" required placeholder="Name for quote requests"></label><button type="submit">Save name</button><h3>My quotes</h3><small>Tracked requests sent while signed in appear here for 90 days. Keep your private code for guest tracking.</small><section></section><button type="button" id="refresh">Refresh status</button><button type="button" id="out">Sign out</button><button type="button" id="remove">Delete my account</button>`;
 $('p').textContent=profile.email;$('input').value=profile.name;
 if(!profile.rows.length)$('section').textContent='No tracked quotes yet.';
 for(const row of profile.rows){
 const card=document.createElement('article'),details=document.createElement('small');
 card.textContent=row.ref+' · '+row.status;
 details.textContent=[row.branch,new Date(row.updated).toLocaleDateString('en-ZA')].filter(Boolean).join(' · ');
 card.append(document.createElement('br'),details);$('section').append(card);
 }
 form.onsubmit=e=>{e.preventDefault();run(async()=>{await home(await request('save',{name:$('input').value}));$('button[type=submit]').textContent='Name saved'})};
 $('#refresh').onclick=()=>run(()=>home());
 $('#out').onclick=()=>run(async()=>{try{await request('logout')}finally{clear();start();dialog.close()}});
 $('#remove').onclick=()=>{if(confirm('Delete your profile and quote links? Requests already sent to sales and their tracking records remain.'))run(async()=>{await request('remove');clear();start();dialog.close()})};
 }
 form.noValidate=true;
 form.addEventListener('submit',e=>{
 const field=$('input');
 if(!field||field.checkValidity()&&field.value.trim())return;
 e.preventDefault();e.stopImmediatePropagation();
 msg.textContent=field.type==='email'?'Enter a valid email address.':field.inputMode==='numeric'?'Enter the eight digits from your email.':'Enter your name.';
 field.setAttribute('aria-invalid','true');field.focus();
 },true);
 form.oninput=e=>{e.target.removeAttribute('aria-invalid');if(!busy)msg.textContent=''};
 $('header button').onclick=()=>dialog.close();
 function open(){
 if(!busy){msg.textContent='';if(token){form.replaceChildren();run(()=>home())}else if(!challenge)start()}
 if(!dialog.open)dialog.showModal();
 }
 entry.onclick=open;document.querySelector('#member-help').onclick=open;
})();
