/* Main UI controller for StarRupture production tree explorer */
(function (root) {
  'use strict';

  var Planner = root.StarRupturePlanner;
  var I18n = root.StarRuptureI18n;
  var Icons = root.StarRuptureIcons;
  var GraphViewMod = root.StarRuptureGraphView;
  var OutlineViewMod = root.StarRuptureOutlineView;

  var DEFAULT_ITEM_ID = 'electronics';
  var MIN_RATE = 0.1;
  var MAX_RATE = 100000;

  var CATEGORY_ORDER = ['all', 'raw', 'processed', 'component', 'material', 'ammo'];

  function clampRate(val) {
    if (!Number.isFinite(val) || val <= 0) return MIN_RATE;
    return Math.min(MAX_RATE, Math.max(MIN_RATE, val));
  }

  function parseHashItemId(index) {
    var hash = root.location ? root.location.hash : '';
    if (!hash || hash.indexOf('#item=') !== 0) return DEFAULT_ITEM_ID;
    var candidate = '';
    try {
      candidate = decodeURIComponent(hash.slice(6));
    } catch (ignore) {
      return DEFAULT_ITEM_ID;
    }
    if (Object.prototype.hasOwnProperty.call(index.itemsById, candidate)) {
      return candidate;
    }
    return DEFAULT_ITEM_ID;
  }

  function updateUrlHash(itemId) {
    if (!root.history || !root.history.replaceState) return;
    try {
      root.history.replaceState(null, '', '#item=' + encodeURIComponent(itemId));
    } catch (ignore) {}
  }

  function init() {
    if (!root.STARRUPTURE_DATA || !I18n) return;

    var index = Planner.createIndex(root.STARRUPTURE_DATA);
    var initialId = parseHashItemId(index);
    if (!Object.prototype.hasOwnProperty.call(index.itemsById, initialId)) {
      initialId = index.items[0].id;
    }
    var initialRecipe = Planner.getActiveRecipe(index, initialId, 'standard', {});

    var state = {
      selectedItemId: initialId,
      targetRate: initialRecipe ? initialRecipe.outputRate : 10,
      customRateLocked: false,
      preset: 'standard',
      overrides: Object.create(null),
      activeView: 'graph',
      graphMode: 'auto',
      searchQuery: '',
      categoryFilter: 'all',
      machineFilter: 'all',
      externalHighlight: null,
      currentModel: null
    };

    // DOM refs
    var brandSub = document.getElementById('brand-sub');
    var dataVersionPill = document.getElementById('data-version-pill');
    var langBtns = document.querySelectorAll('.lang-btn');
    var recipesLabel = document.getElementById('recipes-label');
    var presetBtns = document.querySelectorAll('.preset-btn');
    var btnResetOverrides = document.getElementById('btn-reset-overrides');

    var catalogPanel = document.getElementById('catalog-panel');
    var catalogHeading = document.getElementById('catalog-heading');
    var summaryPanel = document.getElementById('summary-panel');
    var summaryHeading = document.getElementById('summary-heading');
    var drawerBackdrop = document.getElementById('drawer-backdrop');
    var btnToggleCatalog = document.getElementById('btn-toggle-catalog');
    var btnToggleSummary = document.getElementById('btn-toggle-summary');
    var btnCloseSummary = document.getElementById('btn-close-summary');

    var catalogSearch = document.getElementById('catalog-search');
    var btnClearSearch = document.getElementById('btn-clear-search');
    var categoryChips = document.getElementById('category-chips');
    var machineFilter = document.getElementById('machine-filter');
    var catalogCount = document.getElementById('catalog-count');
    var catalogList = document.getElementById('catalog-list');

    var selectedHeader = document.getElementById('selected-header');
    var btnViewGraph = document.getElementById('btn-view-graph');
    var btnViewOutline = document.getElementById('btn-view-outline');
    var tabGraphLabel = document.getElementById('tab-graph-label');
    var tabOutlineLabel = document.getElementById('tab-outline-label');
    var graphControls = document.getElementById('graph-controls');
    var modeAutoBtn = document.getElementById('mode-auto-btn');
    var modeTreeBtn = document.getElementById('mode-tree-btn');
    var modeDagBtn = document.getElementById('mode-dag-btn');
    var modeBtns = document.querySelectorAll('.mode-btn');
    var graphModeHint = document.getElementById('graph-mode-hint');
    var btnZoomOut = document.getElementById('btn-zoom-out');
    var btnZoomIn = document.getElementById('btn-zoom-in');
    var btnFitView = document.getElementById('btn-fit-view');
    var zoomLabel = document.getElementById('zoom-label');

    var graphPane = document.getElementById('graph-pane');
    var outlinePane = document.getElementById('outline-pane');

    var kpiStagesLabel = document.getElementById('kpi-stages-label');
    var kpiStages = document.getElementById('kpi-stages');
    var kpiUnique = document.getElementById('kpi-unique');
    var kpiMachinesLabel = document.getElementById('kpi-machines-label');
    var kpiMachines = document.getElementById('kpi-machines');
    var kpiMachinesExact = document.getElementById('kpi-machines-exact');
    var kpiPowerLabel = document.getElementById('kpi-power-label');
    var kpiPower = document.getElementById('kpi-power');
    var kpiPowerSub = document.getElementById('kpi-power-sub');
    var kpiHeatLabel = document.getElementById('kpi-heat-label');
    var kpiHeat = document.getElementById('kpi-heat');
    var kpiHeatSub = document.getElementById('kpi-heat-sub');

    var summaryRawHeading = document.getElementById('summary-raw-heading');
    var summaryRawCount = document.getElementById('summary-raw-count');
    var summaryRaw = document.getElementById('summary-raw');
    var summaryMachinesHeading = document.getElementById('summary-machines-heading');
    var summaryMachinesCount = document.getElementById('summary-machines-count');
    var summaryMachines = document.getElementById('summary-machines');
    var summaryInterHeading = document.getElementById('summary-inter-heading');
    var summaryInterCount = document.getElementById('summary-inter-count');
    var summaryIntermediates = document.getElementById('summary-intermediates');

    // Hydrate static icon slots
    document.getElementById('icon-menu-slot').appendChild(Icons.createUiIcon('menu', 18));
    document.getElementById('icon-summary-slot').appendChild(Icons.createUiIcon('summary', 18));
    document.getElementById('icon-search-slot').appendChild(Icons.createUiIcon('search', 15));
    document.getElementById('icon-clear-slot').appendChild(Icons.createUiIcon('close', 14));
    document.getElementById('icon-tab-graph').appendChild(Icons.createUiIcon('graph', 15));
    document.getElementById('icon-tab-outline').appendChild(Icons.createUiIcon('tree', 15));
    btnCloseSummary.appendChild(Icons.createUiIcon('close', 18));
    btnZoomOut.appendChild(Icons.createUiIcon('zoomOut', 15));
    btnZoomIn.appendChild(Icons.createUiIcon('zoomIn', 15));
    btnFitView.appendChild(Icons.createUiIcon('fit', 14));
    var fitLabel = document.createElement('span');
    btnFitView.appendChild(fitLabel);

    // Precompute recipe counts per building
    var buildingRecipeCounts = Object.create(null);
    for (var ri = 0; ri < index.recipes.length; ri++) {
      var bid = index.recipes[ri].buildingId;
      buildingRecipeCounts[bid] = (buildingRecipeCounts[bid] || 0) + 1;
    }

    // Category counts
    var catCounts = Object.create(null);
    catCounts.all = index.items.length;
    for (var ci = 0; ci < index.items.length; ci++) {
      var t = index.items[ci].type;
      catCounts[t] = (catCounts[t] || 0) + 1;
    }

    // Instantiate views
    var graphView = GraphViewMod.create(graphPane, {
      onSelectItem: function (itemId) {
        selectItem(itemId);
      },
      onCycleRecipe: function (itemId) {
        cycleRecipeForItem(itemId);
      },
      onZoomChange: function (scale) {
        zoomLabel.textContent = Math.round(scale * 100) + '%';
      }
    });

    var outlineView = OutlineViewMod.create(outlinePane, {
      onSelectItem: function (itemId) {
        selectItem(itemId);
      },
      onCycleRecipe: function (itemId) {
        cycleRecipeForItem(itemId);
      }
    });

    function buildCategoryChips() {
      categoryChips.replaceChildren();
      var categoryButtons = [];
      for (var co = 0; co < CATEGORY_ORDER.length; co++) {
        (function (catKey) {
          var chip = document.createElement('button');
          chip.type = 'button';
          chip.className = 'cat-chip';
          if (catKey === state.categoryFilter) chip.classList.add('is-active');
          chip.dataset.category = catKey;

          var labelSpan = document.createElement('span');
          labelSpan.textContent = I18n.categoryLabel(catKey);
          var numSpan = document.createElement('span');
          numSpan.className = 'cat-chip-num';
          numSpan.textContent = String(catCounts[catKey] || 0);

          chip.appendChild(labelSpan);
          chip.appendChild(numSpan);
          chip.addEventListener('click', function () {
            state.categoryFilter = catKey;
            for (var b = 0; b < categoryButtons.length; b++) {
              categoryButtons[b].classList.toggle('is-active', categoryButtons[b].dataset.category === catKey);
            }
            renderCatalog();
          });
          categoryButtons.push(chip);
          categoryChips.appendChild(chip);
        })(CATEGORY_ORDER[co]);
      }
    }

    function buildMachineDropdown() {
      var lang = I18n.getLang();
      var prevVal = state.machineFilter;
      var allOpt = document.createElement('option');
      allOpt.value = 'all';
      allOpt.textContent = I18n.t('allMachinesOption', { count: index.buildingsSorted.length });

      var sortedBuildings = index.buildings.slice().sort(function (a, b) {
        return I18n.buildingName(a, lang).localeCompare(I18n.buildingName(b, lang), lang);
      });

      machineFilter.replaceChildren(allOpt);
      for (var bi = 0; bi < sortedBuildings.length; bi++) {
        var bldg = sortedBuildings[bi];
        var opt = document.createElement('option');
        opt.value = bldg.id;
        opt.textContent = I18n.buildingName(bldg, lang) + ' (' + (buildingRecipeCounts[bldg.id] || 0) + ')';
        machineFilter.appendChild(opt);
      }
      machineFilter.value = prevVal;
    }

    function applyStaticTranslations() {
      var lang = I18n.getLang();
      document.documentElement.lang = lang;
      document.title = I18n.t('docTitle');

      for (var li = 0; li < langBtns.length; li++) {
        langBtns[li].classList.toggle('is-active', langBtns[li].dataset.lang === lang);
      }

      brandSub.textContent = I18n.t('brandSub');
      dataVersionPill.textContent = I18n.t('versionBadge', {
        version: index.meta.version,
        count: index.meta.itemCount
      });

      recipesLabel.textContent = I18n.t('recipesLabel');
      for (var pi = 0; pi < presetBtns.length; pi++) {
        var p = presetBtns[pi].dataset.preset;
        if (p === 'standard') presetBtns[pi].textContent = I18n.t('presetStandard');
        else if (p === 'upgraded') presetBtns[pi].textContent = I18n.t('presetUpgraded');
        else if (p === 'alternative') presetBtns[pi].textContent = I18n.t('presetAlternative');
      }

      catalogHeading.textContent = I18n.t('catalogHeading');
      catalogSearch.placeholder = I18n.t('searchPlaceholder');
      catalogSearch.setAttribute('aria-label', I18n.t('searchAria'));
      btnClearSearch.title = I18n.t('clearSearchTitle');
      btnClearSearch.setAttribute('aria-label', I18n.t('clearSearchTitle'));
      machineFilter.setAttribute('aria-label', I18n.t('machineFilterAria'));

      btnToggleCatalog.setAttribute('aria-label', I18n.t('openCatalogAria'));
      btnToggleSummary.setAttribute('aria-label', I18n.t('openSummaryAria'));
      btnCloseSummary.setAttribute('aria-label', I18n.t('closeSummaryAria'));

      tabGraphLabel.textContent = I18n.t('viewTabGraph');
      tabOutlineLabel.textContent = I18n.t('viewTabOutline');

      modeAutoBtn.textContent = I18n.t('modeAuto');
      modeAutoBtn.title = I18n.t('modeAutoTitle');
      modeTreeBtn.textContent = I18n.t('modeTree');
      modeTreeBtn.title = I18n.t('modeTreeTitle');
      modeDagBtn.textContent = I18n.t('modeDag');
      modeDagBtn.title = I18n.t('modeDagTitle');

      btnZoomOut.title = I18n.t('zoomOutTitle');
      btnZoomIn.title = I18n.t('zoomInTitle');
      btnFitView.title = I18n.t('fitTitle');
      fitLabel.textContent = I18n.t('fitLabel');

      summaryHeading.textContent = I18n.t('summaryHeading');
      kpiStagesLabel.textContent = I18n.t('kpiStages');
      kpiMachinesLabel.textContent = I18n.t('kpiMachines');
      kpiPowerLabel.textContent = I18n.t('kpiPower');
      kpiPowerSub.textContent = I18n.t('kpiPowerSub');
      kpiHeatLabel.textContent = I18n.t('kpiHeat');
      kpiHeatSub.textContent = I18n.t('kpiHeatSub');

      summaryRawHeading.textContent = I18n.t('summaryRawHeading');
      summaryMachinesHeading.textContent = I18n.t('summaryMachinesHeading');
      summaryInterHeading.textContent = I18n.t('summaryInterHeading');

      updateOverridesButton();
      buildCategoryChips();
      buildMachineDropdown();
    }

    function setLanguage(lang) {
      if (lang === I18n.getLang()) return;
      I18n.setLang(lang);
      applyStaticTranslations();
      renderCatalog();
      recomputeAndRender(false, { fit: false });
    }

    for (var lbi = 0; lbi < langBtns.length; lbi++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          setLanguage(btn.dataset.lang);
        });
      })(langBtns[lbi]);
    }

    function closeDrawers() {
      catalogPanel.classList.remove('is-open');
      summaryPanel.classList.remove('is-open');
      drawerBackdrop.classList.add('is-hidden');
    }

    function openDrawer(panel) {
      closeDrawers();
      panel.classList.add('is-open');
      drawerBackdrop.classList.remove('is-hidden');
    }

    btnToggleCatalog.addEventListener('click', function () {
      if (catalogPanel.classList.contains('is-open')) closeDrawers();
      else openDrawer(catalogPanel);
    });

    btnToggleSummary.addEventListener('click', function () {
      if (summaryPanel.classList.contains('is-open')) closeDrawers();
      else openDrawer(summaryPanel);
    });

    btnCloseSummary.addEventListener('click', closeDrawers);
    drawerBackdrop.addEventListener('click', closeDrawers);

    function setExternalHighlight(filter) {
      state.externalHighlight = filter;
      graphView.setExternalHighlight(filter);
      outlineView.setExternalHighlight(filter);
    }

    function updateOverridesButton() {
      var count = Object.keys(state.overrides).length;
      if (count > 0) {
        btnResetOverrides.textContent = I18n.t('resetOverrides', { count: count });
        btnResetOverrides.classList.remove('is-hidden');
      } else {
        btnResetOverrides.classList.add('is-hidden');
      }
    }

    function cycleRecipeForItem(itemId) {
      var list = index.recipesByOutput[itemId] || [];
      if (list.length <= 1) return;
      var current = Planner.getActiveRecipe(index, itemId, state.preset, state.overrides);
      var idx = 0;
      for (var i = 0; i < list.length; i++) {
        if (current && list[i].id === current.id) {
          idx = i;
          break;
        }
      }
      var nextRecipe = list[(idx + 1) % list.length];
      state.overrides[itemId] = nextRecipe.id;
      if (itemId === state.selectedItemId && !state.customRateLocked) {
        state.targetRate = nextRecipe.outputRate;
      }
      updateOverridesButton();
      recomputeAndRender(false);
    }

    function setRecipeOverride(itemId, recipeId) {
      if (!Object.prototype.hasOwnProperty.call(index.recipesById, recipeId)) return;
      var rec = index.recipesById[recipeId];
      if (rec.outputId !== itemId) return;
      state.overrides[itemId] = recipeId;
      if (itemId === state.selectedItemId && !state.customRateLocked) {
        state.targetRate = rec.outputRate;
      }
      updateOverridesButton();
      recomputeAndRender(false);
    }

    function selectItem(itemId) {
      if (!Object.prototype.hasOwnProperty.call(index.itemsById, itemId)) return;
      state.selectedItemId = itemId;
      state.customRateLocked = false;
      var rec = Planner.getActiveRecipe(index, itemId, state.preset, state.overrides);
      state.targetRate = rec ? rec.outputRate : 10;
      setExternalHighlight(null);
      updateUrlHash(itemId);
      closeDrawers();
      recomputeAndRender(true);
      renderCatalog();
    }

    function itemMatchesMachine(item, machineId) {
      if (machineId === 'all') return true;
      var recs = index.recipesByOutput[item.id] || [];
      for (var i = 0; i < recs.length; i++) {
        if (recs[i].buildingId === machineId) return true;
      }
      return false;
    }

    function renderCatalog() {
      var lang = I18n.getLang();
      var qNorm = I18n.normalizeQuery(state.searchQuery);
      var filtered = [];

      for (var i = 0; i < index.items.length; i++) {
        var item = index.items[i];
        if (state.categoryFilter !== 'all' && item.type !== state.categoryFilter) continue;
        if (!itemMatchesMachine(item, state.machineFilter)) continue;
        if (!I18n.matchesSearch(item, state.searchQuery, index)) continue;
        filtered.push(item);
      }

      filtered.sort(function (a, b) {
        return I18n.itemName(a, lang).localeCompare(I18n.itemName(b, lang), lang);
      });

      catalogCount.textContent = filtered.length === index.items.length
        ? String(index.items.length)
        : filtered.length + ' / ' + index.items.length;

      catalogList.replaceChildren();

      if (filtered.length === 0) {
        var empty = document.createElement('div');
        empty.className = 'catalog-empty';
        empty.textContent = I18n.t('catalogEmpty');
        catalogList.appendChild(empty);
        return;
      }

      var frag = document.createDocumentFragment();
      var selectedEl = null;

      for (var j = 0; j < filtered.length; j++) {
        (function (item) {
          var activeRec = Planner.getActiveRecipe(index, item.id, state.preset, state.overrides);
          var activeBuilding = activeRec ? index.buildingsById[activeRec.buildingId] : null;
          var isSelected = item.id === state.selectedItemId;
          var primaryName = I18n.itemName(item, lang);
          var altName = I18n.itemAltName(item, lang);

          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'catalog-item cat-' + item.type;
          if (isSelected) btn.classList.add('is-selected');
          btn.setAttribute('role', 'option');
          btn.setAttribute('aria-selected', isSelected ? 'true' : 'false');
          btn.title = altName && altName !== primaryName ? primaryName + ' (' + altName + ')' : primaryName;

          var iconWrap = document.createElement('span');
          iconWrap.className = 'ci-icon';
          iconWrap.appendChild(Icons.createItemIcon(item, 20));
          btn.appendChild(iconWrap);

          var main = document.createElement('span');
          main.className = 'ci-main';

          var nameEl = document.createElement('span');
          nameEl.className = 'ci-name';
          nameEl.textContent = primaryName;
          main.appendChild(nameEl);

          if (qNorm && altName && altName !== primaryName && I18n.normalizeQuery(primaryName).indexOf(qNorm) === -1) {
            var altTag = document.createElement('span');
            altTag.className = 'ci-alt-tag';
            altTag.textContent = altName;
            main.appendChild(altTag);
          }

          var subEl = document.createElement('span');
          subEl.className = 'ci-sub';
          if (activeBuilding) {
            subEl.textContent = I18n.buildingName(activeBuilding, lang) + ' • ' + Planner.formatNumber(activeRec.outputRate) + I18n.t('perMin');
          }
          main.appendChild(subEl);
          btn.appendChild(main);

          var badge = document.createElement('span');
          badge.className = 'cat-pill cat-pill--' + item.type;
          badge.textContent = I18n.categoryShort(item.type, lang);
          btn.appendChild(badge);

          btn.addEventListener('click', function () {
            selectItem(item.id);
          });

          if (isSelected) selectedEl = btn;
          frag.appendChild(btn);
        })(filtered[j]);
      }

      catalogList.appendChild(frag);
      if (selectedEl && selectedEl.scrollIntoView) {
        selectedEl.scrollIntoView({ block: 'nearest' });
      }
    }

    function renderSelectedHeader(model) {
      var lang = I18n.getLang();
      var item = index.itemsById[model.rootItemId];
      var primaryName = I18n.itemName(item, lang);
      var altName = I18n.itemAltName(item, lang);
      var rootNode = model.root;
      var activeRecipe = rootNode.recipe;
      var allRecipes = index.recipesByOutput[item.id] || [];
      var consumers = (index.usedInByItem[item.id] || []).slice().sort(function (a, b) {
        return I18n.itemName(a, lang).localeCompare(I18n.itemName(b, lang), lang);
      });

      selectedHeader.replaceChildren();

      var topRow = document.createElement('div');
      topRow.className = 'sh-top-row';

      // Left identity block
      var identity = document.createElement('div');
      identity.className = 'sh-identity';

      var iconBox = document.createElement('div');
      iconBox.className = 'sh-icon-box cat-' + item.type;
      iconBox.appendChild(Icons.createItemIcon(item, 28));
      identity.appendChild(iconBox);

      var titleBlock = document.createElement('div');
      titleBlock.className = 'sh-title-block';

      var nameLine = document.createElement('div');
      nameLine.className = 'sh-name-line';

      var h2 = document.createElement('h2');
      h2.className = 'sh-title';
      h2.textContent = primaryName;
      nameLine.appendChild(h2);

      if (altName && altName !== primaryName) {
        var altBtn = document.createElement('button');
        altBtn.type = 'button';
        altBtn.className = 'sh-alt-name';
        altBtn.textContent = altName;
        altBtn.title = I18n.t('switchLangHint', { lang: lang === 'ru' ? 'EN' : 'RU' });
        altBtn.addEventListener('click', function () {
          setLanguage(lang === 'ru' ? 'en' : 'ru');
        });
        nameLine.appendChild(altBtn);
      }

      var catBadge = document.createElement('span');
      catBadge.className = 'cat-pill cat-pill--' + item.type;
      catBadge.textContent = I18n.categoryLabel(item.type, lang);
      nameLine.appendChild(catBadge);

      if (rootNode.isRaw) {
        var rawBadge = document.createElement('span');
        rawBadge.className = 'gn-raw-pill';
        rawBadge.textContent = I18n.t('rawFullBadge');
        nameLine.appendChild(rawBadge);
      }

      titleBlock.appendChild(nameLine);

      // Machine & recipe selector pills
      var recipeRow = document.createElement('div');
      recipeRow.className = 'sh-recipe-row';

      for (var r = 0; r < allRecipes.length; r++) {
        (function (rec) {
          var bldg = index.buildingsById[rec.buildingId];
          var isActive = activeRecipe && rec.id === activeRecipe.id;
          var pill = document.createElement('button');
          pill.type = 'button';
          pill.className = 'recipe-pill';
          if (isActive) pill.classList.add('is-active');

          pill.appendChild(Icons.createMachineIcon(bldg, 14));
          var label = document.createElement('span');
          label.textContent = I18n.buildingName(bldg, lang) + ' (' + Planner.formatNumber(rec.outputRate) + I18n.t('perMin') + ')';
          pill.appendChild(label);

          if (rec.tier !== 'standard') {
            var tBadge = document.createElement('span');
            tBadge.className = 'tier-badge tier-badge--' + rec.tier;
            tBadge.textContent = I18n.tierLabel(rec.tier, lang);
            pill.appendChild(tBadge);
          }

          pill.addEventListener('click', function () {
            setRecipeOverride(item.id, rec.id);
          });
          recipeRow.appendChild(pill);
        })(allRecipes[r]);
      }

      titleBlock.appendChild(recipeRow);
      identity.appendChild(titleBlock);
      topRow.appendChild(identity);

      // Right target rate control
      var rateBox = document.createElement('div');
      rateBox.className = 'sh-rate-box';

      var rateLabel = document.createElement('label');
      rateLabel.className = 'sh-rate-label';
      rateLabel.setAttribute('for', 'target-rate-input');
      rateLabel.textContent = I18n.t('targetRateLabel');
      rateBox.appendChild(rateLabel);

      var rateControlRow = document.createElement('div');
      rateControlRow.className = 'sh-rate-controls';

      var rateInput = document.createElement('input');
      rateInput.id = 'target-rate-input';
      rateInput.type = 'number';
      rateInput.className = 'rate-input';
      rateInput.min = String(MIN_RATE);
      rateInput.max = String(MAX_RATE);
      rateInput.step = 'any';
      rateInput.value = Planner.formatNumber(state.targetRate);
      rateInput.addEventListener('change', function () {
        var parsed = parseFloat(rateInput.value);
        if (Number.isFinite(parsed) && parsed > 0) {
          state.targetRate = clampRate(parsed);
          state.customRateLocked = true;
          recomputeAndRender(false);
        } else {
          rateInput.value = Planner.formatNumber(state.targetRate);
        }
      });
      rateInput.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter') {
          rateInput.blur();
        }
      });
      rateControlRow.appendChild(rateInput);

      if (activeRecipe) {
        var quickRates = [
          { label: I18n.t('quickRate1'), val: activeRecipe.outputRate },
          { label: I18n.t('quickRate2'), val: activeRecipe.outputRate * 2 },
          { label: I18n.t('quickRate60'), val: 60 }
        ];
        for (var qi = 0; qi < quickRates.length; qi++) {
          (function (qr) {
            var qBtn = document.createElement('button');
            qBtn.type = 'button';
            qBtn.className = 'btn-subtle rate-preset-btn';
            if (Math.abs(state.targetRate - qr.val) < 1e-6) {
              qBtn.classList.add('is-active');
            }
            qBtn.textContent = qr.label;
            qBtn.addEventListener('click', function () {
              state.targetRate = clampRate(qr.val);
              state.customRateLocked = Math.abs(qr.val - activeRecipe.outputRate) > 1e-6;
              recomputeAndRender(false);
            });
            rateControlRow.appendChild(qBtn);
          })(quickRates[qi]);
        }
      }

      rateBox.appendChild(rateControlRow);
      topRow.appendChild(rateBox);
      selectedHeader.appendChild(topRow);

      // Direct ingredients + Used in strip
      var relRow = document.createElement('div');
      relRow.className = 'sh-relations';

      if (activeRecipe && activeRecipe.inputs.length > 0) {
        var ingGroup = document.createElement('div');
        ingGroup.className = 'sh-rel-group';
        var ingLabel = document.createElement('span');
        ingLabel.className = 'sh-rel-label';
        ingLabel.textContent = I18n.t('directInputs');
        ingGroup.appendChild(ingLabel);

        for (var ii = 0; ii < activeRecipe.inputs.length; ii++) {
          (function (inp) {
            var inpItem = index.itemsById[inp.id];
            var inpPrimary = I18n.itemName(inpItem, lang);
            var reqRate = state.targetRate * (inp.rate / activeRecipe.outputRate);
            var chip = document.createElement('button');
            chip.type = 'button';
            chip.className = 'rel-chip';
            chip.appendChild(Icons.createItemIcon(inpItem, 13));
            var txt = document.createElement('span');
            txt.textContent = inpPrimary + ' · ' + Planner.formatNumber(reqRate) + I18n.t('perMinShort');
            chip.appendChild(txt);
            chip.title = I18n.t('openTreeFor', { name: inpPrimary });
            chip.addEventListener('click', function () {
              selectItem(inpItem.id);
            });
            ingGroup.appendChild(chip);
          })(activeRecipe.inputs[ii]);
        }
        relRow.appendChild(ingGroup);
      }

      if (consumers.length > 0) {
        var usedGroup = document.createElement('div');
        usedGroup.className = 'sh-rel-group';
        var usedLabel = document.createElement('span');
        usedLabel.className = 'sh-rel-label';
        usedLabel.textContent = I18n.t('usedIn', { count: consumers.length });
        usedGroup.appendChild(usedLabel);

        var maxShown = 6;
        var limit = Math.min(consumers.length, maxShown);
        for (var ci = 0; ci < limit; ci++) {
          (function (cons) {
            var chip = document.createElement('button');
            chip.type = 'button';
            chip.className = 'rel-chip rel-chip--consumer';
            chip.appendChild(Icons.createItemIcon(cons, 13));
            var txt = document.createElement('span');
            txt.textContent = I18n.itemName(cons, lang);
            chip.appendChild(txt);
            chip.addEventListener('click', function () {
              selectItem(cons.id);
            });
            usedGroup.appendChild(chip);
          })(consumers[ci]);
        }
        if (consumers.length > maxShown) {
          var moreBtn = document.createElement('button');
          moreBtn.type = 'button';
          moreBtn.className = 'rel-chip rel-chip--more';
          moreBtn.textContent = '+' + (consumers.length - maxShown);
          moreBtn.addEventListener('click', function () {
            usedGroup.removeChild(moreBtn);
            for (var rest = maxShown; rest < consumers.length; rest++) {
              (function (cons) {
                var chip = document.createElement('button');
                chip.type = 'button';
                chip.className = 'rel-chip rel-chip--consumer';
                chip.appendChild(Icons.createItemIcon(cons, 13));
                var txt = document.createElement('span');
                txt.textContent = I18n.itemName(cons, lang);
                chip.appendChild(txt);
                chip.addEventListener('click', function () {
                  selectItem(cons.id);
                });
                usedGroup.appendChild(chip);
              })(consumers[rest]);
            }
          });
          usedGroup.appendChild(moreBtn);
        }
        relRow.appendChild(usedGroup);
      }

      if (relRow.childNodes.length > 0) {
        selectedHeader.appendChild(relRow);
      }
    }

    function renderSummary(model) {
      var lang = I18n.getLang();
      var s = model.summary;
      var totals = s.totals;

      kpiStages.textContent = String(totals.stages);
      kpiUnique.textContent = I18n.t('kpiUnique', { count: totals.uniqueItems });
      kpiMachines.textContent = String(totals.totalMachinesBuilt);
      kpiMachinesExact.textContent = I18n.t('kpiMachinesExact', { count: Planner.formatNumber(totals.totalMachinesExact) });
      kpiPower.textContent = Planner.formatNumber(totals.totalPowerBuilt);
      kpiHeat.textContent = Planner.formatNumber(totals.totalHeatBuilt);

      // Raw resources
      summaryRawCount.textContent = String(s.rawResources.length);
      summaryRaw.replaceChildren();
      for (var ri = 0; ri < s.rawResources.length; ri++) {
        (function (node) {
          var pName = I18n.itemName(node.item, lang);
          var aName = I18n.itemAltName(node.item, lang);
          var row = document.createElement('div');
          row.className = 'sum-row sum-row--interactive';
          row.title = aName && aName !== pName ? pName + ' (' + aName + ')' : pName;

          var left = document.createElement('div');
          left.className = 'sum-row-left';
          left.appendChild(Icons.createItemIcon(node.item, 16));
          var textWrap = document.createElement('div');
          textWrap.className = 'sum-row-text';
          var title = document.createElement('span');
          title.className = 'sum-row-title';
          title.textContent = pName;
          var sub = document.createElement('span');
          sub.className = 'sum-row-sub';
          sub.textContent = I18n.buildingName(node.building, lang) + ' · ' + Planner.formatNumber(node.machines) + '×';
          textWrap.appendChild(title);
          textWrap.appendChild(sub);
          left.appendChild(textWrap);
          row.appendChild(left);

          var val = document.createElement('span');
          val.className = 'sum-row-val sum-row-val--raw';
          val.textContent = Planner.formatNumber(node.totalRate) + I18n.t('perMinShort');
          row.appendChild(val);

          row.addEventListener('mouseenter', function () {
            setExternalHighlight({ itemId: node.itemId });
          });
          row.addEventListener('mouseleave', function () {
            setExternalHighlight(null);
          });
          row.addEventListener('click', function () {
            selectItem(node.itemId);
          });

          summaryRaw.appendChild(row);
        })(s.rawResources[ri]);
      }

      // Machines
      summaryMachinesCount.textContent = String(s.machinesByBuilding.length);
      summaryMachines.replaceChildren();
      for (var mi = 0; mi < s.machinesByBuilding.length; mi++) {
        (function (grp) {
          var bPrimary = I18n.buildingName(grp.building, lang);
          var bAlt = I18n.buildingAltName(grp.building, lang);
          var row = document.createElement('div');
          row.className = 'sum-row sum-row--interactive';
          row.title = bAlt && bAlt !== bPrimary ? bPrimary + ' (' + bAlt + ')' : bPrimary;

          var left = document.createElement('div');
          left.className = 'sum-row-left';
          left.appendChild(Icons.createMachineIcon(grp.building, 16));
          var textWrap = document.createElement('div');
          textWrap.className = 'sum-row-text';
          var title = document.createElement('span');
          title.className = 'sum-row-title';
          title.textContent = bPrimary;
          var sub = document.createElement('span');
          sub.className = 'sum-row-sub';
          sub.textContent = I18n.t('powerHeatSub', {
            power: Planner.formatNumber(grp.powerBuilt),
            heat: Planner.formatNumber(grp.heatBuilt)
          });
          textWrap.appendChild(title);
          textWrap.appendChild(sub);
          left.appendChild(textWrap);
          row.appendChild(left);

          var val = document.createElement('span');
          val.className = 'sum-row-val';
          val.textContent = I18n.t('piecesSuffix', { count: grp.builtCount });
          val.title = I18n.t('exactLoadTitle', { count: Planner.formatNumber(grp.exactCount) });
          row.appendChild(val);

          row.addEventListener('mouseenter', function () {
            setExternalHighlight({ buildingId: grp.building.id });
          });
          row.addEventListener('mouseleave', function () {
            setExternalHighlight(null);
          });

          summaryMachines.appendChild(row);
        })(s.machinesByBuilding[mi]);
      }

      // Intermediates
      summaryInterCount.textContent = String(s.intermediates.length);
      summaryIntermediates.replaceChildren();
      if (s.intermediates.length === 0) {
        var emptyInter = document.createElement('div');
        emptyInter.className = 'sum-empty';
        emptyInter.textContent = I18n.t('summaryNoInter');
        summaryIntermediates.appendChild(emptyInter);
      } else {
        for (var ii = 0; ii < s.intermediates.length; ii++) {
          (function (node) {
            var pName = I18n.itemName(node.item, lang);
            var aName = I18n.itemAltName(node.item, lang);
            var row = document.createElement('div');
            row.className = 'sum-row sum-row--interactive';
            row.title = aName && aName !== pName ? pName + ' (' + aName + ')' : pName;

            var left = document.createElement('div');
            left.className = 'sum-row-left';
            left.appendChild(Icons.createItemIcon(node.item, 15));
            var textWrap = document.createElement('div');
            textWrap.className = 'sum-row-text';
            var title = document.createElement('span');
            title.className = 'sum-row-title';
            title.textContent = pName;
            var sub = document.createElement('span');
            sub.className = 'sum-row-sub';
            sub.textContent = I18n.buildingName(node.building, lang) + ' · ' + Planner.formatNumber(node.machines) + '×';
            textWrap.appendChild(title);
            textWrap.appendChild(sub);
            left.appendChild(textWrap);
            row.appendChild(left);

            var val = document.createElement('span');
            val.className = 'sum-row-val';
            val.textContent = Planner.formatNumber(node.totalRate) + I18n.t('perMinShort');
            row.appendChild(val);

            row.addEventListener('mouseenter', function () {
              setExternalHighlight({ itemId: node.itemId });
            });
            row.addEventListener('mouseleave', function () {
              setExternalHighlight(null);
            });
            row.addEventListener('click', function () {
              selectItem(node.itemId);
            });

            summaryIntermediates.appendChild(row);
          })(s.intermediates[ii]);
        }
      }
    }

    function syncViewTabs() {
      var isGraph = state.activeView === 'graph';
      btnViewGraph.classList.toggle('is-active', isGraph);
      btnViewGraph.setAttribute('aria-selected', isGraph ? 'true' : 'false');
      btnViewOutline.classList.toggle('is-active', !isGraph);
      btnViewOutline.setAttribute('aria-selected', !isGraph ? 'true' : 'false');

      graphPane.classList.toggle('is-hidden', !isGraph);
      outlinePane.classList.toggle('is-hidden', isGraph);
      graphControls.classList.toggle('is-hidden', !isGraph);

      if (isGraph && state.currentModel) {
        graphView.fitToView();
      }
    }

    function updateGraphModeHint(effMode, model) {
      if (state.graphMode === 'auto') {
        graphModeHint.textContent = effMode === 'tree'
          ? I18n.t('modeHintTree', { count: model.summary.totals.treeNodeCount })
          : I18n.t('modeHintDag', { count: model.summary.totals.uniqueItems });
      } else {
        graphModeHint.textContent = effMode === 'tree'
          ? I18n.t('modeHintTreeExplicit', { count: model.summary.totals.treeNodeCount })
          : I18n.t('modeHintDagExplicit', { count: model.summary.totals.uniqueItems });
      }
    }

    function recomputeAndRender(resetExpansion, opts) {
      var options = opts || {};
      var model = Planner.buildTreeModel(
        index,
        state.selectedItemId,
        state.targetRate,
        state.preset,
        state.overrides
      );
      state.currentModel = model;

      renderSelectedHeader(model);
      renderSummary(model);

      var shouldFit = options.fit !== undefined ? options.fit : resetExpansion;
      var effMode = graphView.render(model, state.graphMode, {
        resetExpansion: resetExpansion,
        fit: shouldFit
      });

      updateGraphModeHint(effMode, model);
      outlineView.render(model, { resetExpansion: resetExpansion });
    }

    // Topbar preset buttons
    for (var pi = 0; pi < presetBtns.length; pi++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          var nextPreset = btn.dataset.preset;
          if (!nextPreset || nextPreset === state.preset) return;
          state.preset = nextPreset;
          for (var k = 0; k < presetBtns.length; k++) {
            presetBtns[k].classList.toggle('is-active', presetBtns[k].dataset.preset === nextPreset);
          }
          if (!state.customRateLocked) {
            var rec = Planner.getActiveRecipe(index, state.selectedItemId, state.preset, state.overrides);
            if (rec) state.targetRate = rec.outputRate;
          }
          recomputeAndRender(false);
          renderCatalog();
        });
      })(presetBtns[pi]);
    }

    btnResetOverrides.addEventListener('click', function () {
      state.overrides = Object.create(null);
      updateOverridesButton();
      if (!state.customRateLocked) {
        var rec = Planner.getActiveRecipe(index, state.selectedItemId, state.preset, state.overrides);
        if (rec) state.targetRate = rec.outputRate;
      }
      recomputeAndRender(false);
    });

    // View tabs
    btnViewGraph.addEventListener('click', function () {
      state.activeView = 'graph';
      syncViewTabs();
    });
    btnViewOutline.addEventListener('click', function () {
      state.activeView = 'outline';
      syncViewTabs();
    });

    // Graph mode switch
    for (var gmi = 0; gmi < modeBtns.length; gmi++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          var m = btn.dataset.graphMode;
          if (!m) return;
          state.graphMode = m;
          for (var j = 0; j < modeBtns.length; j++) {
            modeBtns[j].classList.toggle('is-active', modeBtns[j].dataset.graphMode === m);
          }
          if (state.currentModel) {
            var eff = graphView.render(state.currentModel, state.graphMode, { fit: true });
            updateGraphModeHint(eff, state.currentModel);
          }
        });
      })(modeBtns[gmi]);
    }

    btnZoomIn.addEventListener('click', function () { graphView.zoomIn(); });
    btnZoomOut.addEventListener('click', function () { graphView.zoomOut(); });
    btnFitView.addEventListener('click', function () { graphView.fitToView(); });

    // Catalog search & machine filter
    catalogSearch.addEventListener('input', function () {
      state.searchQuery = catalogSearch.value;
      btnClearSearch.classList.toggle('is-hidden', state.searchQuery.length === 0);
      renderCatalog();
    });

    btnClearSearch.addEventListener('click', function () {
      catalogSearch.value = '';
      state.searchQuery = '';
      btnClearSearch.classList.add('is-hidden');
      renderCatalog();
      catalogSearch.focus();
    });

    machineFilter.addEventListener('change', function () {
      state.machineFilter = machineFilter.value || 'all';
      renderCatalog();
    });

    // Global keyboard shortcuts
    document.addEventListener('keydown', function (ev) {
      if (ev.key === '/' && document.activeElement !== catalogSearch && document.activeElement.tagName !== 'INPUT') {
        ev.preventDefault();
        catalogSearch.focus();
        catalogSearch.select();
      } else if (ev.key === 'Escape') {
        closeDrawers();
        if (document.activeElement === catalogSearch && state.searchQuery) {
          catalogSearch.value = '';
          state.searchQuery = '';
          btnClearSearch.classList.add('is-hidden');
          renderCatalog();
        }
      }
    });

    // Hash navigation support
    root.addEventListener('hashchange', function () {
      var nextId = parseHashItemId(index);
      if (nextId !== state.selectedItemId) {
        selectItem(nextId);
      }
    });

    // Initial render
    applyStaticTranslations();
    updateUrlHash(state.selectedItemId);
    renderCatalog();
    recomputeAndRender(true);
    syncViewTabs();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
