import { useEffect, useState } from "react";
import { ICONS, NAMES, otherOf, PRESETS } from "../gameData.js";
import { t } from "../i18n.js";
import { Icon } from "../icons.jsx";

export default function CreateForm({ lang, me, board = "city", ghost, picking, onPreview, onPickMode, onCancelPick, onClose, onSubmit, busy }) {
  const assignee = otherOf(me);
  const [presetId, setPresetId] = useState("");
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [bonus, setBonus] = useState("");
  const [icon, setIcon] = useState(board === "dog" ? "dog" : "pin");
  const [online, setOnline] = useState(false);
  const [hearts, setHearts] = useState(1);
  const [place, setPlace] = useState("");
  const [spot, setSpot] = useState(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (!ghost || ghost.source !== "map") return;
    setSpot({ lat: ghost.lat, lng: ghost.lng });
    setPlace(ghost.place || "");
    setQuery("");
    setResults([]);
  }, [ghost]);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      return undefined;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearching(true);
      try {
        const response = await fetch(`/api/geocode?q=${encodeURIComponent(q)}`, { signal: controller.signal });
        const data = await response.json();
        setResults(data.results || []);
      } catch (error) {
        if (error.name !== "AbortError") setResults([]);
      } finally {
        setSearching(false);
      }
    }, 450);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  function dropPreset(preset) {
    setPresetId(preset.id);
    onSubmit({
      assignee,
      title: preset.title,
      note: preset.note,
      bonus: preset.bonus,
      icon: preset.icon,
      hearts: preset.hearts,
      lat: preset.online ? null : preset.lat,
      lng: preset.online ? null : preset.lng,
      place: preset.place,
      board: preset.board || board,
      online: Boolean(preset.online),
    });
  }

  function chooseResult(result) {
    setPlace(result.label);
    setQuery("");
    setResults([]);
    const next = { lat: result.lat, lng: result.lng, place: result.label, source: "search" };
    setSpot(next);
    onPreview(next);
  }

  function clearSpot() {
    setSpot(null);
    setPlace("");
    onPreview(null);
  }

  return (
    <form
      className="create"
      onSubmit={(event) => {
        event.preventDefault();
        if (!title.trim() || (!online && !spot)) {
          if (title.trim() && !online) onPickMode();
          return;
        }
        onSubmit({
          assignee,
          title: title.trim(),
          note: note.trim(),
          bonus: bonus.trim(),
          icon,
          hearts,
          lat: online ? null : spot.lat,
          lng: online ? null : spot.lng,
          place: online ? "" : place.trim() || t(lang, "mapPin"),
          board,
          online,
        });
      }}
    >
      {picking ? (
        <div className="pick-bar">
          <strong>{t(lang, "picking")}</strong>
          <button type="button" className="btn ghost" onClick={onCancelPick}>
            {t(lang, "cancelPick")}
          </button>
        </div>
      ) : (
        <>
          <button type="button" className="back" onClick={onClose}>
            ← {t(lang, "back")}
          </button>
          <h2>{t(lang, "newQuest")}</h2>
          <div className="presets">
            {PRESETS.filter((preset) => (preset.board || "city") === board).map((preset) => (
              <button
                key={preset.id}
                type="button"
                className={presetId === preset.id ? "preset is-on" : "preset"}
                onClick={() => dropPreset(preset)}
              >
                <Icon name={preset.icon} size={16} />
                {t(lang, `preset_${preset.id}`)}
              </button>
            ))}
          </div>

          <label>
            {t(lang, "title")}
            <input value={title} maxLength={80} placeholder={t(lang, "titlePh")} onChange={(event) => setTitle(event.target.value)} />
          </label>
          <label>
            {t(lang, "note")}
            <textarea value={note} maxLength={280} placeholder={t(lang, "notePh")} onChange={(event) => setNote(event.target.value)} />
          </label>

          <span className="field-label">{t(lang, "icon")}</span>
          <div className="icon-pick">
            {ICONS.map((name) => (
              <button
                key={name}
                type="button"
                className={icon === name ? "icon-btn is-on" : "icon-btn"}
                onClick={() => setIcon(name)}
                aria-label={name}
              >
                <Icon name={name} size={18} />
              </button>
            ))}
          </div>

          <span className="field-label">{t(lang, "hearts")}</span>
          <div className="heart-pick">
            {[1, 2, 3].map((count) => (
              <button
                key={count}
                type="button"
                className={count <= hearts ? "on" : ""}
                onClick={() => setHearts(count)}
                aria-label={String(count)}
              >
                <Icon name="heart" size={22} />
              </button>
            ))}
          </div>

          <label>
            {t(lang, "bonus")}
            <input value={bonus} maxLength={80} placeholder={t(lang, "bonusPh")} onChange={(event) => setBonus(event.target.value)} />
          </label>

          <div className="assignee">
            <span>{t(lang, "forWhom")}</span>
            <strong>
              <i className={`dot dot-${assignee}`} />
              {NAMES[assignee]}
            </strong>
          </div>

          <div className="where-mode">
            <button
              type="button"
              aria-pressed={!online}
              onClick={() => setOnline(false)}
            >
              {t(lang, "onMap")}
            </button>
            <button
              type="button"
              aria-pressed={online}
              onClick={() => {
                setOnline(true);
                clearSpot();
              }}
            >
              {t(lang, "online")}
            </button>
          </div>
          {online ? (
            <p className="drag-hint">{t(lang, "onlineNote")}</p>
          ) : (
          <>
          <label>
            {t(lang, "where")}
            <input
              value={query}
              placeholder={t(lang, "searchPh")}
              onChange={(event) => setQuery(event.target.value)}
              autoComplete="off"
            />
          </label>
          {searching && <p className="fine">{t(lang, "loading")}</p>}
          {!searching && query.trim().length >= 2 && results.length === 0 && <p className="fine">{t(lang, "noResults")}</p>}
          {results.length > 0 && (
            <div className="results">
              {results.map((result) => (
                <button type="button" key={`${result.lat}-${result.lng}-${result.label}`} onClick={() => chooseResult(result)}>
                  {result.label}
                </button>
              ))}
            </div>
          )}
          <button type="button" className="btn ghost" onClick={onPickMode}>
            {t(lang, "pickMap")}
          </button>
          {spot && (
            <p className="pin-ok">
              <Icon name="pin" size={14} /> {t(lang, "pinSet")}: {place || t(lang, "mapPin")}
              <button type="button" className="text-btn" onClick={clearSpot}>
                {t(lang, "clearPin")}
              </button>
            </p>
          )}
          </>
          )}

          <div className="sticky-actions">
            <button
              type="submit"
              className="btn primary"
              disabled={busy}
              onClick={(event) => {
                if (!title.trim() || (!online && !spot)) {
                  event.preventDefault();
                  if (title.trim() && !online) onPickMode();
                }
              }}
            >
              {!title.trim() ? t(lang, "sendNeedTitle") : !online && !spot ? t(lang, "sendNeedPin") : t(lang, "sendReady")}
            </button>
          </div>
        </>
      )}
    </form>
  );
}
