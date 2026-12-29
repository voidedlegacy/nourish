import { z } from "zod";
import Papa from "papaparse";
export const labels = [
  "Calories",
  "Carbs",
  "Protein",
  "Fat",
  "Fiber",
  "Sugar",
  "Saturated fat",
  "Trans fat",
  "Cholesterol",
  "Sodium",
  "Potassium",
  "Vitamin A",
  "Vitamin C",
  "Calcium",
  "Iron",
];
export const unit = (i: number) =>
  i === 0 ? "kcal" : i < 8 ? "g" : i === 11 ? "µg" : "mg";
const num = z.number().nonnegative().max(1e10),
  name = z.string().trim().min(1).max(1000),
  date = z.iso.date(),
  vec = z.array(num).length(15);
const food = z.object({
  name,
  n: vec,
  unit: name,
  portions: z.array(z.tuple([name, num.positive()])).optional(),
});
const item = food.extend({ qty: num.positive() });
const goal = z.array(num.positive()).length(4);
export const schema = z
  .object({
    version: z.literal(1),
    meals: z.array(name).min(1),
    goal,
    days: z.partialRecord(
      z.enum(["0", "1", "2", "3", "4", "5", "6"]),
      goal.optional(),
    ),
    waterGoal: num.positive(),
    stepsGoal: num.positive(),
    credit: z.boolean(),
    target: num,
    diary: z.array(item.extend({ date, meal: num.int(), time: z.iso.time() })),
    library: z.array(
      food.extend({
        kind: z.enum(["Food", "Meal", "Recipe"]),
        parts: z.array(item),
        servings: num.positive(),
      }),
    ),
    activity: z.array(
      z.object({
        date,
        name,
        minutes: num,
        cal: num,
        sets: num,
        reps: num,
        kg: num,
        strength: z.boolean(),
      }),
    ),
    daysLog: z.record(
      date,
      z.object({
        steps: num,
        water: num,
        weight: num,
        waist: num,
        hips: num,
        chest: num,
        arms: num,
        photo: z
          .string()
          .regex(/^(data:image\/(jpeg|png|webp);base64,[a-zA-Z0-9+/=]+)?$/),
      }),
    ),
    fasts: z.array(
      z.object({
        start: z.number().positive().max(8640000000000000),
        end: z.number().nonnegative().max(8640000000000000),
        hours: num.positive(),
      }),
    ),
  })
  .refine(
    (s) =>
      s.diary.every((f) => f.meal < s.meals.length) &&
      s.fasts.filter((f) => !f.end).length <= 1 &&
      s.fasts.every((f) => !f.end || f.end >= f.start),
  );
export type State = z.infer<typeof schema>;
export type Food = z.infer<typeof food>;
export type Item = z.infer<typeof item>;
export const initial: State = {
  version: 1,
  meals: ["Breakfast", "Lunch", "Dinner", "Snacks"],
  goal: [2000, 250, 100, 67],
  days: {},
  waterGoal: 2500,
  stepsGoal: 10000,
  credit: true,
  target: 0,
  diary: [],
  library: [],
  activity: [],
  daysLog: {},
  fasts: [],
};
export const blank = {
  steps: 0,
  water: 0,
  weight: 0,
  waist: 0,
  hips: 0,
  chest: 0,
  arms: 0,
  photo: "",
};
export function day(d = new Date()) {
  return new Date(+d - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}
export function shift(s: string, n: number) {
  const d = new Date(s + "T12:00");
  d.setDate(d.getDate() + n);
  return day(d);
}
export const round = (n: number) => Math.round(n * 10) / 10;
export const total = (rows: Item[], servings = 1) =>
  labels.map((_, i) => rows.reduce((a, r) => a + r.qty * r.n[i], 0) / servings);
export function summary(s: State, date: string) {
  const foods = s.diary.filter((f) => f.date === date),
    workouts = s.activity.filter((f) => f.date === date),
    n = total(foods);
  const goal =
    s.days[String(new Date(date + "T12:00").getDay()) as keyof State["days"]] ??
    s.goal;
  const burn = workouts.reduce((a, r) => a + r.cal, 0);
  return {
    foods,
    workouts,
    n,
    goal,
    burn,
    left: goal[0] - n[0] + (s.credit ? burn : 0),
    log: s.daysLog[date] ?? blank,
  };
}
export function streak(dates: string[]) {
  const set = new Set(dates);
  let d = day(),
    n = 0;
  if (!set.has(d)) d = shift(d, -1);
  while (set.has(d)) {
    n++;
    d = shift(d, -1);
  }
  return n;
}
export function localSearch(db: Food[], q: string) {
  const words = q.toLowerCase().replaceAll("'", "").split(/\s+/);
  return db
    .filter((f) => {
      const t = f.name.toLowerCase().replaceAll("'", "");
      return words.every((w) => t.includes(w));
    })
    .sort((a, b) => a.name.length - b.name.length)
    .slice(0, 60);
}
export async function online(q: string): Promise<Food[]> {
  const barcode = /^(\d{8}|\d{12,14})$/.test(q);
  const fields = "product_name,brands,nutriments,code";
  const url =
    "https://world.openfoodfacts.org/" +
    (barcode
      ? "api/v2/product/" + q + ".json?fields="
      : "cgi/search.pl?search_terms=" +
        encodeURIComponent(q) +
        "&search_simple=1&action=process&json=1&page_size=24&fields=") +
    fields;
  const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (res.status === 404) return [];
  if (!res.ok)
    throw Error(
      res.status === 429
        ? "Search limit reached. Try again in a minute."
        : "Online search unavailable. Try the local database.",
    );
  const data: {
    product_name: string;
    brands: string;
    nutriments: Record<string, number>;
  }[] = await res
    .json()
    .then((d) => d.products ?? (d.product ? [d.product] : []));
  return data
    .filter((p) => p.product_name && p.nutriments?.["energy-kcal_100g"] != null)
    .map((p) =>
      food.parse({
        name: p.product_name + (p.brands ? " · " + p.brands : ""),
        unit: "100 g",
        n: "energy-kcal carbohydrates proteins fat fiber sugars saturated-fat trans-fat cholesterol sodium potassium vitamin-a vitamin-c calcium iron"
          .split(" ")
          .map(
            (k, i) =>
              Math.max(0, Number(p.nutriments[k + "_100g"]) || 0) *
              (i === 11 ? 1e6 : i >= 8 ? 1000 : 1),
          ),
      }),
    );
}
export function exportCSV(s: State) {
  const rows = Object.entries(s).flatMap(([key, v]) =>
    (["diary", "activity", "library", "fasts"].includes(key)
      ? (v as unknown[])
      : [v]
    ).map((value) => {
      const r = value as Partial<Item> & { date?: string; cal?: number };
      return {
        key,
        date: r?.date,
        name: r?.name,
        quantity: r?.qty,
        calories: r?.n ? round(r.n[0] * (r.qty ?? 1)) : r?.cal,
        data: JSON.stringify(value),
      };
    }),
  );
  return Papa.unparse(rows, { escapeFormulae: true });
}
export function restore(text: string, csv: boolean) {
  if (!csv) return schema.parse(JSON.parse(text));
  const result = Papa.parse<{ key: string; data: string }>(text, {
    header: true,
    skipEmptyLines: true,
  });
  if (result.errors.length) throw Error();
  const out: Record<string, unknown> = Object.create(null);
  for (const key of ["diary", "activity", "library", "fasts"]) out[key] = [];
  for (const { key, data } of result.data) {
    const value = JSON.parse(data);
    if (Array.isArray(out[key])) out[key].push(value);
    else out[key] = value;
  }
  return schema.parse(out);
}
