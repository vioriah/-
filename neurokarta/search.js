const searchCollator = new Intl.Collator('ru-RU');
const searchPageSize = 24;
const searchFilterIds = ['search-discipline', 'search-type', 'search-source'];
const searchKindLabels = new Map(Object.entries({
  domain:'Дисциплина', part:'Раздел', cluster:'Кластер', concept:'Понятие',
  theorem:'Теорема', proof:'Доказательство', formula:'Формула', fragment:'Фрагмент карточки',
  relation:'Связь', task:'Задача', solution:'Решение задачи', step:'Шаг решения',
  method:'Метод', course:'Курс', lecture:'Занятие', route:'Маршрут', chapter:'Глава',
  assessment:'Контроль знаний', source:'Источник', experiment:'Опыт'
}));
let renderSearch;

function searchText(value) {
  return mathNotation(String(value ?? '')).normalize('NFKC').toLocaleLowerCase('ru')
    .replaceAll('ё','е').replace(/[–—−]/g, '-').replace(/\s+/g, ' ').trim();
}

function searchHistoryState() {
  const dialog = $('search-dialog');
  if (!dialog.open) return null;
  return {
    query:$('search-field').value,
    filters:searchFilterIds.map(id => $(id).value),
    scroll:dialog.scrollTop,
    shown:Number(dialog.dataset.limit),
    result:document.activeElement?.closest('[data-search-result]')?.dataset.searchResult
  };
}

function restoreSearchHistory(state) {
  if (!state || !renderSearch) return;
  const dialog = $('search-dialog');
  $('search-field').value = state.query;
  renderSearch.show(state);
  dialog.scrollTop = state.scroll;
}

function appendSearchHighlight(parent, { text, ranges }) {
  let end = 0;
  for (const [from, to] of ranges) {
    parent.append(document.createTextNode(text.slice(end, from)));
    const match = document.createElement('mark');
    match.textContent = text.slice(from, to);
    parent.append(match);
    end = to;
  }
  parent.append(document.createTextNode(text.slice(end)));
}

function searchSelectOptions(select, values) {
  const selected = select.value;
  select.replaceChildren(select.firstElementChild);
  for (const [value, name] of [...values].sort(([, a], [, b]) => searchCollator.compare(a,b))) {
    select.append(new Option(name, value));
  }
  select.value = [...select.options].some(item => item.value === selected) ? selected : '';
}

function setUpSearch() {
  const dialog = $('search-dialog');
  const input = $('search-field');
  const results = $('search-results');
  const status = $('search-status');
  const suggestions = $('search-suggestions');
  const more = $('search-more');
  const reset = $('search-reset');
  const filters = searchFilterIds.map(id => $(id));
  const [discipline, type, source] = filters;
  let entries = [];
  let matches = [];
  let available = [];
  let query = '';
  let shown = searchPageSize;
  let pendingUpdate;

  function showSpoilerConsent(row, entry) {
    const previous = results.querySelector('.search-consent');
    previous?.previousElementSibling?.setAttribute('aria-expanded', 'false');
    previous?.remove();
    row.setAttribute('aria-expanded', 'true');
    const controls = document.createElement('div');
    controls.className = 'search-consent';
    controls.dataset.searchResult = entry.id;
    const proceed = button('primary');
    proceed.textContent = 'Показать и открыть решение';
    proceed.addEventListener('click', () => openSearchResult(entry, { allowSpoiler:true }));
    const cancel = button('secondary');
    cancel.textContent = 'Скрыть';
    cancel.addEventListener('click', () => {
      row.setAttribute('aria-expanded', 'false');
      controls.remove();
      row.focus();
    });
    controls.append(proceed, cancel);
    row.after(controls);
    proceed.focus();
  }

  function rowFor(entry) {
    const row = button('practice-option search-option');
    row.dataset.searchResult = entry.id;
    const name = document.createElement('strong');
    const title = (entry.initiative ? '★ ' : '') + entry.title;
    appendSearchHighlight(name, { text:title, ranges:searchHighlightRanges(title, query) });
    const meta = document.createElement('span');
    meta.className = 'search-result-meta';
    const kind = searchKindLabels.get(entry.kind) ?? 'Материал';
    const where = entry.where ?? entry.label ?? (entry.disciplines?.length === 1
      ? activeDomains.find(domain => domain.id === entry.disciplines[0])?.title : '');
    const details = [...new Set([kind, ...(where?.split(' · ') ?? [])].filter(Boolean))];
    if (entry.sources?.[0] && !details.some(detail => detail.includes(entry.sources[0]))) details.push(entry.sources[0]);
    if (entry.initiative && !details.includes('Авторское дополнение')) details.push('Авторское дополнение');
    meta.textContent = details.join(' · ');
    if (entry.initiative) row.classList.add('search-initiative');
    const excerpt = document.createElement('span');
    excerpt.className = 'search-excerpt';
    if (entry.spoiler) {
      row.setAttribute('aria-expanded', 'false');
      excerpt.classList.add('search-spoiler');
      excerpt.textContent = 'Совпадение в решении. Ответ скрыт.';
    } else {
      appendSearchHighlight(excerpt, searchResultSnippet(entry, query));
    }
    row.append(name, meta);
    if (excerpt.textContent) row.append(excerpt);
    row.addEventListener('click', () => {
      if (entry.spoiler) showSpoilerConsent(row, entry);
      else openSearchResult(entry);
    });
    return row;
  }

  function draw(from = 0) {
    if (!from) results.replaceChildren();
    const rows = matches.slice(from, shown).map(rowFor);
    results.append(...rows);
    dialog.dataset.limit = shown;
    more.hidden = matches.length <= shown;
    reset.hidden = !filters.some(filter => filter.value);
    suggestions.replaceChildren();
    suggestions.hidden = true;

    if (!query && reset.hidden) {
      status.textContent = entries.length ? 'Введите запрос или выберите фильтр.' : 'Карта пока пуста. Добавьте понятие или учебный материал.';
    } else if (matches.length) {
      status.textContent = matches.length + ' ' + plural(matches.length, ['результат','результата','результатов']);
    } else {
      status.textContent = 'Совпадений нет.';
      const alternative = query && suggestSearchQuery(query, available);
      if (alternative) {
        const hint = button('secondary');
        hint.textContent = 'Искать «' + alternative + '»';
        hint.addEventListener('click', () => {
          input.value = alternative;
          update();
          input.focus();
        });
        suggestions.append(hint);
      } else if (reset.hidden) {
        suggestions.textContent = 'Попробуйте более короткий запрос или название понятия.';
      }
      suggestions.hidden = !suggestions.textContent;
    }
    return rows;
  }

  function update(limit = searchPageSize) {
    clearTimeout(pendingUpdate);
    query = input.value.trim();
    shown = limit;
    available = entries.filter(entry =>
      (!discipline.value || entry.disciplines?.includes(discipline.value)) &&
      (!type.value || entry.kind === type.value) &&
      (!source.value || entry.sources?.includes(source.value)));
    matches = query ? rankSearchEntries(query, available) :
      filters.some(filter => filter.value) ? available.filter(entry => !entry.spoiler) : [];
    draw();
  }

  function show(state) {
    if (!dialog.open) {
      entries = buildSearchDocuments();
      const names = new Map(activeDomains.map(domain => [domain.id, domain.title]));
      searchSelectOptions(discipline, new Map(entries.flatMap(entry =>
        (entry.disciplines ?? []).filter(id => names.has(id)).map(id => [id, names.get(id)]))));
      searchSelectOptions(type, new Map(entries.map(entry => [entry.kind, searchKindLabels.get(entry.kind) ?? 'Материал'])));
      searchSelectOptions(source, new Map(entries.flatMap(entry => (entry.sources ?? []).map(name => [name, name]))));
      if (state) state.filters.forEach((value, index) => { filters[index].value = value; });
      dialog.showModal();
    }
    update(state?.shown || searchPageSize);
    const match = state && [...results.children].find(row => row.dataset.searchResult === state.result);
    if (match) match.focus({ preventScroll:true });
    else {
      input.focus();
      if (!state) input.select();
    }
  }

  renderSearch = { show };
  $('search-btn').addEventListener('click', () => show());
  input.addEventListener('input', () => {
    clearTimeout(pendingUpdate);
    pendingUpdate = setTimeout(update, 100);
  });
  for (const filter of filters) filter.addEventListener('change', () => update());
  reset.addEventListener('click', () => {
    for (const filter of filters) filter.value = '';
    update();
    input.focus();
  });
  more.addEventListener('click', () => {
    const from = shown;
    shown += searchPageSize;
    draw(from)[0]?.focus();
  });
  input.addEventListener('keydown', event => {
    if (event.isComposing || !['Enter','ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    if (input.value.trim() !== query) update();
    const first = results.querySelector('.search-option');
    if (event.key === 'Enter') first?.click();
    else first?.focus();
  });
  results.addEventListener('keydown', event => {
    const row = event.target.closest('.search-option');
    if (!row || !['ArrowDown','ArrowUp'].includes(event.key)) return;
    event.preventDefault();
    const rows = [...results.querySelectorAll('.search-option')];
    const index = rows.indexOf(row) + (event.key === 'ArrowDown' ? 1 : -1);
    if (index < 0) input.focus();
    else (rows[index] ?? (!more.hidden && more))?.focus?.();
  });
  window.addEventListener('keydown', event => {
    if (event.defaultPrevented || !(event.ctrlKey || event.metaKey) || event.altKey || event.key.toLowerCase() !== 'k') return;
    if (document.querySelector('dialog[open]:not(#search-dialog, #solver, #methods-dialog)')) return;
    event.preventDefault();
    show();
  });

  if (new URLSearchParams(location.search).has('search')) {
    requestAnimationFrame(() => {
      if (!dialog.open) show();
    });
  }
}
