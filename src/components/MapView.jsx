import { useEffect, useMemo, useRef, useState } from "react";
import { CircleMarker, MapContainer, Marker, Polyline, TileLayer, useMap, useMapEvents, ZoomControl } from "react-leaflet";
import L from "leaflet";
import { HOME } from "../gameData.js";
import { t, tx } from "../i18n.js";
import { svg } from "../icons.jsx";

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[char]));
}

function pinHtml({ icon, tone, hot, selected, label }) {
  const named = label ? " has-label" : "";
  const caption = label ? `<div class="pin-label">${escapeHtml(label)}</div>` : "";
  return `<div class="pin tone-${tone}${named}${hot ? " is-hot" : ""}${selected ? " is-selected" : ""}">${caption}<div class="pin-disc">${svg(
    icon
  )}</div><div class="pin-tail"></div></div>`;
}

function makeIcon(opts) {
  const labeled = Boolean(opts.label);
  return L.divIcon({
    className: "pin-icon",
    html: pinHtml(opts),
    iconSize: labeled ? [132, 74] : [40, 50],
    iconAnchor: labeled ? [66, 72] : [20, 50],
  });
}

function BindMap({ mapRef }) {
  const map = useMap();
  useEffect(() => {
    mapRef.current = map;
    const onResize = () => map.invalidateSize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [map, mapRef]);
  return null;
}

function FitOnce({ points, layoutKey }) {
  const map = useMap();
  const last = useRef("");
  useEffect(() => {
    if (points.length < 2 || last.current === layoutKey) return undefined;
    const snapshot = points;
    const timer = window.setTimeout(() => {
      last.current = layoutKey;
      const narrow = window.innerWidth < 800;
      map.invalidateSize();
      map.fitBounds(L.latLngBounds(snapshot), {
        paddingTopLeft: [28, narrow ? 96 : 36],
        paddingBottomRight: [28, narrow ? 230 : 36],
        maxZoom: 13,
      });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [map, points, layoutKey]);
  return null;
}

function FlyTo({ focus }) {
  const map = useMap();
  useEffect(() => {
    if (!focus) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const zoom = 16;
    let latlng = L.latLng(focus.lat, focus.lng);
    if (window.innerWidth < 800) {
      const point = map.project(latlng, zoom);
      point.y += 150;
      latlng = map.unproject(point, zoom);
    }
    map.flyTo(latlng, zoom, { duration: reduce ? 0 : 0.65 });
  }, [map, focus?.id]);
  return null;
}

function FitRoute({ route }) {
  const map = useMap();
  const seen = useRef("");
  useEffect(() => {
    if (!route?.coords?.length) {
      seen.current = "";
      return;
    }
    if (seen.current === route.questId) return undefined;
    const id = route.questId;
    const coords = route.coords;
    const narrow = window.innerWidth < 800;
    const timer = window.setTimeout(() => {
      seen.current = id;
      map.invalidateSize();
      map.fitBounds(L.latLngBounds(coords), {
        paddingTopLeft: [36, narrow ? 150 : 90],
        paddingBottomRight: [48, narrow ? 240 : 80],
        maxZoom: 16,
      });
    }, 40);
    return () => window.clearTimeout(timer);
  }, [map, route]);
  return null;
}

function FlyGhost({ ghost }) {
  const map = useMap();
  useEffect(() => {
    if (!ghost || ghost.source === "map") return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    map.flyTo([ghost.lat, ghost.lng], Math.max(map.getZoom(), 15), { duration: reduce ? 0 : 0.55 });
  }, [map, ghost]);
  return null;
}

function MoveTap({ active, skipRef, onPlace }) {
  useMapEvents({
    click(event) {
      if (!active || Date.now() < skipRef.current) return;
      onPlace({ lat: event.latlng.lat, lng: event.latlng.lng });
    },
  });
  return null;
}

function PickLayer({ picking, onPick }) {
  const map = useMap();
  useMapEvents({
    click(event) {
      if (!picking) return;
      onPick({ lat: event.latlng.lat, lng: event.latlng.lng });
    },
  });
  useEffect(() => {
    map.getContainer().classList.toggle("is-picking", picking);
    return () => map.getContainer().classList.remove("is-picking");
  }, [map, picking]);
  return null;
}

function ZoomListener({ onZoom }) {
  const map = useMap();
  useEffect(() => {
    const send = () => onZoom(map.getZoom());
    send();
    map.on("zoomend", send);
    return () => map.off("zoomend", send);
  }, [map, onZoom]);
  return null;
}

export default function MapView({
  mapRef,
  points,
  layoutKey,
  quests,
  selected,
  me,
  lang,
  ghost,
  picking,
  focus,
  mePos,
  route,
  relocating,
  onSelect,
  onPick,
  onMove,
}) {
  const skipClick = useRef(0);
  const [zoom, setZoom] = useState(12);
  const homeIcon = useMemo(
    () =>
      makeIcon({
        icon: "home",
        tone: "base",
        hot: false,
        selected: selected === "base",
        label: zoom >= 13 || selected === "base" ? t(lang, "base") : "",
      }),
    [selected, zoom, lang]
  );
  const ghostIcon = useMemo(() => makeIcon({ icon: "pin", tone: "ghost", hot: false, selected: true }), []);

  return (
    <MapContainer
      center={[48.148, 17.14]}
      zoom={12}
      minZoom={4}
      maxZoom={18}
      zoomControl={false}
      style={{ height: "100%", width: "100%" }}
    >
      <TileLayer
        attribution='&copy; OpenStreetMap'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        maxZoom={19}
      />
      <ZoomControl position="bottomright" />
      <BindMap mapRef={mapRef} />
      <ZoomListener onZoom={setZoom} />
      <FitOnce points={points} layoutKey={layoutKey} />
      <FlyTo focus={focus} />
      <FlyGhost ghost={ghost} />
      <FitRoute route={route} />
      <PickLayer picking={picking} onPick={onPick} />
      <MoveTap
        active={Boolean(relocating) && !picking}
        skipRef={skipClick}
        onPlace={(pin) => {
          const quest = quests.find((item) => item.id === relocating);
          if (quest) onMove?.(quest, pin);
        }}
      />
      {route?.coords?.length > 1 && (
        <>
          <Polyline
            positions={route.coords}
            pathOptions={{
              color: "#ff3d78",
              weight: 8,
              opacity: 0.92,
              lineCap: "round",
              lineJoin: "round",
              dashArray: route.profile === "straight" ? "10 12" : null,
            }}
          />
          <Polyline
            positions={route.coords}
            pathOptions={{
              color: "#ffe7a3",
              weight: 3,
              opacity: 0.95,
              lineCap: "round",
              lineJoin: "round",
              dashArray: route.profile === "straight" ? "10 12" : null,
            }}
          />
        </>
      )}
      <Marker
        position={[HOME.lat, HOME.lng]}
        icon={homeIcon}
        zIndexOffset={selected === "base" ? 700 : 40}
        eventHandlers={{
          click: (event) => {
            L.DomEvent.stopPropagation(event);
            if (picking) {
              onPick({ lat: HOME.lat, lng: HOME.lng, place: HOME.place });
              return;
            }
            onSelect("base");
          },
        }}
      />
      {quests.map((quest) => (
        <QuestMarker
          key={quest.id}
          quest={quest}
          selected={selected === quest.id}
          label={zoom >= 13 || selected === quest.id ? tx(quest.title, lang) : ""}
          hot={(quest.status === "active" && quest.assignee === me) || (quest.status === "done" && quest.creator === me)}
          picking={picking}
          draggable={Boolean(onMove) && !picking && quest.status !== "paid"}
          onSelect={onSelect}
          onPick={onPick}
          onMove={onMove}
          onDragged={() => {
            skipClick.current = Date.now() + 700;
          }}
        />
      ))}
      {ghost && <Marker position={[ghost.lat, ghost.lng]} icon={ghostIcon} zIndexOffset={900} interactive={false} />}
      {mePos && (
        <>
          <CircleMarker
            center={[mePos.lat, mePos.lng]}
            radius={16}
            pathOptions={{ color: "#5b93ff", weight: 0, fillColor: "#5b93ff", fillOpacity: 0.22 }}
          />
          <CircleMarker
            center={[mePos.lat, mePos.lng]}
            radius={8}
            pathOptions={{ color: "#ffffff", weight: 2, fillColor: "#5b93ff", fillOpacity: 1 }}
          />
        </>
      )}
    </MapContainer>
  );
}

function QuestMarker({ quest, selected, label, hot, picking, draggable, onSelect, onPick, onMove, onDragged }) {
  const [dragging, setDragging] = useState(false);
  const markerRef = useRef(null);
  const icon = useMemo(
    () =>
      makeIcon({
        icon: quest.icon,
        tone: quest.status === "paid" ? "paid" : quest.status === "done" ? "done" : "active",
        hot,
        selected,
        label,
      }),
    [quest.icon, quest.status, hot, selected, label]
  );
  useEffect(() => {
    const marker = markerRef.current;
    const el = marker?.getElement?.();
    const map = marker?._map;
    if (!el || !map || !draggable) return undefined;
    const holdMap = () => map.dragging?.disable();
    const freeMap = () => map.dragging?.enable();
    el.addEventListener("touchstart", holdMap, { passive: true });
    el.addEventListener("touchend", freeMap);
    el.addEventListener("touchcancel", freeMap);
    return () => {
      el.removeEventListener("touchstart", holdMap);
      el.removeEventListener("touchend", freeMap);
      el.removeEventListener("touchcancel", freeMap);
      freeMap();
    };
  }, [draggable, icon]);
  return (
    <Marker
      ref={markerRef}
      position={[quest.lat, quest.lng]}
      icon={icon}
      draggable={draggable}
      autoPan
      zIndexOffset={dragging ? 1000 : selected ? 800 : quest.status === "done" ? 300 : 120}
      eventHandlers={{
        click: (event) => {
          L.DomEvent.stopPropagation(event);
          if (picking) {
            onPick({ lat: quest.lat, lng: quest.lng, place: typeof quest.place === "string" ? quest.place : "" });
            return;
          }
          onSelect(quest.id);
        },
        dragstart: () => setDragging(true),
        dragend: (event) => {
          setDragging(false);
          onDragged?.();
          const next = event.target.getLatLng();
          if (Math.abs(next.lat - quest.lat) < 0.00001 && Math.abs(next.lng - quest.lng) < 0.00001) return;
          onMove?.(quest, { lat: next.lat, lng: next.lng });
        },
      }}
    />
  );
}
