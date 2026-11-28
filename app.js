(() => {
  'use strict';
  const data = JSON.parse(document.getElementById('page-data').textContent);
  const ru = data.lang === 'ru';
  const text = (en, russian) => ru ? russian : en;
  const el = id => document.getElementById(id);
  const usd = value => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: value % 1 ? 2 : 0, maximumFractionDigits: 2 }).format(value);
  const money = value => Math.round(value * 100) / 100;
  let selected = 0, opener = null;
  const dates = ru ? ['До конца февраля 2027','До 1 сентября 2027','Октябрь 2027','Январь 2028','Апрель 2028','Июль 2028','Октябрь 2028','Январь 2029','Апрель 2029','Июль 2029'] : ['By end of February 2027','By 1 September 2027','October 2027','January 2028','April 2028','July 2028','October 2028','January 2029','April 2029','July 2029'];
  function animate(node) {
    node.classList.remove('switching');
    requestAnimationFrame(() => node.classList.add('switching'));
  }
  function chooseUnit(index, animateChange = true) {
    selected = Number(index);
    const unit = data.units[selected];
    const tenth = money(unit.price / 10);
    el('payment-unit').value = selected;
    el('calc-total').textContent = usd(unit.price);
    el('calc-area').textContent = `${unit.area} m²`;
    ['payment-first','payment-second','payment-quarter'].forEach(id => el(id).textContent = usd(tenth));
    el('first-balance').textContent = `${usd(money(tenth - 1000))} ${text('remaining after reservation','к доплате после брони')}`;
    el('monthly').textContent = `≈ ${usd(Math.floor(unit.price * .8 / 24 / 10) * 10)}`;
    el('all-payments').replaceChildren(...dates.map((date, i) => {
      const row = document.createElement('li');
      const label = document.createElement('span');
      label.textContent = `${String(i + 1).padStart(2,'0')} · ${date}`;
      const value = document.createElement('span');
      value.textContent = usd(tenth);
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
    const amount = money(unit.price / 10);
    const lines = [
      ['THE REEF',text('Illustrative payment schedule · Supplied presale terms, November 2026','Предварительный график платежей · Условия пресейла, ноябрь 2026')],
      [text('Apartment type','Тип апартамента'),unit.name],
      [text('Area, m²','Площадь, м²'),unit.area],
      [text('Total starting price, USD','Стартовая стоимость, USD'),unit.price],
      [],
      [text('When','Когда'),text('Payment, USD','Платёж, USD'),text('Note','Примечание')],
      [text('Now','Сейчас'),1000,text('Refundable reservation, credited towards first 10%','Возвратная бронь, входит в первые 10%')],
      [dates[0],money(amount - 1000),text('Remaining first payment after $1,000 reservation','Остаток первого взноса после брони $1 000')],
      ...dates.slice(1).map(date=>[date,amount,'10%']),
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
  function openDialog(dialog, trigger) {
    setMenu(false); opener=trigger;
    dialog.showModal();document.body.classList.add('locked');
  }
  document.querySelectorAll('[data-enquire]').forEach(button=>button.addEventListener('click',()=>openDialog(el('lead-dialog'),button)));
  document.querySelector('[data-privacy]').addEventListener('click',event=>openDialog(el('privacy-dialog'),event.currentTarget));
  document.querySelectorAll('dialog').forEach(dialog=>{
    dialog.querySelector('[data-close]').addEventListener('click',()=>dialog.close());
    dialog.addEventListener('click',event=>{
      const rect=dialog.getBoundingClientRect();
      if(event.target===dialog&&(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom))dialog.close();
    });
    dialog.addEventListener('close',()=>{document.body.classList.remove('locked');if(opener)opener.focus();});
  });
  // A valid enquiry (phone or email filled in) fires the Meta Pixel Lead event once per contact.
  // Only the apartment type goes to Meta, never what the visitor typed.
  let lastLead = '';
  el('lead-form').addEventListener('submit',event=>{
    event.preventDefault();
    // Preserve the owner's requested placeholder. Never send, log or store contact data.
    const status=el('form-status');
    const field=event.currentTarget.elements.contact;
    const contact=field.value.trim();
    const valid=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact) || contact.replace(/\D/g,'').length>=7;
    field.setAttribute('aria-invalid',String(!valid));
    if(!valid){
      status.textContent=text('Please enter your phone number or email.','Укажите телефон или email.');
      status.hidden=false; field.focus(); return;
    }
    if(window.fbq && contact!==lastLead){
      fbq('track','Lead',{content_name:data.units[selected].name,content_category:'apartment'});
      lastLead=contact;
    }
    status.textContent=text('Nothing was sent. Sales enquiries are not connected in this preview.','Ничего не отправлено. В этой версии приём заявок пока не подключён.');
    status.hidden=false;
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
    document.querySelectorAll('.intro-grid,.included,.tile,.resort-gallery,.milestones,.rental-grid,.developer-grid,.questions>div:first-child').forEach(node=>{
      node.classList.add('reveal'); if(node.getBoundingClientRect().top<innerHeight)node.classList.add('in-view');else observer.observe(node);
    });
    document.documentElement.classList.add('motion-ready');
  }
  // Background videos: wide cut on desktop, vertical cut on phones, paused off screen.
  // Nothing is downloaded with reduced motion or Save-Data: the first frame stays underneath as a poster.
  // The hero starts after the page has loaded: HEVC where the browser decodes it natively (Safari, iPhone,
  // Chrome with hardware HEVC), H.264 elsewhere. The sunset video loads only when its block is near the screen.
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saveData = navigator.connection && navigator.connection.saveData;
  const phone = matchMedia('(max-width: 700px)');
  function loopVideo(video, ext, margin) {
    if (!video) return;
    let visible = false;
    const source = () => (phone.matches ? video.dataset.mobile : video.dataset.desktop) + ext;
    const play = () => { const p = video.play(); if (p) p.catch(() => {}); };
    const load = () => {
      if (video.getAttribute('src') === source()) return;
      video.classList.remove('is-playing');
      video.src = source();
    };
    video.addEventListener('playing', () => video.classList.add('is-playing'));
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) { load(); play(); } else video.pause();
    }, { rootMargin: margin }).observe(video.parentElement);
    phone.addEventListener('change', () => { if (video.getAttribute('src')) { load(); if (visible) play(); } });
  }
  if ('IntersectionObserver' in window && !saveData && !reduce) {
    const probe = document.createElement('video');
    const ext = probe.canPlayType('video/mp4; codecs="hvc1.1.6.L120.90"') === 'probably' ? '.hevc.mp4' : '.mp4';
    const startHero = () => loopVideo(document.querySelector('.hero-video'), ext, '0px');
    if (document.readyState === 'complete') startHero(); else addEventListener('load', startHero, { once: true });
    loopVideo(document.querySelector('.interlude-video'), '', '250px 0px');
  }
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
