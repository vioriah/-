const rankSearchCollator = new Intl.Collator('ru-RU');
const searchIgnoredWords = new Set([
  'а', 'бы', 'в', 'во', 'для', 'до', 'за', 'и', 'из', 'или', 'к', 'как', 'на', 'над',
  'найти', 'о', 'об', 'от', 'по', 'под', 'при', 'с', 'со', 'у', 'что', 'это'
]);
const searchMathCommands = {
  alpha:'α', beta:'β', gamma:'γ', delta:'δ', Delta:'Δ', epsilon:'ε', varepsilon:'ε',
  zeta:'ζ', eta:'η', theta:'θ', vartheta:'θ', lambda:'λ', Lambda:'Λ', mu:'μ', nu:'ν',
  xi:'ξ', pi:'π', varpi:'π', rho:'ρ', varrho:'ρ', sigma:'σ', Sigma:'Σ', tau:'τ',
  phi:'φ', varphi:'φ', psi:'ψ', Psi:'Ψ', omega:'ω', Omega:'Ω',
  nabla:'∇', partial:'∂', infty:'∞', int:'∫', iint:'∬', iiint:'∭', oint:'∮',
  sum:'∑', prod:'∏', cdot:'·', times:'×', pm:'±', mp:'∓', sqrt:'√',
  le:'≤', leq:'≤', ge:'≥', geq:'≥', ne:'≠', neq:'≠', approx:'≈',
  to:'→', rightarrow:'→', iff:'⇔', implies:'⇒', in:'∈', prime:'′'
};
const searchPrepared = new WeakMap();

function searchPlainMath(value) {
  return String(value ?? '')
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+/g, sequence => '^' + sequence.normalize('NFKC'))
    .replace(/[₀₁₂₃₄₅₆₇₈₉₊₋]+/g, sequence => '_' + sequence.normalize('NFKC'))
    .replace(/[–—−‑‒]/g, '-')
    .replace(/[∙⋅]/g, '·')
    .replaceAll('∆', 'Δ')
    .replace(/[′’]/g, "'")
    .replace(/\\(?:left|right|bigl?|bigr?|Bigl?|Bigr?|biggl?|biggr?|qquad|quad|displaystyle|textstyle)\b/g, ' ')
    .replace(/\\(?:operatorname|textrm|mathrm|mathbf|mathbb|boldsymbol|text)\*?\s*\{([^{}]*)\}/g, '$1')
    .replace(/\\(?:frac|tfrac|dfrac)\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g, '($1)/($2)')
    .replace(/\\([a-z]+)(?![a-z])/gi, (_, command) => searchMathCommands[command] ?? command)
    .replace(/\\[,!;: ]/g, ' ')
    .replace(/\bgrad\b/gi, '∇')
    .replace(/\bdiv(?=\s|[({[]|$)/gi, '∇·')
    .replace(/\b(?:rot|curl)(?=\s|[({[]|$)/gi, '∇×');
}

function normalizeSearchText(value) {
  return searchPlainMath(String(value ?? '').replace(/№/g, ' '))
    .normalize('NFKC').toLocaleLowerCase('ru')
    .replaceAll('ё', 'е').replace(/^[\s★*]+/, '')
    .replace(/\s+/g, ' ').trim();
}

function searchFormulaKey(value) {
  return searchPlainMath(value)
    .normalize('NFKC')
    .replace(/[{}$\s]/g, '')
    .replace(/\(([\p{L}\p{N}])\)(?=\/)|(?<=\/)\(([\p{L}\p{N}])\)/gu, '$1$2');
}

function searchTextTerms(value) {
  return value.match(/[\p{L}\p{N}]+|[∇∂∆∫∬∭∞]/gu) ?? [];
}

function searchQueryTerms(value) {
  const terms = searchTextTerms(value);
  const meaningful = terms.filter(term => !searchIgnoredWords.has(term));
  return meaningful.length ? [...new Set(meaningful)] : [...new Set(terms)];
}

function searchRussianStem(word) {
  if (word.length < 5 || !/^[а-я]+$/.test(word)) return word;
  const ending = /(?:иями|остью|ениями|аниями|ыми|ими|ого|его|ому|ему|ее|ие|ые|ое|ая|яя|ую|юю|ый|ий|ой|ых|их|ам|ям|ах|ях|ов|ев|ей|ом|ем|ою|ею|ию|ья|ьи|ью|ия|а|я|о|е|ы|и|у|ю)$/;
  const stem = word.replace(ending, '');
  return stem.length >= 4 ? stem : word;
}

function searchTokenScore(query, token) {
  if (query === token) return 3;
  if (/\d/.test(query) || /\d/.test(token)) return 0;
  const queryStem = searchRussianStem(query);
  const tokenStem = searchRussianStem(token);
  if (queryStem.length >= 4 && queryStem === tokenStem) return 2;
  if (queryStem.length >= 4 && tokenStem.startsWith(queryStem) &&
      (queryStem === query || tokenStem.length - queryStem.length <= 3)) return 1;
  return query.length >= 3 && token.startsWith(query) ? 1 : 0;
}

function searchTermsScore(query, terms, scoreToken = searchTokenScore) {
  let sum = 0;
  for (const word of query) {
    if (terms.has(word)) {
      sum += 3;
      continue;
    }
    let best = 0;
    for (const term of terms) {
      best = Math.max(best, scoreToken(word, term));
      if (best === 3) break;
    }
    if (!best) return 0;
    sum += best;
  }
  return sum;
}

function searchStrings(...values) {
  return values.flat(Infinity).filter(value => typeof value === 'string' || typeof value === 'number').map(String);
}

function searchTaskNumber(value) {
  const suffixes = { a:'а',b:'б',c:'с',d:'д',e:'е',g:'г',h:'н',k:'к',m:'м',n:'н',o:'о',p:'п',t:'т',v:'в',x:'х',y:'у' };
  const match = /^(\d+)(?:[- ]*([а-яa-z]))?$/u.exec(normalizeSearchText(value));
  if (!match) return '';
  return match[1] + (suffixes[match[2]] ?? match[2] ?? '');
}

function searchNumberQuery(value) {
  const text = normalizeSearchText(value).replace(/^номер\s+/, '');
  const match = /(?:^| )(?:(демидович[ау]?|минорск(?:ий|ого|ому))[\s:,.·-]+)?(\d+)(?:\s*-?\s*([а-яa-z]))?$/u.exec(text);
  if (!match) return null;
  const prefix = text.slice(0, match.index).trim();
  if (prefix && !/^(?:задача|задание|упражнение)[ :.-]*$/.test(prefix)) return null;
  return {
    number:searchTaskNumber(match[2] + (match[3] ?? '')),
    author:match[1]?.startsWith('демидович') ? 'демидович' : match[1] ? 'минорск' : ''
  };
}

function prepareSearchEntry(entry) {
  if (searchPrepared.has(entry)) return searchPrepared.get(entry);
  const title = normalizeSearchText(entry.title);
  const label = normalizeSearchText(searchStrings(entry.label, entry.sources, entry.source).join(' '));
  const aliases = searchStrings(entry.aliases, entry.keywords).map(normalizeSearchText).filter(Boolean);
  const content = searchStrings(entry.summary, entry.text ?? entry.extra);
  const referenceText = [title, label, ...aliases];
  const bodyText = normalizeSearchText([...referenceText, ...content, ...searchStrings(entry.formula)].join(' '));
  const inlineFormulas = content.flatMap(text => [...text.matchAll(/\$([^$]+)\$/g)].map(match => match[1]));
  const prepared = {
    title, label, aliases, bodyText,
    titleTerms:new Set(searchTextTerms(title)),
    referenceTerms:new Set(searchTextTerms(referenceText.join(' '))),
    bodyTerms:new Set(searchTextTerms(bodyText)),
    hiddenTerms:entry.spoiler ? new Set(searchTextTerms(normalizeSearchText(searchStrings(entry.text).join(' ')))) : null,
    formulaKeys:[...new Set(searchStrings(entry.formula, inlineFormulas).map(searchFormulaKey).filter(Boolean))],
    number:searchTaskNumber(entry.number)
  };
  searchPrepared.set(entry, prepared);
  return prepared;
}

function rankSearchEntries(value, entries) {
  const query = normalizeSearchText(value);
  if (!query) return [];
  const words = searchQueryTerms(query);
  const number = searchNumberQuery(value);
  const mathQuery = /[=+−±≈≤≥≠∇∂∫∬∭∮∑∆∞√^_×<>/]|[⁰¹²³⁴⁵⁶⁷⁸⁹₀-₉]|\\[a-z]/i.test(String(value)) ||
    /^[α-ωΑ-Ω]$/u.test(String(value).trim());
  const formula = mathQuery ? searchFormulaKey(value) : '';
  const exactBook = fields => !number.author || [fields.label, ...fields.aliases].some(text => text.includes(number.author));
  if (number?.number) {
    const exact = entries.filter(entry => !entry.spoiler && prepareSearchEntry(entry).number === number.number &&
      exactBook(prepareSearchEntry(entry)));
    if (exact.length) return exact.map(entry => ({ ...entry, score:entry.kind === 'task' ? 4100 : 4000 }))
      .sort((a, b) => b.score - a.score || rankSearchCollator.compare(a.title, b.title) || rankSearchCollator.compare(a.id ?? '', b.id ?? ''));
  }
  const onlySpoilers = entries.length && entries.every(entry => entry.spoiler);
  const tokenMatches = new Map(words.map(word => [word, new Map()]));
  const scoreToken = (word, token) => {
    const scores = tokenMatches.get(word);
    if (scores.has(token)) return scores.get(token);
    const score = searchTokenScore(word, token);
    scores.set(token, score);
    return score;
  };
  const ranked = [];
  for (const entry of entries) {
    const fields = prepareSearchEntry(entry);
    const isDefinition = entry.kind === 'concept' || entry.kind === 'definition' || entry.kind === 'theorem';
    let score = 0;
    if (number?.number && fields.number && exactBook(fields)) {
      if (fields.number === number.number) score = entry.spoiler ? 1700 : 4000;
      else if (/^\d+$/.test(number.number) && fields.number.slice(0, -1) === number.number && /[а-я]$/u.test(fields.number)) score = 2800;
    }
    const exactFormula = formula && fields.formulaKeys.includes(formula);
    const partialFormula = formula && !exactFormula && fields.formulaKeys.some(key => key.includes(formula));
    if (fields.title === query) score = Math.max(score, 3000);
    if (exactFormula) score = Math.max(score, 2500 + (isDefinition ? 25 : 0) + (entry.kind === 'formula' ? 50 : 0));
    else if (partialFormula) score = Math.max(score, 1100 + (isDefinition ? 25 : 0));
    if (!score && words.length && (!formula || formula.length <= 2)) {
      const phrase = words.join(' ');
      const titleScore = searchTermsScore(words, fields.titleTerms, scoreToken);
      const referenceScore = searchTermsScore(words, fields.referenceTerms, scoreToken);
      if (titleScore) {
        const title = [...fields.titleTerms].join(' ');
        const phraseIndex = (' ' + title + ' ').indexOf(' ' + phrase + ' ');
        score = (phraseIndex === 0 ? 1950 : phraseIndex > 0 ? 1650 : 1420) + titleScore + (isDefinition ? 18 : 0);
      } else if (fields.aliases.some(alias => alias === query)) score = 1300;
      else if (referenceScore) score = 1000 + referenceScore;
      else {
        const bodyScore = searchTermsScore(words, fields.bodyTerms, scoreToken);
        if (bodyScore) score = (fields.bodyText.includes(query) ? 700 : 500) + bodyScore;
      }
      // Require name agreement for a query explicitly naming a problem book.
      if (number?.author && !exactBook(fields)) score = 0;
    }
    if (formula === '∇' && fields.titleTerms.has('набла')) {
      if (entry.kind === 'concept') score = Math.max(score, 3100);
      else if (entry.kind === 'formula') score = Math.max(score, 2800);
    }
    if (entry.spoiler) {
      if (exactFormula || partialFormula || (words.length && searchTermsScore(words, fields.hiddenTerms, scoreToken))) score = Math.min(score, 890);
      else if (!onlySpoilers) score = 0;
      else score = Math.min(score, 500);
    } else if ((!exactFormula && !partialFormula && entry.kind === 'formula') || entry.kind === 'step' ||
               entry.id?.startsWith('task:relation:')) {
      score = Math.min(score, 850);
    } else if (entry.kind === 'fragment' && !exactFormula && !partialFormula && !fields.title.startsWith(query)) {
      score = Math.min(score, 975);
    }
    if (score) ranked.push({ ...entry, score });
  }
  return ranked.sort((a, b) => b.score - a.score || rankSearchCollator.compare(a.title, b.title) || rankSearchCollator.compare(a.id ?? '', b.id ?? ''));
}

function searchHighlightRanges(text, value) {
  const query = searchQueryTerms(normalizeSearchText(value));
  const ranges = [];
  const number = searchNumberQuery(value);
  for (const match of text.matchAll(/\\[a-zA-Z]+|\d+(?:[- ]?[а-яa-z](?![\p{L}\p{N}]))?|[\p{L}\p{N}]+|[∇∂∆∫∬∭∞]/giu)) {
    const term = normalizeSearchText(match[0]);
    if (query.some(word => searchTokenScore(word, term)) ||
        (number?.number && searchTaskNumber(match[0]) === number.number)) {
      ranges.push([match.index, match.index + match[0].length]);
    }
  }
  return ranges;
}

function searchResultSnippet(entry, query, maxLength = 165) {
  const plain = value => searchPlainMath(value).replace(/[{}$]/g, '').replace(/\s+/g, ' ').trim();
  const primary = searchStrings(entry.snippet, entry.summary).map(plain).find(Boolean);
  const terms = searchQueryTerms(normalizeSearchText(query));
  const titleOrAlias = searchStrings(entry.title, entry.aliases).some(value =>
    searchTermsScore(terms, new Set(searchTextTerms(normalizeSearchText(value)))));
  const alternatives = searchStrings(entry.text ?? entry.extra).map(plain).filter(Boolean);
  const selected = primary && (titleOrAlias || searchHighlightRanges(primary, query).length) ? primary :
    alternatives.find(text => searchHighlightRanges(text, query).length) ?? primary ?? alternatives[0] ?? '';
  if (!selected) return { text:'', ranges:[] };
  const match = searchHighlightRanges(selected, query)[0];
  let start = selected.length > maxLength && match ? Math.max(0, match[0] - Math.floor(maxLength * .23)) : 0;
  if (start) {
    const boundary = selected.lastIndexOf(' ', start);
    if (boundary >= start - 16) start = boundary + 1;
  }
  let end = Math.min(selected.length, start + maxLength);
  if (end < selected.length) {
    const boundary = selected.lastIndexOf(' ', end);
    if (boundary > end - 22) end = boundary;
  }
  const text = (start ? '… ' : '') + selected.slice(start, end).trim() + (end < selected.length ? ' …' : '');
  return { text, ranges:searchHighlightRanges(text, query) };
}

function searchTypoDistance(source, candidate) {
  let prior = null;
  let row = Array.from({ length:candidate.length + 1 }, (_, index) => index);
  for (let y = 1; y <= source.length; y++) {
    const next = [y];
    for (let x = 1; x <= candidate.length; x++) {
      const swap = x > 1 && y > 1 && source[y - 1] === candidate[x - 2] && source[y - 2] === candidate[x - 1];
      next[x] = Math.min(
        row[x] + 1, next[x - 1] + 1, row[x - 1] + Number(source[y - 1] !== candidate[x - 1]),
        swap ? prior[x - 2] + 1 : Infinity
      );
    }
    prior = row;
    row = next;
  }
  return row[candidate.length];
}

function suggestSearchQuery(value, entries) {
  const query = String(value ?? '').trim();
  if (!query || query.length > 100 || searchNumberQuery(query)) return '';
  const vocabulary = new Map();
  for (const entry of entries) {
    for (const word of new Set(searchStrings(entry.title, entry.aliases, entry.keywords)
      .flatMap(text => text.match(/[а-яё]{4,}/giu) ?? []))) {
      const key = normalizeSearchText(word);
      const known = vocabulary.get(key);
      vocabulary.set(key, { word:known?.word ?? word, count:(known?.count ?? 0) + 1 });
    }
  }
  const words = [...query.matchAll(/[а-яё]{4,}/giu)];
  const alternatives = [];
  for (const match of words) {
    const word = normalizeSearchText(match[0]);
    if (vocabulary.has(word) || searchIgnoredWords.has(word)) continue;
    const limit = word.length >= 7 ? 2 : 1;
    for (const [key, candidate] of vocabulary) {
      if (Math.abs(word.length - key.length) > limit || searchTokenScore(word, key) >= 2) continue;
      const distance = searchTypoDistance(word, key);
      if (distance > limit) continue;
      const corrected = query.slice(0, match.index) + candidate.word.toLocaleLowerCase('ru') +
        query.slice(match.index + match[0].length);
      alternatives.push({ corrected, distance, count:candidate.count });
    }
  }
  alternatives.sort((a, b) => a.distance - b.distance || b.count - a.count || rankSearchCollator.compare(a.corrected, b.corrected));
  return alternatives.slice(0, 5).find(alternative => rankSearchEntries(alternative.corrected, entries).length)?.corrected ?? '';
}
