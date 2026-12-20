export function clean(input) {
  const rows = [],
    notes = [],
    seen = new Map();
  // Prefer the canonical spelling on collisions, regardless of input order.
  const priority = (r) => Number(r.service !== r.service.trim().toLowerCase());
  for (const raw of [...input].sort((a, b) => priority(a) - priority(b))) {
    const service = raw.service.trim().toLowerCase();
    const row = { ...raw, service };
    const key = [row.date, service, row.region].join(" ");
    if (seen.has(key)) {
      const same = ["requests", "errors", "p95_ms", "cost_usd"].every(
        (k) => seen.get(key)[k] === row[k],
      );
      notes.push(
        key +
          (same
            ? " · duplicate skipped"
            : " · conflicting " + raw.service + " excluded, ownership unclear"),
      );
      continue;
    }
    seen.set(key, row);
    if (row.p95_ms == null) notes.push(key + " · latency unavailable");
    if (row.cost_usd < 0) {
      notes.push(
        key + " · $" + row.cost_usd + " excluded pending billing review",
      );
      row.cost_usd = null;
    }
    rows.push(row);
  }
  const dates = [...new Set(rows.map((r) => r.date))].sort();
  const services = [...new Set(rows.map((r) => r.service))].sort();
  for (const s of services)
    for (const d of dates)
      if (!rows.some((r) => r.service === s && r.date === d))
        notes.push(d + " " + s + " · no record");
  return { rows, notes, dates, services };
}

export function stats(rows) {
  const sum = (k) => rows.reduce((n, r) => n + r[k], 0);
  const requests = sum("requests"),
    errors = sum("errors");
  const latency = rows.map((r) => r.p95_ms).filter(Number.isFinite);
  const priced = rows.filter((r) => r.cost_usd != null);
  return {
    requests,
    errors,
    rate: requests ? (100 * errors) / requests : null,
    peak: latency.length ? Math.max(...latency) : null,
    cost: priced.length
      ? priced.reduce((n, r) => n + Math.round(r.cost_usd * 100), 0) / 100
      : null,
    priced: priced.length,
  };
}

export function compare(rows, dates) {
  const days = Math.min(7, Math.floor(dates.length / 2));
  if (!days) return null;
  const rates = [dates.slice(-2 * days, -days), dates.slice(-days)].map(
    (period) => {
      const group = rows.filter((r) => period.includes(r.date));
      return new Set(group.map((r) => r.date)).size === days
        ? stats(group).rate
        : null;
    },
  );
  if (rates.includes(null)) return null;
  return {
    days,
    before: rates[0],
    after: rates[1],
    delta: rates[1] - rates[0],
  };
}
