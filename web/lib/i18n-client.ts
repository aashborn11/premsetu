// Small helpers for client components. They get only the strings they need (picked on the server with
// `pick`), so the full English and Hindi dictionaries never ship to phones.
export type Strings<K extends string = string> = Record<K, string>;
export type Vars = Record<string, string | number>;

/** Puts {name}-style values into a string, the same way the server translator does. */
export function fill(s: string, vars?: Vars): string {
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  return s;
}

/** A `t` function over a picked set of strings. */
export function tr<K extends string>(s: Strings<K>) {
  return (key: K, vars?: Vars) => fill(s[key] ?? key, vars);
}

/** A `t` over strings picked by prefix (pickPrefix). Keys are checked against the dictionary at build time. */
export function trKeys<K extends string>(s: Partial<Record<K, string>>) {
  return (key: K, vars?: Vars) => fill(s[key] ?? key, vars);
}
