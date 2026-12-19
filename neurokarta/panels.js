const panelStorage = paperKeys.panels;
const panelNames = ['navigation', 'inspector'];
const drawerLayout = matchMedia('(max-width: 980px)');
let panelState = { navigation: false, inspector: false };

function refreshPanels() {
  for (const name of panelNames) {
    const open = panelState[name];
    $('workspace').classList.toggle('has-' + name, open);
    $(name + '-panel').hidden = !open;
    $(name + '-toggle').setAttribute('aria-expanded', String(open));
  }
}

function setPanel(name, open, remember = false) {
  panelState[name] = open;
  if (open && drawerLayout.matches) {
    panelState[name === 'navigation' ? 'inspector' : 'navigation'] = false;
  }
  refreshPanels();
  if (remember) {
    try {
      localStorage.setItem(panelStorage, JSON.stringify(panelState));
    } catch {
      // The panel controls also work without browser storage.
    }
  }
}

function closePanelOnNarrowScreen(name) {
  if (drawerLayout.matches && panelState[name]) {
    setPanel(name, false);
    $(name + '-toggle').focus({ preventScroll: true });
  }
}

function setUpPanels() {
  try {
    const stored = JSON.parse(localStorage.getItem(panelStorage));
    for (const name of panelNames) panelState[name] = stored?.[name] === true;
  } catch {
    // Use the first-visit layout.
  }
  if (drawerLayout.matches && panelState.navigation && panelState.inspector) panelState.navigation = false;
  refreshPanels();
  for (const name of panelNames) {
    const toggle = $(name + '-toggle');
    const close = () => {
      setPanel(name, false, true);
      toggle.focus({ preventScroll: true });
    };
    toggle.addEventListener('click', () => setPanel(name, !panelState[name], true));
    $(name + '-close').addEventListener('click', close);
    $(name + '-panel').addEventListener('keydown', event => {
      if (event.key === 'Escape') close();
    });
  }
  drawerLayout.addEventListener('change', () => {
    if (drawerLayout.matches && panelState.navigation && panelState.inspector) setPanel('navigation', false);
  });
}
