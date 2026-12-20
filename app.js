import { stats, compare } from "./data.js";
const $ = (id) => document.getElementById(id);
const num = (n) => n.toLocaleString("en-US");
const pct = (n) => (n == null ? "—" : n.toFixed(2) + "%");
const usd = (n) =>
  n == null
    ? "—"
    : "$" +
      n.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
const day = (d) =>
  new Date(d + "T00:00:00Z").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
const make = (tag, text, cls = "") => {
  const el = document.createElement(tag);
  el.textContent = text;
  el.className = cls;
  return el;
};
let data;
function reset() {
  $("from").value = data.dates[0];
  $("to").value = data.dates.at(-1);
  $("metric").value = "rate";
  focusService("");
}
function focusService(s) {
  $("service").value = s;
  $("search").value = "";
  render();
}
function draw(rows, dates) {
  const metric = $("metric").value;
  const fmt = { rate: pct, cost: usd, requests: num }[metric];
  const points = dates.map((d) => {
    const group = rows.filter((r) => r.date === d);
    const t = stats(group);
    return { d, value: group.length ? t[metric] : null, t };
  });
  const max = Math.max(...points.map((p) => p.value)) || 1;
  $("chart").replaceChildren();
  const step = Math.ceil(points.length / 6);
  points.forEach(({ d, value, t }, i) => {
    const button = make("button", "", "column");
    const label =
      day(d) +
      " · " +
      fmt(value) +
      " · " +
      num(t.errors) +
      " errors · " +
      t.priced +
      " priced records";
    button.setAttribute(
      "aria-label",
      value == null ? day(d) + " unavailable" : label,
    );
    const bar = make("span", value == null ? "—" : "", "barfill");
    bar.style.height = (value == null ? 0 : (100 * value) / max) + "%";
    button.append(bar, make("span", i % step === 0 ? day(d) : "", "tick"));
    button.onfocus =
      button.onmouseenter =
      button.onclick =
        () => {
          $("detail").textContent =
            value == null ? day(d) + " · Metric unavailable" : label;
          for (const b of $("chart").children)
            b.classList.toggle("active", b === button);
        };
    $("chart").append(button);
    if (i === points.length - 1) button.onclick();
  });
}
function render() {
  const dates = data.dates.filter(
    (d) => d >= $("from").value && d <= $("to").value,
  );
  const services = $("service").value ? [$("service").value] : data.services;
  const rows = data.rows.filter(
    (r) => dates.includes(r.date) && services.includes(r.service),
  );
  $("content").hidden = !rows.length;
  $("status").textContent = !dates.length
    ? "Choose a valid date range."
    : !rows.length
      ? "No records for this selection."
      : "";
  if (!rows.length) return;
  const t = stats(rows);
  const groups = services
    .map((name) => {
      const group = rows.filter((r) => r.service === name);
      return { name, ...stats(group), trend: compare(group, dates) };
    })
    .filter((g) => g.requests)
    .sort((a, b) => b.rate - a.rate);
  const worst = groups
    .filter((g) => g.trend?.delta >= 0.5)
    .sort((a, b) => b.trend.delta - a.trend.delta)[0];
  $("alert").hidden = !worst;
  if (worst) {
    const { before, after, days } = worst.trend;
    $("alert").replaceChildren(
      make("strong", "Investigate " + worst.name),
      make(
        "span",
        "Error rate rose from " +
          pct(before) +
          " to " +
          pct(after) +
          " over the last " +
          days +
          " days versus the preceding " +
          days +
          ".",
      ),
    );
    if (services.length > 1) {
      const button = make("button", "View service →");
      button.onclick = () => focusService(worst.name);
      $("alert").append(button);
    }
  }
  $("cards").replaceChildren();
  for (const [title, value, sub] of [
    [
      "Total requests",
      num(t.requests),
      rows.length + " / " + dates.length * services.length + " service days",
    ],
    ["Error rate", pct(t.rate), num(t.errors) + " failed requests"],
    [
      "Known cost",
      usd(t.cost),
      t.priced + " / " + rows.length + " records priced",
    ],
  ]) {
    const card = make("article", "");
    card.append(make("span", title), make("b", value), make("small", sub));
    $("cards").append(card);
  }
  draw(rows, dates);
  $("body").replaceChildren();
  for (const g of groups.filter((g) =>
    g.name.includes($("search").value.toLowerCase().trim()),
  )) {
    const tr = make("tr", "");
    const link = make("button", g.name, "link");
    link.onclick = () => {
      focusService(g.name);
      window.scrollTo(0, 0);
    };
    const first = make("td", "");
    first.append(link);
    const change = g.trend?.delta;
    tr.append(
      first,
      make("td", num(g.requests)),
      make("td", num(g.errors)),
      make("td", pct(g.rate)),
      make(
        "td",
        change == null ? "—" : (change > 0 ? "+" : "") + change.toFixed(2),
        change >= 0.5 ? "warn" : "",
      ),
      make("td", g.peak == null ? "—" : g.peak + " ms"),
      make("td", usd(g.cost)),
    );
    $("body").append(tr);
  }
  const n = Math.min(7, Math.floor(dates.length / 2));
  $("legend").textContent =
    (!$("body").children.length ? "No matching services. " : "") +
    (n
      ? "Change compares the last " +
        n +
        " days with the previous " +
        n +
        " in percentage points. Increases of 0.50 pp or more trigger a warning. Missing days prevent comparison."
      : "Select at least two days to compare error rates.");
}
try {
  const response = await fetch("./usage.json");
  if (!response.ok) throw Error("API unavailable");
  data = await response.json();
  $("snapshot").textContent = "Data through " + data.dates.at(-1);
  for (const s of data.services) $("service").add(new Option(s, s));
  for (const id of ["from", "to"]) {
    $(id).min = data.dates[0];
    $(id).max = data.dates.at(-1);
    $(id).onchange = render;
  }
  $("service").onchange = () => focusService($("service").value);
  $("search").oninput = $("metric").onchange = render;
  $("reset").onclick = reset;
  $("summary").textContent =
    "Data quality · " + data.notes.length + " notes across the full dataset";
  $("notes").append(...data.notes.map((n) => make("li", n)));
  reset();
} catch (error) {
  $("status").textContent =
    "Could not load usage. Check the server and reload.";
  console.error(error);
}
