import { useEffect, useMemo, useRef, useState } from "react";
import {
  HOME,
  NAMES,
  PRESETS,
  attentionRank,
  formatDist,
  hasPin,
  kmBetween,
  levelInfo,
  otherOf,
} from "../gameData.js";
import { t, tx } from "../i18n.js";
import { Hearts, Icon } from "../icons.jsx";
import { useMedia } from "../useMedia.js";
import CreateForm from "./CreateForm.jsx";

export default function SidePanel({
  lang,
  me,
  state,
  selected,
  creating,
  picking,
  ghost,
  showPaid,
  busy,
  onSelect,
  onCreate,
  onCloseCreate,
  onPreview,
  onPickMode,
  onCancelPick,
  onSubmit,
  onPass,
  onPay,
  onCancel,
  onRoute,
  routeId,
  routeBusy,
  board,
  onBoard,
  relocating,
  onRelocate,
  onSwitch,
  onShowPaid,
}) {
  const narrow = useMedia("(max-width: 800px)");
  const wide = useMedia("(min-width: 1100px)");
  const [tab, setTab] = useState("open");
  const [sheet, setSheet] = useState(0.5);
  const [sheetDrag, setSheetDrag] = useState(false);
  const pull = useRef(null);
  const ignoreClick = useRef(false);
  const quests = state?.quests || [];
  const selectedQuest =
    selected && selected !== "base" ? quests.find((quest) => quest.id === selected && quest.status !== "cancelled") : null;
  const boardQuests = quests.filter((quest) => (quest.board || "city") === board);

  const open = useMemo(
    () =>
      boardQuests
        .filter((quest) => quest.status === "active" || quest.status === "done")
        .slice()
            .sort((a, b) => {
              const rank = attentionRank(a, me) - attentionRank(b, me);
              if (rank) return rank;
              if (a.createdAt === b.createdAt) return 0;
              return a.createdAt < b.createdAt ? 1 : -1;
            }),
    [boardQuests, me]
  );
  const archive = boardQuests.filter((quest) => quest.status === "paid");
  const hideScores = narrow && (creating || selected);

  useEffect(() => {
    if (!narrow) {
      document.documentElement.style.removeProperty("--sheet");
      return undefined;
    }
    const next = picking || relocating ? 0.26 : sheet;
    document.documentElement.style.setProperty("--sheet", `${Math.round(next * 1000) / 10}vh`);
    return undefined;
  }, [narrow, sheet, picking, relocating]);

  function snapSheet(height, moved) {
    if (!moved) {
      setSheet((value) => (value > 0.7 ? 0.32 : 0.88));
      return;
    }
    setSheet(height < 0.36 ? 0.28 : height > 0.68 ? 0.88 : 0.52);
  }

  function onHandleDown(event) {
    pull.current = { y: event.clientY, h: sheet, pointer: event.pointerId };
    event.currentTarget.setPointerCapture?.(event.pointerId);
    setSheetDrag(true);
  }

  function onHandleMove(event) {
    if (!pull.current || pull.current.pointer !== event.pointerId) return;
    const next = pull.current.h + (pull.current.y - event.clientY) / window.innerHeight;
    setSheet(Math.min(0.92, Math.max(0.22, next)));
  }

  function onHandleUp(event) {
    if (!pull.current || pull.current.pointer !== event.pointerId) return;
    const moved = Math.abs(event.clientY - pull.current.y) > 8;
    const height = pull.current.h + (pull.current.y - event.clientY) / window.innerHeight;
    pull.current = null;
    setSheetDrag(false);
    snapSheet(height, moved);
  }

  function onListDown(event) {
    if (event.target.closest("input, textarea")) return;
    pull.current = { y: event.clientY, h: sheet, pointer: event.pointerId, list: true, top: event.currentTarget.scrollTop, active: false };
  }

  function onListMove(event) {
    const drag = pull.current;
    if (!drag?.list || drag.pointer !== event.pointerId) return;
    const down = event.clientY - drag.y;
    if (!drag.active) {
      if (down < 14 || drag.top > 2) return;
      drag.active = true;
      event.currentTarget.setPointerCapture?.(event.pointerId);
      setSheetDrag(true);
    }
    const next = drag.h - down / window.innerHeight;
    setSheet(Math.min(0.92, Math.max(0.22, next)));
  }

  function onListUp(event) {
    const drag = pull.current;
    if (!drag?.list || drag.pointer !== event.pointerId) return;
    pull.current = null;
    setSheetDrag(false);
    if (!drag.active) return;
    ignoreClick.current = true;
    const height = drag.h - (event.clientY - drag.y) / window.innerHeight;
    snapSheet(height, true);
  }
  const showList = Boolean(state && (wide || (!creating && !selected)));
  const showStage = Boolean(wide && state && (creating || selected));

  const form = (
            <CreateForm
      lang={lang}
      me={me}
      board={board}
      ghost={ghost}
      picking={picking}
      busy={busy}
      onPreview={onPreview}
      onPickMode={onPickMode}
      onCancelPick={onCancelPick}
      onClose={onCloseCreate}
      onSubmit={onSubmit}
    />
  );
  const detail = selectedQuest && (
    <Detail
      lang={lang}
      me={me}
      quest={selectedQuest}
      players={state.players}
      busy={busy}
      onBack={() => onSelect(null)}
      onPass={() => onPass(selectedQuest)}
      onPay={(bonus) => onPay(selectedQuest, bonus)}
      onCancel={() => onCancel(selectedQuest)}
      onRoute={() => onRoute(selectedQuest)}
      routeOn={routeId === selectedQuest.id}
      routeBusy={routeBusy}
      relocating={relocating === selectedQuest.id}
      onRelocate={() => onRelocate(selectedQuest)}
    />
  );

  return (
    <div className={`board${showStage ? " has-stage" : ""}`}>
      <aside className={`panel${creating || selected ? " is-tall" : ""}${picking || relocating ? " is-picking" : ""}${sheetDrag ? " is-dragging" : ""}`}>
        {narrow && !picking && !relocating && (
          <div
            className="sheet-handle"
            role="button"
            tabIndex={0}
            aria-label={t(lang, "sheetUp")}
            onPointerDown={onHandleDown}
            onPointerMove={onHandleMove}
            onPointerUp={onHandleUp}
            onPointerCancel={onHandleUp}
          />
        )}
        {!hideScores && (
          <>
            <div className="panel-top">
              <div>
                <p className="kicker">{t(lang, "kicker")}</p>
                <button type="button" className="text-btn switch" onClick={onSwitch}>
                  {t(lang, "youAre")} {NAMES[me]} · {t(lang, "switch")}
                </button>
              </div>
            </div>
            <div className="scores">
              {["irina", "ruslan"].map((id) => (
                <Score key={id} id={id} hearts={state?.players?.[id]?.hearts || 0} me={me} lang={lang} />
              ))}
            </div>
          </>
        )}

        <div
          className="panel-body"
          onPointerDown={narrow ? onListDown : undefined}
          onPointerMove={narrow ? onListMove : undefined}
          onPointerUp={narrow ? onListUp : undefined}
          onPointerCancel={narrow ? onListUp : undefined}
          onClickCapture={(event) => {
            if (!ignoreClick.current) return;
            ignoreClick.current = false;
            event.preventDefault();
            event.stopPropagation();
          }}
        >
          {!state && <p className="empty">{t(lang, "loading")}</p>}
          {!wide && state && creating && form}
          {!wide && state && !creating && selected === "base" && (
            <BaseCard lang={lang} onBack={() => onSelect(null)} />
          )}
          {!wide && state && !creating && detail}
          {showList && (
            <List
              lang={lang}
              me={me}
              board={board}
              onBoard={onBoard}
              tab={tab}
              setTab={setTab}
              open={open}
              archive={archive}
              showPaid={showPaid}
              busy={busy}
              selected={selected}
              onShowPaid={onShowPaid}
              onSelect={onSelect}
              onQuick={(preset) =>
                onSubmit({
                  assignee: otherOf(me),
                title: preset.title,
                note: preset.note,
                bonus: preset.bonus,
                  icon: preset.icon,
                  hearts: preset.hearts,
                  lat: preset.online ? null : preset.lat,
                  lng: preset.online ? null : preset.lng,
                  place: preset.place,
                  board: preset.board || "city",
                  online: Boolean(preset.online),
                })
              }
            />
          )}
        </div>

        {state && !creating && (wide || !selected) && (
          <footer className="panel-footer">
            <button type="button" className="btn primary" onClick={onCreate}>
              {t(lang, "newQuest")}
            </button>
          </footer>
        )}
      </aside>

      {showStage && (
        <aside className="stage">
          {creating && form}
          {!creating && selected === "base" && <BaseCard lang={lang} onBack={() => onSelect(null)} />}
          {!creating && detail}
        </aside>
      )}
    </div>
  );
}

function Score({ id, hearts, me, lang }) {
  const info = levelInfo(hearts);
  return (
    <div className={`score${me === id ? " is-me" : ""}`}>
      <div className="score-top">
        <i className={`dot dot-${id}`} />
        <b>{NAMES[id]}</b>
        {me === id && <em>{t(lang, "you")}</em>}
        <span className="score-hearts">
          <Icon name="heart" size={14} /> {hearts}
        </span>
      </div>
      <div className="score-level">{t(lang, `level_${info.current.id}`)}</div>
      <div className="bar" aria-hidden="true">
        <span style={{ width: `${info.pct}%` }} />
      </div>
      <p className="fine">
        {info.next
          ? t(lang, "toNext", { n: info.remain, level: t(lang, `level_${info.next.id}`) })
          : t(lang, "maxLevel")}
      </p>
    </div>
  );
}

function List({ lang, me, board, onBoard, tab, setTab, open, archive, showPaid, busy, selected, onShowPaid, onSelect, onQuick }) {
  const rows = tab === "archive" ? archive : open;
  return (
    <div className="list">
      <div className="boards">
        <button type="button" aria-pressed={board === "city"} onClick={() => onBoard("city")}>
          {t(lang, "boardCity")}
        </button>
        <button type="button" aria-pressed={board === "dog"} onClick={() => onBoard("dog")}>
          <Icon name="dog" size={16} />
          {t(lang, "boardDogs")}
        </button>
      </div>
      {tab === "open" && (
        <>
          <div className="how">
            <b>{t(lang, "howTitle")}</b>
            <p>{t(lang, "how1")}</p>
            <p>{t(lang, "how2")}</p>
            <p>{t(lang, "how3")}</p>
          </div>
          <p className="field-label quick-label">{t(lang, "quickAdd")}</p>
          <div className="quick-grid">
            {PRESETS.filter((preset) => (preset.board || "city") === board).map((preset) => (
              <button key={preset.id} type="button" disabled={busy} onClick={() => onQuick(preset)}>
                <span className={`q-badge badge-${preset.icon}`}>
                  <Icon name={preset.icon} size={20} />
                </span>
                <b>{t(lang, `preset_${preset.id}`)}</b>
                <small>{preset.online ? t(lang, "onlineShort") : String(preset.place).split(",")[0]}</small>
              </button>
            ))}
          </div>
        </>
      )}
      <div className="tabs">
        <button type="button" aria-pressed={tab === "open"} onClick={() => setTab("open")}>
          {t(lang, "tabOpen")}
          <span>{open.length}</span>
        </button>
        <button type="button" aria-pressed={tab === "archive"} onClick={() => setTab("archive")}>
          {t(lang, "tabArchive")}
          <span>{archive.length}</span>
        </button>
      </div>
      <label className="check">
        <input type="checkbox" checked={showPaid} onChange={(event) => onShowPaid(event.target.checked)} />
        {t(lang, "archiveOnMap")}
      </label>
      {rows.length === 0 && <p className="empty">{t(lang, tab === "archive" ? "emptyArchive" : "empty")}</p>}
      {rows.map((quest) => {
        const mine =
          (quest.status === "active" && quest.assignee === me) ||
          (quest.status === "done" && quest.creator === me);
        const dist = hasPin(quest) ? formatDist(kmBetween(HOME, quest), lang) : t(lang, "onlineShort");
        return (
          <button
            key={quest.id}
            type="button"
            className={`quest${selected === quest.id ? " is-on" : ""}${mine ? (quest.status === "done" ? " is-pay" : " is-do") : ""}`}
            onClick={() => onSelect(quest.id)}
          >
            <span className={`q-icon tone-${quest.status === "paid" ? "paid" : quest.status === "done" ? "done" : "active"}`}>
              <Icon name={quest.icon} size={20} />
            </span>
            <span className="q-copy">
              <b>{tx(quest.title, lang)}</b>
              <Byline quest={quest} />
              <em>
                {mine && quest.status !== "paid" ? t(lang, "yourMove") : t(lang, `status_${quest.status}`)}
                {" · "}
                {quest.online ? t(lang, "online") : tx(quest.place, lang)}
              </em>
            </span>
            <span className="q-meta">
              <span>{dist}</span>
              <span className="mini-hearts">
                <Icon name="heart" size={13} /> {quest.hearts}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

function Detail({ lang, me, quest, players, busy, onBack, onPass, onPay, onCancel, onRoute, routeOn, routeBusy, relocating, onRelocate }) {
  const [ask, setAsk] = useState(false);
  const [paying, setPaying] = useState(false);
  const [bonus, setBonus] = useState(() => tx(quest.bonus, lang));
  const isDoer = quest.assignee === me;
  const isCreator = quest.creator === me;
  const after = levelInfo((players[quest.assignee]?.hearts || 0) + quest.hearts);
  const before = levelInfo(players[quest.assignee]?.hearts || 0);

  useEffect(() => {
    setAsk(false);
    setPaying(false);
  }, [quest.id, quest.status]);

  return (
    <article className="detail">
      <button type="button" className="back" onClick={onBack}>
        ← {t(lang, "back")}
      </button>
      <div className={`detail-icon tone-${quest.status === "paid" ? "paid" : quest.status === "done" ? "done" : "active"}`}>
        <Icon name={quest.icon} size={28} />
      </div>
      {quest.status === "paid" && <span className="stamp">{t(lang, "status_paid")}</span>}
      <p className="status-line">{t(lang, `status_${quest.status}`)}</p>
      <h2>{tx(quest.title, lang)}</h2>
      <Byline quest={quest} />
      {quest.online ? (
        <p className="place">{t(lang, "online")}</p>
      ) : (
        <>
          <p className="place">{tx(quest.place, lang)}</p>
          <p className="dist">{t(lang, "fromBase", { dist: formatDist(kmBetween(HOME, quest), lang) })}</p>
        </>
      )}
      {!quest.online && (
        <button type="button" className={`btn ghost route-btn${routeOn ? " is-on" : ""}`} disabled={routeBusy} onClick={onRoute}>
          {routeBusy ? t(lang, "routeBuilding") : routeOn ? t(lang, "routeHide") : t(lang, "route")}
        </button>
      )}
      {!quest.online && quest.status !== "paid" && (
        <button type="button" className={`btn ghost${relocating ? " route-btn is-on" : ""}`} onClick={onRelocate}>
          {relocating ? t(lang, "doneMove") : t(lang, "relocate")}
        </button>
      )}
      {!quest.online && quest.status !== "paid" && <p className="drag-hint">{t(lang, "dragHint")}</p>}
      {quest.online && <p className="drag-hint">{t(lang, "onlineNote")}</p>}
      {tx(quest.note, lang) && <p className="note">{tx(quest.note, lang)}</p>}
      <p className="appreciate">
        <Hearts n={quest.hearts} size={18} />
        <span>{t(lang, "appreciate", { name: NAMES[quest.creator] })}</span>
      </p>
      {tx(quest.bonus, lang) && quest.status !== "done" && (
        <p className="bonus-line">
          {t(lang, "bonus")}: {tx(quest.bonus, lang)}
        </p>
      )}

      <div className="sticky-actions">
        {quest.status === "active" && isDoer && !ask && (
          <button type="button" className="btn primary" disabled={busy} onClick={() => setAsk(true)}>
            {t(lang, "pass")}
          </button>
        )}
        {quest.status === "active" && isDoer && ask && (
          <Confirm
            lang={lang}
            text={t(lang, "passAsk")}
            busy={busy}
            onYes={onPass}
            onNo={() => setAsk(false)}
          />
        )}
        {quest.status === "active" && isCreator && <p className="wait">{t(lang, "waitDoer", { name: NAMES[quest.assignee] })}</p>}

        {quest.status === "done" && isDoer && <p className="wait">{t(lang, "waitPay", { name: NAMES[quest.creator] })}</p>}
        {quest.status === "done" && isCreator && !paying && (
          <button
            type="button"
            className="btn gold"
            disabled={busy}
            onClick={() => {
              setBonus(tx(quest.bonus, lang));
              setPaying(true);
            }}
          >
            {t(lang, "pay")}
          </button>
        )}
        {quest.status === "done" && isCreator && paying && (
          <div className="payout">
            <p className="field-label">{t(lang, "payTitle")}</p>
            <Hearts n={quest.hearts} size={26} />
            <p>{t(lang, "payPreview", { n: quest.hearts, name: NAMES[quest.assignee] })}</p>
            {after.current.id !== before.current.id && (
              <p className="level-tease">{t(lang, "willLevel", { level: t(lang, `level_${after.current.id}`) })}</p>
            )}
            <label>
              {t(lang, "bonus")}
              <input value={bonus} maxLength={80} placeholder={t(lang, "bonusPh")} onChange={(event) => setBonus(event.target.value)} />
            </label>
            <p className="fine">{t(lang, "heartsLock")}</p>
            <button type="button" className="btn gold" disabled={busy} onClick={() => onPay(bonus.trim())}>
              {t(lang, "pay")}
            </button>
          </div>
        )}

        {quest.status === "paid" && (
          <p className="paid-line">{t(lang, "paidLine", { n: quest.hearts, name: NAMES[quest.assignee] })}</p>
        )}

        {isCreator && quest.status !== "paid" && !paying && (
          ask ? null : (
            <CancelRow lang={lang} busy={busy} onCancel={onCancel} />
          )
        )}
      </div>
    </article>
  );
}

function CancelRow({ lang, busy, onCancel }) {
  const [ask, setAsk] = useState(false);
  if (!ask) {
    return (
      <button type="button" className="btn ghost danger" disabled={busy} onClick={() => setAsk(true)}>
        {t(lang, "cancel")}
      </button>
    );
  }
  return <Confirm lang={lang} text={t(lang, "cancelAsk")} busy={busy} onYes={onCancel} onNo={() => setAsk(false)} />;
}

function Confirm({ lang, text, busy, onYes, onNo }) {
  return (
    <div className="confirm">
      <p>{text}</p>
      <div className="row">
        <button type="button" className="btn primary" disabled={busy} onClick={onYes}>
          {t(lang, "yes")}
        </button>
        <button type="button" className="btn ghost" disabled={busy} onClick={onNo}>
          {t(lang, "no")}
        </button>
      </div>
    </div>
  );
}

function BaseCard({ lang, onBack }) {
  return (
    <article className="detail">
      <button type="button" className="back" onClick={onBack}>
        ← {t(lang, "back")}
      </button>
      <div className="detail-icon tone-base">
        <Icon name="home" size={26} />
      </div>
      <p className="status-line">{t(lang, "base")}</p>
      <h2>{HOME.place}</h2>
      <p className="note">{t(lang, "baseNote")}</p>
    </article>
  );
}

function Byline({ quest }) {
  return (
    <p className="byline">
      <i className={`dot dot-${quest.creator}`} />
      {NAMES[quest.creator]}
      <span>→</span>
      <i className={`dot dot-${quest.assignee}`} />
      {NAMES[quest.assignee]}
    </p>
  );
}
