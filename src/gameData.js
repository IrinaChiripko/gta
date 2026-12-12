export const HOME = {
  lat: 48.1523121,
  lng: 17.1930355,
  place: "Podpriehradná 15, Hrušov",
};

export const NAMES = {
  irina: "Irina",
  ruslan: "Ruslan",
};

export const VIEWS = {
  base: { center: [HOME.lat, HOME.lng], zoom: 16 },
  city: { center: [48.148, 17.14], zoom: 12 },
  europe: { center: [48.15, 17.14], zoom: 5 },
};

export const LEVELS = [
  { id: "npc", min: 0 },
  { id: "runner", min: 3 },
  { id: "local", min: 6 },
  { id: "partner", min: 10 },
  { id: "authority", min: 16 },
  { id: "legend", min: 24 },
];

export const ICONS = [
  "parcel",
  "dog",
  "coffee",
  "cart",
  "flower",
  "pill",
  "trash",
  "castle",
  "walk",
  "film",
  "food",
  "gift",
  "home",
  "star",
  "pin",
  "heart",
];

const text = (ru, en, sk) => ({ ru, en, sk });

export const PRESETS = [
  {
    id: "coffee",
    icon: "coffee",
    hearts: 1,
    lat: 48.15669,
    lng: 17.18286,
    place: "Cafe Odeur, Na piesku",
    title: text("Принести кофе", "Bring coffee", "Donesť kávu"),
    note: text(
      "Большой капучино. Можно с собой.",
      "A large cappuccino. To go is fine.",
      "Veľké cappuccino. Môže byť so sebou."
    ),
    bonus: "",
  },
  {
    id: "groceries",
    icon: "cart",
    hearts: 2,
    lat: 48.15925,
    lng: 17.17396,
    place: "Lidl, Ružinovská",
    title: text("Сходить за продуктами", "Get the groceries", "Nakúpiť potraviny"),
    note: text(
      "Молоко, хлеб и что-нибудь к ужину.",
      "Milk, bread, and something for dinner.",
      "Mlieko, chlieb a niečo k večeri."
    ),
    bonus: "",
  },
  {
    id: "flowers",
    icon: "flower",
    hearts: 2,
    lat: 48.1439653,
    lng: 17.1908815,
    place: "Kvetinárstvo, Rebarborová",
    title: text("Купить цветы", "Bring flowers", "Kúpiť kvety"),
    note: text(
      "Любой живой букет. Повод не нужен.",
      "Any bunch that's actually alive. No occasion needed.",
      "Hocijaká živá kytica. Netreba zámienku."
    ),
    bonus: "",
  },
  {
    id: "pharmacy",
    icon: "pill",
    hearts: 1,
    lat: 48.1628854,
    lng: 17.1777934,
    place: "Lekáreň Pharmatop, Galvaniho",
    title: text("Зайти в аптеку", "Pharmacy run", "Zájsť do lekárne"),
    note: text(
      "То, что дома уже кончилось.",
      "Whatever we've run out of at home.",
      "To, čo doma došlo."
    ),
    bonus: "",
  },
  {
    id: "trash",
    icon: "trash",
    hearts: 1,
    lat: 48.15262,
    lng: 17.19304,
    place: "Podpriehradná 15, Hrušov",
    title: text("Вынести мусор", "Take out the trash", "Vyniesť odpadky"),
    note: text("Оба бака. Крышку закрыть.", "Both bins. Close the lid.", "Obe nádoby. Veko zavrieť."),
    bonus: "",
  },
  {
    id: "castle",
    icon: "castle",
    hearts: 3,
    lat: 48.1425867,
    lng: 17.1004695,
    place: "Bratislavský hrad",
    title: text("Свидание у замка", "Date at the castle", "Rande na hrade"),
    note: text(
      "Свидание. Телефон — только чтобы открыть карту.",
      "A date. The phone is only for this map.",
      "Rande. Telefón len na túto mapu."
    ),
    bonus: text("ужин", "dinner out", "večera vonku"),
  },
  {
    id: "walk",
    icon: "walk",
    hearts: 2,
    lat: 48.1396252,
    lng: 17.1253495,
    place: "Nábrežie M. R. Štefánika",
    title: text("Прогулка по набережной", "Walk on the embankment", "Prechádzka po nábreží"),
    note: text(
      "Дойти до набережной у Eurovea и просто походить.",
      "Get to the Eurovea riverside and just walk.",
      "Dôjsť na nábrežie pri Eurovea a len sa prejsť."
    ),
    bonus: text("мороженое", "ice cream", "zmrzlina"),
  },
  {
    id: "movie",
    icon: "film",
    hearts: 2,
    lat: 48.152,
    lng: 17.1932,
    place: "Podpriehradná 15, Hrušov",
    title: text("Выбрать кино на вечер", "Pick tonight's film", "Vybrať film na večer"),
    note: text(
      "Один берёт плед. Второй выбирает фильм.",
      "One of you brings the blanket. The other picks the film.",
      "Jeden donesie deku. Druhý vyberie film."
    ),
    bonus: text("вечер без посуды", "a night off the dishes", "večer bez riadu"),
  },
  {
    id: "dogwalk",
    board: "dog",
    icon: "dog",
    hearts: 2,
    lat: 48.1475111,
    lng: 17.1921968,
    place: "Lesopark Vrakuňa",
    title: text("Выгулять собаку", "Walk the dog", "Vyviesť psa"),
    note: text(
      "До лесопарка и обратно. Поводок и пакет с собой.",
      "Out to the woods and back. Bring the leash and a bag.",
      "Do lesoparku a späť. Vodítko a vrecko so sebou."
    ),
    bonus: "",
  },
  {
    id: "dogvet",
    board: "dog",
    icon: "dog",
    hearts: 2,
    lat: 48.1508868,
    lng: 17.2019139,
    place: "Veterina Vrakuňa, Hradská",
    title: text("Зайти к ветеринару", "Stop at the vet", "Zájsť k veterinárovi"),
    note: text(
      "Проверить, что всё спокойно. Если очередь — написать.",
      "Check that everything's fine. If there's a queue, send a text.",
      "Skontrolovať, že je všetko v poriadku. Ak je rad, napísať."
    ),
    bonus: "",
  },
  {
    id: "dogfood",
    board: "dog",
    online: true,
    icon: "dog",
    hearts: 1,
    place: "",
    title: text("Заказать корм", "Order the dog food", "Objednať granule"),
    note: text(
      "Онлайн-заказ, на карте его нет. Тот же корм, что в прошлый раз.",
      "An online order, so it stays off the map. The same food as last time.",
      "Online objednávka, na mape nie je. Tie isté granule ako minule."
    ),
    bonus: "",
  },
  {
    id: "dogtoy",
    board: "dog",
    online: true,
    icon: "dog",
    hearts: 1,
    place: "",
    title: text("Заказать игрушку", "Order a toy", "Objednať hračku"),
    note: text(
      "Что-нибудь, что можно грызть. Доставка домой, без точки на карте.",
      "Something chewable. Delivered home, no pin on the map.",
      "Niečo na hryzenie. Doručenie domov, bez bodu na mape."
    ),
    bonus: "",
  },
];

const STARTER = [
  ["coffee", "irina", "ruslan"],
  ["groceries", "irina", "ruslan"],
  ["flowers", "irina", "ruslan"],
  ["pharmacy", "irina", "ruslan"],
  ["trash", "irina", "ruslan"],
  ["castle", "irina", "ruslan"],
  ["walk", "irina", "ruslan"],
  ["movie", "ruslan", "irina"],
  ["dogwalk", "irina", "ruslan"],
  ["dogvet", "irina", "ruslan"],
  ["dogfood", "ruslan", "irina"],
  ["dogtoy", "irina", "ruslan"],
];

export function freshState() {
  const byId = Object.fromEntries(PRESETS.map((preset) => [preset.id, preset]));
  return {
    rev: 1,
    players: {
      irina: { hearts: 0 },
      ruslan: { hearts: 0 },
    },
    quests: STARTER.map(([id, creator, assignee]) => {
      const preset = byId[id];
      return {
        id,
        icon: preset.icon,
        hearts: preset.hearts,
        lat: preset.online ? null : preset.lat,
        lng: preset.online ? null : preset.lng,
        place: preset.place,
        board: preset.board || "city",
        online: Boolean(preset.online),
        title: preset.title,
        note: preset.note,
        bonus: preset.bonus,
        creator,
        assignee,
        status: "active",
        createdAt: "2026-12-11T12:00:00.000Z",
        doneAt: null,
        paidAt: null,
      };
    }),
  };
}

export function otherOf(id) {
  return id === "irina" ? "ruslan" : "irina";
}

export function hasPin(quest) {
  return Boolean(quest && !quest.online && Number.isFinite(quest.lat) && Number.isFinite(quest.lng));
}

export function kmBetween(a, b) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function formatDist(km, lang) {
  const meters = lang === "ru" ? "м" : "m";
  const kilos = lang === "ru" ? "км" : "km";
  if (km < 1) {
    const rounded = Math.max(20, Math.round((km * 1000) / 10) * 10);
    return `${rounded} ${meters}`;
  }
  const value = km < 10 ? km.toFixed(1) : String(Math.round(km));
  return `${value} ${kilos}`;
}

export function levelInfo(hearts) {
  let index = 0;
  for (let i = 0; i < LEVELS.length; i += 1) {
    if (hearts >= LEVELS[i].min) index = i;
  }
  const current = LEVELS[index];
  const next = LEVELS[index + 1] || null;
  const span = next ? next.min - current.min : 1;
  const have = hearts - current.min;
  const pct = next ? Math.max(0, Math.min(100, (have / span) * 100)) : 100;
  return { current, next, pct, remain: next ? next.min - hearts : 0 };
}

export function attentionRank(quest, me) {
  if (quest.status === "done" && quest.creator === me) return 0;
  if (quest.status === "active" && quest.assignee === me) return 1;
  if (quest.status === "active") return 2;
  if (quest.status === "done") return 3;
  return 4;
}
