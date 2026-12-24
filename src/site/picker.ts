/**
 * Our own dropdown in place of the browser's. It is built from a normal <select>, which stays in the page
 * (hidden) and keeps the value, so forms and other scripts work as before. Without scripts the select is used.
 * Phone: the list opens as a sheet from the bottom. Keyboard: arrows, Home, End, letters, Enter, Escape.
 */
let count = 0;
export function picker(select: HTMLSelectElement): void {
  const id = `pk${count++}`;
  const box = Object.assign(document.createElement('div'), { className: 'pk' });
  const button = Object.assign(document.createElement('button'), { type: 'button', className: 'pk__btn', id });
  const list = Object.assign(document.createElement('div'), { className: 'pk__list', id: `${id}-l`, hidden: true });
  button.setAttribute('role', 'combobox');
  button.setAttribute('aria-haspopup', 'listbox');
  button.setAttribute('aria-expanded', 'false');
  button.setAttribute('aria-controls', list.id);
  list.setAttribute('role', 'listbox');
  const label = select.getAttribute('aria-labelledby');
  const name = select.getAttribute('aria-label');
  if (label) { button.setAttribute('aria-labelledby', `${label} ${id}`); list.setAttribute('aria-labelledby', label); }
  if (name) list.setAttribute('aria-label', name);

  const items: HTMLElement[] = [];
  const add = (o: HTMLOptionElement, into: HTMLElement) => {
    const el = Object.assign(document.createElement('div'), { className: 'pk__opt', id: `${id}-${items.length}` });
    el.setAttribute('role', 'option');
    el.dataset.value = o.value;
    el.append(Object.assign(document.createElement('span'), { textContent: o.text }));
    if (o.dataset.note) el.append(Object.assign(document.createElement('small'), { textContent: o.dataset.note }));
    items.push(el);
    into.append(el);
  };
  for (const c of select.children) {
    if (c instanceof HTMLOptGroupElement) {
      const g = Object.assign(document.createElement('div'), { className: 'pk__group' });
      const head = Object.assign(document.createElement('div'), { className: 'pk__head', id: `${id}-g${list.children.length}`, textContent: c.label });
      g.setAttribute('role', 'group');
      g.setAttribute('aria-labelledby', head.id);
      g.append(head);
      for (const o of c.children) add(o as HTMLOptionElement, g);
      list.append(g);
    } else add(c as HTMLOptionElement, list);
  }

  let at = 0;
  const show = () => {
    button.textContent = select.selectedOptions[0]?.text ?? '';
    if (name) button.setAttribute('aria-label', `${name}: ${button.textContent}`);
    items.forEach((x) => x.setAttribute('aria-selected', String(x.dataset.value === select.value)));
  };
  const move = (n: number) => {
    at = Math.max(0, Math.min(items.length - 1, n));
    items.forEach((x, i) => x.classList.toggle('is-at', i === at));
    button.setAttribute('aria-activedescendant', items[at].id);
    items[at].scrollIntoView({ block: 'nearest' });
  };
  const open = () => {
    list.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    document.documentElement.classList.add('has-sheet');
    // open upwards when there is no room below (wide screens only; phones use the sheet)
    list.classList.toggle('is-up', innerHeight - button.getBoundingClientRect().bottom < 340 && button.getBoundingClientRect().top > 340);
    move(select.selectedIndex);
  };
  const close = () => {
    list.hidden = true;
    button.setAttribute('aria-expanded', 'false');
    button.removeAttribute('aria-activedescendant');
    document.documentElement.classList.remove('has-sheet');
  };
  const choose = (i: number) => {
    select.value = items[i].dataset.value!;
    show();
    close();
    select.dispatchEvent(new Event('change', { bubbles: true }));
  };
  let typed = '';
  let clear = 0;
  button.addEventListener('click', () => (list.hidden ? open() : close()));
  button.addEventListener('keydown', (e) => {
    const shut = list.hidden;
    if (e.key === 'Escape' && !shut) { e.preventDefault(); close(); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (shut) open(); else move(at + (e.key === 'ArrowDown' ? 1 : -1)); }
    else if ((e.key === 'Home' || e.key === 'End') && !shut) { e.preventDefault(); move(e.key === 'Home' ? 0 : items.length - 1); }
    else if ((e.key === 'Enter' || e.key === ' ') && !shut) { e.preventDefault(); choose(at); }
    else if (e.key === 'Tab' && !shut) close();
    else if (e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey) {
      typed += e.key.toLowerCase();
      clearTimeout(clear);
      clear = window.setTimeout(() => { typed = ''; }, 700);
      const hit = items.findIndex((x) => x.textContent!.toLowerCase().startsWith(typed));
      if (hit >= 0) { if (shut) open(); move(hit); }
    }
  });
  list.addEventListener('pointerdown', (e) => e.preventDefault()); // keep focus on the button
  list.addEventListener('click', (e) => { const i = items.indexOf((e.target as Element).closest('.pk__opt') as HTMLElement); if (i >= 0) choose(i); });
  document.addEventListener('pointerdown', (e) => { if (!list.hidden && !box.contains(e.target as Node)) close(); });

  select.before(box);
  box.append(button, list, select);
  select.hidden = true;
  show();
}
