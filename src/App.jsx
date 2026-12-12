import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  HOME,
  NAMES,
  PRESETS,
  VIEWS,
  formatDist,
  hasPin,
  kmBetween,
  levelInfo,
} from "./gameData.js";
import { t, tx } from "./i18n.js";
import { api, getState } from "./api.js";
import { armAudio, askNotify, buzz, notifyPermission, playCue, systemNotify } from "./notify.js";
import { useMedia } from "./useMedia.js";
import MapView from "./components/MapView.jsx";
import WhoScreen from "./components/WhoScreen.jsx";
import SidePanel from "./components/SidePanel.jsx";

const LANGS = ["ru", "en", "sk"];

function readPlayer() {
  const saved = localStorage.getItem("ba-player");
  return saved === "irina" || saved === "ruslan" ? saved : null;
}

function readLang() {
  const saved = localStorage.getItem("ba-lang");
  return LANGS.includes(saved) ? saved : "ru";
}

export default function App() {
  const [lang, setLang] = useState(readLang);
  const [me, setMe] = useState(readPlayer);
  const [state, setState] = useState(null);
  const [offline, setOffline] = useState(false);
  const [selected, setSelected] = useState(null);
  const [creating, setCreating] = useState(false);
  const [picking, setPicking] = useState(false);
  const [ghost, setGhost] = useState(null);
  const [showPaid, setShowPaid] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [notifyPerm, setNotifyPerm] = useState(notifyPermission);
  const [mePos, setMePos] = useState(null);
  const [route, setRoute] = useState(null);
  const [routeBusy, setRouteBusy] = useState(false);
  const [hold, setHold] = useState(null);
  const [board, setBoard] = useState("city");
  const [relocating, setRelocating] = useState(null);
  const mapRef = useRef(null);
  const runLock = useRef(false);
  const routeLock = useRef(false);
  const stateRef = useRef(null);
  const routeRef = useRef(null);
  const startRouteRef = useRef(null);
  const knownQuests = useRef(new Set());
  const primed = useRef(false);
  const creatingRef = useRef(false);
  creatingRef.current = creating;
  stateRef.current = state;
  routeRef.current = route;
  const wide = useMedia("(min-width: 1100px)");

  useEffect(() => {
    localStorage.setItem("ba-lang", lang);
    document.documentElement.lang = lang;
    document.title =
      lang === "en" ? "Side Quests · Bratislava" : lang === "sk" ? "Vedľajšie misie · Bratislava" : "Побочные квесты · Братислава";
  }, [lang]);

  useEffect(() => {
    if (me) localStorage.setItem("ba-player", me);
    else localStorage.removeItem("ba-player");
    knownQuests.current = new Set();
    primed.current = false;
  }, [me]);

  useEffect(() => {
    function arm() {
      armAudio();
    }
    window.addEventListener("pointerdown", arm);
    return () => window.removeEventListener("pointerdown", arm);
  }, []);

  const apply = useCallback((payload) => {
    const next = payload.state;
    if (!next) return;
    setState((prev) => (!prev || next.rev >= prev.rev ? next : prev));
    setOffline(false);
  }, []);

  const pushToast = useCallback((toast) => {
    const id = crypto.randomUUID();
    setToasts((list) => [...list.slice(-2), { id, ...toast }]);
    window.setTimeout(() => {
      setToasts((list) => list.filter((item) => item.id !== id));
    }, toast.hold ?? 4200);
  }, []);

  const openToast = useCallback((toast) => {
    if (toast.questId) {
      setCreating(false);
      setPicking(false);
      setSelected(toast.questId);
    }
    setToasts((list) => list.filter((item) => item.id !== toast.id));
  }, []);

  useEffect(() => {
    let stop = false;
    async function tick() {
      try {
        const data = await getState();
        if (!stop) apply(data);
      } catch {
        if (!stop) setOffline(true);
      }
    }
    tick();
    const id = window.setInterval(tick, 2000);
    return () => {
      stop = true;
      window.clearInterval(id);
    };
  }, [apply]);

  useEffect(() => {
    if (!state || !selected || selected === "base") return;
    const quest = state.quests.find((item) => item.id === selected);
    if (!quest || quest.status === "cancelled") setSelected(null);
  }, [state, selected]);

  useEffect(() => {
    setRoute((current) => (current && current.questId !== selected ? null : current));
    setRelocating((current) => (current && current !== selected ? null : current));
  }, [selected]);

  useEffect(() => {
    if (!hold || !state) return;
    const quest = state.quests.find((item) => item.id === hold.id);
    if (!quest || (Math.abs(quest.lat - hold.lat) < 0.00003 && Math.abs(quest.lng - hold.lng) < 0.00003)) {
      setHold(null);
    }
  }, [state, hold]);

  useEffect(() => {
    if (!state || !me) return;
    const fresh = [];
    for (const quest of state.quests) {
      if (quest.status === "cancelled") continue;
      const key = `${quest.id}:${quest.status}`;
      if (knownQuests.current.has(key)) continue;
      knownQuests.current.add(key);
      if (!primed.current) continue;
      const arrived = quest.status === "active" && quest.assignee === me && quest.creator !== me;
      const finished = quest.status === "done" && quest.creator === me && quest.assignee !== me;
      if (arrived || finished) fresh.push(quest);
    }
    primed.current = true;
    if (!fresh.length) return;
    const latest = fresh[fresh.length - 1];
    const title = tx(latest.title, lang);
    const kicker = t(lang, latest.status === "done" ? `done_${latest.assignee}` : `incoming_${latest.creator}`);
    pushToast({ tone: "mission", kicker, text: title, questId: latest.id, hold: 9000 });
    playCue(latest.status === "done" ? "done" : "in");
    buzz();
    systemNotify(kicker, title, `${latest.id}:${latest.status}`);
    const previousTitle = document.title;
    document.title = `♥ ${title}`;
    window.setTimeout(() => {
      if (document.title === `♥ ${title}`) document.title = previousTitle;
    }, 8000);
    if (!creatingRef.current) {
      setCreating(false);
      setPicking(false);
      setSelected(latest.id);
    }
  }, [state, me, lang, pushToast]);

  useEffect(() => {
    function onKey(event) {
      if (event.key !== "Escape") return;
      if (picking) setPicking(false);
      else if (creating) {
        setCreating(false);
        setGhost(null);
      } else setSelected(null);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [picking, creating]);

  const run = useCallback(
    async (fn, after) => {
      if (runLock.current) return;
      runLock.current = true;
      setBusy(true);
      try {
        const payload = await fn();
        apply(payload);
        after?.(payload);
      } catch (error) {
        pushToast({ tone: "bad", text: t(lang, `err.${error.code || "fail"}`) });
      } finally {
        runLock.current = false;
        setBusy(false);
      }
    },
    [apply, lang, pushToast]
  );

  const mapQuests = useMemo(() => {
    return (state?.quests || [])
      .filter((quest) => {
        if (!hasPin(quest)) return false;
        if ((quest.board || "city") !== board) return false;
        if (quest.status === "cancelled") return false;
        if (quest.status === "paid" && !showPaid && quest.id !== selected) return false;
        return true;
      })
      .map((quest) => (hold && quest.id === hold.id ? { ...quest, lat: hold.lat, lng: hold.lng } : quest));
  }, [state, showPaid, selected, hold, board]);

  const fitPoints = useMemo(() => {
    const live = (state?.quests || []).filter(
      (quest) => (quest.status === "active" || quest.status === "done") && hasPin(quest) && (quest.board || "city") === board
    );
    const fallback = PRESETS.filter((quest) => hasPin(quest) && (quest.board || "city") === board);
    const source = live.length ? live : fallback;
    return [[HOME.lat, HOME.lng], ...source.map((quest) => [quest.lat, quest.lng])];
  }, [state, board]);

  const focus = useMemo(() => {
    if (!me) return null;
    if (selected === "base") return { id: "base", lat: HOME.lat, lng: HOME.lng };
    const quest = state?.quests.find((item) => item.id === selected);
    if (!quest || quest.status === "cancelled" || !hasPin(quest)) return null;
    return { id: quest.id, lat: quest.lat, lng: quest.lng };
  }, [me, selected, state]);

  function go(view) {
    const map = mapRef.current;
    if (!map) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    map.flyTo(view.center, view.zoom, { duration: reduce ? 0 : 0.8 });
  }

  function readPosition() {
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        pushToast({ tone: "bad", text: t(lang, "geoFail") });
        resolve(null);
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => {
          pushToast({ tone: "bad", text: t(lang, "geoFail") });
          resolve(null);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 15000 }
      );
    });
  }

  function locate() {
    readPosition().then((point) => {
      if (!point) return;
      setMePos(point);
      mapRef.current?.flyTo([point.lat, point.lng], 15, { duration: 0.7 });
    });
  }

  function chooseBoard(next) {
    setBoard(next);
    setSelected(null);
    setRelocating(null);
    if (next === "dog") mapRef.current?.flyTo([HOME.lat, HOME.lng], 14, { duration: 0.6 });
  }

  async function startRoute(quest, origin, { refresh = false } = {}) {
    if (!quest || !hasPin(quest)) return;
    if (routeRef.current?.questId === quest.id && !refresh && !origin) {
      setRoute(null);
      return;
    }
    const from = origin || (await readPosition());
    if (!from) return;
    if (routeLock.current) return;
    if (refresh) {
      setRoute((current) => (current && current.questId === quest.id ? { ...current, from } : current));
    }
    routeLock.current = true;
    if (!refresh) setRouteBusy(true);
    try {
      let data;
      try {
        const query = `fromLat=${from.lat}&fromLng=${from.lng}&toLat=${quest.lat}&toLng=${quest.lng}`;
        data = await api(`/api/route?${query}`);
      } catch {
        data = {
          coords: [
            [from.lat, from.lng],
            [quest.lat, quest.lng],
          ],
          distance: kmBetween(from, quest) * 1000,
          duration: null,
          profile: "straight",
        };
      }
      setMePos(from);
      setSelected(quest.id);
      setRoute({ questId: quest.id, from, ...data });
    } finally {
      routeLock.current = false;
      setRouteBusy(false);
    }
  }
  startRouteRef.current = startRoute;

  useEffect(() => {
    if (!route?.questId || !navigator.geolocation) return undefined;
    const watch = navigator.geolocation.watchPosition(
      (pos) => {
        const point = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setMePos(point);
        const current = routeRef.current;
        if (!current || kmBetween(current.from, point) < 0.08) return;
        const quest = stateRef.current?.quests.find((item) => item.id === current.questId);
        if (!quest) return;
        const placed = hold && quest.id === hold.id ? { ...quest, lat: hold.lat, lng: hold.lng } : quest;
        startRouteRef.current?.(placed, point, { refresh: true });
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 4000, timeout: 12000 }
    );
    return () => navigator.geolocation.clearWatch(watch);
  }, [route?.questId, hold]);

  async function moveQuest(quest, point) {
    if (runLock.current) return;
    setHold({ id: quest.id, lat: point.lat, lng: point.lng });
    runLock.current = true;
    setBusy(true);
    try {
      const payload = await api(`/api/quests/${quest.id}/move`, { actor: me, lat: point.lat, lng: point.lng });
      apply(payload);
      pushToast({ tone: "muted", text: t(lang, "toastMoved") });
      if (routeRef.current?.questId === quest.id) {
        startRoute({ ...quest, lat: point.lat, lng: point.lng }, routeRef.current.from, { refresh: true });
      }
    } catch (error) {
      setHold(null);
      pushToast({ tone: "bad", text: t(lang, `err.${error.code || "fail"}`) });
    } finally {
      runLock.current = false;
      setBusy(false);
    }
  }

  function startCreate() {
    setSelected(null);
    setCreating(true);
    setPicking(false);
    setGhost(null);
  }

  const hasStage = Boolean(me && wide && (creating || selected));

  return (
    <div className={`app${picking || relocating ? " sheet-pick" : ""}${wide ? " is-wide" : ""}${hasStage ? " has-stage" : ""}`}>
      <div className="map-wrap">
        <MapView
          mapRef={mapRef}
          points={fitPoints}
          layoutKey={me ? "in" : "out"}
          quests={mapQuests}
          selected={selected}
          me={me}
          lang={lang}
          ghost={ghost}
          picking={Boolean(me && creating)}
          focus={focus}
          mePos={mePos}
          route={route}
          relocating={relocating}
          onSelect={(id) => {
            if (!me || creating) return;
            setSelected(id);
          }}
          onPick={(pin) => {
            setGhost({ lat: pin.lat, lng: pin.lng, place: pin.place || "", source: "map" });
            setPicking(false);
          }}
          onMove={me && !creating ? moveQuest : null}
        />
        <div className="map-hud">
          <div className="brand">
            <span className="kicker">{t(lang, "kicker")}</span>
            <strong>BRATISLAVA</strong>
            <span className={offline ? "live off" : "live"}>
              <i />
              {offline ? t(lang, "offline") : t(lang, "live")}
            </span>
          </div>
          <div className="view-row">
            <button type="button" onClick={() => go(VIEWS.base)}>{t(lang, "base")}</button>
            <button type="button" onClick={() => go(VIEWS.city)}>{t(lang, "city")}</button>
            <button type="button" onClick={() => go(VIEWS.europe)}>{t(lang, "europe")}</button>
            <button type="button" onClick={locate}>{t(lang, "locate")}</button>
            {notifyPerm === "default" && (
              <button
                type="button"
                onClick={() => {
                  armAudio();
                  askNotify().then((perm) => setNotifyPerm(perm));
                }}
              >
                {t(lang, "enableNotify")}
              </button>
            )}
          </div>
          {route && (
            <div className="route-chip">
              {t(lang, route.profile === "driving" ? "routeDrive" : route.profile === "foot" ? "routeWalk" : "routeStraight")}
              {" · "}
              {formatDist((route.distance || 0) / 1000, lang)}
              {route.duration ? ` · ${t(lang, "routeMin", { n: Math.max(1, Math.round(route.duration / 60)) })}` : ""}
              <button type="button" onClick={() => setRoute(null)} aria-label={t(lang, "routeHide")}>
                ×
              </button>
            </div>
          )}
        </div>
        {relocating && (
          <div className="move-bar">
            <strong>{t(lang, "moving")}</strong>
            <button type="button" onClick={() => setRelocating(null)}>
              {t(lang, "doneMove")}
            </button>
          </div>
        )}
        {me && !creating && !relocating && (
          <button type="button" className="fab" onClick={startCreate}>
            + {t(lang, "newQuest")}
          </button>
        )}
      </div>

      {me && (
        <SidePanel
          lang={lang}
          me={me}
          state={state}
          selected={selected}
          creating={creating}
          picking={picking}
          ghost={ghost}
          showPaid={showPaid}
          busy={busy}
          onSelect={setSelected}
          onCreate={startCreate}
          onCloseCreate={() => {
            setCreating(false);
            setPicking(false);
            setGhost(null);
          }}
          onPreview={setGhost}
          onPickMode={() => setPicking(true)}
          onCancelPick={() => setPicking(false)}
          board={board}
          onBoard={chooseBoard}
          relocating={relocating}
          onRelocate={(quest) => setRelocating((current) => (current === quest.id ? null : quest.id))}
          onSubmit={(fields) => {
            if (!fields.online && fields.lat !== 0 && !fields.lat) {
              pushToast({ tone: "bad", text: t(lang, "needPlace") });
              return;
            }
            run(
              () => api("/api/quests", { actor: me, lang, ...fields }),
              (payload) => {
                pushToast({
                  tone: "mission",
                  kicker: t(lang, "toastSent"),
                  text: `${fields.title} · ${t(lang, "toastFor", { name: NAMES[fields.assignee] })}`,
                  hold: 5200,
                });
                playCue("sent");
                setCreating(false);
                setPicking(false);
                setGhost(null);
                if (payload.createdId) setSelected(payload.createdId);
              }
            );
          }}
          onPass={(quest) => {
            run(
              () => api(`/api/quests/${quest.id}/complete`, { actor: me }),
              () => {
                pushToast({
                  tone: "mission",
                  kicker: t(lang, "toastPassed"),
                  text: tx(quest.title, lang),
                  questId: quest.id,
                  hold: 5200,
                });
                playCue("done");
              }
            );
          }}
          onPay={(quest, bonus) => {
            const before = levelInfo(state.players[quest.assignee].hearts).current.id;
            run(
              () => api(`/api/quests/${quest.id}/pay`, { actor: me, lang, bonus }),
              (payload) => {
                const hearts = payload.state.players[quest.assignee].hearts;
                const after = levelInfo(hearts);
                pushToast({
                  tone: "pink",
                  text: t(lang, "toastPaid", { name: NAMES[quest.assignee], n: quest.hearts }),
                });
                if (after.current.id !== before) {
                  pushToast({ tone: "gold", text: t(lang, "toastLevel", { level: t(lang, `level_${after.current.id}`) }) });
                }
              }
            );
          }}
          onRoute={(quest) => startRoute(quest)}
          routeId={route?.questId || ""}
          routeBusy={routeBusy}
          onCancel={(quest) => {
            run(
              () => api(`/api/quests/${quest.id}/cancel`, { actor: me }),
              () => {
                setSelected(null);
                pushToast({ tone: "muted", text: t(lang, "toastCancel") });
              }
            );
          }}
          onSwitch={() => setMe(null)}
          onShowPaid={setShowPaid}
        />
      )}

      {!me && (
        <WhoScreen
          lang={lang}
          onPick={(id) => {
            armAudio();
            askNotify().then((perm) => setNotifyPerm(perm));
            setMe(id);
          }}
        />
      )}

      <div className="lang-dock" role="group" aria-label="Language">
        {LANGS.map((code) => (
          <button key={code} type="button" aria-pressed={lang === code} onClick={() => setLang(code)}>
            {code.toUpperCase()}
          </button>
        ))}
      </div>

      <div className="toasts" aria-live="assertive">
        {toasts.map((toast) => (
          <button key={toast.id} type="button" className={`toast ${toast.tone || "pink"}`} onClick={() => openToast(toast)}>
            {toast.kicker && <b>{toast.kicker}</b>}
            <span>{toast.text}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
