import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { freshState, ICONS } from "../src/gameData.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FILE = path.join(__dirname, "..", "data", "room.json");
const DIST = path.join(__dirname, "..", "dist");
const ACTORS = new Set(["irina", "ruslan"]);
const ICON_SET = new Set(ICONS);

const app = express();
app.use(express.json({ limit: "64kb" }));
app.use("/api", (_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

function fail(code, status = 400) {
  const error = new Error(code);
  error.code = code;
  error.status = status;
  throw error;
}

function clip(value, max) {
  return String(value || "").trim().slice(0, max);
}

const LANGS = ["ru", "en", "sk"];
const trCache = new Map();

function plain(value) {
  if (value && typeof value === "object") return value.ru || value.en || value.sk || "";
  return value || "";
}

function sourceLang(text, hint) {
  if (/[а-яё]/i.test(text)) return "ru";
  if (/[áäčďéíĺľňóôŕšťúýž]/i.test(text)) return "sk";
  if (LANGS.includes(hint)) return hint;
  return "en";
}

async function translate(text, from, to) {
  if (!text || from === to) return text;
  const key = `${from}|${to}|${text}`;
  if (trCache.has(key)) return trCache.get(key);
  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${from}|${to}`;
    const response = await fetch(url, {
      headers: { "User-Agent": "BratislavaMissions/1.0 (private couple map)" },
      signal: AbortSignal.timeout(8000),
    });
    const data = response.ok ? await response.json() : null;
    const translated = data?.responseData?.translatedText;
    const result = translated && !/INVALID|MYMEMORY WARNING/i.test(translated) ? translated : text;
    trCache.set(key, result);
    return result;
  } catch {
    return text;
  }
}

async function localize(value, hint, max) {
  if (value && typeof value === "object") {
    const out = {};
    for (const lang of LANGS) out[lang] = clip(value[lang], max);
    const seed = LANGS.find((lang) => out[lang]);
    if (!seed) return "";
    await Promise.all(
      LANGS.filter((lang) => !out[lang]).map(async (lang) => {
        out[lang] = clip(await translate(out[seed], seed, lang), max);
      })
    );
    return out;
  }
  const text = clip(value, max);
  if (!text) return "";
  const from = sourceLang(text, hint);
  const out = { ru: "", en: "", sk: "" };
  out[from] = text;
  await Promise.all(
    LANGS.filter((lang) => lang !== from).map(async (lang) => {
      out[lang] = clip(await translate(text, from, lang), max);
    })
  );
  return out;
}

function read() {
  try {
    if (!fs.existsSync(FILE)) {
      const state = freshState();
      write(state);
      return state;
    }
    return JSON.parse(fs.readFileSync(FILE, "utf8"));
  } catch {
    const state = freshState();
    write(state);
    return state;
  }
}

function write(state) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  const tmp = `${FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2));
  fs.renameSync(tmp, FILE);
}

let chain = Promise.resolve();

function update(mutator) {
  const run = chain.then(() => {
    const state = read();
    const extra = mutator(state) || {};
    state.rev = (state.rev || 1) + 1;
    write(state);
    return { state, ...extra };
  });
  chain = run.then(
    () => {},
    () => {}
  );
  return run;
}

function actor(value) {
  return ACTORS.has(value) ? value : null;
}

function findQuest(state, id) {
  const quest = state.quests.find((item) => item.id === id);
  if (!quest || quest.status === "cancelled") fail("bad_status", 404);
  return quest;
}

app.get("/api/state", (_req, res) => {
  res.json({ state: read() });
});

app.get("/api/geocode", async (req, res) => {
  const q = clip(req.query.q, 120);
  if (q.length < 2) return res.json({ results: [] });
  try {
    const results = await geocode(q);
    res.json({ results });
  } catch {
    res.json({ results: [] });
  }
});

app.post("/api/quests", async (req, res) => {
  try {
    const body = { ...(req.body || {}) };
    body.title = await localize(body.title, body.lang, 80);
    body.note = await localize(body.note, body.lang, 280);
    body.bonus = await localize(body.bonus, body.lang, 80);
    const out = await update((state) => createQuest(state, body));
    res.json(out);
  } catch (error) {
    res.status(error.status || 500).json({ error: error.code || "fail" });
  }
});

app.post("/api/quests/:id/complete", async (req, res) => {
  try {
    const out = await update((state) => completeQuest(state, req.params.id, req.body || {}));
    res.json(out);
  } catch (error) {
    res.status(error.status || 500).json({ error: error.code || "fail" });
  }
});

app.post("/api/quests/:id/pay", async (req, res) => {
  try {
    const body = { ...(req.body || {}) };
    body.bonus = await localize(body.bonus, body.lang, 80);
    const out = await update((state) => payQuest(state, req.params.id, body));
    res.json(out);
  } catch (error) {
    res.status(error.status || 500).json({ error: error.code || "fail" });
  }
});

app.post("/api/quests/:id/cancel", async (req, res) => {
  try {
    const out = await update((state) => cancelQuest(state, req.params.id, req.body || {}));
    res.json(out);
  } catch (error) {
    res.status(error.status || 500).json({ error: error.code || "fail" });
  }
});

app.post("/api/quests/:id/move", async (req, res) => {
  try {
    const body = { ...(req.body || {}) };
    const lat = coord(body.lat, -85, 85);
    const lng = coord(body.lng, -180, 180);
    if (lat == null || lng == null) fail("need_place");
    body.lat = lat;
    body.lng = lng;
    body.place = await reverseLabel(lat, lng);
    const out = await update((state) => moveQuest(state, req.params.id, body));
    res.json(out);
  } catch (error) {
    res.status(error.status || 500).json({ error: error.code || "fail" });
  }
});

app.get("/api/route", async (req, res) => {
  const fromLat = coord(req.query.fromLat, -85, 85);
  const fromLng = coord(req.query.fromLng, -180, 180);
  const toLat = coord(req.query.toLat, -85, 85);
  const toLng = coord(req.query.toLng, -180, 180);
  if (fromLat == null || fromLng == null || toLat == null || toLng == null) {
    return res.status(400).json({ error: "need_place" });
  }
  const profile = kmOf(fromLat, fromLng, toLat, toLng) > 2.2 ? "driving" : "foot";
  const key = `${profile}|${fromLat.toFixed(4)},${fromLng.toFixed(4)}|${toLat.toFixed(4)},${toLng.toFixed(4)}`;
  if (routeCache.has(key)) return res.json(routeCache.get(key));
  try {
    const url =
      `https://router.project-osrm.org/route/v1/${profile}/` +
      `${fromLng},${fromLat};${toLng},${toLat}?overview=full&geometries=geojson`;
    const response = await fetch(url, {
      headers: { "User-Agent": "BratislavaMissions/1.0 (private couple map)" },
      signal: AbortSignal.timeout(8000),
    });
    const data = response.ok ? await response.json() : null;
    const line = data?.routes?.[0];
    const geometry = line?.geometry?.coordinates;
    if (data?.code !== "Ok" || !Array.isArray(geometry) || geometry.length < 2) {
      return res.status(502).json({ error: "fail" });
    }
    const payload = {
      profile,
      distance: line.distance,
      duration: line.duration,
      coords: geometry.map(([lng, lat]) => [lat, lng]),
    };
    routeCache.set(key, payload);
    res.json(payload);
  } catch {
    res.status(502).json({ error: "fail" });
  }
});

function createQuest(state, body) {
  const who = actor(body.actor);
  const assignee = actor(body.assignee);
  if (!who || !assignee) fail("bad_player");
  if (who === assignee) fail("self");
  const title = body.title && typeof body.title === "object" ? body.title : clip(body.title, 80);
  if (!plain(title)) fail("need_title");
  const online = body.online === true;
  const board = body.board === "dog" ? "dog" : "city";
  let lat = null;
  let lng = null;
  if (!online) {
    lat = Number(body.lat);
    lng = Number(body.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -85 || lat > 85 || lng < -180 || lng > 180) {
      fail("need_place");
    }
  }
  const hearts = Number(body.hearts);
  if (![1, 2, 3].includes(hearts)) fail("bad_hearts");
  const now = Date.now();
  const duplicate = state.quests.find((quest) => {
    if (quest.status === "cancelled" || quest.creator !== who || plain(quest.title) !== plain(title)) return false;
    if (Boolean(quest.online) !== online) return false;
    if (!online && (Math.abs(quest.lat - lat) > 0.00002 || Math.abs(quest.lng - lng) > 0.00002)) return false;
    return now - Date.parse(quest.createdAt) < 8000;
  });
  if (duplicate) return { createdId: duplicate.id };
  const quest = {
    id: crypto.randomUUID(),
    icon: ICON_SET.has(body.icon) ? body.icon : "pin",
    hearts,
    lat,
    lng,
    online,
    board,
    place: online ? "" : clip(body.place, 120) || plain(title),
    title,
    note: body.note && typeof body.note === "object" ? body.note : clip(body.note, 280),
    bonus: body.bonus && typeof body.bonus === "object" ? body.bonus : clip(body.bonus, 80),
    creator: who,
    assignee,
    status: "active",
    createdAt: new Date().toISOString(),
    doneAt: null,
    paidAt: null,
  };
  state.quests.unshift(quest);
  return { createdId: quest.id };
}

function completeQuest(state, id, body) {
  const who = actor(body.actor);
  if (!who) fail("bad_player");
  const quest = findQuest(state, id);
  if (quest.assignee !== who) fail("not_assignee");
  if (quest.status !== "active") fail("bad_status");
  quest.status = "done";
  quest.doneAt = new Date().toISOString();
  return { questId: quest.id };
}

function payQuest(state, id, body) {
  const who = actor(body.actor);
  if (!who) fail("bad_player");
  const quest = findQuest(state, id);
  if (quest.creator !== who) fail("not_creator");
  if (quest.status !== "done") fail("bad_status");
  quest.bonus = body.bonus && typeof body.bonus === "object" ? body.bonus : clip(body.bonus, 80);
  quest.status = "paid";
  quest.paidAt = new Date().toISOString();
  state.players[quest.assignee].hearts += quest.hearts;
  return { questId: quest.id, assignee: quest.assignee, hearts: quest.hearts };
}

function cancelQuest(state, id, body) {
  const who = actor(body.actor);
  if (!who) fail("bad_player");
  const quest = findQuest(state, id);
  if (quest.creator !== who) fail("not_creator");
  if (quest.status === "paid") fail("bad_status");
  quest.status = "cancelled";
  return { questId: quest.id };
}

function moveQuest(state, id, body) {
  const who = actor(body.actor);
  if (!who) fail("bad_player");
  const quest = findQuest(state, id);
  if (quest.status === "paid" || quest.online) fail("bad_status");
  quest.lat = body.lat;
  quest.lng = body.lng;
  const place = clip(body.place, 120);
  if (place) quest.place = place;
  return { questId: quest.id };
}

function coord(value, min, max) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < min || n > max) return null;
  return n;
}

function kmOf(aLat, aLng, bLat, bLng) {
  const R = 6371;
  const dLat = ((bLat - aLat) * Math.PI) / 180;
  const dLng = ((bLng - aLng) * Math.PI) / 180;
  const lat1 = (aLat * Math.PI) / 180;
  const lat2 = (bLat * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

const routeCache = new Map();

const geoCache = new Map();
let lastGeo = 0;

async function geocode(q) {
  const key = q.toLowerCase();
  if (geoCache.has(key)) return geoCache.get(key);
  const wait = 1000 - (Date.now() - lastGeo);
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
  lastGeo = Date.now();
  const url =
    "https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=6" +
    "&viewbox=16.85,48.32,17.50,48.00&bounded=0&countrycodes=sk&q=" +
    encodeURIComponent(q);
  const response = await fetch(url, {
    headers: {
      "User-Agent": "BratislavaMissions/1.0 (private couple map)",
      "Accept-Language": "sk,ru,en",
    },
  });
  if (!response.ok) return [];
  const data = await response.json();
  const results = (Array.isArray(data) ? data : []).map((item) => ({
    lat: Number(item.lat),
    lng: Number(item.lon),
    label: labelOf(item),
  }));
  geoCache.set(key, results);
  return results;
}

async function reverseLabel(lat, lng) {
  const key = `rev:${lat.toFixed(5)},${lng.toFixed(5)}`;
  if (geoCache.has(key)) return geoCache.get(key);
  const wait = 1000 - (Date.now() - lastGeo);
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
  lastGeo = Date.now();
  try {
    const url =
      "https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&addressdetails=1" +
      `&lat=${lat}&lon=${lng}`;
    const response = await fetch(url, {
      headers: {
        "User-Agent": "BratislavaMissions/1.0 (private couple map)",
        "Accept-Language": "sk,ru,en",
      },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return "";
    const data = await response.json();
    const label = data && !data.error ? labelOf(data) : "";
    if (!label || label === "—") return "";
    geoCache.set(key, label);
    return label;
  } catch {
    return "";
  }
}

function labelOf(item) {
  const parts = String(item.display_name || "")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  const head = item.name || parts[0] || "—";
  const tail = parts.find(
    (part, index) =>
      index > 0 &&
      part !== head &&
      part.length < 36 &&
      !/slovensko|slovakia|okres|kraj|bratislavsk/i.test(part)
  );
  return tail ? `${head}, ${tail}` : head;
}

if (process.env.NODE_ENV === "production") {
  app.use(express.static(DIST));
  app.get("*", (req, res) => {
    if (req.path.startsWith("/api")) return res.status(404).end();
    res.sendFile(path.join(DIST, "index.html"));
  });
}

async function migratePhrases() {
  const state = read();
  let changed = false;
  for (const quest of state.quests) {
    for (const [field, max] of [["title", 80], ["note", 280], ["bonus", 80]]) {
      if (typeof quest[field] === "string" && quest[field].trim()) {
        quest[field] = await localize(quest[field], "", max);
        changed = true;
      }
    }
  }
  if (!changed) return;
  state.rev = (state.rev || 1) + 1;
  write(state);
}

const port = process.env.PORT || 8787;
const host = process.env.NODE_ENV === "production" ? "0.0.0.0" : "127.0.0.1";
migratePhrases()
  .catch(() => {})
  .finally(() => {
    app.listen(port, host, () => {
      console.log(`room api http://${host}:${port}`);
    });
  });
