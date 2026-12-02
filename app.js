/* Sugey's Place preview · Local Form. Front end only: nothing is sent anywhere. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* scroll reveal (house standard) */
  (() => {
    const els = $$('[data-reveal]');
    if (calm || !('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('is-visible')); return; }
    const n = new Map();
    els.forEach(e => { const p = e.parentElement, i = n.get(p) || 0; e.style.setProperty('--d', i * .08 + 's'); n.set(p, i + 1); });
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); } }), { threshold: .01, rootMargin: '0px 0px -4% 0px' });
    els.forEach(e => io.observe(e));
    setTimeout(() => els.forEach(e => { if (e.getBoundingClientRect().top < innerHeight) e.classList.add('is-visible'); }), 1500);
  })();

  /* the invitation */
  const TREATMENTS = ['Massage', 'Hot stone massage', 'Lymphatic drainage', 'Foot reflexology', 'Body scrub', 'Body wrap', 'Facial', 'LED therapy', 'Sugey’s mask', 'Vajacial', 'Mani-pedi', 'Mani for him', 'Waxing', 'Eyebrows', 'Lashes', 'Not sure yet: Carmen can suggest'];
  const PARTIES = {
    me:    { title: 'A spa day, just for you', names: ['You'], picks: ['Massage'], occasion: 'Just because' },
    mom:   { title: 'A spa day for Mom & me', names: ['You', 'Mom'], picks: ['Facial', 'Foot reflexology'], occasion: 'Mother & daughter' },
    two:   { title: 'A spa day for two', names: ['You', 'Them'], picks: ['Foot reflexology', 'Foot reflexology'], occasion: 'Couples' },
    girls: { title: 'A spa day for the girls', names: ['You'], picks: ['Facial'], occasion: 'Birthday', group: true }
  };
  const MIN_G = 3, MAX_G = 6;
  const card = $('#card'), guestsEl = $('#guests'), countEl = $('#count'), form = $('#rsvp'), done = $('#done'), status = $('#status');
  let party = null, girls = 4, opened = false, pendingOccasion = null, overridePick = null;
  const chosen = () => $$('select', guestsEl).map(s => s.value);

  function guestList() {
    const p = PARTIES[party];
    if (!p.group) return p.names.map((n, i) => ({ n, t: p.picks[i] }));
    return Array.from({ length: girls }, (_, i) => ({ n: i ? 'Guest ' + (i + 1) : 'You', t: i ? 'Mani-pedi' : 'Facial' }));
  }
  function renderGuests(keep) {
    const old = keep ? chosen() : [];
    guestsEl.innerHTML = '';
    guestList().forEach((g, i) => {
      const li = document.createElement('li'), id = 'g' + i;
      const pick = overridePick || old[i] || g.t;
      li.innerHTML = `<label for="${id}">${g.n}</label><select id="${id}" aria-label="Treatment for ${g.n === 'You' ? 'you' : g.n}">${TREATMENTS.map(t => `<option${t === pick ? ' selected' : ''}>${t}</option>`).join('')}</select>`;
      guestsEl.append(li);
    });
    overridePick = null;
    const group = !!PARTIES[party].group;
    countEl.hidden = !group;
    if (group) {
      $('#count-label').textContent = girls + ' of you' + (girls === MAX_G ? ' · more? Call Carmen' : '');
      $('#minus').disabled = girls <= MIN_G; $('#plus').disabled = girls >= MAX_G;
    }
  }
  function open(p) {
    party = p;
    $('#card-title').innerHTML = PARTIES[p].title.replace('&', '<span class="amp">&amp;</span>');
    renderGuests(false);
    if (!opened) {
      opened = true;
      $$('.it', card).forEach((li, i) => li.style.setProperty('--i', i));
      card.dataset.state = 'open';
      if (!calm) card.classList.add('writing');
    }
    status.textContent = PARTIES[p].title + ', ' + guestList().length + (guestList().length === 1 ? ' guest.' : ' guests.');
    if (form.classList.contains('open')) syncOccasion();
  }
  function syncOccasion() { $('#f-occasion').value = pendingOccasion || PARTIES[party].occasion; pendingOccasion = null; }

  $$('input[name="who"]').forEach(r => r.addEventListener('change', () => open(r.value)));
  $('#minus').addEventListener('click', () => { if (girls > MIN_G) { girls--; renderGuests(true); $('#minus').disabled ? $('#plus').focus() : 0; } });
  $('#plus').addEventListener('click', () => { if (girls < MAX_G) { girls++; renderGuests(true); $('#plus').disabled ? $('#minus').focus() : 0; } });

  function choose(p) { const r = $(`input[name="who"][value="${p}"]`); r.checked = true; open(p); }
  $$('[data-plan]').forEach(b => b.addEventListener('click', () => {
    overridePick = b.dataset.plan;
    if (!party) choose('two'); else open(party);
    $('#invite').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
    setTimeout(() => $('#g0').focus({ preventScroll: true }), calm ? 0 : 650);
  }));
  $('[data-gift]').addEventListener('click', () => {
    pendingOccasion = 'A gift for someone';
    if (!party) choose('me'); else syncOccasion();
    $('#invite').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
    setTimeout(() => $('input[name="who"]:checked').focus({ preventScroll: true }), calm ? 0 : 650);
  });

  /* Send it -> the request */
  $('#send').addEventListener('click', () => {
    if (!form.classList.contains('open')) { form.classList.add('open'); syncOccasion(); }
    done.hidden = true;
    form.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
    setTimeout(() => $('#f-name').focus({ preventScroll: true }), calm ? 0 : 500);
  });

  const day = $('#f-day'), t = new Date();
  day.min = new Date(t.getTime() - t.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);

  function setErr(input, msg) {
    const e = $('#e-' + input.id.slice(2)); e.textContent = msg;
    if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
    return !msg;
  }
  const checkName = () => setErr($('#f-name'), $('#f-name').value.trim() ? '' : 'Add your name so Carmen knows who’s coming.');
  const checkPhone = () => { const d = $('#f-phone').value.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, ''); return setErr($('#f-phone'), d.length === 10 ? '' : 'Add a 10-digit phone number for the confirmation.'); };
  $('#f-name').addEventListener('input', () => $('#f-name').hasAttribute('aria-invalid') && checkName());
  $('#f-phone').addEventListener('input', () => $('#f-phone').hasAttribute('aria-invalid') && checkPhone());

  form.addEventListener('submit', ev => {
    ev.preventDefault();
    const okN = checkName(), okP = checkPhone();
    if (!okN || !okP) { (!okN ? $('#f-name') : $('#f-phone')).focus(); return; }
    const name = $('#f-name').value.trim().split(/\s+/)[0];
    const gs = guestList().map((g, i) => ({ n: i === 0 ? name : g.n, t: chosen()[i] }));
    $('#f-guests').value = gs.map(g => g.n + ': ' + g.t).join('; ');
    const when = day.value ? new Date(day.value + 'T12:00').toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }) : 'a day that suits Carmen';
    const time = $('input[name="time"]:checked').value, occ = $('#f-occasion').value;
    const notes = $('#f-notes').value.trim();
    const sum = $('#done-sum'); sum.textContent = '';
    const lead = document.createElement('b');
    lead.textContent = `${gs.length === 1 ? 'Spa day for 1' : 'Spa day for ' + gs.length} · ${occ} · ${when}, ${time}.`;
    sum.append(lead, document.createElement('br'), gs.map(g => `${g.t} for ${g.n}`).join(' · ') + '.');
    if (notes) sum.append(document.createElement('br'), 'Note: ' + notes);
    form.classList.remove('open'); done.hidden = false; done.focus({ preventScroll: true });
    done.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' });
  });
  $('#edit').addEventListener('click', () => { done.hidden = true; form.classList.add('open'); $('#f-name').focus(); });

  /* hours: mark today (Bloomfield time) */
  const dow = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/New_York' })).getDay();
  $$('.hours tr').forEach(tr => { if (tr.dataset.days.split(',').includes(String(dow))) tr.classList.add('today'); });

  /* the map: focus moves inside the iframe, so draw its ring on the wrapper */
  const map = $('.map'), frame = $('.map iframe');
  addEventListener('blur', () => setTimeout(() => map.classList.toggle('is-focus', document.activeElement === frame)));
  addEventListener('focus', () => map.classList.remove('is-focus'));
  document.addEventListener('focusin', () => map.classList.remove('is-focus'));

  /* back to top */
  const top = $('#totop');
  const onScroll = () => top.classList.toggle('on', scrollY > innerHeight * .9);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
})();
