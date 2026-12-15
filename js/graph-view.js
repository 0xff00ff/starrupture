/* Interactive pan/zoom visual production graph & branching tree view */
(function (root) {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var NODE_W = 240;
  var NODE_H = 112;
  var COL_GAP = 112;
  var ROW_GAP = 28;
  var CANVAS_PAD = 64;
  var MIN_SCALE = 0.18;
  var MAX_SCALE = 1.8;

  function createSvgEl(tag, attrs, parent) {
    var el = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      var keys = Object.keys(attrs);
      for (var i = 0; i < keys.length; i++) {
        el.setAttribute(keys[i], String(attrs[keys[i]]));
      }
    }
    if (parent) parent.appendChild(el);
    return el;
  }

  function createGraphView(containerEl, callbacks) {
    var Icons = root.StarRuptureIcons;
    var Planner = root.StarRupturePlanner;
    var I18n = root.StarRuptureI18n;

    var viewport = document.createElement('div');
    viewport.className = 'graph-viewport';

    var stage = document.createElement('div');
    stage.className = 'graph-stage';

    var edgesSvg = createSvgEl('svg', { class: 'graph-edges' });
    var nodesLayer = document.createElement('div');
    nodesLayer.className = 'graph-nodes';

    stage.appendChild(edgesSvg);
    stage.appendChild(nodesLayer);
    viewport.appendChild(stage);

    var hintBar = document.createElement('div');
    hintBar.className = 'graph-hint';
    hintBar.textContent = I18n.t('graphHint');
    viewport.appendChild(hintBar);

    containerEl.replaceChildren(viewport);

    var state = {
      model: null,
      effectiveMode: 'dag',
      tx: 40,
      ty: 40,
      scale: 1,
      boundsWidth: 800,
      boundsHeight: 600,
      expandedTreeNodes: Object.create(null),
      pinnedNodeKey: null,
      hoveredNodeKey: null,
      externalHighlight: null,
      nodeElements: Object.create(null),
      edgeElements: [],
      layoutNodes: [],
      layoutEdges: [],
      upstreamAdj: Object.create(null),
      downstreamAdj: Object.create(null),
      isPanning: false,
      panStartX: 0,
      panStartY: 0,
      panOriginTx: 0,
      panOriginTy: 0
    };

    function applyTransform() {
      stage.style.transform = 'translate(' + state.tx + 'px, ' + state.ty + 'px) scale(' + state.scale + ')';
      if (callbacks && callbacks.onZoomChange) {
        callbacks.onZoomChange(state.scale);
      }
    }

    function fitToView() {
      var rect = viewport.getBoundingClientRect();
      var vw = rect.width || containerEl.clientWidth || 800;
      var vh = rect.height || containerEl.clientHeight || 560;
      var bw = Math.max(NODE_W + CANVAS_PAD * 2, state.boundsWidth);
      var bh = Math.max(NODE_H + CANVAS_PAD * 2, state.boundsHeight);

      var pad = 36;
      var scaleX = (vw - pad * 2) / bw;
      var scaleY = (vh - pad * 2) / bh;
      var nextScale = Math.min(1.05, Math.max(MIN_SCALE, Math.min(scaleX, scaleY)));

      state.scale = nextScale;
      state.tx = Math.round((vw - bw * nextScale) / 2);
      state.ty = Math.round((vh - bh * nextScale) / 2);
      applyTransform();
    }

    function zoomAt(factor, clientX, clientY) {
      var rect = viewport.getBoundingClientRect();
      var px = clientX !== undefined ? clientX - rect.left : rect.width / 2;
      var py = clientY !== undefined ? clientY - rect.top : rect.height / 2;

      var prevScale = state.scale;
      var nextScale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, prevScale * factor));
      if (Math.abs(nextScale - prevScale) < 1e-4) return;

      var worldX = (px - state.tx) / prevScale;
      var worldY = (py - state.ty) / prevScale;

      state.scale = nextScale;
      state.tx = px - worldX * nextScale;
      state.ty = py - worldY * nextScale;
      applyTransform();
    }

    function computeDagLayout(model) {
      var dag = model.dag;
      var columns = [];
      for (var c = 0; c <= dag.maxLayer; c++) {
        columns.push([]);
      }
      for (var i = 0; i < dag.nodeIds.length; i++) {
        var dn = dag.nodesById[dag.nodeIds[i]];
        columns[dn.layer].push(dn);
      }

      for (var ci = 0; ci < columns.length; ci++) {
        columns[ci].sort(function (a, b) {
          return b.totalRate - a.totalRate || a.item.name.localeCompare(b.item.name);
        });
      }

      // Barycenter crossing minimization (2 passes)
      var orderPos = Object.create(null);
      function refreshOrderPos() {
        for (var colIdx = 0; colIdx < columns.length; colIdx++) {
          var col = columns[colIdx];
          for (var r = 0; r < col.length; r++) {
            orderPos[col[r].itemId] = r;
          }
        }
      }
      refreshOrderPos();

      for (var pass = 0; pass < 2; pass++) {
        for (var colL = 1; colL < columns.length; colL++) {
          columns[colL].sort(function (a, b) {
            var avgA = avgOrder(a.parents, orderPos);
            var avgB = avgOrder(b.parents, orderPos);
            return avgA - avgB || b.totalRate - a.totalRate;
          });
          refreshOrderPos();
        }
        for (var colR = columns.length - 2; colR >= 1; colR--) {
          columns[colR].sort(function (a, b) {
            var avgA = avgOrder(a.children, orderPos);
            var avgB = avgOrder(b.children, orderPos);
            return avgA - avgB || b.totalRate - a.totalRate;
          });
          refreshOrderPos();
        }
      }

      var maxRows = 1;
      for (var cm = 0; cm < columns.length; cm++) {
        if (columns[cm].length > maxRows) maxRows = columns[cm].length;
      }

      var maxColHeight = maxRows * NODE_H + (maxRows - 1) * ROW_GAP;
      var nodes = [];
      var posById = Object.create(null);

      for (var xCol = 0; xCol < columns.length; xCol++) {
        var colItems = columns[xCol];
        var colHeight = colItems.length * NODE_H + Math.max(0, colItems.length - 1) * ROW_GAP;
        var yOffset = CANVAS_PAD + (maxColHeight - colHeight) / 2;
        var x = CANVAS_PAD + xCol * (NODE_W + COL_GAP);

        for (var yRow = 0; yRow < colItems.length; yRow++) {
          var nodeData = colItems[yRow];
          var y = yOffset + yRow * (NODE_H + ROW_GAP);
          var lNode = {
            key: nodeData.itemId,
            itemId: nodeData.itemId,
            item: nodeData.item,
            recipe: nodeData.recipe,
            building: nodeData.building,
            rate: nodeData.totalRate,
            machines: nodeData.machines,
            machinesCeil: nodeData.machinesCeil,
            depth: nodeData.layer,
            isRoot: nodeData.itemId === model.rootItemId,
            isRaw: nodeData.isRaw,
            hasAlternatives: nodeData.hasAlternatives,
            isOverridden: nodeData.isOverridden,
            hasChildren: nodeData.children.length > 0,
            isCollapsed: false,
            hiddenDescendants: 0,
            x: x,
            y: y
          };
          nodes.push(lNode);
          posById[lNode.key] = lNode;
        }
      }

      var edges = [];
      for (var eIdx = 0; eIdx < dag.edges.length; eIdx++) {
        var e = dag.edges[eIdx];
        if (posById[e.fromId] && posById[e.toId]) {
          edges.push({
            fromKey: e.fromId,
            toKey: e.toId,
            rate: e.rate
          });
        }
      }

      return {
        nodes: nodes,
        edges: edges,
        width: CANVAS_PAD * 2 + columns.length * NODE_W + Math.max(0, columns.length - 1) * COL_GAP,
        height: CANVAS_PAD * 2 + maxColHeight
      };
    }

    function avgOrder(refs, orderPos) {
      if (!refs || refs.length === 0) return 0;
      var sum = 0;
      var count = 0;
      for (var i = 0; i < refs.length; i++) {
        var pos = orderPos[refs[i].itemId];
        if (pos !== undefined) {
          sum += pos;
          count += 1;
        }
      }
      return count > 0 ? sum / count : 0;
    }

    function countDescendants(treeNode) {
      var total = 0;
      for (var i = 0; i < treeNode.children.length; i++) {
        total += 1 + countDescendants(treeNode.children[i]);
      }
      return total;
    }

    function computeTreeLayout(model) {
      var nodes = [];
      var edges = [];
      var nextSlot = 0;
      var maxDepthSeen = 0;

      function place(tNode) {
        if (tNode.depth > maxDepthSeen) maxDepthSeen = tNode.depth;
        var hasChildren = tNode.children.length > 0;
        var isExpanded = hasChildren && Boolean(state.expandedTreeNodes[tNode.nodeId]);
        var x = CANVAS_PAD + tNode.depth * (NODE_W + COL_GAP);
        var y = 0;

        if (!isExpanded) {
          y = CANVAS_PAD + nextSlot * (NODE_H + ROW_GAP);
          nextSlot += 1;
        } else {
          var childYs = [];
          for (var i = 0; i < tNode.children.length; i++) {
            var childNode = tNode.children[i];
            var childLayout = place(childNode);
            childYs.push(childLayout.y);
            edges.push({
              fromKey: tNode.nodeId,
              toKey: childNode.nodeId,
              rate: childNode.rate
            });
          }
          y = (childYs[0] + childYs[childYs.length - 1]) / 2;
        }

        var lNode = {
          key: tNode.nodeId,
          nodeId: tNode.nodeId,
          itemId: tNode.itemId,
          item: tNode.item,
          recipe: tNode.recipe,
          building: tNode.building,
          rate: tNode.rate,
          machines: tNode.machines,
          machinesCeil: tNode.machinesCeil,
          depth: tNode.depth,
          isRoot: tNode.depth === 0,
          isRaw: tNode.isRaw,
          hasAlternatives: tNode.hasAlternatives,
          isOverridden: tNode.isOverridden,
          hasChildren: hasChildren,
          isCollapsed: hasChildren && !isExpanded,
          hiddenDescendants: hasChildren && !isExpanded ? countDescendants(tNode) : 0,
          x: x,
          y: y
        };
        nodes.push(lNode);
        return lNode;
      }

      place(model.root);

      return {
        nodes: nodes,
        edges: edges,
        width: CANVAS_PAD * 2 + (maxDepthSeen + 1) * NODE_W + maxDepthSeen * COL_GAP,
        height: CANVAS_PAD * 2 + Math.max(1, nextSlot) * NODE_H + Math.max(0, nextSlot - 1) * ROW_GAP
      };
    }

    function initDefaultTreeExpansion(model) {
      state.expandedTreeNodes = Object.create(null);
      var expandAll = model.summary.totals.treeNodeCount <= 60;
      function walk(node) {
        if (node.children.length === 0) return;
        if (expandAll || node.depth < 2) {
          state.expandedTreeNodes[node.nodeId] = true;
          for (var i = 0; i < node.children.length; i++) {
            walk(node.children[i]);
          }
        }
      }
      walk(model.root);
    }

    function collectConnected(startKey) {
      var visited = Object.create(null);
      visited[startKey] = true;

      var upQueue = [startKey];
      while (upQueue.length > 0) {
        var u = upQueue.pop();
        var ups = state.upstreamAdj[u] || [];
        for (var i = 0; i < ups.length; i++) {
          if (!visited[ups[i]]) {
            visited[ups[i]] = true;
            upQueue.push(ups[i]);
          }
        }
      }

      var downQueue = [startKey];
      while (downQueue.length > 0) {
        var d = downQueue.pop();
        var downs = state.downstreamAdj[d] || [];
        for (var j = 0; j < downs.length; j++) {
          if (!visited[downs[j]]) {
            visited[downs[j]] = true;
            downQueue.push(downs[j]);
          }
        }
      }

      return visited;
    }

    function updateHighlighting() {
      var activeKey = state.pinnedNodeKey || state.hoveredNodeKey;
      var ext = state.externalHighlight;
      var hasHighlight = Boolean(activeKey || ext);
      var matchedNodes = Object.create(null);

      if (activeKey && state.nodeElements[activeKey]) {
        matchedNodes = collectConnected(activeKey);
      } else if (ext) {
        for (var i = 0; i < state.layoutNodes.length; i++) {
          var ln = state.layoutNodes[i];
          if (ext.itemId && ln.itemId === ext.itemId) {
            matchedNodes[ln.key] = true;
          } else if (ext.buildingId && ln.building && ln.building.id === ext.buildingId) {
            matchedNodes[ln.key] = true;
          }
        }
      }

      for (var ni = 0; ni < state.layoutNodes.length; ni++) {
        var node = state.layoutNodes[ni];
        var el = state.nodeElements[node.key];
        if (!el) continue;
        var isMatch = Boolean(matchedNodes[node.key]);
        el.classList.toggle('is-highlighted', hasHighlight && isMatch);
        el.classList.toggle('is-selected-anchor', activeKey === node.key);
        el.classList.toggle('is-dimmed', hasHighlight && !isMatch);
      }

      for (var ei = 0; ei < state.edgeElements.length; ei++) {
        var item = state.edgeElements[ei];
        var edgeHot = false;
        if (activeKey) {
          edgeHot = Boolean(matchedNodes[item.edge.fromKey] && matchedNodes[item.edge.toKey]);
        } else if (ext) {
          edgeHot = Boolean(matchedNodes[item.edge.fromKey] || matchedNodes[item.edge.toKey]);
        }
        item.group.classList.toggle('is-highlighted', hasHighlight && edgeHot);
        item.group.classList.toggle('is-dimmed', hasHighlight && !edgeHot);
      }
    }

    function buildNodeCard(node) {
      var card = document.createElement('div');
      card.className = 'graph-node cat-' + node.item.type;
      if (node.isRoot) card.classList.add('is-root');
      if (node.isRaw) card.classList.add('is-raw');
      if (node.isOverridden) card.classList.add('is-overridden');

      card.style.left = node.x + 'px';
      card.style.top = node.y + 'px';
      card.style.width = NODE_W + 'px';
      card.style.height = NODE_H + 'px';

      // Header row
      var header = document.createElement('div');
      header.className = 'gn-header';

      var titleWrap = document.createElement('div');
      titleWrap.className = 'gn-title-wrap';
      titleWrap.appendChild(Icons.createItemIcon(node.item, 18));

      var primaryItemName = I18n.itemName(node.item);
      var altItemName = I18n.itemAltName(node.item);
      var title = document.createElement('span');
      title.className = 'gn-title';
      title.textContent = primaryItemName;
      title.title = altItemName && altItemName !== primaryItemName
        ? primaryItemName + ' (' + altItemName + ')'
        : primaryItemName;
      titleWrap.appendChild(title);
      header.appendChild(titleWrap);

      var actions = document.createElement('div');
      actions.className = 'gn-actions';

      if (state.effectiveMode === 'tree' && node.hasChildren) {
        var toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.className = 'gn-btn gn-btn--branch';
        if (node.isCollapsed) {
          toggleBtn.textContent = '+' + node.hiddenDescendants;
          toggleBtn.title = I18n.t('expandBranch');
        } else {
          toggleBtn.textContent = '−';
          toggleBtn.title = I18n.t('collapseBranch');
        }
        toggleBtn.addEventListener('click', function (ev) {
          ev.stopPropagation();
          if (state.expandedTreeNodes[node.nodeId]) {
            delete state.expandedTreeNodes[node.nodeId];
          } else {
            state.expandedTreeNodes[node.nodeId] = true;
          }
          renderLayout(false);
        });
        actions.appendChild(toggleBtn);
      }

      if (!node.isRoot) {
        var focusBtn = document.createElement('button');
        focusBtn.type = 'button';
        focusBtn.className = 'gn-btn';
        focusBtn.title = I18n.t('openTreeFor', { name: primaryItemName });
        focusBtn.appendChild(Icons.createUiIcon('focus', 13));
        focusBtn.addEventListener('click', function (ev) {
          ev.stopPropagation();
          if (callbacks && callbacks.onSelectItem) {
            callbacks.onSelectItem(node.itemId);
          }
        });
        actions.appendChild(focusBtn);
      } else {
        var rootTag = document.createElement('span');
        rootTag.className = 'gn-root-pill';
        rootTag.textContent = I18n.t('target');
        actions.appendChild(rootTag);
      }

      header.appendChild(actions);
      card.appendChild(header);

      // Machine row
      var machineRow = document.createElement('div');
      machineRow.className = 'gn-machine-row';

      if (node.building) {
        var primaryBldgName = I18n.buildingName(node.building);
        var altBldgName = I18n.buildingAltName(node.building);
        var machineInfo = document.createElement('div');
        machineInfo.className = 'gn-machine-info';
        machineInfo.appendChild(Icons.createMachineIcon(node.building, 14));

        var machineName = document.createElement('span');
        machineName.className = 'gn-machine-name';
        machineName.textContent = primaryBldgName;
        machineName.title = altBldgName && altBldgName !== primaryBldgName
          ? primaryBldgName + ' (' + altBldgName + ')'
          : primaryBldgName;
        machineInfo.appendChild(machineName);

        if (node.recipe && node.recipe.tier !== 'standard') {
          var tierBadge = document.createElement('span');
          tierBadge.className = 'tier-badge tier-badge--' + node.recipe.tier;
          tierBadge.textContent = I18n.tierLabel(node.recipe.tier);
          machineInfo.appendChild(tierBadge);
        }

        machineRow.appendChild(machineInfo);

        if (node.hasAlternatives) {
          var swapBtn = document.createElement('button');
          swapBtn.type = 'button';
          swapBtn.className = 'gn-btn gn-btn--swap';
          swapBtn.title = I18n.t('swapRecipeTitle');
          swapBtn.appendChild(Icons.createUiIcon('swap', 12));
          swapBtn.addEventListener('click', function (ev) {
            ev.stopPropagation();
            if (callbacks && callbacks.onCycleRecipe) {
              callbacks.onCycleRecipe(node.itemId);
            }
          });
          machineRow.appendChild(swapBtn);
        }
      }
      card.appendChild(machineRow);

      // Footer metrics row
      var footer = document.createElement('div');
      footer.className = 'gn-footer';

      var rateEl = document.createElement('span');
      rateEl.className = 'gn-metric';
      rateEl.textContent = Planner.formatNumber(node.rate) + ' ' + I18n.t('perMin');
      footer.appendChild(rateEl);

      var rightWrap = document.createElement('div');
      rightWrap.className = 'gn-footer-right';

      if (node.isRaw) {
        var rawBadge = document.createElement('span');
        rawBadge.className = 'gn-raw-pill';
        rawBadge.textContent = I18n.t('rawTag');
        rightWrap.appendChild(rawBadge);
      }

      var machCount = document.createElement('span');
      machCount.className = 'gn-mach-count';
      var exactStr = Planner.formatNumber(node.machines) + '×';
      machCount.textContent = node.machinesCeil !== node.machines && Math.abs(node.machines - node.machinesCeil) > 1e-6
        ? exactStr + ' (' + node.machinesCeil + ')'
        : exactStr;
      machCount.title = I18n.t('machineTooltip', { exact: exactStr, built: node.machinesCeil });
      rightWrap.appendChild(machCount);

      footer.appendChild(rightWrap);
      card.appendChild(footer);

      card.addEventListener('mouseenter', function () {
        state.hoveredNodeKey = node.key;
        updateHighlighting();
      });
      card.addEventListener('mouseleave', function () {
        if (state.hoveredNodeKey === node.key) {
          state.hoveredNodeKey = null;
          updateHighlighting();
        }
      });
      card.addEventListener('click', function (ev) {
        ev.stopPropagation();
        state.pinnedNodeKey = state.pinnedNodeKey === node.key ? null : node.key;
        updateHighlighting();
      });

      return card;
    }

    function renderLayout(shouldFit) {
      if (!state.model) return;
      hintBar.textContent = I18n.t('graphHint');
      var layout = state.effectiveMode === 'dag'
        ? computeDagLayout(state.model)
        : computeTreeLayout(state.model);

      state.layoutNodes = layout.nodes;
      state.layoutEdges = layout.edges;
      state.boundsWidth = layout.width;
      state.boundsHeight = layout.height;

      state.upstreamAdj = Object.create(null);
      state.downstreamAdj = Object.create(null);

      var byKey = Object.create(null);
      for (var i = 0; i < layout.nodes.length; i++) {
        var ln = layout.nodes[i];
        byKey[ln.key] = ln;
        state.upstreamAdj[ln.key] = [];
        state.downstreamAdj[ln.key] = [];
      }

      for (var e = 0; e < layout.edges.length; e++) {
        var edge = layout.edges[e];
        if (state.downstreamAdj[edge.fromKey]) {
          state.downstreamAdj[edge.fromKey].push(edge.toKey);
        }
        if (state.upstreamAdj[edge.toKey]) {
          state.upstreamAdj[edge.toKey].push(edge.fromKey);
        }
      }

      if (state.pinnedNodeKey && !byKey[state.pinnedNodeKey]) {
        state.pinnedNodeKey = null;
      }

      stage.style.width = layout.width + 'px';
      stage.style.height = layout.height + 'px';
      edgesSvg.setAttribute('width', String(layout.width));
      edgesSvg.setAttribute('height', String(layout.height));
      edgesSvg.setAttribute('viewBox', '0 0 ' + layout.width + ' ' + layout.height);

      // Render edges
      edgesSvg.replaceChildren();
      state.edgeElements = [];
      var showAllLabels = layout.edges.length <= 35;
      edgesSvg.classList.toggle('show-all-labels', showAllLabels);

      for (var ei = 0; ei < layout.edges.length; ei++) {
        var ed = layout.edges[ei];
        var fromNode = byKey[ed.fromKey];
        var toNode = byKey[ed.toKey];
        if (!fromNode || !toNode) continue;

        var x1 = fromNode.x + NODE_W;
        var y1 = fromNode.y + NODE_H / 2;
        var x2 = toNode.x;
        var y2 = toNode.y + NODE_H / 2;
        var dx = Math.max(44, Math.abs(x2 - x1) * 0.48);
        var dStr = 'M ' + x1 + ' ' + y1 + ' C ' + (x1 + dx) + ' ' + y1 + ', ' + (x2 - dx) + ' ' + y2 + ', ' + x2 + ' ' + y2;

        var group = createSvgEl('g', { class: 'graph-edge-group' }, edgesSvg);
        createSvgEl('path', { class: 'graph-edge-path', d: dStr }, group);
        createSvgEl('circle', { class: 'graph-edge-dot', cx: x1, cy: y1, r: 3 }, group);
        createSvgEl('circle', { class: 'graph-edge-dot', cx: x2, cy: y2, r: 3.5 }, group);

        var midX = (x1 + x2) / 2;
        var midY = (y1 + y2) / 2;
        var labelText = Planner.formatNumber(ed.rate) + I18n.t('perMinShort');
        var pillW = Math.max(36, labelText.length * 7 + 12);

        var labelGroup = createSvgEl('g', { class: 'graph-edge-label' }, group);
        createSvgEl('rect', {
          x: midX - pillW / 2,
          y: midY - 10,
          width: pillW,
          height: 20,
          rx: 6
        }, labelGroup);
        var txt = createSvgEl('text', {
          x: midX,
          y: midY + 3.5,
          'text-anchor': 'middle'
        }, labelGroup);
        txt.textContent = labelText;

        state.edgeElements.push({ edge: ed, group: group });
      }

      // Render nodes
      nodesLayer.replaceChildren();
      state.nodeElements = Object.create(null);
      for (var ni = 0; ni < layout.nodes.length; ni++) {
        var lNode = layout.nodes[ni];
        var card = buildNodeCard(lNode);
        state.nodeElements[lNode.key] = card;
        nodesLayer.appendChild(card);
      }

      updateHighlighting();
      if (shouldFit) {
        fitToView();
      } else {
        applyTransform();
      }
    }

    // Pan & wheel zoom listeners
    viewport.addEventListener('pointerdown', function (ev) {
      if (ev.button !== 0) return;
      if (ev.target && ev.target.closest && ev.target.closest('button')) return;
      state.isPanning = true;
      state.panStartX = ev.clientX;
      state.panStartY = ev.clientY;
      state.panOriginTx = state.tx;
      state.panOriginTy = state.ty;
      viewport.classList.add('is-panning');
      if (viewport.setPointerCapture) {
        viewport.setPointerCapture(ev.pointerId);
      }
    });

    viewport.addEventListener('pointermove', function (ev) {
      if (!state.isPanning) return;
      state.tx = state.panOriginTx + (ev.clientX - state.panStartX);
      state.ty = state.panOriginTy + (ev.clientY - state.panStartY);
      applyTransform();
    });

    function endPan(ev) {
      if (!state.isPanning) return;
      state.isPanning = false;
      viewport.classList.remove('is-panning');
      if (viewport.releasePointerCapture && ev && ev.pointerId !== undefined) {
        try { viewport.releasePointerCapture(ev.pointerId); } catch (ignore) {}
      }
    }

    viewport.addEventListener('pointerup', endPan);
    viewport.addEventListener('pointercancel', endPan);

    viewport.addEventListener('click', function (ev) {
      if (ev.target === viewport || ev.target === stage || ev.target === edgesSvg) {
        if (state.pinnedNodeKey) {
          state.pinnedNodeKey = null;
          updateHighlighting();
        }
      }
    });

    viewport.addEventListener('dblclick', function (ev) {
      if (ev.target && ev.target.closest && ev.target.closest('.graph-node')) return;
      fitToView();
    });

    viewport.addEventListener('wheel', function (ev) {
      ev.preventDefault();
      var factor = ev.deltaY < 0 ? 1.12 : 1 / 1.12;
      zoomAt(factor, ev.clientX, ev.clientY);
    }, { passive: false });

    return {
      render: function (model, requestedMode, options) {
        var opts = options || {};
        var isNewItem = !state.model || state.model.rootItemId !== model.rootItemId;
        state.model = model;

        if (requestedMode === 'auto') {
          state.effectiveMode = model.summary.totals.treeNodeCount <= 45 ? 'tree' : 'dag';
        } else {
          state.effectiveMode = requestedMode;
        }

        if (isNewItem || opts.resetExpansion) {
          state.pinnedNodeKey = null;
          initDefaultTreeExpansion(model);
        }

        renderLayout(Boolean(opts.fit || isNewItem));
        return state.effectiveMode;
      },
      fitToView: fitToView,
      zoomIn: function () { zoomAt(1.2); },
      zoomOut: function () { zoomAt(1 / 1.2); },
      setExternalHighlight: function (filter) {
        state.externalHighlight = filter || null;
        updateHighlighting();
      },
      getEffectiveMode: function () {
        return state.effectiveMode;
      }
    };
  }

  if (root) {
    root.StarRuptureGraphView = {
      create: createGraphView
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);
