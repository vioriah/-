let activeSearchFragment = null;
let focusedSearchElement = null;

const searchFallbackFragments = {
  concept:'#article-title',
  relation:'#article-title',
  task:'#inspector .exercise-title',
  solve:'#solver-title',
  method:'#method-name'
};

function clearSearchFragment() {
  activeSearchFragment = null;
  focusedSearchElement?.removeAttribute('data-search-hit');
  focusedSearchElement = null;
}

function findSearchFragment(fragment) {
  if (!fragment) return null;
  try {
    return document.getElementById(fragment) ?? document.querySelector(fragment);
  } catch {
    return null;
  }
}

function visibleSearchFragment(target, reveal) {
  if (!target) return null;
  let candidate = target;
  for (let parent = target; parent; parent = parent.parentElement) {
    if (parent.matches('dialog:not([open])')) return null;
    if (parent.hidden) {
      if (!reveal) return null;
      parent.hidden = false;
    }
    if (parent.matches('details:not([open])') && candidate !== parent) {
      const summary = parent.querySelector(':scope > summary');
      if (!summary?.contains(candidate)) {
        if (reveal) parent.open = true;
        else candidate = summary ?? parent;
      }
    }
  }
  return candidate;
}

function restoreSearchFragment(saved, focus = false) {
  clearSearchFragment();
  if (!saved) return;
  const target = visibleSearchFragment(findSearchFragment(saved.selector), saved.reveal) ??
    visibleSearchFragment(findSearchFragment(saved.fallback), false);
  if (!target) return;
  activeSearchFragment = saved;
  focusedSearchElement = target;
  target.setAttribute('data-search-hit', '');
  if (!focus) return;
  if (!target.hasAttribute('tabindex') && !target.matches('a[href], button, input, select, textarea, summary')) {
    target.tabIndex = -1;
  }
  target.focus({ preventScroll:true });
  target.scrollIntoView({ block:'center', behavior:'instant' });
}

function openSearchResult(entry, { allowSpoiler = false } = {}) {
  const target = entry?.target;
  if (!target || (entry.spoiler && !allowSpoiler)) return false;
  const reveal = Boolean(entry.spoiler && allowSpoiler);
  if (target.kind === 'paper') { $('search-dialog').close(); openSources(target.id, target.answer); return true; }
  if (target.kind === 'url') {
    let url;
    try {
      url = new URL(target.href, window.location.href);
    } catch {
      return false;
    }
    if (!['http:', 'https:'].includes(url.protocol)) return false;
    if (url.origin !== window.location.origin || !url.pathname.endsWith('.html')) {
      window.open(url.href, '_blank', 'noopener,noreferrer');
      return true;
    }
    const controlPage = url.pathname.endsWith('/control.html');
    if (controlPage && /^control-(question|feedback)-\d+$/.test(target.fragment)) {
      url.hash += '/' + target.fragment;
    }
    hideStudyArrows();
    writeMapHistory();
    if (reveal && controlPage && /control-feedback-\d+$/.test(url.hash)) {
      try {
        sessionStorage.setItem('neurocalculus-search-disclosure', url.hash);
      } catch {
        // With session storage unavailable, the answer stays available behind its summary.
      }
    }
    window.location.assign(url.href);
    return true;
  }

  const route = mapLinkKinds.get(target.kind);
  const resolved = route?.resolve(target.id);
  if (!resolved) return false;
  const fallback = target.kind === 'task' && target.id.startsWith('relation:')
    ? '#article-title' : searchFallbackFragments[target.kind];
  navigateMap(target, () => {
    const dialog = $('search-dialog');
    if (dialog.open) dialog.close();
    route.open(resolved, target.id);
    if (target.fragment || fallback) {
      restoreSearchFragment({ selector:target.fragment || fallback, fallback, reveal }, true);
    }
  }, mapHref(target), { forceEntry:true });
  return true;
}
