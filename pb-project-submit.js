/* Phase 21.5 - unified website quotation intake. Requires Phase 18. */
(() => {
  'use strict';
  const tag = document.currentScript;
  const siteKey = tag?.dataset.sitekey?.trim() || '';
  const endpoint = 'https://maliks-group-hub.moyanamoses006.workers.dev/api/ecommerce/website-quotation-intake';
  if (!siteKey || siteKey === 'PASTE_YOUR_PUBLIC_SITE_KEY_HERE') { console.warn('PowerBuild: configure the public Turnstile site key.'); return; }
  const $ = id => document.getElementById(id);
  const v = id => $(id)?.value?.trim() || '';
  const t = id => $(id)?.textContent?.trim() || '';
  const text = node => node?.textContent?.trim() || '';
  const label = 'Send Quotation to PowerBuild';
  const lines = arr => arr.filter(Boolean).join('\n');
  const pair = (name, value) => value ? `${name}: ${value}` : '';
  const sourceNote = (name, notes = '') => lines([`Source: ${name}`, notes]);
  function quoteItems() {
    const box = $('quoteItems');
    if (!box || !(Number(t('quoteItemTotal')) > 0)) return '';
    const clone = box.cloneNode(true);
    const actual = [...box.querySelectorAll('input,select,textarea')];
    [...clone.querySelectorAll('input,select,textarea')].forEach((el,i) => {
      const live = actual[i];
      el.replaceWith(document.createTextNode(live && !['checkbox','radio','hidden'].includes(live.type) ? ` ${live.getAttribute('aria-label') || (live.type === 'number' ? 'Qty' : 'Value')}: ${live.value} ` : ''));
    });
    clone.querySelectorAll('button,svg,script,style,img,iframe,video,audio').forEach(el=>el.remove());
    // Attach briefly offscreen to obtain rendered line breaks, without exposing it to users.
    clone.removeAttribute('id'); clone.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));
    clone.setAttribute('aria-hidden','true'); clone.inert=true;
    clone.style.cssText='position:fixed;left:-100000px;top:0;width:600px;pointer-events:none';
    document.body.append(clone); const result=clone.innerText.trim(); clone.remove();
    return result || box.innerText.trim();
  }
  function openReview(data) {
    const trigger=$('pbqr-trigger'), dialog=$('pbqr-dialog');
    if (!trigger || !dialog) { alert('Quotation form unavailable. Please use your existing email or WhatsApp option.'); return; }
    if (dialog.open) return;
    trigger.click();
    if (!dialog.open) return;
    const set=(id,value)=>{if (value != null && $(id)) $(id).value=String(value);};
    set('pbqr-name',data.name||window.pbMember?.name()||''); set('pbqr-phone',data.phone);
    if (data.branch && [...$('pbqr-branch').options].some(o=>o.value===data.branch)) set('pbqr-branch',data.branch);
    if (data.type==='Collection'||data.type==='Delivery') set('pbqr-type',data.type);
    $('pbqr-type').dispatchEvent(new Event('change',{bubbles:true}));
    set('pbqr-address',data.address); set('pbqr-date',data.date);
    set('pbqr-items',data.materials ?? quoteItems());
    const notes=sourceNote(data.source,data.notes);
    if (notes.length>500) {
      set('pbqr-notes',`Source: ${data.source} (additional details below materials)`);
      set('pbqr-items',lines([v('pbqr-items'),'','ADDITIONAL DETAILS',notes]));
    } else set('pbqr-notes',notes);
    $('pbqr-status').textContent='Check all material descriptions and quantities, enter your contact details and review before submitting. No request has been sent.';
  }
  function addButton(anchor,id,collect,before=false) {
    if (!anchor || $(id)) return;
    const b=document.createElement('button'); b.id=id; b.type='button'; b.className='pb21-quote-button'; b.textContent=label;
    b.addEventListener('click',()=>{try{const data=collect(); if(data)openReview(data);}catch{alert('Could not import this selection. Please prepare your quotation manually from the quotation list.');}});
    if(before)anchor.before(b);else anchor.append(b);
  }
  function installEntries() {
    const review=$('pbqr-review'); if(!review) return;
    const trigger=$('pbqr-trigger');
    if (trigger && !trigger.dataset.pb21Bound) {
      trigger.dataset.pb21Bound='1';trigger.textContent=label;trigger.classList.add('pb21-quote-button');
      trigger.addEventListener('click',()=>{if(!$('pbqr-dialog')?.open)return;const items=quoteItems();if(items)$('pbqr-items').value=items;$('pbqr-notes').value='Source: Main quotation list';});
      trigger.parentElement.prepend(trigger);
    }
    addButton(document.querySelector('#quote-help .quote-help-actions'),'pb21-general',()=>({source:'General quotation enquiry',materials:''}));
    addButton($('modalAddQuote'),'pb21-product',()=>({source:'Product catalogue',materials:lines([t('productModalTitle'),t('productModalCode'),'Quantity: 1 (please confirm or edit)'])}),true);
    addButton(document.querySelector('#pbwa-form button[type="submit"]'),'pb21-whatsapp',()=>({source:'WhatsApp quotation window',name:v('pbwa-name'),phone:v('pbwa-phone'),branch:v('pbwa-branch'),type:v('pbwa-type'),address:v('pbwa-address'),date:v('pbwa-date'),materials:v('pbwa-products')||quoteItems(),notes:v('pbwa-notes')}),true);
    const trade=()=>{if(!v('pbt-materials')){alert('Enter materials and quantities first.');return null;}return {source:'Contractor & Trade Centre',name:v('pbt-name'),phone:v('pbt-phone'),branch:v('pbt-branch'),type:v('pbt-delivery'),date:v('pbt-date'),address:v('pbt-delivery')==='Delivery'?v('pbt-location'):'',materials:lines([v('pbt-materials'),'','PROJECT DETAILS',pair('Company',v('pbt-company')),pair('Email',v('pbt-email')),pair('Project type',v('pbt-type')),pair('Location',v('pbt-location')),pair('Project stage',v('pbt-stage')),pair('Requested fulfilment',v('pbt-delivery'))]),notes:v('pbt-notes')};};
    addButton(document.querySelector('#pbt-form button[type="submit"]'),'pb21-trade',trade,true);
    addButton($('pbt-send-email'),'pb21-trade-reviewed',trade,true);
    addButton($('pbcalc-copy'),'pb21-calculator',()=>{if($('pbcalc-copy').disabled){alert('Enter valid dimensions before requesting a quotation.');return null;}return {source:'Material calculator',materials:lines([text(document.querySelector('.pbcalc-tab.selected'))||'Material estimate',t('pbcalc-result'),t('pbcalc-details'),'Subject to final measurement and stock verification.'])};},true);
    addButton($('pbpr-copy'),'pb21-project',()=>{const rows=[...document.querySelectorAll('#pbpr-items .pbpr-item')]; const items=rows.filter(row=>!row.querySelector('input[type="checkbox"]')?.checked).map(row=>{const name=row.querySelector('.pbpr-item-name');return lines([text(name),`Quantity: ${row.querySelector('input[type="number"]')?.value||'Confirm'} ${row.querySelector('input[type="text"]')?.value||''}`]);});if(!items.length){alert('No outstanding materials. Add material requirements first.');return null;}return {source:'Building project list',materials:lines([pair('Project',$('pbpr-select')?.selectedOptions[0]?.textContent),...items,'Review outstanding materials and quantities.'])};},true);
    addButton($('pbrd-email'),'pb21-room',()=>({source:'Interactive room designer',branch:v('pbrd-branch'),materials:lines([pair('Feature wall colour',t('pbrd-colour-name')),pair('Dimensions',`${v('pbrd-length')} m × ${v('pbrd-width')} m`),t('pbrd-area'),t('pbrd-tiles'),'Selected products:',...[...document.querySelectorAll('#pbrd-products input:checked')].map(el=>text(el.closest('label'))),'Confirm required quantities before submission.']),notes:v('pbrd-notes')}),true);
  }
  function init() {
    const review=$('pbqr-review'), dialog=$('pbqr-dialog');
    if (!review||!dialog||$('pb21-submit')) return false;
    const css=document.createElement('style');css.textContent=`.pb21-quote-button{display:inline-flex;justify-content:center;align-items:center;min-height:44px;max-width:100%;padding:12px 16px;border:1px solid #D4A017;border-radius:8px;background:#FFD200;color:#0A2A3F;font:inherit;font-size:14px;font-weight:800;cursor:pointer;text-align:center;white-space:normal}.pb21-quote-button:disabled{opacity:.6;cursor:not-allowed}#pb21-box{margin:14px 0;padding:12px;border:1px solid #D4A017;border-radius:8px;overflow-wrap:anywhere}#pb21-submit{width:100%}#pb21-status{font-size:13px;line-height:1.6;white-space:pre-wrap}#pb21-widget{margin-top:10px;max-width:100%}@media print{.pb21-quote-button,#pb21-box{display:none!important}}`;
    document.head.append(css);
    const box=document.createElement('div');box.id='pb21-box';
    const button=document.createElement('button');button.id='pb21-submit';button.type='button';button.className='pb21-quote-button';button.textContent=label;
    const description=document.createElement('p');description.className='pbqr-note';description.textContent='Send the reviewed contact details and material requirements to PowerBuild for a quotation. Cloudflare checks for spam. This is not an order or a confirmed price. Email remains available separately.';
    const widget=document.createElement('div');widget.id='pb21-widget';
    const status=document.createElement('p');status.id='pb21-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');
    box.append(description,button,widget,status);review.querySelector('.pbqr-actions')?.before(box);if(!box.isConnected)review.append(box);
    let token='',widgetId=null,loadPromise,busy=false,activeSig='';
    const attempts=new Map(); // memory only; no contact details written to browser storage
    const payload=()=>({prepared_reference:t('pbqr-reference'),customer_name:v('pbqr-name'),customer_phone:v('pbqr-phone'),requested_branch:v('pbqr-branch'),fulfilment:v('pbqr-type'),delivery_address:v('pbqr-type')==='Delivery'?v('pbqr-address'):'',required_date:v('pbqr-date'),materials:v('pbqr-items'),notes:v('pbqr-notes')});
    const api='https://maliks-sales-assistant.moyanamoses006.workers.dev';
    let enabled=false;
    const panel=document.createElement('div');
    panel.innerHTML='<label style="display:block;font-weight:700">Attach a building plan (optional)<input id="pb-plan" style="display:block;max-width:100%;margin:10px 0" type="file" accept="application/pdf,image/jpeg,image/png"></label><small>PDF, JPG or PNG up to 5 MB. Only Send Quotation to PowerBuild includes the plan. Share only authorised files. Sales can access plans for 90 days. Remove private details first.</small>';
    panel.hidden=true;box.insertBefore(panel,button);
    const plan=$('pb-plan');let revision=0;
    const signature=()=>JSON.stringify(payload())+'#'+revision;
    function resetFile(){if(plan.files.length)revision++;plan.value=''}
    dialog.addEventListener('close',resetFile);
    plan.onchange=()=>{revision++;sync()};
    fetch(api+'/',{cache:'no-store'}).then(r=>r.json()).then(d=>{enabled=d.version>=5&&d.projects===true;panel.hidden=!enabled}).catch(()=>{});
    function receipt(record){
     status.style.cssText='white-space:pre-line;overflow-wrap:anywhere;padding:10px;background:#eef5fc;color:#052850';
     status.textContent='Received by PowerBuild. Confirmation reference '+record.reference+(record.ticket?'\nPrivate tracking code '+record.ticket+'\nSave both now. Use Track quote on the homepage.'+(record.plan?' Your plan is attached.':''):'\n'+(record.warning||'Keep this reference for follow-up.'));
    }
    function load() {
      if(window.turnstile?.render)return Promise.resolve();
      if(!loadPromise)loadPromise=new Promise((resolve,reject)=>{const s=document.createElement('script');let timeout;const fail=()=>{clearTimeout(timeout);loadPromise=null;s.remove();reject(Error('Security check could not load.'));};s.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';s.async=true;s.onload=()=>{clearTimeout(timeout);if(window.turnstile?.render)resolve();else fail();};s.onerror=fail;timeout=setTimeout(fail,15000);document.head.append(s);});return loadPromise;
    }
    function removeWidget(){token='';if(widgetId!==null){try{window.turnstile?.remove(widgetId);}catch{}widgetId=null;}widget.replaceChildren();}
    function sync() {
      if(review.hidden||busy)return;
      const sig=signature();if(sig!==activeSig){activeSig=sig;removeWidget();status.textContent='';}
      const record=attempts.get(sig);button.disabled=!!record?.reference;button.textContent=record?.reference?'Request received':label;
      plan.disabled=!!record?.reference;if(record?.reference)receipt(record);
    }
    const originalClose=$('pbqr-close'),edit=$('pbqr-edit');
    dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault();});
    function controls(disabled){plan.disabled=disabled;for(const el of [originalClose,edit,$('pbqr-send')])if(el)el.disabled=disabled;}
    button.addEventListener('click',async()=>{
      if(busy||review.hidden)return;
      const data=payload(),sig=signature();if(attempts.get(sig)?.reference)return;
      if(!data.customer_name||data.customer_phone.replace(/\D/g,'').length<7||!data.requested_branch||!data.materials||(data.fulfilment==='Delivery'&&!data.delivery_address)||data.customer_name.length>80||data.customer_phone.length>30||data.delivery_address.length>180||data.materials.length>8000||data.notes.length>500){status.textContent='Please use Edit Details to check contact, branch, address and materials. Some fields exceed the permitted length.';return;}
      if(!attempts.has(sig))attempts.set(sig,{key:crypto.randomUUID()});const record=attempts.get(sig);
      busy=true;button.disabled=true;controls(true);let sent=false;
      try{
        await load();
        if(widgetId===null){widgetId=window.turnstile.render(widget,{sitekey:siteKey,action:'website_quote',size:'flexible',callback:x=>{token=x;status.textContent='Security check complete. Click Send Quotation to PowerBuild again.';},'expired-callback':()=>{token='';status.textContent='Security check expired. Complete it again.';},'error-callback':()=>{token='';status.textContent='Security check unavailable. Try again or use email.';}});if(!token)status.textContent='Complete the security check, then click Send again.';return;}
        if(!token){status.textContent='Complete the security check first.';return;}
        sent=true;status.textContent='Submitting your quotation request…';
        const file=plan.files[0],tracked=enabled;
        if(file&&data.notes.length>425)throw Error("Shorten the notes to 425 characters to include a plan.");
        if(file&&(!tracked||file.size>5242880||!file.size))throw Error('Choose a plan up to 5 MB.');
        const order=JSON.stringify({...data,request_key:record.key,turnstile_token:token});
        const form=new FormData();record.ticketKey ||=crypto.randomUUID();
        window.pbMember?.attach(form);form.append('ticket',record.ticketKey);form.append('order',order);if(file)form.append('plan',file);
        const response=await fetch(tracked?api+'/projects':endpoint,{method:'POST',credentials:'omit',headers:tracked?{}:{'Content-Type':'application/json'},body:tracked?form:order,signal:AbortSignal.timeout(60000)});
        const result=await response.json();if(!response.ok||!result.ok||typeof result.reference!=='string')throw Error(result.error||'Receipt not confirmed.');
        Object.assign(record,{reference:result.reference,ticket:result.ticket,warning:result.warning,plan:!!file});removeWidget();receipt(record);button.textContent='Request received';
      }catch(error){status.textContent=`${error instanceof Error?error.message:'Receipt not confirmed.'} Retry this unchanged request or contact your branch. Do not assume it failed.`;if(sent)removeWidget();}
      finally{busy=false;controls(false);button.disabled=!!record.reference;plan.disabled=!!record.reference;}
    });
    new MutationObserver(sync).observe(review,{attributes:true,attributeFilter:['hidden']});
    dialog.addEventListener('close',()=>{if(!busy){removeWidget();activeSig='';status.textContent='';}});
    const reviewButton=$('pbqr-form')?.querySelector('button[type=submit]');if(reviewButton)reviewButton.textContent='Review quotation request';
    const privacy=[...dialog.querySelectorAll('.pbqr-note')].find(el=>el.textContent.includes('Your details are included in the email'));
    if(privacy)privacy.textContent='Your reviewed details will be sent to PowerBuild if you choose direct submission, or included in an email if you choose email. Only the local preparation reference, date, branch and status are stored by this form in your browser. See Customer Privacy Centre in the footer.';
    installEntries();return true;
  }
  function start(){let initialized=init();let scheduled=false;const observer=new MutationObserver(()=>{if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;if(!initialized)initialized=init();if(initialized)installEntries();});});observer.observe(document.body,{childList:true,subtree:true});}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
