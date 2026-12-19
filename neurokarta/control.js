'use strict';

const controlStorageKey = paperKeys.control;
let controlDrafts = {};
try {
  const saved = JSON.parse(localStorage.getItem(controlStorageKey));
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) controlDrafts = saved;
} catch {
  // Keep drafts in memory when storage is unavailable.
}

const controlForm = document.getElementById('control-form');
const controlPicker = document.getElementById('control-variant');
const controlStatus = document.getElementById('control-status');
const controlDocs = document.getElementById('control-docs');
const availableTests=Object.entries(testKinds).filter(([key])=>paper.tests.some(t=>t.mode===key));
const controlVariants=Object.fromEntries(availableTests.map(([key])=>[key,paper.tests.filter(test=>test.mode===key).map(test=>{
  const topic=nodes.find(n=>n.id===test.to);
  return {...test,questions:test.questions.map((q,i)=>({...q,title:'Вопрос '+(i+1),topics:topic ? [[topic.id,topic.title]]:[]}))};
})]));
for(const [key,label] of availableTests) document.querySelector('.control-switch').append(controlLink(label,'#'+key,''));
const controlNav = [...document.querySelectorAll('.control-switch a')];
const controlSelections = new Map();
let controlMode;

function controlElement(tag, content = '', className = '') {
  const node = document.createElement(tag);
  if (content) node.textContent = content;
  if (className) node.className = className;
  return node;
}

function controlLink(label, href, className = 'source-link', newTab = false) {
  const link = controlElement('a', label, className);
  link.href = href;
  if (newTab) {
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
  }
  return link;
}

function saveControlDrafts() {
  try {
    localStorage.setItem(controlStorageKey, JSON.stringify(controlDrafts));
  } catch {
    // The form stays usable in the current visit.
  }
}

function controlResponse(variant, index) {
  const key = variant.id + ':' + index;
  const previous = controlDrafts[key];
  if (previous && typeof previous === 'object' && !Array.isArray(previous)) return previous;
  return (controlDrafts[key] = { answer:'', shown:false, checked:false });
}

function renderControlQuestion(question, index, state, updateStatus) {
  const heading = controlElement('h3', question.title);
  heading.id = 'control-question-' + index;
  const card = controlElement('section', '', 'control-card surface');
  card.setAttribute('aria-labelledby', heading.id);
  const prompt = controlElement('p');
  renderMathText(prompt, question.prompt);

  const field = controlElement('label', 'Мой ответ', 'practice-field');
  const input = controlElement('textarea');
  input.rows = 4;
  input.maxLength = 4500;
  input.value = state.answer ?? '';
  field.append(input);

  const review = controlElement('button', 'Показать критерии', 'primary');
  review.type = 'button';
  const feedback = controlElement('section', '', 'control-feedback');
  feedback.id = 'control-feedback-' + index;
  review.setAttribute('aria-controls', feedback.id);
  const criteria = controlElement('p');
  renderMathText(criteria, question.criteria);
  feedback.append(controlElement('h4','Критерии самопроверки'), criteria);
  const checkLabel = controlElement('label');
  const check = controlElement('input');
  check.type = 'checkbox';
  check.checked = Boolean(state.checked);
  checkLabel.append(check, document.createTextNode(' Сверил ответ'));
  feedback.append(checkLabel);

  function updateReview() {
    const answered = Boolean(input.value.trim());
    review.disabled = !answered;
    feedback.hidden = !answered || !state.shown;
    review.textContent = feedback.hidden ? 'Показать критерии' : 'Скрыть критерии';
    review.setAttribute('aria-expanded', String(!feedback.hidden));
  }
  updateReview();
  input.addEventListener('input', () => {
    state.answer = input.value;
    state.checked = false;
    check.checked = false;
    if (!input.value.trim()) state.shown = false;
    updateReview();
    updateStatus();
    saveControlDrafts();
  });
  review.addEventListener('click', () => {
    if (!input.value.trim()) return;
    state.shown = !state.shown;
    updateReview();
    saveControlDrafts();
  });
  check.addEventListener('change', () => {
    state.checked = check.checked;
    updateStatus();
    saveControlDrafts();
  });

  const list = controlElement('ul', '', 'reading-tags');
  list.setAttribute('aria-label', 'Понятия на карте');
  for (const [id, label] of new Map(question.topics)) {
    const item = controlElement('li');
    item.append(controlLink(label, './#concept=' + encodeURIComponent(id), 'reading-tag reading-tag-link'));
    list.append(item);
  }
  card.append(heading, prompt, field, review, feedback, list);
  return card;
}

function renderControlVariant() {
  const variants = controlVariants[controlMode];
  const variant = variants.find(item => item.id === controlPicker.value) ?? variants[0];
  controlSelections.set(controlMode, variant.id);
  document.getElementById('control-heading').textContent = variant.title;
  controlDocs.replaceChildren();
  if(variant.url) controlDocs.append(controlLink(variant.sourceName || 'Материал',variant.url,'source-link',true));
  const states = variant.questions.map((_, index) => controlResponse(variant, index));
  function updateStatus() {
    const answered = states.filter(state => String(state.answer ?? '').trim()).length;
    const checked = states.filter(state => state.checked).length;
    controlStatus.textContent = 'Ответов ' + answered + ' из ' + states.length + ' · сверено ' + checked;
  }
  controlForm.replaceChildren(...variant.questions.map((question, index) =>
    renderControlQuestion(question, index, states[index], updateStatus)));
  updateStatus();
}

function showControlMode(focus = false) {
  const [key, selectedVariant, fragment] = window.location.hash.slice(1).split('/');
  if(!availableTests.length) {
    document.getElementById('control-heading').textContent='Контрольных пока нет. Создайте работу в разделе «Практика и контроль» на карте.';
    return;
  }
  const [mode, title] = availableTests.find(([item]) => item === key) ?? availableTests[0];
  controlMode = mode;
  for (const link of controlNav) {
    if (link.getAttribute('href') === '#' + mode) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  const heading = document.getElementById('control-heading');
  heading.textContent = title;
  const variants = controlVariants[mode];
  const choice = selectedVariant ?? controlSelections.get(mode);
  controlPicker.replaceChildren(...variants.map(variant => {
    const option = controlElement('option', variant.title);
    option.value = variant.id;
    return option;
  }));
  controlPicker.value = variants.some(variant => variant.id === choice) ? choice : variants[0].id;
  document.getElementById('control-picker').hidden = variants.length < 2;
  renderControlVariant();
  const anchor = controlSearchAnchor(fragment);
  if (anchor) {
    anchor.tabIndex = -1;
    anchor.focus({ preventScroll:true });
    anchor.scrollIntoView({ block:'center' });
  } else if (focus) heading.focus({ preventScroll:true });
}

function controlSearchAnchor(fragment) {
  const match = /^control-(question|feedback)-(\d+)$/.exec(fragment);
  if (!match) return null;
  if (match[1] === 'feedback') {
    const feedback = document.getElementById(fragment);
    if (feedback) {
      try {
        const key = 'neurocalculus-search-disclosure';
        if (sessionStorage.getItem(key) === window.location.hash) {
          sessionStorage.removeItem(key);
          feedback.hidden = false;
        }
      } catch {
        // Criteria remain behind the normal answer field if session storage is unavailable.
      }
      if (!feedback.hidden) return feedback;
    }
  }
  return document.getElementById('control-question-' + match[2]);
}

controlForm.addEventListener('submit', event => event.preventDefault());
controlPicker.addEventListener('change', renderControlVariant);
window.addEventListener('hashchange', () => showControlMode(true));
showControlMode();
