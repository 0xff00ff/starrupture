/* Bilingual (RU / EN) dictionary and cross-language search helpers */
(function (root) {
  'use strict';

  var STORAGE_KEY = 'starrupture_lang';
  var currentLang = 'ru';

  function loadStoredLang() {
    try {
      if (root && root.localStorage) {
        var saved = root.localStorage.getItem(STORAGE_KEY);
        if (saved === 'ru' || saved === 'en') {
          return saved;
        }
      }
    } catch (ignore) {}
    return 'ru';
  }

  currentLang = loadStoredLang();

  var BUILDING_NAMES_RU = {
    assembler: 'Сборщик',
    fabricator: 'Фабрикатор',
    craftertier2: 'Фабрикатор v.2',
    helium_extractor: 'Экстрактор гелия-3',
    factory: 'Конструкторайзер',
    factorytier2: 'Конструкторайзер v.2',
    forge: 'Пирокузница',
    furnace: 'Печь',
    furnacetier2: 'Печь v.2',
    mega_press: 'Мегапресс',
    laserdrill: 'Лазерный бур',
    liquidextractor: 'Нефтяной экстрактор',
    ore_excavator: 'Экскаватор руды',
    mechanicaldrilltier2: 'Экскаватор руды v.2',
    militaryassembler: 'Фактурер',
    pressurizer: 'Очиститель',
    refinery: 'Компрессор',
    smelter: 'Плавильня',
    sulfur_extractor: 'Экстрактор серы',
    compounder: 'Компаундер',
    synthetizertier2: 'Компаундер v.2'
  };

  var ITEM_NAMES_RU = {
    accumulator: 'Аккумулятор',
    aerogel: 'Аэрогель',
    airlock: 'Шлюз',
    'anti-radiationcovers': 'Антирадиационные панели',
    applicator: 'Аппликатор',
    basic_building: 'Базовый стройматериал',
    basicfuel: 'Базовое топливо',
    battery: 'Батарея',
    biofilament: 'Биоволокно',
    calcite_sheets: 'Кальцитовые листы',
    block_calcium: 'Кальциевый блок',
    ore_calcium: 'Кальциевая руда',
    powder_calcium: 'Кальциевый порошок',
    carbonsonar: 'Углеродный сонар',
    ceramics: 'Керамика',
    chemicals: 'Химикаты',
    condenser: 'Конденсатор',
    converter: 'Конвертер',
    magicoilore: 'Сырая нефть',
    cyclotrone: 'Циклотрон',
    dome: 'Купол',
    electromagnet: 'Электромагнит',
    electromagnetic_coil: 'Электромагнитная катушка',
    electronics: 'Электроника',
    epoxy: 'Эпоксидная смола',
    grenade: 'Взрывной заряд',
    generator: 'Генератор',
    glass: 'Стекло',
    goethiteingot: 'Гётитовый слиток',
    goethitelattice: 'Гётитовая решётка',
    goethiteore: 'Гётитовая руда',
    goethitepowder: 'Гётитовый порошок',
    hardening_agent: 'Отвердитель',
    heat_sheet: 'Термостойкий лист',
    heatshield: 'Тепловой щит',
    heavy_ammo: 'Тяжёлые патроны',
    helium: 'Гелий-3',
    impeller: 'Импеллер',
    inductor: 'Индуктор',
    intermediate_building: 'Продвинутый стройматериал',
    ionbomb: 'Ионная бомба',
    ion_injector: 'Ионный инжектор',
    ionstabilizer: 'Ионный стабилизатор',
    ionthrusters: 'Ионные двигатели',
    laser_emitter: 'Лазерный излучатель',
    lens: 'Линза',
    liquid_helium: 'Жидкий гелий',
    nanofiber: 'Нановолокно',
    nanosyringe: 'Наношприц',
    nozzle: 'Сопло',
    onboardinstruments: 'Бортовые приборы',
    organiccompound: 'Органическое соединение',
    pistol_ammo: 'Пистолетные патроны',
    uberoil: 'Пластик',
    plasticdust: 'Пластиковая пыль',
    pressure_tank: 'Бак высокого давления',
    pressurized_helium: 'Сжатый гелий',
    pseudorubberinsulator: 'Псевдорезиновый изолятор',
    pump: 'Насос',
    quantumtranqualizer: 'Квантовый транквилизатор',
    refinedoil: 'Очищенная нефть',
    reinforcedframe: 'Усиленная рама',
    reinforcedhousing: 'Усиленный корпус',
    resonator: 'Резонатор',
    rnastabilizer: 'Стабилизатор РНК',
    rocketengine: 'Ракетный двигатель',
    rocketfuel: 'Ракетное топливо',
    rotor: 'Ротор',
    rtsc: 'RTSC',
    rtscgenerator: 'Генератор RTSC',
    satellitebody: 'Корпус спутника',
    scafolding: 'Строительные леса',
    scanner: 'Сканер',
    shotgun_ammo: 'Патроны для дробовика',
    stabilizer: 'Стабилизатор',
    standard_ammo: 'Стандартные патроны',
    stator: 'Статор',
    'substancefhs-135-493': 'Вещество #FHS-135-493',
    ore_sulfur: 'Серная руда',
    sulfuric_acid: 'Серная кислота',
    superconductor: 'Сверхпроводник',
    supermagnet: 'Супермагнит',
    syntheticdna: 'Синтетическая ДНК',
    syntheticprotein: 'Синтетический белок',
    synthetic_resin: 'Синтетическая смола',
    synthetic_silicon: 'Синтетический кремний',
    bar_titanium: 'Титановый слиток',
    titanium_beam: 'Титановая балка',
    titanium_housing: 'Титановый корпус',
    ore_titanium: 'Титановая руда',
    titanium_rod: 'Титановый стержень',
    titanium_sheet: 'Титановый лист',
    ubertitanium: 'Титаноферритовый слиток',
    trackingdevice: 'Устройство слежения',
    tube: 'Труба',
    turbine: 'Турбина',
    uberfilament: 'Уберволокно',
    valve: 'Клапан',
    bar_wolfram: 'Вольфрамовый слиток',
    ore_wolfram: 'Вольфрамовая руда',
    wolfram_plate: 'Вольфрамовая пластина',
    powder_wolfram: 'Вольфрамовый порошок',
    uberwolfram: 'Слиток вольфрамовой стали',
    wolfram_wire: 'Вольфрамовая проволока'
  };

  var ITEM_ALIASES = {
    hardening_agent: ['упрочнитель', 'упрочняющий агент', 'hardener'],
    impeller: ['крыльчатка'],
    inductor: ['катушка индуктивности'],
    tube: ['трубка'],
    bar_titanium: ['брусок'],
    bar_wolfram: ['брусок'],
    ore_sulfur: ['сера', 'sulfur ore'],
    sulfuric_acid: ['sulfuric acid'],
    nanofiber: ['nanofiber'],
    scafolding: ['scaffolding'],
    quantumtranqualizer: ['tranquilizer'],
    cyclotrone: ['cyclotron'],
    calcite_sheets: ['плиты', 'кальций'],
    magicoilore: ['нефть', 'масло'],
    uberoil: ['пластмасса'],
    grenade: ['граната']
  };

  var BUILDING_ALIASES = {
    pressurizer: ['нефтеперерабатывающий', 'завод', 'нпз', 'рефайнери'],
    refinery: ['герметизатор', 'прессурайзер'],
    compounder: ['компоновщик', 'смеситель'],
    synthetizertier2: ['компоновщик', 'смеситель'],
    factory: ['конструктор'],
    factorytier2: ['конструктор'],
    militaryassembler: ['военный сборщик', 'фабрика'],
    forge: ['кузница', 'пиропечь'],
    assembler: ['сборочный станок']
  };

  var CATEGORY_LABELS = {
    ru: {
      all: 'Все',
      raw: 'Сырьё',
      processed: 'Слитки и блоки',
      component: 'Компоненты',
      material: 'Стройматериалы',
      ammo: 'Боеприпасы'
    },
    en: {
      all: 'All',
      raw: 'Raw',
      processed: 'Processed',
      component: 'Components',
      material: 'Materials',
      ammo: 'Ammo'
    }
  };

  var CATEGORY_SHORT = {
    ru: {
      raw: 'Сырьё',
      processed: 'Слитки',
      component: 'Компонент',
      material: 'Строймат.',
      ammo: 'Патроны'
    },
    en: {
      raw: 'Raw',
      processed: 'Ingot',
      component: 'Part',
      material: 'Build',
      ammo: 'Ammo'
    }
  };

  var TIER_LABELS = {
    ru: {
      standard: 'v.1',
      upgraded: 'v.2',
      alternative: 'Альт.'
    },
    en: {
      standard: 'v.1',
      upgraded: 'v.2',
      alternative: 'Alt.'
    }
  };

  var UI = {
    ru: {
      docTitle: 'StarRupture — Дерево ресурсов и машин',
      brandSub: 'Дерево производства и машин',
      versionBadge: '{version} • {count} рес.',
      recipesLabel: 'Рецепты:',
      presetStandard: 'Стандарт (v.1)',
      presetUpgraded: 'Улучшенные (v.2)',
      presetAlternative: 'Альтернативные',
      resetOverrides: 'Сбросить замены ({count})',
      catalogHeading: 'Ресурсы и предметы',
      searchPlaceholder: 'Поиск (RU / EN / машина)... (/)',
      searchAria: 'Поиск ресурса или машины',
      clearSearchTitle: 'Очистить',
      allMachinesOption: 'Все машины ({count})',
      machineFilterAria: 'Фильтр по машине',
      catalogEmpty: 'Ничего не найдено. Попробуйте сбросить фильтр или изменить запрос.',
      viewTabGraph: 'Граф цепочки',
      viewTabOutline: 'Список-дерево',
      modeAuto: 'Авто',
      modeAutoTitle: 'Автовыбор: дерево для простых цепочек, граф без дублей для сложных',
      modeTree: 'Дерево',
      modeTreeTitle: 'Полное дерево ветвей',
      modeDag: 'Граф',
      modeDagTitle: 'Свёрнутый граф без дублирования узлов',
      zoomOutTitle: 'Уменьшить',
      zoomInTitle: 'Увеличить',
      fitLabel: 'Вместить',
      fitTitle: 'Вместить всю цепочку на экран',
      modeHintTree: 'Дерево ({count})',
      modeHintDag: 'Граф ({count} уник.)',
      modeHintTreeExplicit: '{count} ветв.',
      modeHintDagExplicit: '{count} уник. узлов',
      graphHint: 'Перетаскивайте фон для панорамирования • Колесо мыши — масштаб • Наведите или кликните узел для подсветки цепочки',
      target: 'Цель',
      rawTag: 'Сырьё',
      rawFullBadge: 'Базовое сырьё',
      perMin: '/мин',
      perMinShort: '/м',
      openTreeFor: 'Открыть дерево для {name}',
      expandBranch: 'Развернуть ветку',
      collapseBranch: 'Свернуть ветку',
      swapRecipeTitle: 'Переключить рецепт (машина / вариант)',
      machineTooltip: 'Точно: {exact} • Построить машин: {built}',
      outlineDepth3: '3 уровня',
      outlineExpandAll: 'Развернуть всё',
      outlineCollapse: 'Свернуть',
      outlineCollapseRepeats: 'Схлопывать повторы',
      outlineMeta: 'Узлов в дереве: {tree} • Уникальных: {unique}',
      outlineDupPill: '↩ раскрыто выше',
      outlineDupTitle: 'Нажмите, чтобы раскрыть эту ветку здесь',
      outlineToRaw: 'До сырья',
      outlineToRawTitle: 'Раскрыть всю ветку до базового сырья',
      outlineRatioTitle: 'Соотношение к родительскому ресурсу',
      targetRateLabel: 'Целевой выпуск (/мин):',
      quickRate1: '1 маш.',
      quickRate2: '2 маш.',
      quickRate60: '60/м',
      directInputs: 'Нужно напрямую:',
      usedIn: 'Используется в ({count}):',
      summaryHeading: 'Сводка по цепочке',
      kpiStages: 'Этапов',
      kpiUnique: '{count} уник. рес.',
      kpiMachines: 'Машин',
      kpiMachinesExact: 'точно {count}',
      kpiPower: 'Энергия',
      kpiPowerSub: 'кВт (постр.)',
      kpiHeat: 'Тепло',
      kpiHeatSub: 'ед. (постр.)',
      summaryRawHeading: 'Базовое сырьё',
      summaryMachinesHeading: 'Необходимые машины',
      summaryInterHeading: 'Промежуточные ресурсы',
      summaryNoInter: 'Нет промежуточных этапов — ресурс производится напрямую из сырья.',
      powerHeatSub: '{power} кВт · {heat} тепл.',
      piecesSuffix: '{count} шт.',
      exactLoadTitle: 'Точно по загрузке: {count}',
      switchLangHint: 'Переключить интерфейс на {lang}',
      openCatalogAria: 'Открыть каталог ресурсов',
      openSummaryAria: 'Открыть сводку',
      closeSummaryAria: 'Закрыть сводку'
    },
    en: {
      docTitle: 'StarRupture — Production & Machine Tree',
      brandSub: 'Production & Machine Tree',
      versionBadge: '{version} • {count} items',
      recipesLabel: 'Recipes:',
      presetStandard: 'Standard (v.1)',
      presetUpgraded: 'Upgraded (v.2)',
      presetAlternative: 'Alternative',
      resetOverrides: 'Reset overrides ({count})',
      catalogHeading: 'Resources & Items',
      searchPlaceholder: 'Search (EN / RU / machine)... (/)',
      searchAria: 'Search resource or machine',
      clearSearchTitle: 'Clear',
      allMachinesOption: 'All machines ({count})',
      machineFilterAria: 'Filter by machine',
      catalogEmpty: 'No matches found. Try resetting filters or changing your query.',
      viewTabGraph: 'Chain Graph',
      viewTabOutline: 'Tree List',
      modeAuto: 'Auto',
      modeAutoTitle: 'Auto mode: branching tree for compact chains, deduplicated graph for complex ones',
      modeTree: 'Tree',
      modeTreeTitle: 'Full branching tree',
      modeDag: 'Graph',
      modeDagTitle: 'Deduplicated production DAG',
      zoomOutTitle: 'Zoom out',
      zoomInTitle: 'Zoom in',
      fitLabel: 'Fit',
      fitTitle: 'Fit entire production chain to screen',
      modeHintTree: 'Tree ({count})',
      modeHintDag: 'Graph ({count} uniq.)',
      modeHintTreeExplicit: '{count} nodes',
      modeHintDagExplicit: '{count} unique',
      graphHint: 'Drag background to pan • Scroll to zoom • Hover or click a node to highlight its chain',
      target: 'Target',
      rawTag: 'Raw',
      rawFullBadge: 'Raw Resource',
      perMin: '/min',
      perMinShort: '/m',
      openTreeFor: 'Open tree for {name}',
      expandBranch: 'Expand branch',
      collapseBranch: 'Collapse branch',
      swapRecipeTitle: 'Switch recipe (machine / variant)',
      machineTooltip: 'Exact: {exact} • Build machines: {built}',
      outlineDepth3: '3 levels',
      outlineExpandAll: 'Expand all',
      outlineCollapse: 'Collapse',
      outlineCollapseRepeats: 'Collapse repeats',
      outlineMeta: 'Tree nodes: {tree} • Unique: {unique}',
      outlineDupPill: '↩ expanded above',
      outlineDupTitle: 'Click to expand this branch here',
      outlineToRaw: 'To raw',
      outlineToRawTitle: 'Expand branch all the way to raw resources',
      outlineRatioTitle: 'Ratio to parent resource',
      targetRateLabel: 'Target output (/min):',
      quickRate1: '1 mach.',
      quickRate2: '2 mach.',
      quickRate60: '60/m',
      directInputs: 'Direct inputs:',
      usedIn: 'Used in ({count}):',
      summaryHeading: 'Chain Summary',
      kpiStages: 'Stages',
      kpiUnique: '{count} unique',
      kpiMachines: 'Machines',
      kpiMachinesExact: 'exact {count}',
      kpiPower: 'Power',
      kpiPowerSub: 'kW (built)',
      kpiHeat: 'Heat',
      kpiHeatSub: 'units (built)',
      summaryRawHeading: 'Raw Resources',
      summaryMachinesHeading: 'Required Machines',
      summaryInterHeading: 'Intermediate Items',
      summaryNoInter: 'No intermediate stages — crafted directly from raw resources.',
      powerHeatSub: '{power} kW · {heat} heat',
      piecesSuffix: '{count} pcs',
      exactLoadTitle: 'Exact load: {count}',
      switchLangHint: 'Switch interface to {lang}',
      openCatalogAria: 'Open resource catalog',
      openSummaryAria: 'Open summary',
      closeSummaryAria: 'Close summary'
    }
  };

  function getLang() {
    return currentLang;
  }

  function setLang(lang) {
    if (lang !== 'ru' && lang !== 'en') return currentLang;
    currentLang = lang;
    try {
      if (root && root.localStorage) {
        root.localStorage.setItem(STORAGE_KEY, lang);
      }
    } catch (ignore) {}
    return currentLang;
  }

  function t(key, params) {
    var dict = UI[currentLang] || UI.ru;
    var template = Object.prototype.hasOwnProperty.call(dict, key) ? dict[key] : key;
    if (!params) return template;
    return template.replace(/\{([a-zA-Z0-9_]+)\}/g, function (match, name) {
      return Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : match;
    });
  }

  function itemName(item, lang) {
    if (!item) return '';
    var target = lang || currentLang;
    if (target === 'ru' && Object.prototype.hasOwnProperty.call(ITEM_NAMES_RU, item.id)) {
      return ITEM_NAMES_RU[item.id];
    }
    return item.name;
  }

  function itemAltName(item, lang) {
    if (!item) return '';
    var target = (lang || currentLang) === 'ru' ? 'en' : 'ru';
    return itemName(item, target);
  }

  function buildingName(building, lang) {
    if (!building) return '';
    var target = lang || currentLang;
    if (target === 'ru' && Object.prototype.hasOwnProperty.call(BUILDING_NAMES_RU, building.id)) {
      return BUILDING_NAMES_RU[building.id];
    }
    return building.name;
  }

  function buildingAltName(building, lang) {
    if (!building) return '';
    var target = (lang || currentLang) === 'ru' ? 'en' : 'ru';
    return buildingName(building, target);
  }

  function categoryLabel(type, lang) {
    var dict = CATEGORY_LABELS[lang || currentLang] || CATEGORY_LABELS.ru;
    return Object.prototype.hasOwnProperty.call(dict, type) ? dict[type] : type;
  }

  function categoryShort(type, lang) {
    var dict = CATEGORY_SHORT[lang || currentLang] || CATEGORY_SHORT.ru;
    return Object.prototype.hasOwnProperty.call(dict, type) ? dict[type] : type;
  }

  function tierLabel(tier, lang) {
    var dict = TIER_LABELS[lang || currentLang] || TIER_LABELS.ru;
    return Object.prototype.hasOwnProperty.call(dict, tier) ? dict[tier] : tier;
  }

  function normalizeQuery(str) {
    if (!str) return '';
    return String(str)
      .toLowerCase()
      .replace(/ё/g, 'е')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function matchesSearch(item, rawQuery, index) {
    var q = normalizeQuery(rawQuery);
    if (!q) return true;

    var enName = normalizeQuery(item.name);
    var ruName = normalizeQuery(itemName(item, 'ru'));
    var idStr = normalizeQuery(item.id);
    if (enName.indexOf(q) !== -1 || ruName.indexOf(q) !== -1 || idStr.indexOf(q) !== -1) {
      return true;
    }

    if (normalizeQuery(categoryLabel(item.type, 'ru')).indexOf(q) !== -1 ||
        normalizeQuery(categoryLabel(item.type, 'en')).indexOf(q) !== -1) {
      return true;
    }

    if (Object.prototype.hasOwnProperty.call(ITEM_ALIASES, item.id)) {
      var aliases = ITEM_ALIASES[item.id];
      for (var a = 0; a < aliases.length; a++) {
        if (normalizeQuery(aliases[a]).indexOf(q) !== -1) return true;
      }
    }

    if (index && index.recipesByOutput && index.recipesByOutput[item.id]) {
      var recs = index.recipesByOutput[item.id];
      for (var r = 0; r < recs.length; r++) {
        var b = index.buildingsById[recs[r].buildingId];
        if (!b) continue;
        if (normalizeQuery(b.name).indexOf(q) !== -1 || normalizeQuery(buildingName(b, 'ru')).indexOf(q) !== -1) {
          return true;
        }
        if (Object.prototype.hasOwnProperty.call(BUILDING_ALIASES, b.id)) {
          var bAliases = BUILDING_ALIASES[b.id];
          for (var ba = 0; ba < bAliases.length; ba++) {
            if (normalizeQuery(bAliases[ba]).indexOf(q) !== -1) return true;
          }
        }
      }
    }

    return false;
  }

  var api = {
    ITEM_NAMES_RU: ITEM_NAMES_RU,
    BUILDING_NAMES_RU: BUILDING_NAMES_RU,
    ITEM_ALIASES: ITEM_ALIASES,
    BUILDING_ALIASES: BUILDING_ALIASES,
    UI: UI,
    getLang: getLang,
    setLang: setLang,
    t: t,
    itemName: itemName,
    itemAltName: itemAltName,
    buildingName: buildingName,
    buildingAltName: buildingAltName,
    categoryLabel: categoryLabel,
    categoryShort: categoryShort,
    tierLabel: tierLabel,
    normalizeQuery: normalizeQuery,
    matchesSearch: matchesSearch
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.StarRuptureI18n = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
