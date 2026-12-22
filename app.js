(() => {
  'use strict';
  const data = JSON.parse(document.getElementById('page-data').textContent);
  const ru = data.lang === 'ru';
  const text = (en, russian) => ru ? russian : en;
  const el = id => document.getElementById(id);
  const usd = value => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: value % 1 ? 2 : 0, maximumFractionDigits: 2 }).format(value);
  const money = value => Math.round(value * 100) / 100;
  let selected = 0, opener = null;
  const dates = ru ? ['До конца февраля 2027','До 1 августа 2027','Октябрь 2027','Январь 2028','Апрель 2028','Июль 2028','Октябрь 2028','Январь 2029','Апрель 2029','Июль 2029'] : ['By end of February 2027','By 1 August 2027','October 2027','January 2028','April 2028','July 2028','October 2028','January 2029','April 2029','July 2029'];
  // Each payment is 10% rounded to the dollar, as on the cards; the last one takes the rounding difference.
  const tenthOf = unit => Math.round(unit.price / 10);
  const paymentsOf = unit => dates.map((date, i) => i === dates.length - 1 ? unit.price - tenthOf(unit) * (dates.length - 1) : tenthOf(unit));
  function animate(node) {
    node.classList.remove('switching');
    requestAnimationFrame(() => node.classList.add('switching'));
  }
  function chooseUnit(index, animateChange = true) {
    selected = Number(index);
    const unit = data.units[selected];
    const tenth = tenthOf(unit), payments = paymentsOf(unit);
    el('payment-unit').value = selected;
    el('calc-total').textContent = usd(unit.price);
    el('calc-area').textContent = `${unit.area} m²`;
    ['payment-first','payment-second','payment-quarter'].forEach(id => el(id).textContent = usd(tenth));
    el('first-balance').textContent = `${usd(tenth - 1000)} ${text('remaining after the reservation','к доплате после брони')}`;
    el('monthly').textContent = `≈ ${usd(Math.floor(unit.price * .8 / 24 / 10) * 10)}`;
    el('all-payments').replaceChildren(...dates.map((date, i) => {
      const row = document.createElement('li');
      const label = document.createElement('span');
      label.textContent = `${String(i + 1).padStart(2,'0')} · ${date}`;
      const value = document.createElement('span');
      value.textContent = usd(payments[i]);
      row.append(label, value); return row;
    }));
    el('lead-selection').textContent = `${unit.name} · ${unit.area} m² · ${text('from','от')} ${usd(unit.price)}`;
    if (animateChange) animate(document.querySelector('.calculator'));
  }
  // Studios / Bedrooms switch over the apartment cards (layout from landing-v2)
  const unitPanels = [el('units-studios'), el('units-bedrooms')];
  function chooseGroup(index) {
    document.querySelectorAll('.unit-switch [role=tab]').forEach((button, i) => {
      button.setAttribute('aria-selected', String(i === index));
      button.tabIndex = i === index ? 0 : -1;
    });
    unitPanels.forEach((panel, i) => { panel.hidden = i !== index; });
    animate(unitPanels[index]);
  }
  function tabs(selector, setter) {
    const buttons = [...document.querySelectorAll(selector)];
    buttons.forEach((button, i) => {
      button.addEventListener('click', () => setter(i));
      button.addEventListener('keydown', event => {
        let next;
        if (event.key === 'ArrowRight') next = (i + 1) % buttons.length;
        if (event.key === 'ArrowLeft') next = (i + buttons.length - 1) % buttons.length;
        if (event.key === 'Home') next = 0;
        if (event.key === 'End') next = buttons.length - 1;
        if (next !== undefined) {
          event.preventDefault(); setter(next); buttons[next].focus();
          buttons[next].scrollIntoView({ behavior: 'auto', block: 'nearest', inline: 'nearest' });
        }
      });
    });
  }
  tabs('.unit-switch [role=tab]', chooseGroup);
  // A card's button preselects its apartment for the enquiry dialog; its link sets the calculator.
  document.querySelectorAll('[data-unit-pick]').forEach(button => button.addEventListener('click', () => chooseUnit(button.dataset.unitPick, false)));
  document.querySelectorAll('[data-unit-plan]').forEach(link => link.addEventListener('click', () => chooseUnit(link.dataset.unitPlan)));
  el('payment-unit').addEventListener('change', event => chooseUnit(event.target.value));
  function schedule() {
    const unit = data.units[selected];
    const amount = tenthOf(unit), payments = paymentsOf(unit);
    const lines = [
      ['THE REEF',text('Illustrative payment schedule · Supplied presale terms, November 2026','Предварительный график платежей · Условия пресейла, ноябрь 2026')],
      [text('Apartment type','Тип апартамента'),unit.name],
      [text('Area, m²','Площадь, м²'),unit.area],
      [text('Total starting price, USD','Стартовая стоимость, USD'),unit.price],
      [],
      [text('When','Когда'),text('Payment, USD','Платёж, USD'),text('Note','Примечание')],
      [text('Now','Сейчас'),1000,text('Refundable reservation, credited towards first 10%','Возвратная бронь, входит в первые 10%')],
      [dates[0],money(amount - 1000),text('Remaining first payment after $1,000 reservation','Остаток первого взноса после брони $1 000')],
      ...dates.slice(1).map((date,i)=>[date,payments[i+1],'10%']),
      [text('Total paid incl. reservation','Всего включая бронь'),unit.price,'100%'],
      [],
      [text('Payments are quarterly, not monthly. Final terms are subject to the agreement.','Платежи квартальные, не ежемесячные. Итоговые условия определяются договором.')],
      ['https://pryadkin.com/landing-thereef/']
    ];
    const csv = '\uFEFF' + lines.map(row => row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(';')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], {type:'text/csv;charset=utf-8'}));
    const a = document.createElement('a');
    a.href=url; a.download=`The_Reef_${selected+1}_payment_plan_${data.lang}.csv`;
    document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  el('download-schedule').addEventListener('click',schedule);
  const menu = el('mobile-menu'), menuButton = document.querySelector('.menu-toggle');
  function setMenu(open) {
    menu.hidden=!open; menuButton.setAttribute('aria-expanded',String(open));
    menuButton.setAttribute('aria-label',open ? text('Close navigation','Закрыть меню') : text('Open navigation','Открыть меню'));
    document.body.classList.toggle('locked',open || !!document.querySelector('dialog[open]'));
  }
  menuButton.addEventListener('click',()=>setMenu(menu.hidden));
  menu.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>setMenu(false)));
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!menu.hidden){setMenu(false);menuButton.focus();}});
  // The apartment line shows only when the form is opened from an apartment card or from the calculator.
  let leadUnit = false;
  function openDialog(dialog, trigger) {
    setMenu(false); opener=trigger;
    if (dialog.id === 'lead-dialog') {
      leadUnit = !!trigger && (trigger.hasAttribute('data-unit-pick') || !!trigger.closest('#payment'));
      el('lead-selection').hidden = !leadUnit;
    }
    dialog.showModal();document.body.classList.add('locked');
    dialog.focus({ preventScroll: true }); // the dialog itself takes focus, so the close button shows no ring
    document.dispatchEvent(new Event('reef:dialog'));
  }
  document.querySelectorAll('[data-enquire]').forEach(button=>button.addEventListener('click',()=>openDialog(el('lead-dialog'),button)));
  document.querySelector('[data-privacy]').addEventListener('click',event=>openDialog(el('privacy-dialog'),event.currentTarget));
  document.querySelectorAll('dialog').forEach(dialog=>{
    dialog.querySelector('[data-close]').addEventListener('click',()=>dialog.close());
    dialog.addEventListener('click',event=>{
      const rect=dialog.getBoundingClientRect();
      if(event.target===dialog&&(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom))dialog.close();
    });
    dialog.addEventListener('close',()=>{document.body.classList.remove('locked');if(opener)opener.focus({preventScroll:true});document.dispatchEvent(new Event('reef:dialog'));});
  });
  // Enquiry form, fields and phone mask as in landing-v3: intl-tel-input with the country guessed from the IP
  // (cached for a week), strict number check, live re-validation after the first error. No messenger choice.
  // Enquiries go to /api/lead (functions/api/lead.js on Cloudflare), which adds the visitor's IP and passes them to the
  // Apps Script of the Google Sheet «The Reef · Заявки с лендинга»; the script saves the row and posts it to Telegram.
  // While the address is empty the form says honestly that nothing was sent.
  const LEADS_URL = '/api/lead';
  const leadForm = el('lead-form');
  if (!LEADS_URL) document.querySelector('#lead-dialog .preview-notice').hidden = false;
  // Where the visitor came from: the first page of the visit with its ad tags, kept for the session (EN ↔ RU switch included).
  const touch = (() => {
    const keys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid'];
    const query = new URLSearchParams(location.search);
    let saved = null;
    try { saved = JSON.parse(sessionStorage.getItem('reef_touch') || 'null'); } catch (e) { /* storage blocked */ }
    if (saved && !keys.some(k => query.get(k))) return saved;
    const fresh = { page: location.href.split('#')[0].slice(0, 500), referrer: document.referrer.slice(0, 500) };
    keys.forEach(k => { if (query.get(k)) fresh[k] = query.get(k).slice(0, 300); });
    try { sessionStorage.setItem('reef_touch', JSON.stringify(fresh)); } catch (e) { /* ignore */ }
    return fresh;
  })();
  const cookie = key => { const m = document.cookie.match(new RegExp('(?:^|; )' + key + '=([^;]*)')); return m ? decodeURIComponent(m[1]) : ''; };
  const newId = () => (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'l' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  // The thank-you screen shows only after the script confirms the row was written: any error, unreadable answer
  // or lost connection asks to try again. A repeat of the same number within 15 minutes comes back as a duplicate.
  function sendLead(payload) {
    return fetch(LEADS_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      .then(response => response.json())
      .then(answer => { if (!answer.ok) throw new Error(answer.error || 'rejected'); return answer; });
  }
  const phoneInput = leadForm.elements.phone_input;
  let iti = null;
  const geo = () => {
    try {
      const cached = JSON.parse(localStorage.getItem('reef_iso') || 'null');
      if (cached && cached.iso && Date.now() - cached.t < 7 * 864e5) return Promise.resolve(cached.iso);
    } catch (e) { /* storage blocked */ }
    const save = iso => {
      iso = String(iso || '').toLowerCase();
      if (!/^[a-z]{2}$/.test(iso)) throw new Error('bad iso');
      try { localStorage.setItem('reef_iso', JSON.stringify({ iso, t: Date.now() })); } catch (e) { /* ignore */ }
      return iso;
    };
    const get = (url, key) => fetch(url, { cache: 'no-store' }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(j => save(j[key]));
    return get('https://ipapi.co/json/', 'country_code').catch(() => get('https://get.geojs.io/v1/ip/country.json', 'country')).catch(() => null);
  };
  const ITI = 'https://cdn.jsdelivr.net/npm/intl-tel-input@24.8.2/build/';
  let itiReady = null;
  function warmForm() {
    const photo = document.querySelector('.dialog-photo img');
    if (photo) photo.loading = 'eager';
    if (!itiReady) {
      const css = document.createElement('link'), js = document.createElement('script');
      css.rel = 'stylesheet'; css.href = ITI + 'css/intlTelInput.min.css';
      js.src = ITI + 'js/intlTelInput.min.js';
      const loaded = node => new Promise((ok, fail) => { node.onload = ok; node.onerror = fail; });
      itiReady = Promise.all([loaded(css), loaded(js)]).catch(() => { itiReady = null; });
      document.querySelector('link[href^="style.css"]').before(css); // our overrides stay after it
      document.head.append(js);
    }
    return itiReady;
  }
  function phoneMask() {
    if (iti || !window.intlTelInput) return;
    iti = window.intlTelInput(phoneInput, {
      initialCountry: 'auto',
      geoIpLookup: ok => geo().then(iso => ok(iso || (ru ? 'ru' : 'gb'))),
      separateDialCode: true,
      strictMode: true,
      countrySearch: true,
      countryOrder: ru ? ['ru', 'kz', 'ae', 'de', 'gb', 'us', 'il', 'tr'] : ['gb', 'de', 'it', 'pl', 'za', 'ae', 'us', 'fr', 'nl', 'ke'],
      autoPlaceholder: 'aggressive',
      // WhatsApp only, so mobile numbers only: max length by the mobile plan (null = any type let through e.g. 10 digits
      // for +380, where real numbers have 9); validity is checked in validate()
      validationNumberType: 'MOBILE',
      useFullscreenPopup: false, // the list must open inside the modal <dialog>, not under it
      loadUtilsOnInit: 'https://cdn.jsdelivr.net/npm/intl-tel-input@24.8.2/build/js/utils.js'
    });
    // strictMode in intl-tel-input 24 only filters key presses, so pasted text, autofill and Android keyboards
    // (key "Unidentified") are handled here.
    // beforeinput: inserted text is cut down to digits and a leading "+" before the library sees it (pasted words,
    // "tel:", a "+" in the middle would otherwise reach the field or switch the country); a pasted full number with
    // "+" replaces what is in the field.
    // input: whatever still got through (autofill, input that can't be cancelled) is cleaned the same way; a full
    // international number ("+48 538 568 280") goes through setNumber(), which picks the country and moves the code
    // out of the field (otherwise it shows "+48 +48 538…"); then the national part is trimmed to the mobile maximum.
    const phoneChars = text => { const kept = text.replace(/[^\d+]/g, ''); return (kept.startsWith('+') ? '+' : '') + kept.replace(/\+/g, ''); };
    const hasJunk = text => /[^\d\s+\-().]/.test(text) || /.\+/.test(text.trim());
    let tidying = false, lastCountry = '';
    phoneInput.addEventListener('beforeinput', e => {
      const current = iti.getSelectedCountryData().iso2;
      if (current) lastCountry = current;
      if (!e.cancelable || !e.inputType || !e.inputType.startsWith('insert')) return;
      const text = e.data != null ? e.data : (e.dataTransfer ? e.dataTransfer.getData('text/plain') : null);
      if (text == null) return;
      const clean = phoneChars(text), replaceAll = clean.length > 1 && clean.startsWith('+');
      if (!hasJunk(text) && !(replaceAll && phoneInput.value.trim())) return;
      e.preventDefault();
      if (!clean) return;
      const start = replaceAll ? 0 : phoneInput.selectionStart, end = replaceAll ? phoneInput.value.length : phoneInput.selectionEnd;
      const insert = replaceAll || start === 0 ? clean : clean.replace(/\+/g, '');
      if (!insert) return;
      phoneInput.setRangeText(insert, start, end, 'end');
      phoneInput.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: insert }));
    });
    phoneInput.addEventListener('input', () => {
      if (tidying) return;
      tidying = true;
      try {
        let value = phoneInput.value, cleaned = false;
        if (hasJunk(value)) { value = phoneChars(value); phoneInput.value = value; cleaned = true; }
        const utils = window.intlTelInput.utils;
        if (!utils) return;
        if (value.includes('+')) { iti.setNumber(value); cleaned = false; }
        else if (!iti.getSelectedCountryData().iso2 && lastCountry) iti.setCountry(lastCountry);
        const max = iti.maxCoreNumberLength, { iso2, dialCode } = iti.getSelectedCountryData();
        if (!max || !iso2 || !dialCode || phoneInput.value.includes('+')) return;
        const core = digits => utils.getCoreNumber('+' + dialCode + digits, iso2).length;
        let digits = phoneInput.value.replace(/\D/g, '');
        if (!digits) { phoneInput.value = ''; return; }
        if (core(digits) <= max && !cleaned) return;
        while (digits && core(digits) > max) digits = digits.slice(0, -1);
        iti.setNumber('+' + dialCode + digits);
      } finally { tidying = false; }
    });
  }
  el('lead-dialog').addEventListener('cancel', event => {
    if (document.querySelector('.iti__dropdown-content:not(.iti__hide)')) event.preventDefault(); // Esc closes the country list first
  });
  document.querySelectorAll('[data-enquire]').forEach(button => {
    // The mask (and its country lookup by IP) starts only when the form is opened; the files are fetched earlier.
    button.addEventListener('click', () => { const ready = warmForm(); if (ready) ready.then(phoneMask); });
    ['pointerenter', 'touchstart', 'focus'].forEach(type => button.addEventListener(type, warmForm, { once: true, passive: true }));
  });
  function validate(field) {
    const fields = field ? [field] : [...leadForm.querySelectorAll('.lf__field')];
    let ok = true;
    fields.forEach(f => {
      const name = f.querySelector('[name=name]'), email = f.querySelector('[name=email]'), tel = f.querySelector('[name=phone_input]');
      let bad = false;
      if (name) bad = name.value.trim().length < 2;
      if (email) bad = email.value.trim() !== '' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim());
      if (tel) {
        // isValidNumber() in intl-tel-input 24 only checks the length; check the real numbering plan and require a mobile
        let v = iti && iti.isValidNumberPrecise();
        if (v) { const t = iti.getNumberType(), types = window.intlTelInput.utils.numberType; v = t === types.MOBILE || t === types.FIXED_LINE_OR_MOBILE; }
        if (v === null || v === undefined) v = tel.value.replace(/\D/g, '').length >= 7;
        bad = !v;
      }
      f.classList.toggle('is-invalid', bad);
      const input = name || email || tel;
      if (input) input.setAttribute('aria-invalid', String(bad));
      if (bad) ok = false;
    });
    return ok;
  }
  leadForm.addEventListener('input', event => {
    const f = event.target.closest('.lf__field');
    if (f && f.classList.contains('is-invalid')) validate(f);
  });
  phoneInput.addEventListener('countrychange', () => {
    const f = phoneInput.closest('.lf__field');
    if (f.classList.contains('is-invalid')) validate(f);
  });
  // A sent enquiry fires the Meta Pixel Lead event (once per phone number, with the lead ID as event ID).
  // Only the apartment type goes to Meta, never what the visitor typed.
  let lastLead = '', leadId = null, sending = false;
  const submit = leadForm.querySelector('button[type=submit]');
  const content = leadForm.closest('.dialog-content'), done = el('lead-done');
  // WhatsApp, option A (18.12.2026): wa.me opens a chat with the sales manager with the message already typed,
  // the visitor only presses Send. The site sends nothing to WhatsApp itself.
  const WA_NUMBER = '17018880426'; // sales WhatsApp: +1 701 888 0426, since 22.12.2026
  const waLink = message => `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(message)}`;
  const waGeneral = text(
    'Hello! I’m on The Reef website and I’d like to know more about the apartments in Zanzibar. Could you please send me the prices and payment plans?',
    'Здравствуйте! Пишу с сайта The Reef, хочу узнать подробнее о квартирах на Занзибаре. Пришлите, пожалуйста, цены и варианты рассрочки.');
  const waAfterLead = (name, unit, purpose) => {
    const why = (ru ? { live: 'для жизни', rent: 'для инвестиций', both: 'для жизни и инвестиций' }
      : { live: 'as a home', rent: 'as an investment', both: 'as a home and an investment' })[purpose] || '';
    const what = unit ? text(`the ${unit.name} (${unit.area} m²)`, `«${unit.name}» (${String(unit.area).replace('.', ',')} м²)`) : text('an apartment', 'квартира');
    return text(
      `Hello! My name is ${name}, I’m writing about my request on The Reef website. I’m interested in ${what} ${why}. Could you please send me the prices and payment plans?`,
      `Здравствуйте! Меня зовут ${name}, пишу по заявке с сайта The Reef. Интересует ${what} ${why}. Пришлите, пожалуйста, цены и варианты рассрочки.`
    ).replace(/ +\./g, '.');
  };
  document.querySelectorAll('[data-wa]').forEach(link => {
    if (link.id !== 'lead-done-wa') link.href = waLink(waGeneral);
    // Shows up in Meta Events Manager as Contact; nothing the visitor typed goes to Meta.
    link.addEventListener('click', () => { if (window.fbq) fbq('track', 'Contact', { content_category: 'whatsapp', content_name: link.dataset.wa }); });
  });
  leadForm.addEventListener('submit', event => {
    event.preventDefault();
    const status = el('form-status');
    status.hidden = true;
    if (sending) return;
    if (leadForm.elements.website.value) return; // bot
    if (!validate()) {
      const first = leadForm.querySelector('.is-invalid input[name]');
      if (first) first.focus();
      return;
    }
    if (!LEADS_URL) {
      status.textContent = text('Nothing was sent. Sales enquiries are not connected in this preview.', 'Ничего не отправлено. В этой версии приём заявок пока не подключён.');
      status.hidden = false;
      return;
    }
    const utils = window.intlTelInput && window.intlTelInput.utils;
    const phone = (iti && iti.getNumber()) || phoneInput.value.trim();
    const shown = (iti && utils && iti.getNumber(utils.numberFormat.INTERNATIONAL)) || phone;
    const unit = data.units[selected];
    const place = opener && opener.closest('section[id], header');
    leadId = leadId || newId(); // a retry after an error keeps the same ID
    const payload = Object.assign({}, touch, {
      lead_id: leadId,
      name: leadForm.elements.name.value.trim(),
      phone,
      email: leadForm.elements.email.value.trim(),
      purpose: leadForm.elements.purpose.value,
      unit: leadUnit ? `${unit.name} · ${unit.area} m²` : '',
      cta: [place ? (place.id || 'header') : '', opener ? opener.textContent.trim() : ''].filter(Boolean).join(': '),
      lang: data.lang,
      country: iti ? (iti.getSelectedCountryData().iso2 || '') : '',
      fbp: cookie('_fbp'),
      fbc: cookie('_fbc'),
      website: ''
    });
    sending = true; submit.disabled = true;
    const label = submit.firstChild.textContent;
    submit.firstChild.textContent = text('Sending…', 'Отправляем…');
    sendLead(payload).then(answer => {
      if (window.fbq && phone !== lastLead && !answer.duplicate) {
        fbq('track', 'Lead', leadUnit ? { content_name: unit.name, content_category: 'apartment' } : { content_category: 'apartment' }, { eventID: leadId });
        lastLead = phone;
      }
      const first = payload.name.split(/\s+/)[0];
      el('lead-done-title').textContent = text(`Thank you, ${first}.`, `Спасибо, ${first}.`);
      el('lead-done-text').textContent = text(
        `Our sales manager will contact you at ${shown} with prices and payment plans. Prefer WhatsApp? Write to us now: the text is already typed for you.`,
        `Менеджер отдела продаж свяжется с вами по номеру ${shown} и расскажет о ценах и вариантах оплаты. Удобнее в WhatsApp? Напишите нам сразу: текст уже набран за вас.`);
      el('lead-done-wa').href = waLink(waAfterLead(payload.name, leadUnit ? unit : null, payload.purpose));
      content.style.minHeight = content.offsetHeight + 'px'; // the dialog keeps its size
      content.classList.add('is-done');
      done.hidden = false;
      done.focus({ preventScroll: true });
    }).catch(() => {
      status.textContent = text('The enquiry was not sent. Please check your connection and try again.', 'Заявка не отправилась. Проверьте интернет и попробуйте ещё раз.');
      status.hidden = false;
    }).finally(() => {
      sending = false; submit.disabled = false;
      submit.firstChild.textContent = label;
    });
  });
  done.querySelector('.lead-done__back').addEventListener('click', () => el('lead-dialog').close());
  // After a sent enquiry the next opening shows an empty form again.
  el('lead-dialog').addEventListener('close', () => {
    if (!content.classList.contains('is-done')) return;
    leadForm.reset(); leadId = null;
    leadForm.querySelectorAll('.is-invalid').forEach(f => f.classList.remove('is-invalid'));
    el('form-status').hidden = true;
    content.classList.remove('is-done'); content.style.minHeight = '';
    done.hidden = true;
  });
  function scrollState(){
    el('header').classList.toggle('scrolled',scrollY>20);
    const hero=document.querySelector('.hero');
    document.querySelector('.mobile-cta').classList.toggle('visible',scrollY>hero.offsetTop+hero.offsetHeight-120);
  }
  addEventListener('scroll',scrollState,{passive:true});scrollState();
  if(new Date()>new Date(data.presaleDeadline)){
    el('presale-label').textContent=text('Presale ended · Confirm current terms','Пресейл завершён · Уточните актуальные условия');
    el('closing-presale').textContent=text('The published presale period has ended. Confirm current availability and prices.','Опубликованный срок пресейла завершён. Уточните актуальные цены и наличие.');
  }
  if('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches){
    const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('in-view');observer.unobserve(entry.target);}}),{threshold:.08});
    document.querySelectorAll('.intro-grid,.included,.milestones,.rental-grid,.developer-grid,.questions>div:first-child').forEach(node=>{
      node.classList.add('reveal'); if(node.getBoundingClientRect().top<innerHeight)node.classList.add('in-view');else observer.observe(node);
    });
    document.documentElement.classList.add('motion-ready');
  }
  // Background videos: wide cut on desktop, vertical cut on phones, paused off screen and behind dialogs.
  // Nothing is downloaded with reduced motion or Save-Data: the first frame stays underneath as a poster.
  // Each file is downloaded whole at low priority before it starts, so it never stalls mid-loop and does not
  // hold up the photos. Order: the hero video after the page has loaded (HEVC where the browser decodes it
  // natively, H.264 elsewhere), then every photo of the page in page order, then the sunset video.
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saveData = navigator.connection && navigator.connection.saveData;
  const phone = matchMedia('(max-width: 700px)');
  const files = {};
  const download = url => files[url] || (files[url] = fetch(url, { priority: 'low' })
    .then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); })
    .then(blob => URL.createObjectURL(blob))
    .catch(error => { delete files[url]; throw error; }));
  const loaded = new Promise(ok => document.readyState === 'complete' ? ok() : addEventListener('load', ok, { once: true }))
    .then(() => new Promise(ok => setTimeout(ok, 300)));
  // Every photo of the page is fetched in the background once the first screen is ready (after the hero video,
  // or 3 s after load at the latest), in page order, four at a time, so nothing is half drawn when the visitor
  // scrolls to it. Not with Save-Data or on 2G/3G: there photos load as they come near the screen.
  const net = navigator.connection || {};
  const slowNet = !!net.saveData || /2g|3g/.test(net.effectiveType || '');
  let photos = null;
  function photosReady(after) {
    if (photos) return photos;
    if (slowNet) return (photos = Promise.resolve());
    const start = Promise.race([after, loaded.then(() => new Promise(ok => setTimeout(ok, 3000)))]);
    const all = start.then(() => new Promise(finish => {
      const queue = [...document.querySelectorAll('img[loading=lazy]')];
      let running = 0;
      const next = () => {
        if (!queue.length && !running) return finish();
        while (running < 4 && queue.length) {
          const img = queue.shift();
          if (img.complete && img.naturalWidth) continue;
          running++;
          let settled = false;
          const settle = () => { if (settled) return; settled = true; img.loading = 'eager'; running--; next(); };
          // A detached copy picks the same file (the <source> for this screen, the same srcset and sizes) and puts it
          // in the browser cache; the photo on the page then shows at once when it is reached.
          const copy = new Image(), pic = img.parentElement.tagName === 'PICTURE' ? img.parentElement : null;
          const source = pic && [...pic.querySelectorAll('source')].find(node => !node.media || matchMedia(node.media).matches);
          copy.onload = copy.onerror = settle;
          setTimeout(settle, 6000); // a stuck photo does not hold up the rest
          if (source) { if (source.sizes) copy.sizes = source.sizes; copy.srcset = source.srcset; }
          else { if (img.sizes) copy.sizes = img.sizes; if (img.srcset) copy.srcset = img.srcset; copy.src = img.getAttribute('src'); }
        }
        if (!queue.length && !running) finish();
      };
      next();
    }));
    // the sunset video never waits more than 8 s for the photos
    return (photos = Promise.race([all, start.then(() => new Promise(ok => setTimeout(ok, 8000)))]));
  }
  const players = [];
  function loopVideo(video, ext, after, ahead) {
    if (!video) return Promise.resolve();
    let visible = false, wanted = '';
    const source = () => (phone.matches ? video.dataset.mobile : video.dataset.desktop) + ext;
    const play = () => {
      if (!visible || !video.getAttribute('src') || document.querySelector('dialog[open]')) return;
      const p = video.play(); if (p) p.catch(() => {});
    };
    let done;
    const finished = new Promise(ok => { done = ok; });
    const load = () => {
      const url = source();
      if (wanted === url) return;
      wanted = url;
      after.then(() => download(url)).then(blobUrl => {
        if (wanted !== url) return;
        video.classList.remove('is-playing');
        video.src = blobUrl; play();
      }).catch(() => { if (wanted === url) wanted = ''; }).finally(done);
    };
    video.addEventListener('playing', () => video.classList.add('is-playing'));
    // Not near the screen at first (the page was opened further down): the next video need not wait for this one.
    new IntersectionObserver(([entry]) => { if (entry.isIntersecting) load(); else if (!wanted) done(); }, { rootMargin: ahead }).observe(video.parentElement);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) play(); else video.pause();
    }).observe(video.parentElement);
    phone.addEventListener('change', () => { if (wanted) { wanted = ''; load(); } });
    players.push({ video, play });
    return finished;
  }
  document.addEventListener('reef:dialog', () => players.forEach(({ video, play }) => {
    if (document.querySelector('dialog[open]')) video.pause(); else play();
  }));
  if ('IntersectionObserver' in window && !saveData && !reduce) {
    const probe = document.createElement('video');
    const ext = probe.canPlayType('video/mp4; codecs="hvc1.1.6.L120.90"') === 'probably' ? '.hevc.mp4' : '.mp4';
    const hero = loopVideo(document.querySelector('.hero-video'), ext, loaded, '0px');
    loopVideo(document.querySelector('.interlude-video'), '', Promise.all([loaded, hero, photosReady(hero)]), '200% 0px');
  }
  photosReady(loaded);
  // Photos below the fold start loading about two screens ahead (Safari waits much longer on its own),
  // so the tiles and the gallery are ready before they scroll into view instead of appearing one by one.
  if ('IntersectionObserver' in window) {
    const ahead = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.loading = 'eager'; ahead.unobserve(entry.target); }
    }), { rootMargin: '200% 0px' });
    document.querySelectorAll('main img[loading=lazy]').forEach(img => ahead.observe(img));
  }
  // The phone mask and the dialog photo are fetched once the page has settled.
  loaded.then(() => setTimeout(warmForm, 2500));
  // Resort gallery: a mosaic of renders without captions; a click opens the image full screen.
  const gallery = document.querySelector('.resort-gallery');
  if (gallery) {
    const shots = [...gallery.querySelectorAll('[data-gallery]')];
    const two = n => String(n).padStart(2, '0');
    const box = el('lightbox'), big = el('lightbox-image');
    let shown = 0;
    const show = i => {
      shown = (i + shots.length) % shots.length;
      const small = shots[shown].querySelector('img');
      big.src = small.srcset.split(',').pop().trim().split(' ')[0];
      big.alt = small.alt;
      el('lightbox-count').textContent = `${two(shown + 1)} / ${two(shots.length)}`;
    };
    shots.forEach(button => button.addEventListener('click', () => {
      show(Number(button.dataset.gallery)); openDialog(box, button);
    }));
    box.querySelector('.lightbox-prev').addEventListener('click', () => show(shown - 1));
    box.querySelector('.lightbox-next').addEventListener('click', () => show(shown + 1));
    box.addEventListener('click', event => { if (event.target === box || event.target.tagName === 'FIGURE') box.close(); });
    box.addEventListener('keydown', event => {
      if (event.key === 'ArrowLeft') show(shown - 1);
      if (event.key === 'ArrowRight') show(shown + 1);
    });
    let touchX = null;
    box.addEventListener('touchstart', event => { touchX = event.touches[0].clientX; }, { passive: true });
    box.addEventListener('touchend', event => {
      if (touchX === null) return;
      const dx = event.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 50) show(shown + (dx < 0 ? 1 : -1));
      touchX = null;
    }, { passive: true });
  }
  chooseUnit(0,false);
})();
