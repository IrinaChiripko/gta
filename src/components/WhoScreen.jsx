import { NAMES } from "../gameData.js";
import { t } from "../i18n.js";

export default function WhoScreen({ lang, onPick }) {
  return (
    <div className="who">
      <div className="who-card">
        <p className="kicker">{t(lang, "kicker")}</p>
        <h1>BRATISLAVA</h1>
        <p className="who-title">{t(lang, "whoTitle")}</p>
        <p className="who-sub">{t(lang, "whoSub")}</p>
        <p className="who-mapline">{t(lang, "whoMap")}</p>
        <div className="who-grid">
          {["irina", "ruslan"].map((id) => (
            <button key={id} type="button" className={`who-player ${id}`} onClick={() => onPick(id)}>
              <span className="who-letter">{NAMES[id].slice(0, 1)}</span>
              <span>
                <strong>{NAMES[id]}</strong>
                <small>{t(lang, "enter")}</small>
              </span>
            </button>
          ))}
        </div>
        <p className="room-hint">{t(lang, "roomHint")}</p>
      </div>
    </div>
  );
}
