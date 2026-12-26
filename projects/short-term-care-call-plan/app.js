(() => {
  const { facilities, offices, scripts, order, needs_review } = call_plan;
  const get = selector => document.querySelector(selector);
  const choices = { first: 'PKUPF', office_id: offices[0].id, swap: false };
  let calls = order(choices);
  let current = 0;

  // Keep the actual checkbox nodes with each contact when the plan changes.
  function make_sheet(item) {
    const sheet = get('#sheet').content.firstElementChild.cloneNode(true);
    const script = scripts[item.type];
    sheet.querySelector('h2').textContent = item.name;
    const link = sheet.querySelector('.contact');
    link.href = item.url;
    link.querySelector('span').textContent = item.type === 'PSP'
      ? 'Telefonnummer beim Pflegestützpunkt' : 'Telefonnummer beim Betreiber';
    sheet.querySelector('blockquote').textContent = '„' + script.opening + '“';
    const list = sheet.querySelector('.questions');
    for (const question of script.questions) {
      const label = document.createElement('label');
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.autocomplete = 'off';
      label.append(box, question);
      list.append(label);
    }
    function update_count() {
      const count = list.querySelectorAll(':checked').length;
      sheet.querySelector('.counter').textContent = count + ' von ' + script.questions.length;
    }
    list.addEventListener('change', update_count);
    update_count();
    return sheet;
  }

  const sheets = new Map([...facilities, ...offices].map(item => [item.id, make_sheet(item)]));

  function show_call(index, focus_guide) {
    current = index;
    const active = calls[index];
    for (const row of document.querySelectorAll('.row')) {
      row.setAttribute('aria-current', row.dataset.id === active.id ? 'step' : 'false');
    }
    for (const item of calls) sheets.get(item.id).hidden = item !== active;
    const last = index === calls.length - 1;
    get('#next span').textContent = last ? 'Zum Plan' : 'Nächster Anruf';
    get('#alternative').hidden = !last;
    get('#back').textContent = index === 0 ? 'Zum Plan' : 'Voriger Anruf';
    const sheet = sheets.get(active.id);
    get('#status').textContent = sheet.querySelector('.kicker').textContent + ' – ' + active.name;
    if (focus_guide) {
      sheet.querySelector('h2').focus({ preventScroll: true });
      const guide = get('#guide');
      guide.scrollIntoView({ block: guide.offsetHeight >= window.innerHeight ? 'start' : 'nearest' });
    }
  }

  function update_plan(selected_id) {
    calls = order(choices);
    for (const button of document.querySelectorAll('[data-first]')) {
      button.setAttribute('aria-pressed', button.dataset.first === choices.first);
    }
    const leading_group = get(choices.first === 'PSP' ? '#advice' : '#facilities');
    if (get('#groups').firstElementChild !== leading_group) get('#groups').prepend(leading_group);
    get('#facilities .rows').replaceChildren();
    get('#advice .rows').replaceChildren();
    get('#sheets').replaceChildren();
    calls.forEach((item, index) => {
      const row = get('#row').content.firstElementChild.cloneNode(true);
      row.dataset.id = item.id;
      row.querySelector('.number').textContent = index + 1;
      row.querySelector('strong').textContent = item.name;
      row.querySelector('.identity span').textContent = item.location;
      row.addEventListener('click', () => show_call(index, true));
      get(item.type === 'PSP' ? '#advice .rows' : '#facilities .rows').append(row);
      const sheet = sheets.get(item.id);
      sheet.querySelector('.kicker').textContent =
        'Anruf ' + (index + 1) + ' von ' + calls.length + ' · ' + scripts[item.type].role;
      get('#sheets').append(sheet);
    });
    show_call(selected_id ? calls.findIndex(item => item.id === selected_id) : 0, false);
  }

  for (const office of offices) {
    get('#office').add(new Option(office.location, office.id));
  }
  get('#office').value = choices.office_id;
  get('#office').addEventListener('change', event => {
    choices.office_id = event.target.value;
    update_plan(choices.office_id);
  });
  for (const button of document.querySelectorAll('[data-first]')) {
    button.addEventListener('click', () => {
      choices.first = button.dataset.first;
      update_plan();
    });
  }
  get('#swap').addEventListener('click', () => {
    choices.swap = !choices.swap;
    update_plan();
  });
  get('#next').addEventListener('click', () => {
    if (current + 1 < calls.length) show_call(current + 1, true);
    else get('#prompt').focus();
  });
  get('#back').addEventListener('click', () => {
    if (current > 0) show_call(current - 1, true);
    else get('#prompt').focus();
  });
  get('#print').addEventListener('click', () => window.print());

  function show_age() {
    const today = new Intl.DateTimeFormat("sv-SE", {timeZone: "Europe/Berlin"}).format(new Date());
    get('#age').hidden = !needs_review(today);
  }
  window.addEventListener("pageshow", show_age);
  window.addEventListener("focus", show_age);
  window.addEventListener("beforeprint", show_age);
  document.addEventListener("visibilitychange", show_age);
  show_age();
  update_plan();
  get('#fallback').hidden = true;
  get('.workspace').hidden = false;
  get('#print').hidden = false;
})();
