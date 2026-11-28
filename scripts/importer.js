// Eugéa Importer — importe les fichiers « .foundry.json » exportés par l'éditeur Eugéa.
// Compatible Foundry VTT v11 à v14. Tout est posé à l'import : fond de chaque niveau, murs,
// portes, fenêtres, remparts, lumières, objets séparés et toits en tuiles, notes MJ, étages,
// escaliers et passages (zones de téléportation, v12+).
// Les cartes à plusieurs étages deviennent des niveaux natifs (V14+) ou une scène par étage.

const MODULE_ID = 'eugea-importer';
const ROOT_DIR = 'eugea';

const t = (key, data) => (data ? game.i18n.format(`EUGEA.${key}`, data) : game.i18n.localize(`EUGEA.${key}`));

Hooks.once('init', () => {
  game.settings.register(MODULE_ID, 'levelMode', {
    name: 'EUGEA.Settings.LevelMode.Name',
    hint: 'EUGEA.Settings.LevelMode.Hint',
    scope: 'world',
    config: true,
    type: String,
    choices: {
      auto: 'EUGEA.Settings.LevelMode.Auto',
      native: 'EUGEA.Settings.LevelMode.Native',
      scenes: 'EUGEA.Settings.LevelMode.Scenes',
    },
    default: 'auto',
  });
});

// ---------- Fichiers ----------

function filePicker() {
  return foundry?.applications?.apps?.FilePicker?.implementation ?? globalThis.FilePicker;
}

function storageSource() {
  // The Forge utilise sa propre source de fichiers
  return typeof ForgeVTT !== 'undefined' && ForgeVTT?.usingTheForge ? 'forgevtt' : 'data';
}

async function ensureDir(FP, source, dir) {
  try {
    await FP.browse(source, dir);
  } catch {
    try {
      await FP.createDirectory(source, dir);
    } catch (e) {
      console.warn(`${MODULE_ID} | dossier ${dir}`, e);
    }
  }
}

function base64ToFile(b64, name, mime) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new File([bytes], name, { type: mime });
}

async function uploadImages(pack) {
  const FP = filePicker();
  const source = storageSource();
  const slug = (pack.slug || 'carte').replace(/[^a-z0-9-]/gi, '-').toLowerCase();
  const dir = `${ROOT_DIR}/${slug}-${Date.now().toString(36)}`;
  await ensureDir(FP, source, ROOT_DIR);
  await ensureDir(FP, source, dir);
  const paths = {};
  for (const [key, img] of Object.entries(pack.images)) {
    // image déjà présente dans les données de Foundry (dossier d'images connecté dans Eugéa)
    if (img.foundry && !img.data) {
      try {
        paths[key] = encodeURI(decodeURI(img.foundry));
      } catch {
        paths[key] = img.foundry;
      }
      continue;
    }
    const file = base64ToFile(img.data, img.name, img.mime || 'image/webp');
    const res = await FP.upload(source, dir, file, {}, { notify: false });
    paths[key] = res?.path ?? `${dir}/${img.name}`;
  }
  return paths;
}

// ---------- Construction des scènes ----------

function baseScene(pack, gen) {
  const data = foundry.utils.deepClone(pack.scene);
  if (gen >= 12) {
    // remplacés par scene.environment / scene.fog depuis la v12
    delete data.darkness;
    delete data.globalLight;
    delete data.fogExploration;
  } else {
    delete data.environment;
    delete data.fog;
  }
  // élévation des toits : utile en v12–v13 (tuiles « au premier plan ») ; les niveaux V14 ont la leur
  if (gen < 12 || gen >= 14) delete data.foregroundElevation;
  // jour : lumière globale, pas d'obscurité ; nuit : obscurité, seules les lumières éclairent
  const dark = pack.scene?.environment?.darknessLevel ?? pack.scene?.darkness ?? 0;
  const day = pack.scene?.flags?.eugea?.ambiance === 'day' || dark <= 0.05;
  if (gen >= 12) {
    data.environment = foundry.utils.mergeObject(data.environment ?? {}, { darknessLevel: dark, globalLight: { enabled: day } });
  } else {
    data.darkness = dark;
    data.globalLight = day;
  }
  return data;
}

/** Hauteur des toits au-dessus du sol d'un niveau. */
function roofHeight(pack) {
  return pack.scene?.foregroundElevation ?? 2.7;
}

/**
 * Tuile au format de la version : le paquet donne le coin haut-gauche de la tuile non pivotée.
 * Depuis la V14, `x, y` désignent le point d'ancrage de la texture (par défaut son centre).
 * Ordre d'empilement : `sort` (v12+) ou `z` (v11).
 */
function tileData(tile, paths, gen) {
  const { image, roof, sort, ...t } = tile;
  const data = { ...t, texture: { src: paths[image] } };
  if (gen >= 14) {
    data.x = Math.round(t.x + t.width / 2);
    data.y = Math.round(t.y + t.height / 2);
    data.texture.anchorX = 0.5;
    data.texture.anchorY = 0.5;
  }
  if (sort !== undefined) {
    if (gen >= 12) data.sort = sort;
    else data.z = sort;
  }
  return { data, roof };
}

/** Sépare les tuiles ordinaires et les toits (créés à part, voir addRoofs). */
function splitTiles(level, paths, gen) {
  const tiles = [];
  const roofs = [];
  for (const tile of level.tiles ?? []) {
    const { data, roof } = tileData(tile, paths, gen);
    (roof ? roofs : tiles).push(data);
  }
  return { tiles, roofs };
}

function placeables(level, paths, gen, extra = {}) {
  const { tiles, roofs } = splitTiles(level, paths, gen);
  return {
    walls: (level.walls ?? []).map((w) => ({ ...w, ...extra.walls })),
    lights: (level.lights ?? []).map((l) => ({ ...l, ...extra.lights })),
    drawings: (level.drawings ?? []).map((d) => ({ ...d, ...extra.drawings })),
    tiles: tiles.map((d) => ({ ...d, ...extra.tiles })),
    roofs,
  };
}

// ---------- Toits ----------

function occlusionModes() {
  const M = CONST.OCCLUSION_MODES ?? CONST.TILE_OCCLUSION_MODES ?? {};
  return { fade: M.FADE ?? 1, roof: M.ROOF ?? 2 };
}

/**
 * Données « toit », de la plus complète à la plus simple : le format des tuiles change selon
 * les versions (v11 : overhead / roof ; v12+ : élévation, occlusion, restrictions). La première
 * variante acceptée par Foundry est gardée.
 */
function roofVariants(gen, elevation) {
  const { fade, roof } = occlusionModes();
  if (gen < 12)
    return [
      { overhead: true, roof: true, occlusion: { mode: roof, alpha: 0 } },
      { overhead: true, occlusion: { mode: fade, alpha: 0 } },
      { overhead: true },
    ];
  const restrictions = { light: true, weather: true };
  return [
    { elevation, occlusion: { modes: [fade], alpha: 0 }, restrictions },
    { elevation, occlusion: { modes: fade, alpha: 0 }, restrictions },
    { elevation, occlusion: { mode: fade, alpha: 0 }, restrictions },
    { elevation },
  ];
}

/**
 * Crée les toits d'une scène : au-dessus des jetons, ils s'effacent quand un jeton passe dessous.
 * `roofs` : [{ data, elevation, extra }].
 */
async function addRoofs(scene, roofs, gen) {
  if (!roofs.length) return 0;
  const n = roofVariants(gen, 0).length;
  for (let k = 0; k < n; k++) {
    const docs = roofs.map(({ data, elevation, extra }) => ({ ...data, ...(extra ?? {}), ...roofVariants(gen, elevation)[k] }));
    try {
      await scene.createEmbeddedDocuments('Tile', docs);
      if (k > 0) console.warn(`${MODULE_ID} | toits créés avec la variante simplifiée n°${k + 1}`);
      return roofs.length;
    } catch (e) {
      console.warn(`${MODULE_ID} | toits (variante ${k + 1})`, e);
    }
  }
  ui.notifications.warn(t('RoofsFailed'));
  return 0;
}

async function thumbnail(scene) {
  try {
    const th = await scene.createThumbnail();
    if (th?.thumb) await scene.update({ thumb: th.thumb });
  } catch (e) {
    console.warn(`${MODULE_ID} | miniature`, e);
  }
}

async function createSingle(pack, base, paths, gen) {
  const level = pack.levels[0];
  const SceneCls = CONFIG.Scene.documentClass;
  const { roofs, ...p } = placeables(level, paths, gen);
  const scene = await SceneCls.create({ ...base, name: pack.name, background: { src: paths[level.image] }, ...p });
  const h = roofHeight(pack);
  const n = await addRoofs(scene, roofs.map((data) => ({ data, elevation: h })), gen);
  const links = await addLinks(pack, () => scene, gen, null);
  await thumbnail(scene);
  return { scene, roofs: n, links };
}

/** V11–V13 (ou au choix) : une scène par étage, dans un dossier, avec la barre de navigation. */
async function createPerLevel(pack, base, paths, gen) {
  const SceneCls = CONFIG.Scene.documentClass;
  const folder = await Folder.create({ name: pack.name, type: 'Scene' });
  const levels = [...pack.levels].sort((a, b) => a.z - b.z);
  const h = roofHeight(pack);
  let main = null;
  let total = 0;
  const scenes = new Map();
  for (let k = 0; k < levels.length; k++) {
    const level = levels[k];
    const { roofs, ...p } = placeables(level, paths, gen);
    const scene = await SceneCls.create({
      ...base,
      name: `${pack.name} — ${level.name}`,
      folder: folder.id,
      navigation: true,
      navName: level.name,
      navOrder: k,
      background: { src: paths[level.image] },
      ...p,
      flags: { ...(base.flags ?? {}), eugea: { ...(base.flags?.eugea ?? {}), level: level.z } },
    });
    total += await addRoofs(scene, roofs.map((data) => ({ data, elevation: h })), gen);
    scenes.set(level.id, scene);
    if (level.z === 0 || !main) main = scene;
  }
  // escaliers et passages : zones de téléportation d'une scène (étage) à l'autre
  const links = await addLinks(pack, (id) => scenes.get(id), gen, null);
  for (const scene of scenes.values()) await thumbnail(scene);
  return { scene: main, roofs: total, links };
}

/** Foundry V14+ : une seule scène avec des niveaux natifs. */
async function createNative(pack, base, paths, gen) {
  const SceneCls = CONFIG.Scene.documentClass;
  const levels = [...pack.levels].sort((a, b) => a.z - b.z);
  const ids = levels.map(() => foundry.utils.randomID());
  const h = roofHeight(pack);
  const data = { ...base, name: pack.name, walls: [], lights: [], drawings: [], tiles: [] };
  // un étage montre les niveaux du dessous jusqu'au rez-de-chaussée (rues, cours) ; son image
  // est alors transparente hors des bâtiments
  data.levels = levels.map((l, k) => {
    const below = l.z > 0 ? levels.filter((o) => o.z >= 0 && o.z < l.z).map((o) => ids[levels.indexOf(o)]) : [];
    const src = below.length && l.imageOver ? paths[l.imageOver] : paths[l.image];
    const lv = { _id: ids[k], name: l.name, sort: k, elevation: { bottom: l.bottom, top: l.top }, background: { src } };
    if (below.length && l.imageOver) lv.visibility = { levels: below };
    return lv;
  });
  const ground = levels.find((l) => l.z === 0) ?? levels[0];
  data.initialLevel = ids[levels.indexOf(ground)];
  const roofs = [];
  levels.forEach((l, k) => {
    const lv = [ids[k]];
    const p = placeables(l, paths, gen, {
      walls: { levels: lv },
      lights: { levels: lv, elevation: l.bottom },
      drawings: { levels: lv, elevation: l.bottom },
      tiles: { levels: lv, elevation: l.bottom },
    });
    data.walls.push(...p.walls);
    data.lights.push(...p.lights);
    data.drawings.push(...p.drawings);
    data.tiles.push(...p.tiles);
    // toits : sous le plafond du niveau, pour rester dans sa tranche d'élévation
    const elevation = Math.min(l.bottom + h, l.top - 0.01);
    for (const r of p.roofs) roofs.push({ data: r, elevation, extra: { levels: lv } });
  });
  const scene = await SceneCls.create(data);
  const n = await addRoofs(scene, roofs, gen);
  const byId = new Map(levels.map((l, k) => [l.id, { id: ids[k], bottom: l.bottom, top: l.top }]));
  const links = await addLinks(pack, () => scene, gen, byId);
  await thumbnail(scene);
  return { scene, roofs: n, links };
}

// ---------- Escaliers et passages ----------

const LINK_COLOR = '#b07cff';

/** Ancien format (v3) : escaliers reliés au niveau du dessus, sinon du dessous. */
function legacyLinks(pack) {
  const levels = [...pack.levels].sort((a, b) => a.z - b.z);
  const out = [];
  const seen = [];
  levels.forEach((l, k) => {
    const other = k + 1 < levels.length ? k + 1 : k - 1;
    if (other < 0) return;
    for (const s of l.stairs ?? []) {
      const pair = [Math.min(k, other), Math.max(k, other)];
      if (seen.some((o) => o.pair[0] === pair[0] && o.pair[1] === pair[1] && Math.abs(o.x - s.x) < s.width && Math.abs(o.y - s.y) < s.height)) continue;
      seen.push({ pair, x: s.x, y: s.y });
      out.push({ id: `stairs-${k}-${out.length}`, name: t('StairsRegion'), kind: 'stairs', oneWay: false, a: { level: l.id, ...s }, b: { level: levels[other].id, ...s } });
    }
  });
  return out;
}

function rect(zone) {
  return { type: 'rectangle', x: zone.x, y: zone.y, width: zone.width, height: zone.height, rotation: 0, hole: false };
}

/** Crée des régions, en retirant au besoin les champs refusés par cette version (élévation, niveaux). */
async function createRegions(scene, datas) {
  const strip = [(d) => d, ({ elevation, ...d }) => d, ({ elevation, levels, ...d }) => d];
  for (const f of strip) {
    try {
      return await scene.createEmbeddedDocuments('Region', datas.map(f));
    } catch (e) {
      console.warn(`${MODULE_ID} | régions`, e);
    }
  }
  return null;
}

/** Comportement « Téléporter le jeton » vers une autre région (v13 : destination ; v14 : destinations). */
async function addTeleport(region, target, gen) {
  const one = { destination: target.uuid, choice: false };
  const many = { destinations: [target.uuid], choice: false };
  for (const system of gen >= 14 ? [many, one] : [one, many]) {
    try {
      await region.createEmbeddedDocuments('RegionBehavior', [{ name: t('Teleport'), type: 'teleportToken', system }]);
      return true;
    } catch (e) {
      console.warn(`${MODULE_ID} | téléportation`, e);
    }
  }
  return false;
}

/** Foundry v11 (pas de régions) : simples repères cachés pour le MJ. */
async function addLinkMarkers(pack, sceneOf, links) {
  const names = new Map(pack.levels.map((l) => [l.id, l.name]));
  const marker = (zone, label) => ({
    x: zone.x,
    y: zone.y,
    shape: { type: 'r', width: Math.max(zone.width, 100), height: Math.max(zone.height, 40) },
    text: label,
    fontSize: 22,
    fontFamily: 'Signika',
    textColor: '#ffffff',
    fillType: 1,
    fillColor: LINK_COLOR,
    fillAlpha: 0.3,
    strokeColor: LINK_COLOR,
    strokeWidth: 3,
    strokeAlpha: 1,
    hidden: true,
  });
  let n = 0;
  for (const l of links) {
    for (const [from, to] of [
      [l.a, l.b],
      [l.b, l.a],
    ]) {
      const scene = sceneOf(from.level);
      if (!scene) continue;
      const label = `${l.name} → ${from.level === to.level ? '' : names.get(to.level) ?? ''}`.trim();
      try {
        await scene.createEmbeddedDocuments('Drawing', [marker(from, label)]);
        n++;
      } catch (e) {
        console.warn(`${MODULE_ID} | repères`, e);
      }
    }
  }
  if (links.length) ui.notifications.info(t('LinksV11'));
  return n ? links.length : 0;
}

/**
 * Relie escaliers et passages. `sceneOf(levelId)` : scène qui porte ce niveau.
 * `native` (V14) : niveaux natifs { id, bottom, top } par niveau de la carte.
 *  - escalier entre deux niveaux natifs : une zone « Changer de niveau » ;
 *  - sinon : une zone à chaque bout, avec « Téléporter le jeton » vers l'autre (aller seul si sens unique).
 */
async function addLinks(pack, sceneOf, gen, native) {
  const links = Array.isArray(pack.links) ? pack.links : legacyLinks(pack);
  if (!links.length) return 0;
  if (gen < 12) return addLinkMarkers(pack, sceneOf, links);
  const extra = (level) => {
    const lv = native?.get(level);
    return lv ? { levels: [lv.id], elevation: { bottom: lv.bottom, top: lv.top } } : {};
  };
  let ok = 0;
  let failed = 0;
  for (const l of links) {
    const sa = sceneOf(l.a.level),
      sb = sceneOf(l.b.level);
    if (!sa || !sb) continue;
    const la = native?.get(l.a.level),
      lb = native?.get(l.b.level);
    if (l.kind === 'stairs' && la && lb && la.id !== lb.id) {
      const lo = la.bottom <= lb.bottom ? la : lb,
        hi = lo === la ? lb : la;
      const x0 = Math.min(l.a.x, l.b.x),
        y0 = Math.min(l.a.y, l.b.y);
      const zone = { x: x0, y: y0, width: Math.max(l.a.x + l.a.width, l.b.x + l.b.width) - x0, height: Math.max(l.a.y + l.a.height, l.b.y + l.b.height) - y0 };
      const res = await createRegions(sa, [
        {
          name: l.name || t('StairsRegion'),
          color: LINK_COLOR,
          shapes: [rect(zone)],
          levels: [la.id, lb.id],
          elevation: { bottom: lo.bottom, top: hi.top },
          behaviors: [{ name: t('ChangeLevel'), type: 'changeLevel', system: {} }],
        },
      ]);
      if (res) {
        ok++;
        continue;
      }
      // pas de « Changer de niveau » : on se rabat sur une téléportation
    }
    const [ra] = (await createRegions(sa, [{ name: l.name, color: LINK_COLOR, shapes: [rect(l.a)], ...extra(l.a.level) }])) ?? [];
    const [rb] = (await createRegions(sb, [{ name: l.name, color: LINK_COLOR, shapes: [rect(l.b)], ...extra(l.b.level) }])) ?? [];
    if (!ra || !rb) {
      failed++;
      continue;
    }
    const done = (await addTeleport(ra, rb, gen)) && (l.oneWay || (await addTeleport(rb, ra, gen)));
    if (done) ok++;
    else failed++;
  }
  if (failed) ui.notifications.warn(t('LinksFailed', { count: failed }));
  return ok;
}

// ---------- Import ----------

async function importPack(pack) {
  if (pack?.format !== 'eugea-scene' || !Array.isArray(pack.levels) || !pack.levels.length || !pack.images) {
    throw new Error(t('Errors.NotEugea'));
  }
  const gen = game.release?.generation ?? 11;
  const paths = await uploadImages(pack);
  const base = baseScene(pack, gen);
  let res;
  if (pack.levels.length === 1) res = await createSingle(pack, base, paths, gen);
  else {
    const mode = game.settings.get(MODULE_ID, 'levelMode');
    const native = mode === 'native' || (mode === 'auto' && gen >= 14);
    if (native) {
      try {
        res = await createNative(pack, base, paths, gen);
      } catch (e) {
        console.warn(`${MODULE_ID} | niveaux natifs`, e);
        ui.notifications.warn(t('NativeFallback', { error: e.message ?? e }));
        res = await createPerLevel(pack, base, paths, gen);
      }
    } else res = await createPerLevel(pack, base, paths, gen);
  }
  const count = (k) => pack.levels.reduce((n, l) => n + (l[k]?.length ?? 0), 0);
  ui.notifications.info(
    t('Done', { name: pack.name, levels: pack.levels.length, walls: count('walls'), lights: count('lights'), tiles: count('tiles'), roofs: res.roofs, links: res.links ?? 0 }),
  );
  await res.scene?.view();
  return res.scene;
}

function pickAndImport() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json';
  input.addEventListener('change', async () => {
    const f = input.files?.[0];
    if (!f) return;
    try {
      ui.notifications.info(t('Importing'));
      await importPack(JSON.parse(await f.text()));
    } catch (e) {
      console.error(MODULE_ID, e);
      ui.notifications.error(t('Errors.Failed', { error: e.message ?? e }));
    }
  });
  input.click();
}

Hooks.on('renderSceneDirectory', (_app, html) => {
  if (!game.user?.isGM) return;
  const root = html instanceof HTMLElement ? html : html?.[0];
  if (!root || root.querySelector('.eugea-import')) return;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'eugea-import';
  btn.innerHTML = `<i class="fas fa-dungeon"></i> ${t('Button')}`;
  btn.addEventListener('click', (ev) => {
    ev.preventDefault();
    pickAndImport();
  });
  const header = root.querySelector('.header-actions') ?? root.querySelector('.directory-header') ?? root;
  header.append(btn);
});

// Accessible depuis une macro : game.modules.get('eugea-importer').api.pick()
Hooks.once('ready', () => {
  const mod = game.modules.get(MODULE_ID);
  if (mod) mod.api = { pick: pickAndImport, importPack };
});
