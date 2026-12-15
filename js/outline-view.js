/* Fast lazy-rendered hierarchical outline tree view */
(function (root) {
  'use strict';

  function createOutlineView(containerEl, callbacks) {
    var Icons = root.StarRuptureIcons;
    var Planner = root.StarRupturePlanner;
    var I18n = root.StarRuptureI18n;

    var wrapper = document.createElement('div');
    wrapper.className = 'outline-wrapper';

    // Toolbar
    var toolbar = document.createElement('div');
    toolbar.className = 'outline-toolbar';

    var btnGroup = document.createElement('div');
    btnGroup.className = 'outline-btn-group';

    var btnDepth3 = document.createElement('button');
    btnDepth3.type = 'button';
    btnDepth3.className = 'btn-subtle';

    var btnExpandAll = document.createElement('button');
    btnExpandAll.type = 'button';
    btnExpandAll.className = 'btn-subtle';

    var btnCollapse = document.createElement('button');
    btnCollapse.type = 'button';
    btnCollapse.className = 'btn-subtle';

    btnGroup.appendChild(btnDepth3);
    btnGroup.appendChild(btnExpandAll);
    btnGroup.appendChild(btnCollapse);
    toolbar.appendChild(btnGroup);

    var dedupLabel = document.createElement('label');
    dedupLabel.className = 'outline-toggle';
    var dedupCheckbox = document.createElement('input');
    dedupCheckbox.type = 'checkbox';
    var dedupSpan = document.createElement('span');
    dedupLabel.appendChild(dedupCheckbox);
    dedupLabel.appendChild(dedupSpan);
    toolbar.appendChild(dedupLabel);

    function refreshToolbarLabels() {
      btnDepth3.textContent = I18n.t('outlineDepth3');
      btnExpandAll.textContent = I18n.t('outlineExpandAll');
      btnCollapse.textContent = I18n.t('outlineCollapse');
      dedupSpan.textContent = I18n.t('outlineCollapseRepeats');
    }
    refreshToolbarLabels();

    var metaInfo = document.createElement('span');
    metaInfo.className = 'outline-meta-info';
    toolbar.appendChild(metaInfo);

    wrapper.appendChild(toolbar);

    var treeRoot = document.createElement('div');
    treeRoot.className = 'outline-tree';
    treeRoot.setAttribute('role', 'tree');
    wrapper.appendChild(treeRoot);

    containerEl.replaceChildren(wrapper);

    var state = {
      model: null,
      deduplicate: false,
      expandedNodes: Object.create(null),
      forceExpandDuplicate: Object.create(null),
      externalHighlight: null,
      rowRecords: []
    };

    function applyDefaultExpansion(model, maxDepthLimit) {
      state.expandedNodes = Object.create(null);
      state.forceExpandDuplicate = Object.create(null);

      function walk(node) {
        if (node.children.length === 0) return;
        if (maxDepthLimit === null || node.depth < maxDepthLimit) {
          state.expandedNodes[node.nodeId] = true;
          for (var i = 0; i < node.children.length; i++) {
            walk(node.children[i]);
          }
        }
      }
      walk(model.root);
    }

    function expandBranchToRaw(node) {
      if (node.children.length === 0) return;
      state.expandedNodes[node.nodeId] = true;
      state.forceExpandDuplicate[node.nodeId] = true;
      for (var i = 0; i < node.children.length; i++) {
        expandBranchToRaw(node.children[i]);
      }
    }

    function applyHighlight() {
      var ext = state.externalHighlight;
      for (var i = 0; i < state.rowRecords.length; i++) {
        var rec = state.rowRecords[i];
        var hot = false;
        if (ext) {
          if (ext.itemId && rec.node.itemId === ext.itemId) hot = true;
          if (ext.buildingId && rec.node.building && rec.node.building.id === ext.buildingId) hot = true;
        }
        rec.rowEl.classList.toggle('is-highlighted', Boolean(ext && hot));
      }
    }

    function renderTree() {
      if (!state.model) return;
      refreshToolbarLabels();
      treeRoot.replaceChildren();
      state.rowRecords = [];

      var seenExpandedItems = Object.create(null);

      function renderNode(node, parentRate, container) {
        var itemWrap = document.createElement('div');
        itemWrap.className = 'outline-item';
        if (node.depth === 0) itemWrap.classList.add('is-root');

        var hasChildren = node.children.length > 0;
        var isDuplicateCollapsed = false;

        if (state.deduplicate && hasChildren && node.depth > 0 && seenExpandedItems[node.itemId] && !state.forceExpandDuplicate[node.nodeId]) {
          isDuplicateCollapsed = true;
        }

        var isExpanded = hasChildren && !isDuplicateCollapsed && Boolean(state.expandedNodes[node.nodeId]);
        if (isExpanded && state.deduplicate) {
          seenExpandedItems[node.itemId] = true;
        }

        var row = document.createElement('div');
        row.className = 'outline-row cat-' + node.item.type;
        if (node.isRaw) row.classList.add('is-raw');
        if (node.depth === 0) row.classList.add('is-root');
        row.setAttribute('role', 'treeitem');
        if (hasChildren) {
          row.setAttribute('aria-expanded', isExpanded ? 'true' : 'false');
        }

        // Toggle / leaf indicator
        if (hasChildren) {
          var toggleBtn = document.createElement('button');
          toggleBtn.type = 'button';
          toggleBtn.className = 'ol-toggle';
          toggleBtn.title = isExpanded ? I18n.t('collapseBranch') : I18n.t('expandBranch');
          toggleBtn.appendChild(Icons.createUiIcon(isExpanded ? 'chevronDown' : 'chevronRight', 14));
          toggleBtn.addEventListener('click', function () {
            if (isDuplicateCollapsed) {
              state.forceExpandDuplicate[node.nodeId] = true;
              state.expandedNodes[node.nodeId] = true;
            } else if (state.expandedNodes[node.nodeId]) {
              delete state.expandedNodes[node.nodeId];
            } else {
              state.expandedNodes[node.nodeId] = true;
            }
            renderTree();
          });
          row.appendChild(toggleBtn);
        } else {
          var leafDot = document.createElement('span');
          leafDot.className = 'ol-leaf-dot';
          row.appendChild(leafDot);
        }

        // Item identity
        var primaryItemName = I18n.itemName(node.item);
        var altItemName = I18n.itemAltName(node.item);
        var itemCell = document.createElement('div');
        itemCell.className = 'ol-item-cell';
        itemCell.appendChild(Icons.createItemIcon(node.item, 17));

        var nameSpan = document.createElement('span');
        nameSpan.className = 'ol-item-name';
        nameSpan.textContent = primaryItemName;
        nameSpan.title = altItemName && altItemName !== primaryItemName
          ? primaryItemName + ' (' + altItemName + ')'
          : primaryItemName;
        itemCell.appendChild(nameSpan);

        if (node.isRaw) {
          var rawTag = document.createElement('span');
          rawTag.className = 'gn-raw-pill';
          rawTag.textContent = I18n.t('rawTag');
          itemCell.appendChild(rawTag);
        } else if (isDuplicateCollapsed) {
          var dupTag = document.createElement('button');
          dupTag.type = 'button';
          dupTag.className = 'ol-dup-pill';
          dupTag.textContent = I18n.t('outlineDupPill');
          dupTag.title = I18n.t('outlineDupTitle');
          dupTag.addEventListener('click', function () {
            state.forceExpandDuplicate[node.nodeId] = true;
            state.expandedNodes[node.nodeId] = true;
            renderTree();
          });
          itemCell.appendChild(dupTag);
        }
        row.appendChild(itemCell);

        // Machine cell
        var machCell = document.createElement('div');
        machCell.className = 'ol-machine-cell';
        if (node.building) {
          var primaryBldgName = I18n.buildingName(node.building);
          var altBldgName = I18n.buildingAltName(node.building);
          machCell.appendChild(Icons.createMachineIcon(node.building, 14));
          var mName = document.createElement('span');
          mName.className = 'ol-machine-name';
          mName.textContent = primaryBldgName;
          mName.title = altBldgName && altBldgName !== primaryBldgName
            ? primaryBldgName + ' (' + altBldgName + ')'
            : primaryBldgName;
          machCell.appendChild(mName);

          if (node.recipe && node.recipe.tier !== 'standard') {
            var tierEl = document.createElement('span');
            tierEl.className = 'tier-badge tier-badge--' + node.recipe.tier;
            tierEl.textContent = I18n.tierLabel(node.recipe.tier);
            machCell.appendChild(tierEl);
          }

          var mCount = document.createElement('span');
          mCount.className = 'ol-machine-count';
          mCount.textContent = Planner.formatNumber(node.machines) + '×';
          machCell.appendChild(mCount);

          if (node.hasAlternatives) {
            var swapBtn = document.createElement('button');
            swapBtn.type = 'button';
            swapBtn.className = 'ol-icon-btn';
            swapBtn.title = I18n.t('swapRecipeTitle');
            swapBtn.appendChild(Icons.createUiIcon('swap', 12));
            swapBtn.addEventListener('click', function () {
              if (callbacks && callbacks.onCycleRecipe) {
                callbacks.onCycleRecipe(node.itemId);
              }
            });
            machCell.appendChild(swapBtn);
          }
        }
        row.appendChild(machCell);

        // Rate & actions cell
        var rightCell = document.createElement('div');
        rightCell.className = 'ol-right-cell';

        var rateBadge = document.createElement('span');
        rateBadge.className = 'ol-rate';
        rateBadge.textContent = Planner.formatNumber(node.rate) + ' ' + I18n.t('perMin');
        rightCell.appendChild(rateBadge);

        if (parentRate && parentRate > 0) {
          var ratio = node.rate / parentRate;
          var ratioEl = document.createElement('span');
          ratioEl.className = 'ol-ratio';
          ratioEl.textContent = '(' + Planner.formatNumber(ratio) + ':1)';
          ratioEl.title = I18n.t('outlineRatioTitle');
          rightCell.appendChild(ratioEl);
        }

        if (hasChildren && !isExpanded) {
          var toRawBtn = document.createElement('button');
          toRawBtn.type = 'button';
          toRawBtn.className = 'ol-action-pill';
          toRawBtn.textContent = I18n.t('outlineToRaw');
          toRawBtn.title = I18n.t('outlineToRawTitle');
          toRawBtn.addEventListener('click', function () {
            expandBranchToRaw(node);
            renderTree();
          });
          rightCell.appendChild(toRawBtn);
        }

        if (node.depth > 0) {
          var focusBtn = document.createElement('button');
          focusBtn.type = 'button';
          focusBtn.className = 'ol-icon-btn';
          focusBtn.title = I18n.t('openTreeFor', { name: primaryItemName });
          focusBtn.appendChild(Icons.createUiIcon('focus', 13));
          focusBtn.addEventListener('click', function () {
            if (callbacks && callbacks.onSelectItem) {
              callbacks.onSelectItem(node.itemId);
            }
          });
          rightCell.appendChild(focusBtn);
        }

        row.appendChild(rightCell);
        itemWrap.appendChild(row);
        state.rowRecords.push({ node: node, rowEl: row });

        // Lazy children creation ONLY when expanded
        if (isExpanded) {
          var childrenWrap = document.createElement('div');
          childrenWrap.className = 'outline-children';
          childrenWrap.setAttribute('role', 'group');
          for (var c = 0; c < node.children.length; c++) {
            renderNode(node.children[c], node.rate, childrenWrap);
          }
          itemWrap.appendChild(childrenWrap);
        }

        container.appendChild(itemWrap);
      }

      renderNode(state.model.root, null, treeRoot);
      metaInfo.textContent = I18n.t('outlineMeta', {
        tree: state.model.summary.totals.treeNodeCount,
        unique: state.model.summary.totals.uniqueItems
      });
      applyHighlight();
    }

    btnDepth3.addEventListener('click', function () {
      if (!state.model) return;
      applyDefaultExpansion(state.model, 2);
      renderTree();
    });

    btnExpandAll.addEventListener('click', function () {
      if (!state.model) return;
      if (state.model.summary.totals.treeNodeCount > 400 && !state.deduplicate) {
        state.deduplicate = true;
        dedupCheckbox.checked = true;
      }
      applyDefaultExpansion(state.model, null);
      renderTree();
    });

    btnCollapse.addEventListener('click', function () {
      if (!state.model) return;
      applyDefaultExpansion(state.model, 1);
      renderTree();
    });

    dedupCheckbox.addEventListener('change', function () {
      state.deduplicate = dedupCheckbox.checked;
      state.forceExpandDuplicate = Object.create(null);
      renderTree();
    });

    return {
      render: function (model, options) {
        var opts = options || {};
        var isNewItem = !state.model || state.model.rootItemId !== model.rootItemId;
        state.model = model;
        if (isNewItem || opts.resetExpansion) {
          var count = model.summary.totals.treeNodeCount;
          state.deduplicate = count > 200;
          dedupCheckbox.checked = state.deduplicate;
          applyDefaultExpansion(model, count <= 80 ? null : 2);
        }
        renderTree();
      },
      setExternalHighlight: function (filter) {
        state.externalHighlight = filter || null;
        applyHighlight();
      }
    };
  }

  if (root) {
    root.StarRuptureOutlineView = {
      create: createOutlineView
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);
