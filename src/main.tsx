/// <reference types="vite/client" />
import { useState, useEffect, useRef, useMemo, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { get, set } from "idb-keyval";
import {
  Leaf,
  LayoutDashboard,
  BookOpen,
  ChartNoAxesColumn,
  Utensils,
  Dumbbell,
  Timer,
  TrendingUp,
  Goal,
  Settings2,
  Plus,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Flame,
  Target,
  Apple,
  Footprints,
  GlassWater,
  Moon,
  Sunrise,
  Sun,
  Cherry,
  X,
  Search,
  ScanBarcode,
  ArrowRight,
  Trash2,
  Copy,
  Check,
  Menu,
  Minus,
  Pencil,
  Activity,
  Salad,
  Ellipsis,
  Sparkles,
  Camera as CameraIcon,
} from "lucide-react";
import {
  analyzeMealPhoto,
  compressPhoto,
  type AIProvider,
  type ScannedFood,
} from "./ai";
import {
  initial,
  schema,
  day,
  shift,
  summary,
  round,
  total,
  labels,
  unit,
  localSearch,
  online,
  streak,
  exportCSV,
  restore,
  type State,
  type Food,
  type Item,
} from "./model.ts";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/manrope";
import "./style.css";
const pages = [
  "Overview",
  "Food diary",
  "Nutrition",
  "My foods",
  "Exercise",
  "Fasting",
  "Progress",
  "Reports",
  "Goals",
  "Settings",
];
const icons = [
  LayoutDashboard,
  BookOpen,
  Salad,
  Utensils,
  Dumbbell,
  Timer,
  TrendingUp,
  ChartNoAxesColumn,
  Goal,
  Settings2,
];
const weekdays = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
const nowTime = () => new Date().toTimeString().slice(0, 5);
const pretty = (s: string) =>
  new Date(s + "T12:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
const interval = (ms: number) =>
  [3600, 60, 1]
    .map((v, i) =>
      String(
        Math.floor(Math.max(0, ms) / 1000 / v) % (i ? 60 : Infinity),
      ).padStart(2, "0"),
    )
    .join(":");
function Bar({ value, color }: { value: number; color?: string }) {
  return (
    <div className="bar">
      <i
        style={{ width: Math.min(100, value * 100) + "%", background: color }}
      />
    </div>
  );
}
function Field({
  label,
  id,
  value = "",
  min = 0,
  max = 100000,
  step = "any",
  type = "number",
  required = false,
}: {
  label: string;
  id: string;
  value?: string | number;
  min?: number;
  max?: number;
  step?: string;
  type?: string;
  required?: boolean;
}) {
  return (
    <label>
      {label}
      <input
        name={id}
        type={type}
        min={type === "number" ? min : undefined}
        max={type === "number" ? max : undefined}
        step={step}
        defaultValue={value}
        required={required}
        maxLength={200}
      />
    </label>
  );
}
function Form({
  children,
  save,
  text = "Save",
}: {
  children: ReactNode;
  save: (v: Record<string, string>) => void;
  text?: string;
}) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save(
          Object.fromEntries(new FormData(e.currentTarget)) as Record<
            string,
            string
          >,
        );
      }}
    >
      {children}
      <button className="primary">
        <Check /> {text}
      </button>
    </form>
  );
}
function Camera({ found }: { found: (code: string) => void }) {
  const ref = useRef<HTMLVideoElement>(null),
    [error, fail] = useState(false);
  useEffect(() => {
    let done = false,
      stop = () => {};
    import("@zxing/browser")
      .then(async ({ BrowserMultiFormatReader }) => {
        if (done) return;
        const controls =
          await new BrowserMultiFormatReader().decodeFromVideoDevice(
            undefined,
            ref.current!,
            (result) => {
              if (
                result &&
                !done &&
                /^\d{8}$|^\d{12,14}$/.test(result.getText())
              ) {
                done = true;
                found(result.getText());
                stop();
              }
            },
          );
        stop = () => controls.stop();
        if (done) stop();
      })
      .catch(() => fail(true));
    return () => {
      done = true;
      stop();
    };
  }, []);
  return error ? (
    <p>
      Camera unavailable. Use manual entry or allow camera access on HTTPS or
      localhost.
    </p>
  ) : (
    <video muted playsInline ref={ref} />
  );
}
function Art({ i }: { i: number }) {
  return (
    <svg
      className="art"
      viewBox="0 0 240 90"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {i === 0 ? (
        <>
          <path fill="#bfdef9" d="M0 47 Q60 74 120 41 T240 36V90H0" />
          <path fill="#96ccfb" d="M0 58 Q65 31 135 60 T240 45V90H0" />
          <path fill="#69b4f4" d="M0 69 Q50 89 125 63 T240 66V90H0" />
        </>
      ) : i === 1 ? (
        <>
          <circle cx="195" cy="36" r="20" fill="#ffce7b" />
          <path fill="#a6ddc4" d="M0 77L60 47 86 58 145 22 240 75V90H0" />
          <path fill="#74c4a4" d="M0 60L44 40 108 75 195 46 240 59V90H0" />
          <path fill="#40a98a" d="M0 76Q60 60 140 78L240 56V90H0" />
        </>
      ) : (
        <>
          <path
            fill="#b4a0e2"
            d="M191 10a23 23 0 1 0 28 30 24 24 0 0 1-28-30"
          />
          {[
            [143, 37],
            [223, 15],
            [163, 12],
            [71, 58],
          ].map(([x, y]) => (
            <path
              key={x}
              transform={"translate(" + x + " " + y + ")"}
              fill="#ae95da"
              d="M0 -7L2 -2 7 0 2 2 0 7 -2 2 -7 0 -2 -2Z"
            />
          ))}
          <path fill="#d6c9f7" d="M0 70Q50 40 123 66T240 61V90H0" />
          <path fill="#bda8ef" d="M0 78Q60 90 145 69T240 74V90H0" />
        </>
      )}
    </svg>
  );
}
function App({ start, db }: { start: State; db: Food[] }) {
  const [s, update] = useState(start),
    [date, setDate] = useState(day()),
    [page, go] = useState(0),
    [menu, toggle] = useState(false),
    [modal, show] = useState(""),
    [msg, notify] = useState(""),
    [err, fail] = useState(""),
    [now, tick] = useState(Date.now());
  const [meal, pick] = useState(0),
    [q, query] = useState(""),
    [remote, results] = useState<Food[]>([]),
    [status, loading] = useState(""),
    [cam, scan] = useState(false),
    [selected, select] = useState<Food>(),
    [qty, count] = useState("1"),
    [scale, portion] = useState(1),
    [parts, ingredients] = useState<Item[]>([]),
    [kind, build] = useState(""),
    [servings, divide] = useState("1"),
    [title, name] = useState(""),
    [edit, index] = useState(-1);
  const [metric, measure] = useState(0),
    [range, span] = useState(7),
    [weekday, choose] = useState(""),
    [percent, mode] = useState(false),
    [strength, lift] = useState(false),
    [hours, duration] = useState("16");
  const [theme, setTheme] = useState<"system" | "light" | "dark">(() => {
    const saved = localStorage.getItem("nourish-theme");
    return saved === "light" || saved === "dark" ? saved : "system";
  });
  const [aiProvider, setAiProvider] = useState<AIProvider>(() =>
    localStorage.getItem("nourish-ai-provider") === "openai"
      ? "openai"
      : "gemini",
  );
  const [aiKey, setAiKey] = useState(
    () => localStorage.getItem("nourish-ai-key") ?? "",
  );
  const [aiDraftKey, setAiDraftKey] = useState("");
  const [aiConfigOpen, setAiConfigOpen] = useState(false);
  const [aiPhoto, setAiPhoto] = useState<{
    base64: string;
    mimeType: string;
    dataUrl: string;
  } | null>(null);
  const [aiHint, setAiHint] = useState("");
  const [aiItems, setAiItems] = useState<ScannedFood[]>([]);
  const [aiNote, setAiNote] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [aiErr, setAiErr] = useState("");
  const [sysDark, setSysDark] = useState(
    () => window.matchMedia("(prefers-color-scheme: dark)").matches,
  );
  const dark = theme === "dark" || (theme === "system" && sysDark);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = (e: MediaQueryListEvent) => setSysDark(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  useEffect(() => {
    localStorage.setItem("nourish-theme", theme);
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", dark ? "#0e1513" : "#10775e");
  }, [theme, dark]);
  const dialog = useRef<HTMLDialogElement>(null),
    request = useRef(0);
  const { foods, n, workouts, goal, burn, left, log } = summary(s, date);
  const active = s.fasts.find((f) => !f.end);
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(id);
  }, [active]);
  useEffect(() => {
    if (msg) {
      const id = setTimeout(() => notify(""), 2800);
      return () => clearTimeout(id);
    }
  }, [msg]);
  useEffect(() => {
    if (modal) {
      dialog.current?.showModal();
      dialog.current?.scrollTo(0, 0);
    } else dialog.current?.close();
    scan(false);
  }, [modal]);
  function close() {
    calculate([]);
    show("");
    build("");
    index(-1);
    request.current++;
  }
  async function save(patch: Partial<State>, message = "Saved") {
    try {
      const next = schema.parse({ ...s, ...patch });
      try {
        await set("nourish", next);
      } catch {
        fail("Storage failed. Free browser storage or export a backup.");
        alert("Could not save. Check available browser storage.");
        return;
      }
      fail("");
      update(next);
      close();
      notify(message);
    } catch {
      alert(
        "Check the entered values. Use valid, positive quantities and names.",
      );
    }
  }
  function record(patch: Partial<typeof log>) {
    save({ daysLog: { ...s.daysLog, [date]: { ...log, ...patch } } });
  }
  function navigate(i: number) {
    go(i);
    toggle(false);
    close();
    window.scrollTo(0, 0);
  }
  function search(m = meal) {
    pick(m);
    index(-1);
    query("");
    results([]);
    loading("");
    show("Log food");
  }
  function openAIScan(m = meal) {
    pick(m);
    setAiPhoto(null);
    setAiItems([]);
    setAiNote("");
    setAiErr("");
    setAiHint("");
    setAiDraftKey(aiKey);
    setAiConfigOpen(!aiKey);
    show("AI photo scan");
  }
  async function runAIAnalysis(
    photo = aiPhoto,
    provider = aiProvider,
    key = aiKey,
    hint = aiHint,
  ) {
    if (!photo) return;
    if (!key.trim()) {
      setAiConfigOpen(true);
      setAiErr("Add your Gemini or OpenAI API key first.");
      return;
    }
    setAiBusy(true);
    setAiErr("");
    setAiNote("");
    try {
      const res = await analyzeMealPhoto({
        base64: photo.base64,
        mimeType: photo.mimeType,
        provider,
        apiKey: key,
        hint,
      });
      setAiItems(res.items);
      setAiNote(res.note ?? "");
      if (!res.items.length && !res.note)
        setAiNote("No food items detected. Try a clearer photo or add a note.");
    } catch (e) {
      setAiErr((e as Error).message || "Could not analyze photo.");
    } finally {
      setAiBusy(false);
    }
  }
  async function handleAIPhoto(file?: File) {
    if (!file) return;
    setAiErr("");
    setAiItems([]);
    setAiNote("");
    try {
      const compressed = await compressPhoto(file);
      setAiPhoto(compressed);
      if (aiKey.trim()) void runAIAnalysis(compressed, aiProvider, aiKey, aiHint);
    } catch (e) {
      setAiErr((e as Error).message || "Could not load photo.");
    }
  }
  function saveAISettings(nextProvider: AIProvider, nextKey: string) {
    const trimmed = nextKey.trim();
    setAiProvider(nextProvider);
    setAiKey(trimmed);
    localStorage.setItem("nourish-ai-provider", nextProvider);
    if (trimmed) localStorage.setItem("nourish-ai-key", trimmed);
    else localStorage.removeItem("nourish-ai-key");
    setAiConfigOpen(false);
    notify(trimmed ? "AI scanner key saved" : "AI scanner key cleared");
  }
  function builder(k: string, rows: Item[] = []) {
    build(k);
    ingredients(rows);
    name("");
    divide("1");
    show("Create " + k.toLowerCase());
  }
  function chooseFood(f: Food, i = -1) {
    select(f);
    index(i);
    count(i < 0 ? "1" : String(s.diary[i].qty));
    portion(1);
    show("Serving size");
  }
  function add(item: Item, time = nowTime(), m = meal) {
    if (kind) {
      ingredients([...parts, item]);
      show("Create " + kind.toLowerCase());
      return;
    }
    const diary = [...s.diary];
    diary.splice(edit < 0 ? diary.length : edit, edit < 0 ? 0 : 1, {
      ...item,
      date,
      time,
      meal: m,
    });
    save({ diary }, "Food logged");
  }
  async function lookup(value: string) {
    const id = ++request.current;
    scan(false);
    query(value);
    results([]);
    loading("Searching Open Food Facts…");
    const key = value.trim().toLowerCase();
    const cache =
      (await get<[string, Food[]][]>("food-search").catch(() => undefined)) ??
      [];
    const cached = cache.find(([term]) => term === key)?.[1];
    try {
      const data = await online(value);
      if (data.length)
        void set("food-search", [
          [key, data],
          ...cache.filter(([term]) => term !== key).slice(0, 49),
        ]).catch(() => {});
      if (request.current !== id) return;
      results(data);
      loading(
        data.length
          ? "Open Food Facts"
          : "No online matches with calorie information.",
      );
    } catch (e) {
      if (request.current !== id) return;
      if (cached) {
        results(cached);
        loading("Offline results · Open Food Facts (cached)");
      } else loading((e as Error).message);
    }
  }
  const matches = useMemo(
    () =>
      q.trim()
        ? localSearch(db, q.trim())
        : [
            "Bananas, raw",
            "Apples, raw, with skin",
            "Egg, whole, cooked, hard-boiled",
            "Avocados, raw, all commercial varieties",
            "Rice, white, long-grain, regular, enriched, cooked",
            "Chicken, broilers or fryers, breast, meat only, cooked, roasted",
            "Oats",
            "Blueberries, raw",
          ].flatMap((t) => db.filter((f) => f.name === t)),
    [db, q],
  );
  const dateControl = (
    <div className="date">
      <button
        aria-label="Previous day"
        onClick={() => setDate(shift(date, -1))}
      >
        <ChevronLeft />
      </button>
      <label>
        <CalendarDays />
        {date === day() ? "Today, " + pretty(date).split(",")[0] : pretty(date)}
        <input
          aria-label="Date"
          type="date"
          value={date}
          onChange={(e) => e.target.value && setDate(e.target.value)}
        />
      </label>
      <button aria-label="Next day" onClick={() => setDate(shift(date, 1))}>
        <ChevronRight />
      </button>
    </div>
  );
  const addFood = (
    <div className="row">
      <button className="aiBtn" onClick={() => openAIScan(meal)}>
        <Sparkles />
        AI scan
      </button>
      <button className="primary" onClick={() => search(0)}>
        <Plus />
        Log food
      </button>
    </div>
  );
  const macros = labels.slice(1, 4).map((l, i) => (
    <div className="macro" key={l}>
      <div className="between">
        <b>
          <i className={"dot c" + i} />
          {l}
        </b>
        <span>
          <strong>{round(n[i + 1])}</strong> / {round(goal[i + 1])} g
        </span>
      </div>
      <Bar
        value={n[i + 1] / goal[i + 1]}
        color={["#5099ec", "#ef9772", "#ac8aed"][i]}
      />
    </div>
  ));
  const diary = (
    <section className="card diary">
      <div className="between">
        <h2>Food diary</h2>
        {page === 0 ? (
          <button className="link" onClick={() => navigate(1)}>
            View diary <ArrowRight />
          </button>
        ) : (
          <button onClick={() => show("Meal names")}>
            <Settings2 />
            Meals
          </button>
        )}
      </div>
      {s.meals.map((m, i) => {
        const rows = foods.filter((f) => f.meal === i),
          v = total(rows),
          Icon = [Sunrise, Sun, Moon, Cherry][i % 4];
        return (
          <div key={i} className="meal">
            <div className="row">
              <span className={"tile t" + (i % 4)}>
                <Icon />
              </span>
              <div className="grow">
                <b>{m}</b>
                {page === 1 && (
                  <small className="phoneMacros">
                    C {round(v[1])}g · P {round(v[2])}g · F {round(v[3])}g
                  </small>
                )}
                <small>
                  {rows.length
                    ? rows.length + " item" + (rows.length === 1 ? "" : "s")
                    : "No food logged"}
                </small>
              </div>
              <span className="smallmac">
                C {round(v[1])}g　 P {round(v[2])}g　 F {round(v[3])}g
              </span>
              <b>{fmt(v[0])} kcal</b>
              {page === 1 && (
                <button
                  aria-label={"Options for " + m}
                  onClick={() => {
                    pick(i);
                    show("Meal options");
                  }}
                >
                  <Ellipsis />
                </button>
              )}
              <button
                className="circle"
                aria-label={"Add to " + m}
                onClick={() => search(i)}
              >
                <Plus />
              </button>
            </div>
            {page === 1 &&
              rows.map((f) => (
                <div className="row entry" key={s.diary.indexOf(f)}>
                  <button
                    className="grow"
                    onClick={() => {
                      pick(i);
                      chooseFood(f, s.diary.indexOf(f));
                    }}
                  >
                    {f.name}
                    <small>
                      {f.time} · {round(f.qty)} × {f.unit} ·{" "}
                      {fmt(f.qty * f.n[0])} kcal
                    </small>
                  </button>
                  <button
                    aria-label="Delete food"
                    onClick={() =>
                      save(
                        { diary: s.diary.filter((x) => x !== f) },
                        "Food removed",
                      )
                    }
                  >
                    <Trash2 />
                  </button>
                </div>
              ))}
          </div>
        );
      })}
    </section>
  );
  const elapsed = active ? now - active.start : 0;
  const widgets = (
    <div className="widgets">
      {[GlassWater, Footprints, Moon].map((Icon, i) => (
        <button
          className={"widget w" + i}
          key={i}
          onClick={() => (i === 2 ? navigate(5) : show(i ? "Steps" : "Water"))}
        >
          <span className="between">
            <b>
              <Icon />
              {["Water", "Steps", "Fasting"][i]}
            </b>
            <span className="circle">
              {i === 2 ? <ArrowRight /> : <Plus />}
            </span>
          </span>
          <strong>
            {
              [
                fmt(log.water),
                fmt(log.steps),
                active ? interval(elapsed) : "Not fasting",
              ][i]
            }
          </strong>
          <small>
            {
              [
                "of " + fmt(s.waterGoal) + " ml",
                "of " + fmt(s.stepsGoal) + " steps",
                active ? active.hours + " hour goal" : "Start a fast",
              ][i]
            }
          </small>
          <Art i={i} />
        </button>
      ))}
    </div>
  );
  const budget = goal[0] + (s.credit ? burn : 0);
  const overview = (
    <>
      <div className="pair">
        <section className="card">
          <div className="between">
            <h2>Calories</h2>
            <button aria-label="Edit calorie goals" onClick={() => navigate(8)}>
              <Pencil />
            </button>
          </div>
          <div className="energy">
            <div className="ring">
              <svg viewBox="0 0 120 120">
                <circle
                  cx="60"
                  cy="60"
                  r="53"
                  fill="none"
                  stroke="var(--ring-track)"
                  strokeWidth="10"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="53"
                  fill="none"
                  stroke={left < 0 ? "#e57353" : "#159772"}
                  strokeWidth="10"
                  pathLength="100"
                  strokeDasharray={
                    Math.min(100, (n[0] / budget) * 100) + " 100"
                  }
                  strokeLinecap="round"
                  transform="rotate(-90 60 60)"
                />
              </svg>
              <Flame />
              <strong>{fmt(Math.abs(left))}</strong>
              <small>{left < 0 ? "Over goal" : "Remaining"}</small>
            </div>
            <div className="legend">
              {[Target, Apple, Dumbbell].map((Icon, i) => (
                <div className="row" key={i}>
                  <Icon />
                  <div>
                    <small>{["Goal", "Food", "Exercise"][i]}</small>
                    <b>{fmt([goal[0], n[0], burn][i])}</b>
                  </div>
                </div>
              ))}
            </div>
          </div>
          {!s.credit && <small>Exercise excluded from budget</small>}
        </section>
        <section className="card">
          <div className="between">
            <h2>Macros</h2>
            <button className="link" onClick={() => navigate(2)}>
              Details <ArrowRight />
            </button>
          </div>
          {macros}
        </section>
      </div>
      {widgets}
      {diary}
    </>
  );
  const nutrient = (v: number[]) =>
    labels.map((l, i) => (
      <div className="between line" key={i}>
        {l}
        <b>
          {round(v[i])} {unit(i)}
        </b>
      </div>
    ));
  const nutrition = (
    <section className="card">
      <h2>Daily nutrients</h2>
      <p>
        Select a nutrient to see its top contributors. Missing label values
        count as zero.
      </p>
      {labels.map((l, i) => (
        <details key={i}>
          <summary>
            {l}
            <b>
              {round(n[i])} {unit(i)}
            </b>
          </summary>
          {foods.length ? (
            [...foods]
              .sort((a, b) => b.n[i] * b.qty - a.n[i] * a.qty)
              .map((f, j) => (
                <p key={j}>
                  {f.name} · {round(f.n[i] * f.qty)} {unit(i)}
                </p>
              ))
          ) : (
            <p>No foods logged</p>
          )}
        </details>
      ))}
    </section>
  );
  const library = (
    <section className="card">
      <h2>My collection</h2>
      <div className="actions">
        {["Food", "Meal", "Recipe"].map((k) => (
          <button key={k} onClick={() => builder(k)}>
            <Plus />
            {k}
          </button>
        ))}
      </div>
      {!s.library.length && (
        <p>Build a recipe, save a meal or enter a nutrition label.</p>
      )}
      {s.library.map((f, i) => (
        <div key={i} className="row line">
          <details className="grow">
            <summary>
              {f.name} · {f.kind}
              <small>{fmt(f.n[0])} kcal per serving</small>
            </summary>
            {f.parts.map((p, j) => (
              <p key={j}>
                {p.name} · {round(p.qty)} × {p.unit}
              </p>
            ))}
            {nutrient(f.n)}
          </details>
          <button
            onClick={() => {
              if (confirm("Delete " + f.name + " from your collection?"))
                save({ library: s.library.filter((x) => x !== f) });
            }}
            aria-label="Delete"
          >
            <Trash2 />
          </button>
          <button
            className="primary"
            onClick={() =>
              add(
                { name: f.name, n: f.n, unit: f.unit, qty: 1 },
                nowTime(),
                meal,
              )
            }
          >
            Log
          </button>
        </div>
      ))}
      <label>Log to{mealSelect()}</label>
    </section>
  );
  function mealSelect() {
    return (
      <select name="meal" value={meal} onChange={(e) => pick(+e.target.value)}>
        {s.meals.map((m, i) => (
          <option value={i} key={i}>
            {m}
          </option>
        ))}
      </select>
    );
  }
  const exercise = (
    <section className="card">
      <h2>
        {fmt(burn)} kcal burned · {fmt(log.steps)} steps
      </h2>
      <div className="actions">
        <button onClick={() => show("Steps")}>
          <Footprints />
          Steps
        </button>
        <button onClick={() => show("Log exercise")}>
          <Plus />
          Log exercise
        </button>
      </div>
      <label className="row">
        <input
          type="checkbox"
          checked={s.credit}
          onChange={() => save({ credit: !s.credit })}
        />
        Add exercise calories to daily budget
      </label>
      {workouts.map((w, i) => (
        <div className="row line" key={i}>
          <Activity />
          <div className="grow">
            {w.name}
            <small>
              {w.minutes} min{" "}
              {w.strength &&
                " · " +
                  w.sets +
                  " sets × " +
                  w.reps +
                  " reps · " +
                  w.kg +
                  " kg"}
            </small>
          </div>
          {fmt(w.cal)} kcal
          <button
            aria-label="Delete workout"
            onClick={() =>
              save({ activity: s.activity.filter((x) => x !== w) })
            }
          >
            <Trash2 />
          </button>
        </div>
      ))}
    </section>
  );
  const finished = s.fasts.filter((f) => f.end);
  const fasting = (
    <>
      <section className="card fast">
        <Moon />
        <h2>
          {active
            ? "Fasting · " + active.hours + " h goal"
            : "Intermittent fasting"}
        </h2>
        {active ? (
          <>
            <h1>{interval(elapsed)}</h1>
            <Bar value={elapsed / (active.hours * 3600000)} />
            <p>{interval(active.hours * 3600000 - elapsed)} remaining</p>
            <button
              className="primary"
              onClick={() =>
                save({
                  fasts: s.fasts.map((f) =>
                    f === active ? { ...f, end: Date.now() } : f,
                  ),
                })
              }
            >
              End fast
            </button>
          </>
        ) : (
          <Form
            text="Start fast"
            save={(v) =>
              save({
                fasts: [
                  { hours: +v.hours, start: Date.now(), end: 0 },
                  ...s.fasts,
                ],
              })
            }
          >
            <div className="actions">
              {[16, 14, 18, 20].map((h) => (
                <button
                  className={hours === String(h) ? "primary" : ""}
                  type="button"
                  key={h}
                  onClick={() => duration(String(h))}
                >
                  {h}:{24 - h}
                </button>
              ))}
            </div>
            <label>
              Fasting hours
              <input
                name="hours"
                required
                type="number"
                min="1"
                max="24"
                step=".25"
                value={hours}
                onChange={(e) => duration(e.target.value)}
              />
            </label>
          </Form>
        )}
      </section>
      <section className="card">
        <h2>
          History ·{" "}
          {streak(
            finished
              .filter((f) => f.end - f.start >= f.hours * 3600000)
              .map((f) => day(new Date(f.end))),
          )}{" "}
          day streak
        </h2>
        {finished.map((f) => (
          <p key={f.start}>
            {new Date(f.start).toLocaleString()} · {interval(f.end - f.start)}{" "}
            of {f.hours} h
          </p>
        ))}
      </section>
    </>
  );
  const weights = Object.keys(s.daysLog)
    .filter((d) => s.daysLog[d].weight && d <= date)
    .sort();
  const latest = s.daysLog[weights.at(-1) ?? ""]?.weight ?? 0;
  function average(d: string) {
    const days = weights.filter((k) => k <= d && k >= shift(d, -6));
    return (
      days.reduce((a, k) => a + s.daysLog[k].weight, 0) / (days.length || 1)
    );
  }
  const all = [...labels, "Weight", "Exercise", "Steps", "Water"];
  function chart(m: number) {
    const series = Array.from({ length: range }, (_, i) => {
      const d = shift(date, i - range + 1),
        r = summary(s, d);
      return {
        d,
        v: [...r.n, r.log.weight, r.burn, r.log.steps, r.log.water][m],
      };
    });
    const max = Math.max(...series.map((x) => x.v), 1),
      min =
        m === 15
          ? Math.max(
              0,
              Math.min(...series.filter((x) => x.v).map((x) => x.v), max) - 2,
            )
          : 0;
    const u = m < 15 ? unit(m) : ["kg", "kcal", "steps", "ml"][m - 15];
    return (
      <section className="card">
        <div className="between">
          <h2>
            {all[m]} · {u}
          </h2>
          <select
            aria-label="Range"
            value={range}
            onChange={(e) => span(+e.target.value)}
          >
            {[7, 30, 90].map((x) => (
              <option key={x} value={x}>
                {x} days
              </option>
            ))}
          </select>
        </div>
        <div className="plot">
          {series.map(({ v, d }) => (
            <button
              key={d}
              title={d + " · " + round(v) + " " + u}
              aria-label={d + " · " + round(v) + " " + u}
              onClick={() => setDate(d)}
              style={{
                height: v
                  ? Math.max(2, ((v - min) / (max - min)) * 100) + "%"
                  : "2px",
              }}
            >
              {range === 7 && <small>{round(v)}</small>}
            </button>
          ))}
        </div>
        <div className="between">
          <small>{pretty(series[0].d)}</small>
          <small>{pretty(date)}</small>
        </div>
        <p>
          {m === 15
            ? "7-day average · " +
              (average(date) ? round(average(date)) + " kg" : "No measurements")
            : "Daily average · " +
              round(series.reduce((a, b) => a + b.v, 0) / range) +
              " " +
              u}
        </p>
      </section>
    );
  }
  const first = s.daysLog[weights[0]]?.weight;
  const progress = (
    <>
      <section className="card">
        <div className="between">
          <h2>{latest ? latest + " kg" : "Body measurements"}</h2>
          <button className="primary" onClick={() => show("Measurements")}>
            <Plus />
            Check in
          </button>
        </div>
        {s.target > 0 && latest > 0 && (
          <>
            <p>
              Start {first} kg · Goal {s.target} kg ·{" "}
              {round(Math.abs(s.target - latest))} kg to go
            </p>
            <Bar
              value={
                first === s.target
                  ? Number(latest === s.target)
                  : Math.max(0, (latest - first) / (s.target - first))
              }
            />
          </>
        )}
      </section>
      {chart(15)}
      {Object.entries(s.daysLog)
        .filter(
          ([, l]) =>
            l.photo || l.weight || l.waist || l.arms || l.chest || l.hips,
        )
        .sort(([a], [b]) => b.localeCompare(a))
        .map(([d, l]) => (
          <section className="card" key={d}>
            <b>{pretty(d)}</b>
            <p>
              {l.weight > 0 && l.weight + " kg "}
              {(["waist", "hips", "chest", "arms"] as const).map((k) =>
                l[k] ? k + " " + l[k] + " cm " : "",
              )}
            </p>
            {l.photo && <img src={l.photo} alt={"Progress " + d} />}
          </section>
        ))}
    </>
  );
  const g = s.days[weekday as keyof State["days"]] ?? s.goal;
  const macroKcal = g[1] * 4 + g[2] * 4 + g[3] * 9;
  const goals = (
    <>
      <section className="card">
        <div className="between">
          <h2>Daily targets</h2>
          <button className="link" onClick={() => show("Energy calculator")}>
            Calculate TDEE <ArrowRight />
          </button>
        </div>
        <div className="actions">
          <select
            aria-label="Goal day"
            value={weekday}
            onChange={(e) => choose(e.target.value)}
          >
            <option value="">Default goals</option>
            {weekdays.map((w, i) => (
              <option value={i} key={w}>
                {w}
              </option>
            ))}
          </select>
          <select
            aria-label="Macro units"
            value={+percent}
            onChange={(e) => mode(!!+e.target.value)}
          >
            <option value={0}>Grams</option>
            <option value={1}>Percentages</option>
          </select>
        </div>
        <Form
          key={weekday + percent + g.join()}
          save={(v) => {
            const goal = [+v.g0, +v.g1, +v.g2, +v.g3];
            if (percent) {
              if (Math.abs(goal[1] + goal[2] + goal[3] - 100) > 0.01)
                return alert("Macro percentages must total 100.");
              for (let i = 1; i < 4; i++)
                goal[i] = (goal[i] * goal[0]) / (i === 3 ? 900 : 400);
            }
            save(weekday ? { days: { ...s.days, [weekday]: goal } } : { goal });
          }}
        >
          <div className="grid">
            {g.map((v, i) => (
              <Field
                key={i}
                label={
                  labels[i] + (i ? (percent ? " (%)" : " (g)") : " (kcal)")
                }
                id={"g" + i}
                required
                min={0.01}
                value={
                  i && percent
                    ? i === 3
                      ? round(
                          100 -
                            round((g[1] * 400) / macroKcal) -
                            round((g[2] * 400) / macroKcal),
                        )
                      : round((v * 400) / macroKcal)
                    : round(v)
                }
              />
            ))}
          </div>
        </Form>
        {weekday && (
          <button
            onClick={() => save({ days: { ...s.days, [weekday]: undefined } })}
          >
            Use default goals
          </button>
        )}
      </section>
      <section className="card">
        <h2>Other goals</h2>
        <Form
          save={(v) =>
            save({
              stepsGoal: +v.steps,
              waterGoal: +v.water,
              target: +v.target,
            })
          }
        >
          <div className="grid">
            <Field
              required
              id="water"
              label="Water (ml)"
              min={1}
              value={s.waterGoal}
            />
            <Field
              required
              id="steps"
              label="Steps"
              min={1}
              value={s.stepsGoal}
            />
            <Field
              id="target"
              label="Goal weight (kg)"
              value={s.target || ""}
            />
          </div>
        </Form>
      </section>
    </>
  );
  function download(csv: boolean) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([csv ? exportCSV(s) : JSON.stringify(s)]),
    );
    a.download = "nourish-" + day() + (csv ? ".csv" : ".json");
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  const settings = (
    <>
      <section className="card">
        <h2>Appearance</h2>
        <p>Choose a light, dark, or automatic system theme.</p>
        <div className="actions">
          {(["system", "light", "dark"] as const).map((modeName) => (
            <button
              key={modeName}
              className={theme === modeName ? "primary" : ""}
              onClick={() => setTheme(modeName)}
            >
              {modeName[0].toUpperCase() + modeName.slice(1)}
            </button>
          ))}
        </div>
      </section>
      <section className="card">
        <h2>AI meal photo scanner</h2>
        <p>
          Snap a photo of any meal to estimate foods, portions, calories, and
          macros. Your API key stays only in this browser and is sent directly
          to your chosen AI provider.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const v = Object.fromEntries(new FormData(e.currentTarget));
            saveAISettings(
              (v.provider === "openai" ? "openai" : "gemini") as AIProvider,
              String(v.key ?? ""),
            );
          }}
        >
          <label>
            Provider
            <select name="provider" defaultValue={aiProvider}>
              <option value="gemini">
                Google Gemini 2.5 Flash (Free tier available)
              </option>
              <option value="openai">OpenAI GPT-4o mini</option>
            </select>
          </label>
          <label>
            API key
            <input
              name="key"
              type="password"
              defaultValue={aiKey}
              placeholder="Paste API key (stored locally on this device)"
              autoComplete="off"
            />
          </label>
          <div className="actions">
            <button className="primary">Save AI key</button>
            {aiKey && (
              <button
                type="button"
                onClick={() => saveAISettings(aiProvider, "")}
              >
                Clear key
              </button>
            )}
          </div>
        </form>
        <small>
          Need a free key? Create one at{" "}
          <a
            href="https://aistudio.google.com/apikey"
            target="_blank"
            rel="noreferrer"
          >
            aistudio.google.com/apikey
          </a>
          .
        </small>
      </section>
      <section className="card">
        <h2>Data & privacy</h2>
      <p>
        Your diary and photos are stored in this browser. Clearing site data
        removes them. Keep backups private. Online searches send only the query
        or barcode to Open Food Facts.
      </p>
      <div className="actions">
        <button onClick={() => download(false)}>Export JSON</button>
        <button onClick={() => download(true)}>Export CSV</button>
        <button onClick={() => show("Meal names")}>Meal names</button>
      </div>
      <label>
        Restore a Nourish JSON or CSV backup
        <input
          type="file"
          accept=".csv,.json"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            try {
              const next = restore(
                await file.text(),
                file.name.toLowerCase().endsWith(".csv"),
              );
              if (confirm("Replace all current data with this backup?")) {
                pick(0);
                save(next, "Restored");
              }
            } catch {
              alert("Invalid or incomplete Nourish backup. No changes made.");
            }
          }}
        />
      </label>
      <p>
        Local foods from USDA FoodData Central, SR Legacy. Online data ©{" "}
        <a href="https://world.openfoodfacts.org">
          Open Food Facts contributors
        </a>{" "}
        under ODbL. Check package labels for accuracy.
      </p>
    </section>
    </>
  );
  function hit(f: Food, i: number) {
    return (
      <button key={i} className="result" onClick={() => chooseFood(f)}>
        <span>
          {f.name}
          <small>
            {round(f.n[0])} kcal · {f.unit}
          </small>
        </span>
        <Plus />
      </button>
    );
  }
  const finder = (
    <>
      {!kind && mealSelect()}
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          if (q.trim()) lookup(q.trim());
        }}
      >
        <input
          autoFocus
          placeholder="Search foods or enter barcode"
          aria-label="Search foods"
          value={q}
          maxLength={100}
          onChange={(e) => {
            request.current++;
            query(e.target.value);
            results([]);
            loading("");
          }}
        />
        <button className="primary" aria-label="Search online">
          <Search />
        </button>
        <button
          type="button"
          aria-label="Scan barcode"
          onClick={() => scan(!cam)}
        >
          <ScanBarcode />
        </button>
      </form>
      {cam && <Camera found={lookup} />}
      <small>Press Enter for Open Food Facts · UPC / EAN</small>
      {!kind && (
        <div className="actions">
          <button onClick={() => openAIScan(meal)}>
            <Sparkles />
            AI photo scan
          </button>
          <button onClick={() => show("Quick add")}>
            <Plus />
            Quick add
          </button>
          <button onClick={() => builder("Food")}>Create food</button>
          <button onClick={() => show("Meal options")}>
            <Copy />
            Copy meal
          </button>
        </div>
      )}
      {status && <p role="status">{status}</p>}
      {remote.map(hit)}
      {s.library.some((f) =>
        f.name.toLowerCase().includes(q.toLowerCase()),
      ) && (
        <>
          <h3>My foods</h3>
          {s.library
            .filter((f) => f.name.toLowerCase().includes(q.toLowerCase()))
            .map(hit)}
        </>
      )}
      <h3>{q ? "Local results" : "Popular foods"}</h3>
      {matches.length ? matches.map(hit) : <p>No local matches.</p>}
    </>
  );
  function labelForm(quick: boolean) {
    return (
      <Form
        text={quick ? "Log food" : "Save food"}
        save={(v) => {
          const f = {
            name: v.name || "Quick add",
            unit: v.unit || "serving",
            n: labels.map((_, i) => +v["n" + i] || 0),
          };
          if (quick) add({ ...f, qty: 1 }, v.time);
          else
            save({
              library: [
                ...s.library,
                { ...f, parts: [], servings: 1, kind: "Food" },
              ],
            });
        }}
      >
        <Field label="Name" id="name" type="text" required={!quick} />
        {quick ? (
          <Field
            label="Time"
            id="time"
            type="time"
            value={nowTime()}
            required
          />
        ) : (
          <Field label="Serving description" id="unit" type="text" required />
        )}
        <div className="grid">
          {labels.slice(0, quick ? 4 : 15).map((l, i) => (
            <Field
              key={i}
              id={"n" + i}
              label={l + " (" + unit(i) + ")"}
              required={!i}
            />
          ))}
        </div>
      </Form>
    );
  }
  const combined = total(parts, +servings || 1);
  const composer = (
    <Form
      text="Save to collection"
      save={() => {
        if (!parts.length) return alert("Add an ingredient first.");
        save({
          library: [
            ...s.library,
            {
              name: title,
              n: combined,
              kind: kind === "Meal" ? "Meal" : "Recipe",
              unit: "serving",
              servings: +servings,
              parts,
            },
          ],
        });
      }}
    >
      <label>
        Name
        <input required value={title} onChange={(e) => name(e.target.value)} />
      </label>
      {kind === "Recipe" && (
        <label>
          Servings
          <input
            type="number"
            required
            min="1"
            value={servings}
            onChange={(e) => divide(e.target.value)}
          />
        </label>
      )}
      {parts.map((f, i) => (
        <div key={i} className="row">
          {f.name} · {round(f.qty)} × {f.unit}
          <button
            aria-label="Remove"
            type="button"
            onClick={() => ingredients(parts.filter((x) => x !== f))}
          >
            <Minus />
          </button>
        </div>
      ))}
      <button type="button" onClick={() => search()}>
        <Plus />
        Add ingredient
      </button>
      <details>
        <summary>{round(combined[0])} kcal per serving</summary>
        {nutrient(combined)}
      </details>
    </Form>
  );
  const serving = selected && (
    <Form
      text={kind ? "Add ingredient" : edit >= 0 ? "Update entry" : "Log food"}
      save={(v) =>
        add(
          {
            name: selected.name,
            n: selected.n,
            unit: selected.unit,
            qty: +qty * scale,
          },
          v.time,
        )
      }
    >
      <b>{selected.name}</b>
      {!kind && mealSelect()}
      <label>
        Serving
        <select value={scale} onChange={(e) => portion(+e.target.value)}>
          <option value={1}>{selected.unit}</option>
          {selected.unit === "100 g" && <option value={0.01}>1 g</option>}
          {selected.portions?.map(([label, g], i) => (
            <option key={i} value={g / 100}>
              {label} ({g} g)
            </option>
          ))}
        </select>
      </label>
      <div className="grid">
        <label>
          Quantity
          <input
            type="number"
            step="any"
            min=".001"
            required
            value={qty}
            onChange={(e) => count(e.target.value)}
          />
        </label>
        {!kind && (
          <Field
            label="Time"
            type="time"
            required
            id="time"
            value={s.diary[edit]?.time ?? nowTime()}
          />
        )}
      </div>
      <details>
        <summary>
          {round(+qty * scale * selected.n[0])} kcal · Nutrition
        </summary>
        {nutrient(selected.n.map((v) => v * +qty * scale))}
      </details>
    </Form>
  );
  const water = (
    <>
      <p>
        {fmt(log.water)} / {fmt(s.waterGoal)} ml
      </p>
      <div className="actions">
        {[250, 500, 750].map((v) => (
          <button key={v} onClick={() => record({ water: log.water + v })}>
            + {v} ml
          </button>
        ))}
      </div>
      <Form
        text="Add water"
        save={(v) => record({ water: log.water + +v.n * +v.u })}
      >
        <Field id="n" label="Amount" min={0.01} required />
        <select name="u" aria-label="Unit">
          <option value="1">ml</option>
          <option value="236.588">US cups</option>
          <option value="29.5735">US fl oz</option>
        </select>
      </Form>
      <button
        onClick={() => {
          if (confirm("Reset water for this date?")) record({ water: 0 });
        }}
      >
        Reset water
      </button>
    </>
  );
  const options = (
    <>
      <h3>{s.meals[meal]}</h3>
      <Form
        text="Copy meal"
        save={(v) => {
          const rows = s.diary.filter(
            (f) => f.date === v.date && f.meal === +v.from,
          );
          if (!rows.length) return alert("No foods in that meal.");
          save({
            diary: [...s.diary, ...rows.map((f) => ({ ...f, date, meal }))],
          });
        }}
      >
        <Field
          label="Copy from"
          id="date"
          type="date"
          value={shift(date, -1)}
          required
        />
        <select name="from" defaultValue={meal} aria-label="Source meal">
          {s.meals.map((m, i) => (
            <option key={i} value={i}>
              {m}
            </option>
          ))}
        </select>
      </Form>
      <button
        disabled={!foods.some((f) => f.meal === meal)}
        onClick={() =>
          builder(
            "Meal",
            foods.filter((f) => f.meal === meal),
          )
        }
      >
        Save as meal
      </button>
    </>
  );
  const workout = (
    <Form
      save={(v) => {
        const minutes = +v.minutes;
        save({
          activity: [
            ...s.activity,
            {
              date,
              name: v.name,
              minutes,
              cal: v.cal
                ? +v.cal
                : Math.round(
                    ((strength ? 3.5 : 6) * (latest || 70) * minutes) / 60,
                  ),
              strength,
              kg: +v.kg || 0,
              reps: +v.reps || 0,
              sets: +v.sets || 0,
            },
          ],
        });
      }}
    >
      <select
        aria-label="Type"
        value={+strength}
        onChange={(e) => lift(!!+e.target.value)}
      >
        <option value={0}>Cardio</option>
        <option value={1}>Strength</option>
      </select>
      <Field label="Exercise" id="name" type="text" required />
      <div className="grid">
        <Field label="Minutes" id="minutes" min={1} required />
        <Field label="Calories (optional)" id="cal" />
        {strength && (
          <>
            <Field label="Sets" id="sets" required />
            <Field label="Reps" id="reps" required />
            <Field label="Weight (kg)" id="kg" />
          </>
        )}
      </div>
      <small>
        Leave calories blank for a rough estimate using {strength ? 3.5 : 6} MET
        and {latest || 70} kg.
      </small>
    </Form>
  );
  const [photo, setPhoto] = useState<string | null>(null);
  const measurements = (
    <Form
      save={(v) =>
        record({
          weight: +v.weight,
          waist: +v.waist,
          hips: +v.hips,
          chest: +v.chest,
          arms: +v.arms,
          photo: photo ?? log.photo,
        })
      }
    >
      <div className="grid">
        {(["weight", "waist", "hips", "chest", "arms"] as const).map((k) => (
          <Field
            key={k}
            id={k}
            label={k + " (" + (k === "weight" ? "kg" : "cm") + ")"}
            value={log[k] || ""}
          />
        ))}
      </div>
      <label>
        Progress photo
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            const reader = new FileReader();
            reader.onload = () => setPhoto(String(reader.result));
            reader.readAsDataURL(f);
          }}
        />
      </label>
      {(photo ?? log.photo) && (
        <button type="button" onClick={() => setPhoto("")}>
          Remove photo
        </button>
      )}
    </Form>
  );
  useEffect(() => setPhoto(null), [modal]);
  const [estimate, calculate] = useState<number[]>([]);
  const calculator = (
    <>
      <Form
        text="Calculate"
        save={(v) => {
          const b = 10 * +v.weight + 6.25 * +v.height - 5 * +v.age + +v.sex,
            t = b * +v.factor;
          calculate([b, t, Math.round(t + 1100 * +v.delta)]);
        }}
      >
        <div className="grid">
          <Field label="Age (adults)" min={19} max={78} required id="age" />
          <label>
            Sex
            <select name="sex">
              <option value="-161">Female</option>
              <option value="5">Male</option>
            </select>
          </label>
          <Field label="Height (cm)" min={90} max={250} required id="height" />
          <Field
            label="Weight (kg)"
            min={30}
            max={400}
            value={latest || ""}
            required
            id="weight"
          />
        </div>
        <label>
          Activity
          <select name="factor">
            {[
              "Sedentary",
              "Light",
              "Moderate",
              "Very active",
              "Extra active",
            ].map((l, i) => (
              <option key={l} value={[1.2, 1.375, 1.55, 1.725, 1.9][i]}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <label>
          Weekly change
          <select name="delta" defaultValue="0">
            {[-0.5, -0.25, 0, 0.25, 0.5].map((d) => (
              <option key={d} value={d}>
                {d ? d + " kg" : "Maintain"}
              </option>
            ))}
          </select>
        </label>
        <small>
          Mifflin–St Jeor estimate for adults. Discuss weight changes with a
          clinician.
        </small>
      </Form>
      {!!estimate.length && (
        <>
          <p>
            BMR {fmt(estimate[0])} · TDEE {fmt(estimate[1])} kcal
          </p>
          {estimate[2] >= estimate[0] ? (
            <button
              onClick={() => {
                choose("");
                save({
                  goal: s.goal.map((v, i) =>
                    i ? (v * estimate[2]) / s.goal[0] : estimate[2],
                  ),
                });
              }}
            >
              Apply {estimate[2]} kcal to default goals
            </button>
          ) : (
            <p>Below estimated resting needs. Review with a clinician.</p>
          )}
        </>
      )}
    </>
  );
  const selectedAI = aiItems.filter((i) => i.checked);
  const aiTotalCal = selectedAI.reduce((a, i) => a + i.n[0], 0);
  const aiScanner = (
    <>
      {mealSelect()}
      {!aiKey || aiConfigOpen ? (
        <div className="aiCard">
          <b>Connect an AI vision key (stays on your device)</b>
          <small>
            Google Gemini has a free tier — get a key at{" "}
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noreferrer"
            >
              aistudio.google.com/apikey
            </a>
            .
          </small>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveAISettings(aiProvider, aiDraftKey);
              if (aiPhoto && aiDraftKey.trim())
                void runAIAnalysis(aiPhoto, aiProvider, aiDraftKey, aiHint);
            }}
          >
            <label>
              Provider
              <select
                value={aiProvider}
                onChange={(e) =>
                  setAiProvider(
                    e.target.value === "openai" ? "openai" : "gemini",
                  )
                }
              >
                <option value="gemini">Google Gemini 2.5 Flash (Free)</option>
                <option value="openai">OpenAI GPT-4o mini</option>
              </select>
            </label>
            <label>
              API key
              <input
                type="password"
                value={aiDraftKey}
                onChange={(e) => setAiDraftKey(e.target.value)}
                placeholder="Paste your API key"
                autoComplete="off"
                required
              />
            </label>
            <div className="actions">
              <button className="primary">Save & continue</button>
              {aiKey && (
                <button type="button" onClick={() => setAiConfigOpen(false)}>
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>
      ) : (
        <div className="between" style={{ marginTop: 10 }}>
          <small>
            Using {aiProvider === "gemini" ? "Gemini 2.5 Flash" : "GPT-4o mini"}
          </small>
          <button
            className="link"
            onClick={() => {
              setAiDraftKey(aiKey);
              setAiConfigOpen(true);
            }}
          >
            Change key
          </button>
        </div>
      )}
      <div className="actions">
        <label className="fileBtn primary">
          <CameraIcon />
          Take photo
          <input
            type="file"
            accept="image/*"
            capture="environment"
            onChange={(e) => {
              void handleAIPhoto(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
        <label className="fileBtn">
          Choose photo
          <input
            type="file"
            accept="image/*"
            onChange={(e) => {
              void handleAIPhoto(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
      </div>
      <label>
        Optional meal hint (improves estimates)
        <input
          type="text"
          value={aiHint}
          onChange={(e) => setAiHint(e.target.value)}
          placeholder="e.g. Kwik Trip tenders, side of ranch"
        />
      </label>
      {aiPhoto && (
        <div style={{ marginTop: 12 }}>
          <img src={aiPhoto.dataUrl} alt="Meal preview" />
          <div className="actions">
            <button
              className="primary"
              disabled={aiBusy}
              onClick={() => void runAIAnalysis()}
            >
              <Sparkles />
              {aiBusy
                ? "Estimating meal…"
                : aiItems.length
                  ? "Re-analyze photo"
                  : "Analyze photo"}
            </button>
          </div>
        </div>
      )}
      {aiErr && (
        <p role="alert" style={{ color: "#e57353" }}>
          {aiErr}
        </p>
      )}
      {aiNote && <p>{aiNote}</p>}
      {aiItems.length > 0 && (
        <>
          <small>
            Review or tweak estimates before logging (AI values are
            approximations):
          </small>
          {aiItems.map((it, idx) => (
            <div className="aiCard" key={idx}>
              <div className="row">
                <input
                  type="checkbox"
                  checked={it.checked}
                  onChange={(e) =>
                    setAiItems((prev) =>
                      prev.map((row, j) =>
                        j === idx ? { ...row, checked: e.target.checked } : row,
                      ),
                    )
                  }
                />
                <input
                  className="grow"
                  aria-label="Food name"
                  value={it.name}
                  onChange={(e) =>
                    setAiItems((prev) =>
                      prev.map((row, j) =>
                        j === idx ? { ...row, name: e.target.value } : row,
                      ),
                    )
                  }
                />
                <span className={"badge b-" + it.confidence}>
                  {it.confidence}
                </span>
              </div>
              <input
                aria-label="Estimated portion"
                value={it.unit}
                onChange={(e) =>
                  setAiItems((prev) =>
                    prev.map((row, j) =>
                      j === idx ? { ...row, unit: e.target.value } : row,
                    ),
                  )
                }
              />
              <div className="aiGrid">
                {["kcal", "Carbs g", "Protein g", "Fat g"].map((lbl, ni) => (
                  <label key={lbl}>
                    {lbl}
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={it.n[ni]}
                      onChange={(e) => {
                        const val = Math.max(0, +e.target.value || 0);
                        setAiItems((prev) =>
                          prev.map((row, j) =>
                            j === idx
                              ? {
                                  ...row,
                                  n: row.n.map((v, k) => (k === ni ? val : v)),
                                }
                              : row,
                          ),
                        );
                      }}
                    />
                  </label>
                ))}
              </div>
            </div>
          ))}
          <button
            className="primary"
            style={{ width: "100%", marginTop: 14 }}
            disabled={!selectedAI.length}
            onClick={() => {
              const t = nowTime();
              const entries = selectedAI.map((it) => ({
                name: it.name.trim() || "Scanned food",
                unit: it.unit.trim() || "1 serving",
                n: it.n,
                qty: 1,
                date,
                time: t,
                meal,
              }));
              save(
                { diary: [...s.diary, ...entries] },
                `Logged ${entries.length} item${entries.length === 1 ? "" : "s"}`,
              );
              close();
            }}
          >
            <Check />
            Log {selectedAI.length} item{selectedAI.length === 1 ? "" : "s"} (
            {fmt(aiTotalCal)} kcal) to {s.meals[meal]}
          </button>
        </>
      )}
    </>
  );
  const content: Record<string, ReactNode> = {
    "Log food": finder,
    "AI photo scan": aiScanner,
    "Serving size": serving,
    "Quick add": labelForm(true),
    "Create food": labelForm(false),
    "Create recipe": composer,
    "Create meal": composer,
    Water: water,
    Steps: (
      <Form save={(v) => record({ steps: +v.steps })}>
        <Field
          label="Daily steps"
          value={log.steps}
          id="steps"
          required
          step="1"
        />
      </Form>
    ),
    "Meal options": options,
    "Meal names": (
      <Form save={(v) => save({ meals: Object.values(v).filter(Boolean) })}>
        {s.meals.map((m, i) => (
          <Field
            key={i}
            label={"Meal " + (i + 1)}
            id={"m" + i}
            type="text"
            required
            value={m}
          />
        ))}
        <Field label="Add another meal" id="new" type="text" />
      </Form>
    ),
    "Log exercise": workout,
    Measurements: measurements,
    "Energy calculator": calculator,
    "Install Nourish": (
      <>
        <p>Open this site over HTTPS on your phone.</p>
        <h3>iPhone or iPad</h3>
        <p>
          In Safari, tap Share → Add to Home Screen → Open as Web App → Add.
        </p>
        <h3>Android</h3>
        <p>In Chrome, tap ⋮ → Add to Home screen → Install.</p>
        <small>
          Open the installed app once while online. Data is local to each
          installation.
        </small>
      </>
    ),
  };
  function nav(i: number) {
    const Icon = icons[i];
    return (
      <button
        key={i}
        className={page === i ? "active" : ""}
        onClick={() => navigate(i)}
      >
        <Icon />
        {pages[i]}
      </button>
    );
  }
  return (
    <>
      {menu && (
        <button
          className="shade"
          aria-label="Dismiss"
          onClick={() => toggle(false)}
        />
      )}
      <aside className={menu ? "open" : ""}>
        <div className="brand">
          <span>
            <Leaf />
          </span>
          Nourish
        </div>
        <nav>
          {pages.map((_, i) => (
            <div key={i}>
              {i === 0 && <h4>Daily tracking</h4>}
              {i === 4 && <h4>Health</h4>}
              {i === 8 && <hr />}
              {nav(i)}
            </div>
          ))}
        </nav>
        <button
          className="install"
          onClick={() => {
            toggle(false);
            show("Install Nourish");
          }}
        >
          <Plus />
          Install app
        </button>
      </aside>
      <main>
        <header>
          <div className="between">
            <div className="mobile brand">
              <span>
                <Leaf />
              </span>
              Nourish
            </div>
            <div className="row">
              <button
                className="themeBtn"
                aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
                title={dark ? "Switch to light theme" : "Switch to dark theme"}
                onClick={() => setTheme(dark ? "light" : "dark")}
              >
                {dark ? <Sun /> : <Moon />}
              </button>
              <div className="streak">
                <Flame />
                {streak(s.diary.map((f) => f.date))} day streak
              </div>
            </div>
          </div>
          <div className="heading">
            <h1>{pages[page]}</h1>
            {dateControl}
            {addFood}
          </div>
        </header>
        {err && <p role="alert">{err}</p>}
        {
          [
            overview,
            <>
              <section className="card">
                <h2>
                  {fmt(n[0])} kcal · {fmt(left)} remaining
                </h2>
                {macros}
              </section>
              {diary}
            </>,
            nutrition,
            library,
            exercise,
            fasting,
            progress,
            <>
              <label>
                Metric
                <select
                  value={metric}
                  onChange={(e) => measure(+e.target.value)}
                >
                  {all.map((l, i) => (
                    <option key={i} value={i}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>
              {chart(metric)}
            </>,
            goals,
            settings,
          ][page]
        }
      </main>
      <nav className="bottom">
        {[0, 1, 4, 6].map(nav)}
        <button onClick={() => toggle(true)}>
          <Menu />
          More
        </button>
      </nav>
      <dialog ref={dialog} onCancel={close}>
        <div className="between">
          <h2>{modal}</h2>
          <button aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {content[modal]}
      </dialog>
      {msg && (
        <div className="toast" role="status">
          {msg}
        </div>
      )}
    </>
  );
}
async function init() {
  const [saved, rows] = await Promise.all([
    get("nourish"),
    fetch(`${import.meta.env.BASE_URL}foods.json`).then((r) => r.json()) as Promise<
      [string, number[], [string, number][]][]
    >,
  ]);
  createRoot(document.getElementById("root")!).render(
    <App
      start={saved ? schema.parse(saved) : initial}
      db={rows.map(([name, n, portions]) => ({
        name: name.split(" (Includes foods for USDA")[0],
        n,
        portions,
        unit: "100 g",
      }))}
    />,
  );
}
init().catch(() => {
  document.getElementById("root")!.textContent =
    "Could not load your diary. Check browser storage and reconnect, then reload.";
});
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`);
