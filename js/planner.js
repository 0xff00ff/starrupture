/* Pure StarRupture recipe indexing and dependency tree calculation engine */
(function (root) {
  'use strict';

  var CATEGORY_LABELS = {
    all: 'Все',
    raw: 'Сырьё',
    processed: 'Слитки и блоки',
    component: 'Компоненты',
    material: 'Стройматериалы',
    ammo: 'Боеприпасы'
  };

  var CATEGORY_SHORT = {
    raw: 'Сырьё',
    processed: 'Слитки',
    component: 'Компонент',
    material: 'Строймат.',
    ammo: 'Патроны'
  };

  var TIER_LABELS = {
    standard: 'v.1',
    upgraded: 'v.2',
    alternative: 'Альт.'
  };

  var TIER_ORDER = {
    standard: 0,
    upgraded: 1,
    alternative: 2
  };

  function formatNumber(value) {
    if (!Number.isFinite(value)) return '0';
    var rounded = Math.round(value);
    if (Math.abs(value - rounded) < 1e-6) {
      return String(rounded);
    }
    if (Math.abs(value) > 0 && Math.abs(value) < 0.01) {
      return String(Number(value.toFixed(3)));
    }
    return String(Number(value.toFixed(2)));
  }

  function ceilMachines(value) {
    if (!Number.isFinite(value) || value <= 0) return 0;
    return Math.max(1, Math.ceil(value - 1e-9));
  }

  function createIndex(data) {
    var itemsById = Object.create(null);
    var buildingsById = Object.create(null);
    var recipesById = Object.create(null);
    var recipesByOutput = Object.create(null);
    var usedInSets = Object.create(null);

    for (var i = 0; i < data.items.length; i++) {
      var item = data.items[i];
      itemsById[item.id] = item;
      recipesByOutput[item.id] = [];
      usedInSets[item.id] = Object.create(null);
    }

    for (var j = 0; j < data.buildings.length; j++) {
      var building = data.buildings[j];
      buildingsById[building.id] = building;
    }

    for (var k = 0; k < data.recipes.length; k++) {
      var recipe = data.recipes[k];
      recipesById[recipe.id] = recipe;
      if (recipesByOutput[recipe.outputId]) {
        recipesByOutput[recipe.outputId].push(recipe);
      }
      for (var m = 0; m < recipe.inputs.length; m++) {
        var inp = recipe.inputs[m];
        if (usedInSets[inp.id]) {
          usedInSets[inp.id][recipe.outputId] = true;
        }
      }
    }

    var itemIds = Object.keys(recipesByOutput);
    for (var p = 0; p < itemIds.length; p++) {
      recipesByOutput[itemIds[p]].sort(function (a, b) {
        return (TIER_ORDER[a.tier] || 99) - (TIER_ORDER[b.tier] || 99);
      });
    }

    var usedInByItem = Object.create(null);
    for (var q = 0; q < data.items.length; q++) {
      var id = data.items[q].id;
      var consumerIds = Object.keys(usedInSets[id]);
      var consumers = [];
      for (var c = 0; c < consumerIds.length; c++) {
        if (itemsById[consumerIds[c]]) {
          consumers.push(itemsById[consumerIds[c]]);
        }
      }
      consumers.sort(function (a, b) {
        return a.name.localeCompare(b.name);
      });
      usedInByItem[id] = consumers;
    }

    var buildingsSorted = data.buildings.slice().sort(function (a, b) {
      return a.name.localeCompare(b.name);
    });

    return {
      meta: data.meta,
      items: data.items,
      buildings: data.buildings,
      buildingsSorted: buildingsSorted,
      recipes: data.recipes,
      itemsById: itemsById,
      buildingsById: buildingsById,
      recipesById: recipesById,
      recipesByOutput: recipesByOutput,
      usedInByItem: usedInByItem
    };
  }

  function findRecipeByTier(recipes, tier) {
    for (var i = 0; i < recipes.length; i++) {
      if (recipes[i].tier === tier) return recipes[i];
    }
    return null;
  }

  function getActiveRecipe(index, itemId, preset, overrides) {
    if (overrides && Object.prototype.hasOwnProperty.call(overrides, itemId)) {
      var overrideId = overrides[itemId];
      if (Object.prototype.hasOwnProperty.call(index.recipesById, overrideId)) {
        var overrideRecipe = index.recipesById[overrideId];
        if (overrideRecipe.outputId === itemId) {
          return overrideRecipe;
        }
      }
    }

    var list = Object.prototype.hasOwnProperty.call(index.recipesByOutput, itemId)
      ? index.recipesByOutput[itemId]
      : [];
    if (list.length === 0) return null;

    if (preset === 'alternative') {
      return findRecipeByTier(list, 'alternative') || findRecipeByTier(list, 'upgraded') || findRecipeByTier(list, 'standard') || list[0];
    }
    if (preset === 'upgraded') {
      return findRecipeByTier(list, 'upgraded') || findRecipeByTier(list, 'standard') || list[0];
    }
    return findRecipeByTier(list, 'standard') || list[0];
  }

  function buildTreeModel(index, rootItemId, targetRate, preset, overrides) {
    if (!Object.prototype.hasOwnProperty.call(index.itemsById, rootItemId)) {
      throw new Error('Unknown root itemId: ' + String(rootItemId));
    }

    var safeRate = Number.isFinite(targetRate) && targetRate > 0 ? targetRate : 1;
    var activePreset = preset || 'standard';
    var activeOverrides = overrides || {};

    var nodeCounter = 0;
    var treeNodeCount = 0;
    var maxDepth = 0;

    var dagMap = Object.create(null);
    var edgeMap = Object.create(null);

    function ensureDagEntry(itemId, recipe, building) {
      if (!Object.prototype.hasOwnProperty.call(dagMap, itemId)) {
        var avail = index.recipesByOutput[itemId] || [];
        var isOverridden = Boolean(
          activeOverrides &&
          Object.prototype.hasOwnProperty.call(activeOverrides, itemId) &&
          Object.prototype.hasOwnProperty.call(index.recipesById, activeOverrides[itemId])
        );
        dagMap[itemId] = {
          itemId: itemId,
          item: index.itemsById[itemId],
          recipe: recipe,
          building: building,
          totalRate: 0,
          machines: 0,
          machinesCeil: 0,
          powerExact: 0,
          powerBuilt: 0,
          heatExact: 0,
          heatBuilt: 0,
          layer: 0,
          isRaw: recipe.inputs.length === 0,
          hasAlternatives: avail.length > 1,
          isOverridden: isOverridden,
          parents: [],
          children: []
        };
      }
      return dagMap[itemId];
    }

    function expandNode(itemId, requiredRate, depth, visitedPath) {
      treeNodeCount += 1;
      if (depth > maxDepth) maxDepth = depth;

      var item = index.itemsById[itemId];
      var recipe = getActiveRecipe(index, itemId, activePreset, activeOverrides);
      var building = recipe ? index.buildingsById[recipe.buildingId] : null;
      var avail = index.recipesByOutput[itemId] || [];
      var isOverridden = Boolean(
        activeOverrides &&
        Object.prototype.hasOwnProperty.call(activeOverrides, itemId) &&
        Object.prototype.hasOwnProperty.call(index.recipesById, activeOverrides[itemId])
      );

      var machines = recipe && recipe.outputRate > 0 ? requiredRate / recipe.outputRate : 0;
      var machinesCeil = ceilMachines(machines);

      if (recipe && building) {
        var dagEntry = ensureDagEntry(itemId, recipe, building);
        dagEntry.totalRate += requiredRate;
      }

      var isCycle = Boolean(visitedPath[itemId]) || depth >= 40;
      var children = [];

      if (recipe && !isCycle) {
        var nextVisited = Object.create(null);
        var vKeys = Object.keys(visitedPath);
        for (var vi = 0; vi < vKeys.length; vi++) {
          nextVisited[vKeys[vi]] = true;
        }
        nextVisited[itemId] = true;

        for (var ci = 0; ci < recipe.inputs.length; ci++) {
          var inp = recipe.inputs[ci];
          var childRate = requiredRate * (inp.rate / recipe.outputRate);

          var edgeKey = itemId + '->' + inp.id;
          if (!Object.prototype.hasOwnProperty.call(edgeMap, edgeKey)) {
            edgeMap[edgeKey] = {
              fromId: itemId,
              toId: inp.id,
              rate: 0
            };
          }
          edgeMap[edgeKey].rate += childRate;

          children.push(expandNode(inp.id, childRate, depth + 1, nextVisited));
        }
      }

      nodeCounter += 1;
      return {
        nodeId: 'n' + nodeCounter,
        itemId: itemId,
        item: item,
        recipe: recipe,
        building: building,
        rate: requiredRate,
        machines: machines,
        machinesCeil: machinesCeil,
        depth: depth,
        isRaw: !recipe || recipe.inputs.length === 0,
        hasAlternatives: avail.length > 1,
        isOverridden: isOverridden,
        children: children
      };
    }

    var rootNode = expandNode(rootItemId, safeRate, 0, Object.create(null));

    // Finalize DAG node metrics and adjacency
    var dagIds = Object.keys(dagMap);
    for (var di = 0; di < dagIds.length; di++) {
      var dn = dagMap[dagIds[di]];
      dn.machines = dn.recipe.outputRate > 0 ? dn.totalRate / dn.recipe.outputRate : 0;
      dn.machinesCeil = ceilMachines(dn.machines);
      var pwr = dn.building.power || 0;
      var ht = dn.building.heat || 0;
      dn.powerExact = dn.machines * pwr;
      dn.powerBuilt = dn.machinesCeil * pwr;
      dn.heatExact = dn.machines * ht;
      dn.heatBuilt = dn.machinesCeil * ht;
    }

    var edgeKeys = Object.keys(edgeMap);
    var edges = [];
    for (var ei = 0; ei < edgeKeys.length; ei++) {
      var edge = edgeMap[edgeKeys[ei]];
      edges.push(edge);
      if (dagMap[edge.fromId] && dagMap[edge.toId]) {
        dagMap[edge.fromId].children.push({ itemId: edge.toId, rate: edge.rate });
        dagMap[edge.toId].parents.push({ itemId: edge.fromId, rate: edge.rate });
      }
    }

    // Topological longest-path layering from rootItemId so every edge points left -> right (layer(from) < layer(to))
    var inDegree = Object.create(null);
    for (var l1 = 0; l1 < dagIds.length; l1++) {
      inDegree[dagIds[l1]] = dagMap[dagIds[l1]].parents.length;
      dagMap[dagIds[l1]].layer = 0;
    }

    var queue = [];
    for (var l2 = 0; l2 < dagIds.length; l2++) {
      if (inDegree[dagIds[l2]] === 0) {
        queue.push(dagIds[l2]);
      }
    }

    var qIdx = 0;
    while (qIdx < queue.length) {
      var uId = queue[qIdx++];
      var uNode = dagMap[uId];
      for (var cIdx = 0; cIdx < uNode.children.length; cIdx++) {
        var vId = uNode.children[cIdx].itemId;
        var vNode = dagMap[vId];
        if (vNode.layer < uNode.layer + 1) {
          vNode.layer = uNode.layer + 1;
        }
        inDegree[vId] -= 1;
        if (inDegree[vId] === 0) {
          queue.push(vId);
        }
      }
    }

    var dagMaxLayer = 0;
    for (var lm = 0; lm < dagIds.length; lm++) {
      if (dagMap[dagIds[lm]].layer > dagMaxLayer) {
        dagMaxLayer = dagMap[dagIds[lm]].layer;
      }
    }

    // Build summaries
    var rawResources = [];
    var intermediates = [];
    var buildingGroups = Object.create(null);

    var totalMachinesBuilt = 0;
    var totalMachinesExact = 0;
    var totalPowerBuilt = 0;
    var totalPowerExact = 0;
    var totalHeatBuilt = 0;
    var totalHeatExact = 0;

    for (var si = 0; si < dagIds.length; si++) {
      var node = dagMap[dagIds[si]];
      totalMachinesBuilt += node.machinesCeil;
      totalMachinesExact += node.machines;
      totalPowerBuilt += node.powerBuilt;
      totalPowerExact += node.powerExact;
      totalHeatBuilt += node.heatBuilt;
      totalHeatExact += node.heatExact;

      if (node.isRaw) {
        rawResources.push(node);
      } else if (node.itemId !== rootItemId) {
        intermediates.push(node);
      }

      var bId = node.building.id;
      if (!Object.prototype.hasOwnProperty.call(buildingGroups, bId)) {
        buildingGroups[bId] = {
          building: node.building,
          exactCount: 0,
          builtCount: 0,
          powerBuilt: 0,
          heatBuilt: 0,
          itemIds: []
        };
      }
      var grp = buildingGroups[bId];
      grp.exactCount += node.machines;
      grp.builtCount += node.machinesCeil;
      grp.powerBuilt += node.powerBuilt;
      grp.heatBuilt += node.heatBuilt;
      grp.itemIds.push(node.itemId);
    }

    rawResources.sort(function (a, b) {
      return b.totalRate - a.totalRate || a.item.name.localeCompare(b.item.name);
    });

    intermediates.sort(function (a, b) {
      return a.layer - b.layer || b.totalRate - a.totalRate || a.item.name.localeCompare(b.item.name);
    });

    var machinesByBuilding = Object.keys(buildingGroups).map(function (id) {
      return buildingGroups[id];
    }).sort(function (a, b) {
      return b.builtCount - a.builtCount || a.building.name.localeCompare(b.building.name);
    });

    return {
      rootItemId: rootItemId,
      targetRate: safeRate,
      preset: activePreset,
      root: rootNode,
      dag: {
        nodesById: dagMap,
        nodeIds: dagIds,
        edges: edges,
        maxLayer: dagMaxLayer
      },
      summary: {
        rawResources: rawResources,
        machinesByBuilding: machinesByBuilding,
        intermediates: intermediates,
        totals: {
          stages: maxDepth + 1,
          uniqueItems: dagIds.length,
          treeNodeCount: treeNodeCount,
          totalMachinesBuilt: totalMachinesBuilt,
          totalMachinesExact: totalMachinesExact,
          totalPowerBuilt: totalPowerBuilt,
          totalPowerExact: totalPowerExact,
          totalHeatBuilt: totalHeatBuilt,
          totalHeatExact: totalHeatExact
        }
      }
    };
  }

  var api = {
    CATEGORY_LABELS: CATEGORY_LABELS,
    CATEGORY_SHORT: CATEGORY_SHORT,
    TIER_LABELS: TIER_LABELS,
    formatNumber: formatNumber,
    ceilMachines: ceilMachines,
    createIndex: createIndex,
    getActiveRecipe: getActiveRecipe,
    buildTreeModel: buildTreeModel
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.StarRupturePlanner = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
