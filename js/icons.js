/* Geometric SVG icon builders (100% DOM createElementNS, zero copyrighted assets) */
(function (root) {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';

  function svgEl(tag, attrs, parent) {
    var el = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      var keys = Object.keys(attrs);
      for (var i = 0; i < keys.length; i++) {
        el.setAttribute(keys[i], String(attrs[keys[i]]));
      }
    }
    if (parent) {
      parent.appendChild(el);
    }
    return el;
  }

  function createRootSvg(size, className) {
    return svgEl('svg', {
      viewBox: '0 0 24 24',
      width: size,
      height: size,
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '1.8',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'aria-hidden': 'true',
      class: className
    });
  }

  function pickItemShape(item) {
    var id = (item && item.id ? item.id : '').toLowerCase();
    var name = (item && item.name ? item.name : '').toLowerCase();
    var type = item && item.type ? item.type : 'component';

    if (type === 'raw') {
      if (id.indexOf('helium') !== -1) return 'gas';
      if (id.indexOf('oil') !== -1) return 'droplet';
      return 'ore';
    }
    if (type === 'processed') {
      return 'ingot';
    }
    if (type === 'material') {
      return 'truss';
    }
    if (type === 'ammo') {
      return 'ammo';
    }

    if (id.indexOf('wire') !== -1 || id.indexOf('coil') !== -1 || id.indexOf('filament') !== -1 || id.indexOf('nanofiber') !== -1) {
      return 'coil';
    }
    if (id.indexOf('rod') !== -1 || id.indexOf('beam') !== -1 || id.indexOf('scafolding') !== -1 || id.indexOf('frame') !== -1) {
      return 'beam';
    }
    if (id.indexOf('sheet') !== -1 || id.indexOf('plate') !== -1 || id.indexOf('shield') !== -1 || id.indexOf('covers') !== -1) {
      return 'plate';
    }
    if (id.indexOf('tube') !== -1 || id.indexOf('nozzle') !== -1 || id.indexOf('valve') !== -1 || id.indexOf('tank') !== -1) {
      return 'tube';
    }
    if (id.indexOf('powder') !== -1 || id.indexOf('dust') !== -1 || id.indexOf('ceramics') !== -1 || id.indexOf('silicon') !== -1) {
      return 'powder';
    }
    if (id.indexOf('acid') !== -1 || id.indexOf('liquid') !== -1 || id.indexOf('helium') !== -1 || id.indexOf('chemicals') !== -1 ||
        id.indexOf('oil') !== -1 || id.indexOf('fuel') !== -1 || id.indexOf('resin') !== -1 || id.indexOf('epoxy') !== -1 ||
        id.indexOf('agent') !== -1 || id.indexOf('substance') !== -1 || id.indexOf('aerogel') !== -1) {
      return 'flask';
    }
    if (id.indexOf('glass') !== -1 || id.indexOf('lens') !== -1 || id.indexOf('scanner') !== -1 || id.indexOf('laser') !== -1 || id.indexOf('sonar') !== -1) {
      return 'lens';
    }
    if (id.indexOf('battery') !== -1 || id.indexOf('accumulator') !== -1 || id.indexOf('condenser') !== -1 || id.indexOf('generator') !== -1 || id.indexOf('rtsc') !== -1) {
      return 'battery';
    }
    if (id.indexOf('magnet') !== -1 || id.indexOf('inductor') !== -1 || id.indexOf('stator') !== -1 || id.indexOf('superconductor') !== -1) {
      return 'magnet';
    }
    if (id.indexOf('rotor') !== -1 || id.indexOf('turbine') !== -1 || id.indexOf('impeller') !== -1 || id.indexOf('pump') !== -1 || id.indexOf('stabilizer') !== -1) {
      return 'rotor';
    }
    if (id.indexOf('engine') !== -1 || id.indexOf('thruster') !== -1 || id.indexOf('bomb') !== -1 || id.indexOf('grenade') !== -1 ||
        id.indexOf('rocket') !== -1 || id.indexOf('dome') !== -1 || id.indexOf('airlock') !== -1 || id.indexOf('satellite') !== -1) {
      return 'thruster';
    }
    if (id.indexOf('dna') !== -1 || id.indexOf('rna') !== -1 || id.indexOf('protein') !== -1 || id.indexOf('organic') !== -1 ||
        id.indexOf('syringe') !== -1 || name.indexOf('bio') !== -1) {
      return 'bio';
    }
    return 'chip';
  }

  function createItemIcon(item, size) {
    var s = size || 20;
    var type = item && item.type ? item.type : 'component';
    var svg = createRootSvg(s, 'sr-icon sr-icon--' + type);
    var shape = pickItemShape(item);

    switch (shape) {
      case 'ore':
        svgEl('polygon', { points: '12 3 20 8 18 18 12 21 5 17 4 9', fill: 'currentColor', 'fill-opacity': '0.16' }, svg);
        svgEl('path', { d: 'M12 3v9m0 0l8-4m-8 4L4 9m8 3l6 6' }, svg);
        break;
      case 'droplet':
        svgEl('path', { d: 'M12 3s6 6.8 6 11a6 6 0 1 1-12 0c0-4.2 6-11 6-11z', fill: 'currentColor', 'fill-opacity': '0.18' }, svg);
        svgEl('path', { d: 'M9.5 14.5a2.5 2.5 0 0 0 2.5 2.5' }, svg);
        break;
      case 'gas':
        svgEl('circle', { cx: '12', cy: '12', r: '7.5', fill: 'currentColor', 'fill-opacity': '0.14' }, svg);
        svgEl('ellipse', { cx: '12', cy: '12', rx: '7.5', ry: '3.2' }, svg);
        svgEl('circle', { cx: '12', cy: '12', r: '1.8', fill: 'currentColor' }, svg);
        break;
      case 'ingot':
        svgEl('polygon', { points: '5 10 9 6 19 6 15 10', fill: 'currentColor', 'fill-opacity': '0.2' }, svg);
        svgEl('polygon', { points: '5 10 15 10 15 14 5 14', fill: 'currentColor', 'fill-opacity': '0.12' }, svg);
        svgEl('polygon', { points: '15 10 19 6 19 10 15 14' }, svg);
        svgEl('path', { d: 'M5 17h10l4-4' }, svg);
        break;
      case 'truss':
        svgEl('rect', { x: '4', y: '4', width: '16', height: '16', rx: '2', fill: 'currentColor', 'fill-opacity': '0.14' }, svg);
        svgEl('path', { d: 'M4 12h16M12 4v16M4 4l16 16' }, svg);
        break;
      case 'ammo':
        svgEl('path', { d: 'M8 10h8v10H8z', fill: 'currentColor', 'fill-opacity': '0.18' }, svg);
        svgEl('path', { d: 'M8 10c0-3.5 1.8-6.5 4-7 2.2.5 4 3.5 4 7M6 20h12M10 14h4' }, svg);
        break;
      case 'coil':
        svgEl('circle', { cx: '12', cy: '12', r: '7.5', fill: 'currentColor', 'fill-opacity': '0.14' }, svg);
        svgEl('circle', { cx: '12', cy: '12', r: '3.8' }, svg);
        svgEl('path', { d: 'M12 4.5v3.7M12 15.8v3.7M4.5 12h3.7M15.8 12h3.7' }, svg);
        break;
      case 'beam':
        svgEl('path', { d: 'M4 7h16M4 17h16M7 7v10M17 7v10M7 12h10' }, svg);
        svgEl('rect', { x: '7', y: '7', width: '10', height: '10', fill: 'currentColor', 'fill-opacity': '0.12' }, svg);
        break;
      case 'plate':
        svgEl('polygon', { points: '4 8 14 5 20 10 10 13', fill: 'currentColor', 'fill-opacity': '0.18' }, svg);
        svgEl('path', { d: 'M4 13l6 5 10-3M4 17l6 3 10-3' }, svg);
        break;
      case 'tube':
        svgEl('ellipse', { cx: '12', cy: '6.5', rx: '6', ry: '2.5', fill: 'currentColor', 'fill-opacity': '0.18' }, svg);
        svgEl('path', { d: 'M6 6.5v11c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5v-11' }, svg);
        svgEl('path', { d: 'M6 12c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5' }, svg);
        break;
      case 'powder':
        svgEl('path', { d: 'M4 18h16L14 10h-4z', fill: 'currentColor', 'fill-opacity': '0.18' }, svg);
        svgEl('circle', { cx: '9', cy: '6', r: '1', fill: 'currentColor' }, svg);
        svgEl('circle', { cx: '13', cy: '5', r: '1', fill: 'currentColor' }, svg);
        svgEl('circle', { cx: '15', cy: '7.5', r: '0.9', fill: 'currentColor' }, svg);
        break;
      case 'flask':
        svgEl('path', { d: 'M9 4h6M10 4v4.5L5.5 17a2 2 0 0 0 1.7 3h9.6a2 2 0 0 0 1.7-3L14 8.5V4', fill: 'currentColor', 'fill-opacity': '0.15' }, svg);
        svgEl('path', { d: 'M7.5 15h9' }, svg);
        break;
      case 'lens':
        svgEl('circle', { cx: '12', cy: '12', r: '7.5', fill: 'currentColor', 'fill-opacity': '0.14' }, svg);
        svgEl('circle', { cx: '12', cy: '12', r: '3.5' }, svg);
        svgEl('path', { d: 'M9 9l2 2' }, svg);
        break;
      case 'battery':
        svgEl('rect', { x: '6', y: '5', width: '12', height: '15', rx: '2', fill: 'currentColor', 'fill-opacity': '0.16' }, svg);
        svgEl('path', { d: 'M9.5 3h5M12.5 9l-2 3.5h3L11.5 16' }, svg);
        break;
      case 'magnet':
        svgEl('path', { d: 'M7 5v7a5 5 0 0 0 10 0V5', 'stroke-width': '2.2' }, svg);
        svgEl('path', { d: 'M5 5h4M15 5h4M5 9h4M15 9h4' }, svg);
        break;
      case 'rotor':
        svgEl('circle', { cx: '12', cy: '12', r: '3.2', fill: 'currentColor', 'fill-opacity': '0.2' }, svg);
        svgEl('path', { d: 'M12 3.5v4.8M12 15.7v4.8M4.6 7.8l4.2 2.4M15.2 13.8l4.2 2.4M19.4 7.8l-4.2 2.4M8.8 13.8l-4.2 2.4' }, svg);
        break;
      case 'thruster':
        svgEl('path', { d: 'M12 3l4.5 6.5v5l-2.5 2.5h-4L7.5 14.5v-5z', fill: 'currentColor', 'fill-opacity': '0.18' }, svg);
        svgEl('path', { d: 'M9.5 19.5L12 22l2.5-2.5M12 9v3' }, svg);
        break;
      case 'bio':
        svgEl('path', { d: 'M7 4c0 4 10 4 10 8s-10 4-10 8M17 4c0 4-10 4-10 8s10 4 10 8' }, svg);
        svgEl('path', { d: 'M8.5 7.5h7M8.5 16.5h7' }, svg);
        break;
      default:
        svgEl('rect', { x: '6', y: '6', width: '12', height: '12', rx: '2', fill: 'currentColor', 'fill-opacity': '0.16' }, svg);
        svgEl('rect', { x: '9.5', y: '9.5', width: '5', height: '5', rx: '0.8' }, svg);
        svgEl('path', { d: 'M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3' }, svg);
        break;
    }
    return svg;
  }

  function createMachineIcon(building, size) {
    var s = size || 16;
    var role = building && building.role ? building.role : 'fabricator';
    var svg = createRootSvg(s, 'sr-machine-icon sr-machine-icon--' + role);

    switch (role) {
      case 'extractor':
        svgEl('path', { d: 'M7 4h10l-2 8-3 8-3-8z', fill: 'currentColor', 'fill-opacity': '0.16' }, svg);
        svgEl('path', { d: 'M4 20h16M8.5 9h7' }, svg);
        break;
      case 'smelter':
        svgEl('path', { d: 'M5 20V9l4-4h6l4 4v11z', fill: 'currentColor', 'fill-opacity': '0.15' }, svg);
        svgEl('path', { d: 'M12 10.5c1.8 1.5 2.5 3 2.5 4.2a2.5 2.5 0 1 1-5 0c0-1.2.7-2.7 2.5-4.2z' }, svg);
        break;
      case 'furnace':
        svgEl('rect', { x: '4', y: '6', width: '16', height: '14', rx: '2', fill: 'currentColor', 'fill-opacity': '0.14' }, svg);
        svgEl('path', { d: 'M8 3v3M16 3v3M8 14.5c0-2 1.8-3.5 4-4.5 2.2 1 4 2.5 4 4.5a4 4 0 0 1-8 0z' }, svg);
        break;
      case 'fabricator':
        svgEl('rect', { x: '4', y: '11', width: '16', height: '9', rx: '1.5', fill: 'currentColor', 'fill-opacity': '0.15' }, svg);
        svgEl('path', { d: 'M7 11V6h10v3M12 6v5M8 15.5h8' }, svg);
        break;
      case 'press':
        svgEl('path', { d: 'M4 5h16M4 19h16M7 9h10v4H7z', fill: 'currentColor', 'fill-opacity': '0.18' }, svg);
        svgEl('path', { d: 'M12 5v4M9 16h6' }, svg);
        break;
      case 'refinery':
        svgEl('rect', { x: '5', y: '6', width: '6', height: '14', rx: '1.5', fill: 'currentColor', 'fill-opacity': '0.16' }, svg);
        svgEl('rect', { x: '13', y: '10', width: '6', height: '10', rx: '1.5' }, svg);
        svgEl('path', { d: 'M8 3v3M11 11h2M4 20h16' }, svg);
        break;
      case 'compounder':
        svgEl('circle', { cx: '9', cy: '14', r: '4.5', fill: 'currentColor', 'fill-opacity': '0.15' }, svg);
        svgEl('circle', { cx: '15.5', cy: '14', r: '4.5', fill: 'currentColor', 'fill-opacity': '0.15' }, svg);
        svgEl('path', { d: 'M9 9.5V5h6v4.5' }, svg);
        break;
      case 'assembler':
        svgEl('polygon', { points: '12 3 20 7.5 20 16.5 12 21 4 16.5 4 7.5', fill: 'currentColor', 'fill-opacity': '0.14' }, svg);
        svgEl('circle', { cx: '12', cy: '12', r: '3' }, svg);
        break;
      default:
        svgEl('path', { d: 'M3 20V10l5 3V10l5 3V7l8-3v16z', fill: 'currentColor', 'fill-opacity': '0.16' }, svg);
        svgEl('path', { d: 'M7 17h2M12 17h2M17 17h2' }, svg);
        break;
    }
    return svg;
  }

  function createUiIcon(name, size) {
    var s = size || 16;
    var svg = createRootSvg(s, 'sr-ui-icon');
    switch (name) {
      case 'search':
        svgEl('circle', { cx: '11', cy: '11', r: '6.5' }, svg);
        svgEl('path', { d: 'M16 16l4.5 4.5' }, svg);
        break;
      case 'close':
        svgEl('path', { d: 'M6 6l12 12M18 6L6 18' }, svg);
        break;
      case 'chevronRight':
        svgEl('path', { d: 'M9 6l6 6-6 6' }, svg);
        break;
      case 'chevronDown':
        svgEl('path', { d: 'M6 9l6 6 6-6' }, svg);
        break;
      case 'zoomIn':
        svgEl('circle', { cx: '11', cy: '11', r: '6.5' }, svg);
        svgEl('path', { d: 'M16 16l4.5 4.5M11 8v6M8 11h6' }, svg);
        break;
      case 'zoomOut':
        svgEl('circle', { cx: '11', cy: '11', r: '6.5' }, svg);
        svgEl('path', { d: 'M16 16l4.5 4.5M8 11h6' }, svg);
        break;
      case 'fit':
        svgEl('path', { d: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5' }, svg);
        break;
      case 'graph':
        svgEl('rect', { x: '3', y: '9', width: '5', height: '6', rx: '1' }, svg);
        svgEl('rect', { x: '16', y: '4', width: '5', height: '6', rx: '1' }, svg);
        svgEl('rect', { x: '16', y: '14', width: '5', height: '6', rx: '1' }, svg);
        svgEl('path', { d: 'M8 12h4l4-5M12 12l4 5' }, svg);
        break;
      case 'tree':
        svgEl('path', { d: 'M5 5v14M5 9h5M5 17h5M10 9h9M10 17h9M10 13h9' }, svg);
        break;
      case 'power':
        svgEl('path', { d: 'M13 2L5 14h6l-1 8 9-12h-6z', fill: 'currentColor', 'fill-opacity': '0.18' }, svg);
        break;
      case 'heat':
        svgEl('path', { d: 'M12 3c3 3.5 5 6.5 5 9.5a5 5 0 1 1-10 0c0-2 1-4 2.5-6 0 2 1 3 2.5 3 0-2.5 0-4.5 0-6.5z', fill: 'currentColor', 'fill-opacity': '0.18' }, svg);
        break;
      case 'swap':
        svgEl('path', { d: 'M4 8h15l-3.5-3.5M20 16H5l3.5 3.5' }, svg);
        break;
      case 'reset':
        svgEl('path', { d: 'M4 12a8 8 0 1 0 2.3-5.6L4 8.5M4 4v4.5h4.5' }, svg);
        break;
      case 'focus':
        svgEl('path', { d: 'M7 17L17 7M9 7h8v8' }, svg);
        break;
      case 'menu':
        svgEl('path', { d: 'M4 7h16M4 12h16M4 17h16' }, svg);
        break;
      case 'layers':
        svgEl('polygon', { points: '12 3 21 8 12 13 3 8' }, svg);
        svgEl('path', { d: 'M3 12.5l9 5 9-5M3 17l9 5 9-5' }, svg);
        break;
      case 'summary':
        svgEl('rect', { x: '4', y: '4', width: '16', height: '16', rx: '2' }, svg);
        svgEl('path', { d: 'M8 9h8M8 13h8M8 17h5' }, svg);
        break;
      default:
        svgEl('circle', { cx: '12', cy: '12', r: '6' }, svg);
        break;
    }
    return svg;
  }

  var api = {
    createItemIcon: createItemIcon,
    createMachineIcon: createMachineIcon,
    createUiIcon: createUiIcon
  };

  if (root) {
    root.StarRuptureIcons = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
