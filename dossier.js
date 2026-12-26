(() => {
  const dialog = document.getElementById('stats-dialog');
  const trigger = document.getElementById('stats-trigger');
  const tablist = dialog.querySelector('[role=tablist]');
  const stack = dialog.querySelector('.file-stack');
  const format = number => number.toLocaleString('en-US');

  // Shared with the travel map. Taiwan remains outside the 195-country tally.
  const countries = Object.keys(travelLog).filter(code => code !== '158').length;
  const followers = { instagram: 458, youtube: 29, twitter: 23, substack: 3, github: 0, linkedin: 1243 };
  const total = Object.values(followers).reduce((sum, count) => sum + count, 0);

  // The portrait defaults to the same image as the profile button.
  const file = {
    name: 'Francesco Salvatore',
    portrait: trigger.querySelector('img').src,
    reference: 'FS–0531',
    born: new Date(2006, 4, 31),
    summary: 'Just a chill guy, loves hard work, defines what the best version of himself looks like and becomes that version of himself. Always looking for fun, cool people to hang out with.',
    sheets: [
      {
        id: 'overview', label: 'Overview', title: 'Subject profile',
        fields: [['Age', 'age'], ['Days alive', 'days'], ['Base of operations', 'Eindhoven, NL']]
      },
      {
        id: 'physical', label: 'Physical', title: 'Physical record',
        description: `Tall male, approximately 6'1", lean athletic build.`,
        fields: [['Age', 'age'], ['Days alive', 'days']],
        records: [['Fastest 5 km run', '21:30 min'], ['Most cycled in one day', '102.85 km'], ['Bench press PB', '100 kg']]
      },
      {
        id: 'social', label: 'Social', title: 'Social & travel',
        fields: [['Relationship status', 'In a relationship'], ['Countries visited', countries + ' / 195'],
          ['Social media followers', format(total)], ['Website visitors · last 365 days', 546]],
        link: ['See my travel map', '#travel-map']
      },
      {
        id: 'skills', label: 'Skills', title: 'Skills & interests',
        fields: [['Peak chess puzzle Elo', 2136]],
        notes: [
          ['Off the clock', 'Chess puzzles, hiking, travel, reading and writing.']
        ],
        link: ['Explore my projects', '#projects']
      }
    ]
  };

  function element(parent, tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    parent.append(node);
    return node;
  }

  function addFields(panel, fields, style) {
    const list = element(panel, 'dl', undefined, style);
    for (const [label, value] of fields) {
      const row = element(list, 'div');
      element(row, 'dt', label);
      const field = element(row, 'dd', value);
      if (value === 'age' || value === 'days') field.dataset.clock = value;
    }
  }

  const pages = file.sheets.map((sheet, index) => {
    const tab = element(tablist, 'button', sheet.label);
    const panel = element(stack, 'div');
    tab.id = 'tab-' + sheet.id;
    panel.id = 'sheet-' + sheet.id;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panel.id);
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    panel.tabIndex = 0;
    tab.onclick = () => select(index);

    const heading = element(panel, 'div', undefined, 'file-heading');
    element(heading, 'span', '№ ' + file.reference + ' / 0' + (index + 1));
    element(heading, 'span', 'Personal file', 'file-stamp');
    if (sheet.id === 'overview') {
      const identity = element(panel, 'div', undefined, 'file-identity');
      const photo = element(identity, 'figure');
      const img = element(photo, 'img');
      img.src = file.portrait;
      img.alt = file.name;
      element(photo, 'figcaption', file.reference);
      const bio = element(identity, 'div');
      element(bio, 'strong', sheet.title);
      element(bio, 'h2', file.name);
      element(identity, 'p', file.summary);
    } else {
      element(panel, 'h2', sheet.title);
      if (sheet.description) element(panel, 'p', sheet.description, 'file-description');
    }
    if (sheet.notes) addFields(panel, sheet.notes, 'file-notes');
    addFields(panel, sheet.fields, sheet.id === 'overview' || sheet.records ? 'file-facts' : 'file-lines');
    if (sheet.records) {
      element(panel, 'h3', 'Personal bests');
      addFields(panel, sheet.records, 'file-lines');
    }
    if (sheet.link) element(panel, 'a', sheet.link[0] + ' →').href = sheet.link[1];
    return { tab, panel };
  });

  function select(index) {
    pages.forEach(({ tab, panel }, i) => {
      tab.tabIndex = i === index ? 0 : -1;
      tab.setAttribute('aria-selected', String(i === index));
      panel.hidden = i !== index;
      if (!panel.hidden) panel.scrollTop = 0;
    });
  }

  tablist.onkeydown = event => {
    const i = pages.findIndex(page => page.tab === event.target);
    const count = pages.length;
    const target = { ArrowLeft: (i + count - 1) % count, ArrowRight: (i + 1) % count,
      Home: 0, End: count - 1 }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    select(target);
    pages[target].tab.focus();
  };

  let midnightTimer;
  function refresh() {
    const today = new Date();
    const year = today.getFullYear();
    const birthday = new Date(year, file.born.getMonth(), file.born.getDate());
    // Compare local calendar dates without counting daylight saving shifts.
    const day = date => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
    const clock = {
      age: year - file.born.getFullYear() - Number(today < birthday),
      days: format((day(today) - day(file.born)) / 86400000)
    };
    dialog.querySelectorAll('[data-clock]').forEach(node => node.textContent = clock[node.dataset.clock]);
    clearTimeout(midnightTimer);
    midnightTimer = setTimeout(refresh, new Date(year, today.getMonth(), today.getDate() + 1) - today);
  }

  trigger.onclick = () => {
    select(0);
    refresh();
    dialog.showModal();
  };
  document.addEventListener('visibilitychange', () => {
    if (dialog.open && !document.hidden) refresh();
  });

  async function dismiss(destination) {
    if (dialog.classList.contains('closing')) return;
    dialog.classList.add('closing');
    await Promise.allSettled(dialog.getAnimations().map(animation => animation.finished));
    dialog.close();
    dialog.classList.remove('closing');
    clearTimeout(midnightTimer);
    trigger.focus({ preventScroll: true });
    if (destination) location.hash = destination;
  }

  dialog.oncancel = event => {
    event.preventDefault();
    dismiss();
  };
  dialog.onclick = event => {
    const link = event.target.closest('a');
    if (link) {
      if (event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      dismiss(link.hash);
    } else if (event.target.closest('.file-close')) {
      dismiss();
    } else if (event.target === dialog) {
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right ||
          event.clientY < rect.top || event.clientY > rect.bottom) dismiss();
    }
  };
})();
