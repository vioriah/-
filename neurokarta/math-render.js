function mathNotation(value) {
  return String(value ?? '')
    .replace(/\bgrad\s+div\s+([A-Za-zα-ωΑ-Ωρσ]+)|∇\s*div\s+([A-Za-zα-ωΑ-Ωρσ]+)/g,
      (_, a, b) => '∇(∇·' + (a ?? b) + ')')
    .replace(/\bgrad\b\s+/g, '∇')
    .replace(/\bdiv\b\s*/g, '∇·')
    .replace(/\b(?:rot|curl)\b\s*/g, '∇×');
}

function renderMath(element, value, latex, reference = null) {
  const raw = String(value ?? '');
  const code = latex ?? (/\\[A-Za-z]+/.test(raw) ? raw : '');
  const target = reference && (raw || code) ? formulaLink(reference) : element;
  if (target !== element) element.replaceChildren(target);
  target.textContent = mathNotation(raw);
  if (!code || !globalThis.katex) return;
  globalThis.katex.render(code, target, {
    displayMode: false, throwOnError: false, strict: 'ignore', trust: false
  });
}

function renderMathText(element, value, reference) {
  element.replaceChildren();
  const pieces = String(value ?? '').split(/\$([^$]+)\$/);
  pieces.forEach((part, index) => {
    if (index % 2 === 0) {
      element.append(document.createTextNode(mathNotation(part)));
    } else {
      const term = document.createElement('span');
      const target = typeof referenceForInlineMath === 'function' ? referenceForInlineMath(part, reference) : null;
      renderMath(term, part, part, target);
      element.append(term);
    }
  });
}
