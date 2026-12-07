// Generated from src/display-settings.ts by build.js.
                              
                                                
                                                               
                     
               
                   
                       
                         
  
                                                  
                        
                                       
                                              
  

const plotPalettes                                     = {
  original: ['#6a9c5d', '#6a9ea5', '#c58a53', '#7990ac', '#9586b3', '#ca7764'],
  contrast: ['#0072b2', '#d55e00', '#009e73', '#cc79a7', '#b57b00', '#56b4e9'],
  blue: ['#497eed', '#42a3c2', '#9982db', '#cf719a', '#529d83', '#ba874d']
};

const plotGroups                         = {
  overview: 'Overview', evaluation: 'Evaluation', design: 'Design space',
  candidate: 'Optimization', energy: 'Energy', daylight: 'Daylight',
  comfort: 'Comfort', materials: 'Construction', sensitivity: 'Material study',
  comparison: 'Assignment comparison'
};

const chartMetadata = new WeakMap                        ();
const selectionEmptyMessages = new WeakMap                                   ();
const plotSettings               = {
  theme: 'light', palette: 'original', showMissing: false, hiddenGroups: []
};
let plotSettingsStorage                             ;

function scenarioColor(id        )         {
  const match = /^S(\d+)$/.exec(id);
  const material = ['C00', 'C03', 'C05'].indexOf(id);
  const index = match ? (Number(match[1]) + 5) % 6 : material;
  return index < 0 ? 'var(--muted)' : seriesColor(index);
}

function seriesColor(index        )         {
  return 'var(--plot-color-' + (index % 6 + 1) + ', ' + plotPalettes.original[index % 6] + ')';
}

function setChartAvailability(id        , availability                   )       {
  const host = document.getElementById(id);
  if (host) host.dataset.chartAvailability = availability;
}

function readPlotSettings(storage                 )       {
  let saved                        = {};
  try {
    const raw = JSON.parse(storage.read('plotSettings') || '{}');
    if (raw && typeof raw === 'object') saved = raw;
  } catch { /* Start with defaults if preferences are damaged. */ }
  plotSettings.theme = saved.theme === 'dark' || (!saved.theme && storage.read('dark') === 'true') ? 'dark' : 'light';
  plotSettings.palette = Object.hasOwn(plotPalettes, saved.palette || '') ? saved.palette  : 'original';
  plotSettings.showMissing = saved.showMissing === true;
  plotSettings.hiddenGroups = Array.isArray(saved.hiddenGroups) ?
    saved.hiddenGroups.filter(group => Object.hasOwn(plotGroups, group)) : [];
}

function chartAvailability(card             )                    {
  const explicit = card.querySelector             ('[data-chart-availability]')?.dataset.chartAvailability;
  if (explicit === 'missing' || explicit === 'configure') return explicit;
  if (explicit === 'available' || card.querySelector('.chart-wrap svg, table tbody tr')) return 'available';
  if (card.querySelector('#customChart') && !card.querySelector('.empty-state')) return 'configure';
  return 'missing';
}

function refreshPlotVisibility()       {
  let missingOnPage = 0;
  let hiddenOnPage = 0;
  const activePage = document.querySelector             ('.page.active')?.id;
  document.querySelectorAll             ('.chart-card').forEach(card => {
    if (card.closest('#presentation')) return;
    const group = card.closest             ('.page')?.id.slice(5);
    if (group && Object.hasOwn(plotGroups, group)) {
      chartMetadata.set(card, {group, label: card.querySelector('h3')?.textContent?.trim() || 'Chart'});
    }
    const meta = chartMetadata.get(card);
    if (!meta) return;

    const marks = [...card.querySelectorAll('[data-plot-scenario]')];
    const selectionEmpty = marks.length > 0 && marks.every(mark => mark.classList.contains('plot-mark-hidden'));
    const availability = selectionEmpty ? 'missing' : chartAvailability(card);
    card.classList.toggle('chart-selection-empty', selectionEmpty);
    let message = selectionEmptyMessages.get(card);
    if (selectionEmpty && !message) {
      message = document.createElement('p');
      message.className = 'empty-state chart-selection-message';
      message.textContent = 'No data for the selected scenarios.';
      card.append(message);
      selectionEmptyMessages.set(card, message);
    }
    if (message) message.hidden = !selectionEmpty;
    const groupHidden = plotSettings.hiddenGroups.includes(meta.group);
    const hidden = groupHidden || (availability === 'missing' && !plotSettings.showMissing);
    card.classList.toggle('chart-filtered', hidden);
    card.classList.toggle('chart-unavailable', availability === 'missing');
    card.querySelectorAll                   ('.plot-expand-action').forEach(button => {
      button.disabled = availability === 'missing';
    });

    if (activePage === 'page-' + meta.group) {
      if (availability === 'missing') missingOnPage++;
      if (hidden) hiddenOnPage++;
    }
  });

  const toggle = document.getElementById('plotMissingToggle');
  if (toggle) {
    toggle.textContent = plotSettings.showMissing ? 'Hide charts without data' :
      'Show charts without data' + (missingOnPage ? ' (' + missingOnPage + ')' : '');
    toggle.setAttribute('aria-pressed', String(plotSettings.showMissing));
  }
  const status = document.getElementById('plotVisibilityStatus');
  if (status) status.textContent = hiddenOnPage ? hiddenOnPage + ' hidden on this page' : '';
}

function applyPlotSettings()       {
  document.body.classList.toggle('theme-dark', plotSettings.theme === 'dark');
  document.body.style.colorScheme = plotSettings.theme;
  plotPalettes[plotSettings.palette].forEach((value, index) => {
    document.body.style.setProperty('--plot-color-' + (index + 1), value);
  });
  const button = document.getElementById('themeBtn');
  if (button) {
    button.textContent = plotSettings.theme === 'dark' ? '☀' : '☾';
    button.title = plotSettings.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
    button.setAttribute('aria-label', button.title);
  }
  const theme = document.querySelector                   ('#plotTheme');
  const palette = document.querySelector                   ('#plotPalette');
  const missing = document.querySelector                  ('#plotShowMissing');
  if (theme) theme.value = plotSettings.theme;
  if (palette) palette.value = plotSettings.palette;
  if (missing) missing.checked = plotSettings.showMissing;
  document.querySelectorAll                  ('[data-plot-group]').forEach(input => {
    input.checked = !plotSettings.hiddenGroups.includes(input.dataset.plotGroup || '');
  });
  refreshPlotVisibility();
}

function savePlotSettings()       {
  plotSettingsStorage?.write('plotSettings', JSON.stringify(plotSettings));
  applyPlotSettings();
}

function initPlotSettings(storage                 )       {
  plotSettingsStorage = storage;
  readPlotSettings(storage);
  document.querySelector('.scenario-toolbar')?.insertAdjacentHTML('beforeend',
    '<button id="plotMissingToggle" type="button" class="button secondary" aria-pressed="false"></button>' +
    '<span id="plotVisibilityStatus" class="caption" role="status"></span>' +
    '<details class="plot-settings"><summary>Display settings</summary><div class="plot-settings-panel">' +
    '<fieldset><legend>Appearance</legend><label>Theme <select id="plotTheme"><option value="light">Light</option><option value="dark">Dark</option></select></label>' +
    '<label>Chart palette <select id="plotPalette"><option value="original">Original</option><option value="contrast">High contrast</option><option value="blue">Blue and violet</option></select></label>' +
    '<div class="plot-swatches" aria-hidden="true">' + plotPalettes.original.map((_, i) => '<i style="background:' + seriesColor(i) + '"></i>').join('') + '</div></fieldset>' +
    '<fieldset><legend>Availability</legend><label><input id="plotShowMissing" type="checkbox"> Show charts without data</label></fieldset>' +
    '<fieldset class="plot-group-settings"><legend>Chart categories</legend>' +
    Object.entries(plotGroups).map(([id, label]) => '<label><input type="checkbox" data-plot-group="' + id + '"> ' + label + '</label>').join('') +
    '</fieldset></div></details>');

  const toggleMissing = () => { plotSettings.showMissing = !plotSettings.showMissing; savePlotSettings(); };
  document.getElementById('plotMissingToggle')?.addEventListener('click', toggleMissing);
  document.getElementById('themeBtn')?.addEventListener('click', () => {
    plotSettings.theme = plotSettings.theme === 'dark' ? 'light' : 'dark';
    savePlotSettings();
  });
  document.querySelector('.plot-settings')?.addEventListener('change', event => {
    const input = event.target;
    if (input instanceof HTMLSelectElement && input.id === 'plotTheme') {
      plotSettings.theme = input.value === 'dark' ? 'dark' : 'light';
    } else if (input instanceof HTMLSelectElement && input.id === 'plotPalette' && Object.hasOwn(plotPalettes, input.value)) {
      plotSettings.palette = input.value           ;
    } else if (input instanceof HTMLInputElement && input.id === 'plotShowMissing') {
      plotSettings.showMissing = input.checked;
    } else if (input instanceof HTMLInputElement && input.dataset.plotGroup) {
      const group = input.dataset.plotGroup;
      plotSettings.hiddenGroups = plotSettings.hiddenGroups.filter(item => item !== group);
      if (!input.checked) plotSettings.hiddenGroups.push(group);
    } else return;
    savePlotSettings();
  });

  applyPlotSettings();
  window.addEventListener('hashchange', () => queueMicrotask(refreshPlotVisibility));
}
