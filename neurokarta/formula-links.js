let currentFormulaPreview = null;
let previewTimer;
let closeTimer;

function mathTitle(reference) {
  return mathTarget(reference)?.title ?? '';
}

function mathTarget({ kind, id }) {
  if (kind === 'concept') return byId.get(id);
  if (kind === 'relation') return edges.find(edge => edge.id === id);
  return null;
}

function mathHref({ kind, id }) {
  return mapHref({ kind, id });
}

function setMathLink(link, reference) {
  link.setAttribute('href', mathHref(reference));
  link.dataset.mathKind = reference.kind;
  link.dataset.mathId = reference.id;
}

function mathReference(link) {
  return { kind:link.dataset.mathKind, id:link.dataset.mathId };
}

function formulaLink(reference) {
  const anchor = document.createElement('a');
  anchor.className = 'formula-link';
  setMathLink(anchor, reference);
  anchor.setAttribute('aria-label', 'Формула · ' + mathTitle(reference));
  return anchor;
}

function referenceForInlineMath(code, fallback) {
  if (fallback && mathTarget(fallback)) return fallback;
  const match=nodes.find(node=>node.formula && node.formula.replace(/\s/g,'')===code.replace(/\s/g,''));
  return match ? {kind:'concept',id:match.id} : null;
}

function formulaPreviewEdge() {
  const anchor = currentFormulaPreview?.anchor;
  return anchor?.closest('#equation-layer') ? mathTarget(mathReference(anchor)) : null;
}

function dismissFormulaPreview() {
  clearTimeout(previewTimer);
  clearTimeout(closeTimer);
  if (!currentFormulaPreview) return;
  currentFormulaPreview.anchor.removeAttribute('aria-describedby');
  $('formula-preview').hidden = true;
  currentFormulaPreview = null;
  requestDraw();
}

function updateFormulaPreviewPosition() {
  if (!currentFormulaPreview) return;
  const { anchor } = currentFormulaPreview;
  const popover = $('formula-preview');
  if (!anchor.isConnected || anchor.closest('[hidden]')) {
    dismissFormulaPreview();
    return;
  }
  const rect = anchor.getBoundingClientRect();
  const { width, height } = popover.getBoundingClientRect();
  const w = document.documentElement.clientWidth;
  const h = document.documentElement.clientHeight;
  if (rect.bottom < 0 || rect.top > h || rect.left > w || rect.right < 0) {
    dismissFormulaPreview();
    return;
  }
  const left = Math.max(10, Math.min(w-width-10, rect.left+(rect.width-width)/2));
  const below = rect.bottom+8;
  const top = below+height < h-10 ? below : Math.max(10,rect.top-height-8);
  popover.style.left = left + 'px';
  popover.style.top = top + 'px';
}

function showFormulaPreview(anchor) {
  const reference = mathReference(anchor);
  const target = mathTarget(reference);
  if (!target || !anchor.isConnected || anchor.closest('[hidden]')) return;
  if (currentFormulaPreview?.anchor === anchor) {
    updateFormulaPreviewPosition();
    return;
  }
  currentFormulaPreview?.anchor.removeAttribute('aria-describedby');
  currentFormulaPreview = { anchor };
  const relation = reference.kind === 'relation';
  $('formula-preview-kind').textContent = relation ? target.kind : partTitles[target.part-1];
  $('formula-preview-title').textContent = target.title;
  const description = relation ? connectionCaption(target) : mathNotation(target.description);
  $('formula-preview-summary').textContent = description.length > 150
    ? description.slice(0,147).trimEnd() + '…' : description;
  const formula = $('formula-preview-equation');
  renderMath(formula, relation ? target.equation : target.formula,
    relation ? formulaForRelation(target) : conceptLatex[target.id]);
  formula.hidden = !(relation ? target.equation : target.formula);
  const link = $('formula-preview-link');
  setMathLink(link, reference);
  link.textContent = relation ? 'Открыть связь' : 'Открыть понятие';
  anchor.setAttribute('aria-describedby', 'formula-preview-summary');
  $('formula-preview').hidden = false;
  updateFormulaPreviewPosition();
}

function followMathReference(reference) {
  const target = mathTarget(reference);
  if (!target) return;
  dismissFormulaPreview();
  if (reference.kind === 'relation') {
    navigateMap(reference, () => {
      focusLine(graphLinksByEdge.concepts.get(target));
      closePanelOnNarrowScreen('inspector');
      $('article-title').focus({ preventScroll:true });
      $('article').scrollIntoView({ block:'start' });
    });
  }
  else readConcept(target.id, true);
}

function setUpFormulaLinks() {
  const popover = $('formula-preview');
  function enter(anchor, immediately) {
    clearTimeout(previewTimer);
    clearTimeout(closeTimer);
    if (immediately) showFormulaPreview(anchor);
    else previewTimer = setTimeout(() => showFormulaPreview(anchor), 160);
  }
  function leave(next) {
    clearTimeout(previewTimer);
    if (popover.contains(next) || currentFormulaPreview?.anchor.contains(next)) return;
    clearTimeout(closeTimer);
    closeTimer = setTimeout(dismissFormulaPreview, 220);
  }
  document.addEventListener('pointerover', event => {
    if (event.pointerType === 'touch') return;
    if (popover.contains(event.target)) {
      clearTimeout(closeTimer);
      return;
    }
    const anchor = event.target.closest?.('.formula-link');
    if (anchor && !anchor.contains(event.relatedTarget)) enter(anchor, false);
  });
  document.addEventListener('pointerout', event => {
    const anchor = event.target.closest?.('.formula-link');
    if ((anchor && !anchor.contains(event.relatedTarget)) ||
        (popover.contains(event.target) && !popover.contains(event.relatedTarget))) {
      leave(event.relatedTarget);
    }
  });
  document.addEventListener('focusin', event => {
    const anchor = event.target.closest?.('.formula-link');
    if (anchor) enter(anchor, true);
    else if (popover.contains(event.target)) clearTimeout(closeTimer);
    else dismissFormulaPreview();
  });
  document.addEventListener('focusout', event => {
    if (event.target.closest?.('.formula-link') || popover.contains(event.target)) leave(event.relatedTarget);
  });
  document.addEventListener('click', event => {
    const anchor = event.target.closest?.('a[data-math-kind]');
    if (!anchor || event.button > 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    followMathReference(mathReference(anchor));
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') dismissFormulaPreview();
  });
  window.addEventListener('resize', updateFormulaPreviewPosition);
  window.addEventListener('scroll', updateFormulaPreviewPosition, true);
}
