const solverVisits = new Map();
let activeSolver = null;

function isSolverReference(reference) {
  return reference?.kind === 'solve';
}

function solverLaunch(id) {
  const action = button('secondary solver-launch');
  action.textContent = 'Решать на весь экран';
  action.addEventListener('click', () => openSolver(id));
  return action;
}

function solverHistoryState() {
  if (!activeSolver) return null;
  return { ...activeSolver, scroll:$('solver').scrollTop };
}

function rememberSolver() {
  const state = solverHistoryState();
  if (state) solverVisits.set(state.id, state);
}

function showSolver(id, problem, restored = null) {
  const dialog = $('solver');
  const currentHash = window.location.hash;
  const from = parseMapHref(currentHash);
  const old = restored ?? (isMethodsReference(from) ? solverVisits.get(id) : null);
  const returnHash = old?.returnHash ?? activeSolver?.returnHash ?? (isSolverReference(from) ? '' : currentHash);
  rememberSolver();
  activeSolver = { id, returnHash };

  for (const modal of [$('practice-catalog'), $('search-dialog')]) {
    if (modal.open) modal.close();
  }
  const relationTask = id.startsWith('relation:');
  const node = byId.get(problem.to);
  const domain = activeDomains.find(item => item.id === topicDomain(node));
  const initiative = relationTask ? problem.initiative : !problem.number && node.initiative;
  setTone(dialog, initiative ? { initiative:true } : (node.initiative && problem.number ? domain : node));
  $('solver-title').textContent = markedName({ initiative }, problem.title);
  const kind = relationTask ? 'Задача на связи' : problem.number ? taskCitation(problem) : 'Упражнение к понятию';
  $('solver-discipline').textContent = domain.title + ' · ' + kind + (initiative ? ' · Авторское дополнение' : '');
  const prompt = relationTask ? exercisesForRelation(problem)[0] : problem.prompt;
  renderMathText($('solver-prompt'), prompt);
  const figure = $('solver-figure');
  fillFigure(node, figure, false);
  figure.querySelector('figcaption')?.prepend('Рисунок к теме · ' + displayName(node) + '. ');
  $('solver-worksheet').replaceChildren(relationTask ? buildFullscreenRelationPractice(problem) : buildPractice(problem, true));

  const signal = button('secondary');
  signal.textContent = 'Импульс на карте';
  if (relationTask) signal.disabled = problem.weight <= 0;
  signal.addEventListener('click', () => navigateMap({ kind:'task', id }, () => {
    if (relationTask) {
      showRelationExercise(problem);
      activateRelation(problem);
    } else {
      showPracticeTask(problem);
      deliverTask(problem);
    }
  }));
  const note = document.createElement('small');
  note.textContent = 'Эксперимент с распространением сигнала по графу.';
  $('solver-actions').replaceChildren(signal, note);
  if (!dialog.open) dialog.showModal();
  queueSolverFormulaLayout();
  $('solver-title').focus({ preventScroll:true });
  dialog.scrollTop = old?.scroll ?? 0;
}

function openSolver(id) {
  const problem = mapTaskById(id);
  if (problem) navigateMap({ kind:'solve', id }, () => showSolver(id, problem));
}

function restoreSolver(state) {
  if (!state) return;
  const problem = mapTaskById(state.id);
  if (problem) showSolver(state.id, problem, state);
}

function closeSolver() {
  if (!$('solver').open) return;
  rememberSolver();
  const id = activeSolver.id;
  activeSolver = null;
  $('solver').close();
  // Refresh only the matching compact worksheet after edits made in the dialog.
  if (openExercise?.id === id || (activeEdge && id === 'relation:' + activeEdge.id)) {
    const inspector = $('inspector-panel');
    const scroll = inspector.scrollTop;
    showInspector();
    inspector.scrollTop = scroll;
    syncSignal();
  }
}

let solverLayoutFrame = 0;
function queueSolverFormulaLayout() {
  if (solverLayoutFrame || !$('solver').open) return;
  solverLayoutFrame = requestAnimationFrame(() => {
    solverLayoutFrame = 0;
    for (const formula of $('solver').querySelectorAll('.katex')) {
      if (formula.scrollWidth > formula.clientWidth + 1 && formula.clientWidth) {
        formula.tabIndex = 0;
        formula.setAttribute('role', 'group');
        formula.setAttribute('aria-label', 'Прокручиваемая формула');
      } else {
        formula.removeAttribute('tabindex');
        formula.removeAttribute('role');
        formula.removeAttribute('aria-label');
      }
    }
  });
}

function setUpSolver() {
  registerMapLink('solve', mapTaskById, (_, id) => openSolver(id));
  const leave = () => {
    if (!activeSolver) return;
    const { returnHash } = activeSolver;
    navigateMap(null, () => {
      const button = $('inspector-panel').hidden ? null : $('inspector').querySelector('.solver-launch');
      (button ?? $('practice-btn')).focus({ preventScroll:true });
    }, returnHash);
  };
  $('solver-close').addEventListener('click', leave);
  new ResizeObserver(queueSolverFormulaLayout).observe($('solver'));
  $('solver').addEventListener('toggle', queueSolverFormulaLayout, true);
  document.fonts?.ready.then(queueSolverFormulaLayout);
  $('solver').addEventListener('cancel', event => {
    event.preventDefault();
    leave();
  });
}
