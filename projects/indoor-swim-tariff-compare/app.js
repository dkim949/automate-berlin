"use strict";

const by_id = id => document.getElementById(id);
const minutes = by_id("minutes");
const day = by_id("day");
const slider = by_id("slider");
const form = by_id("rates");
const presets = document.querySelectorAll("[data-time]");
const euros = new Intl.NumberFormat("en-IE", {style: "currency", currency: "EUR"});
const money = amount => euros.format(amount / 100);
let mode = "example";
let editing = false;

/** @param {string} id @returns {PoolInput} */
function pool_input(id) {
  return {
    status: by_id(id + "_status").value,
    prices: ["90", "150", "day"].map(tier => by_id(id + "_" + tier).value),
  };
}

/** @param {Comparison} result @returns {void} */
function show_prices(result) {
  const {example, limit, minutes, difference, sse, mitte} = result;
  const pool = sse.price < mitte.price ? "SSE" : "Stadtbad Mitte";
  by_id("source").textContent = example ? "Example · Fictional prices" : "Your rates · " + day.value;
  by_id("saving").textContent = difference ? money(difference) + " less" : "Same price";
  by_id("summary").textContent = (difference ? "at " + pool : "at both pools") + " for " + minutes + " min";
  by_id("edit").hidden = example;
  by_id("example_label").hidden = !example;
  by_id("ticket").textContent = limit ? limit + "-minute ticket" : "Day ticket";

  for (const id of ["sse", "mitte"]) {
    const increase = result[id].increase;
    by_id(id + "_increase").textContent = increase === null
      ? "" : "+" + money(increase) + " vs " + (limit ? 90 : 150) + " min";
    by_id(id + "_price").textContent = money(result[id].price);
    const bar = by_id(id + "_bar");
    bar.max = Math.max(sse.price, mitte.price);
    bar.value = result[id].price;
  }
  by_id("extra").textContent = limit
    ? "Beyond " + limit + " min, pay the difference to the next ticket. SSE +" +
      money(sse.extra) + " · Mitte +" + money(mitte.extra) + "."
    : "Over 150 min, the day rate applies. Your stay still has to fit within public swimming hours.";
}

/** @returns {void} */
function render() {
  const manual = mode === "manual";
  const visit = {day: day.value, duration: minutes.value, mode};
  if (manual && !editing) {
    visit.rates = {
      from: by_id("from").value, through: by_id("through").value,
      sse: pool_input("sse"), mitte: pool_input("mitte"),
    };
  }
  const result = editing ? {error: visit_error(day.value, minutes.value)} : compare(visit);
  form.hidden = !editing;
  by_id("issue").hidden = !result.error;
  by_id("issue").textContent = result.error || "";
  by_id("results").hidden = editing || !!result.error;
  if (!by_id("results").hidden) show_prices(result);
  by_id("example").setAttribute("aria-pressed", String(!manual));
  by_id("manual").setAttribute("aria-pressed", String(manual));
  by_id("date_hint").textContent = manual
    ? "Changing the date resets both pool checks."
    : "Prices are fictional. Use My rates to compare prices you’ve checked.";

  sync_duration();
}

/** @returns {void} */
function sync_duration() {
  const value = Number(minutes.value);
  const valid = valid_minutes(minutes.value);
  minutes.setAttribute("aria-invalid", String(!valid));
  by_id("minus").disabled = !valid || value === 1;
  by_id("plus").disabled = !valid || value === 360;
  if (valid) slider.value = minutes.value;
  const fraction = (slider.value - slider.min) / (slider.max - slider.min);
  slider.style.setProperty("--fill", (fraction * 100) + "%");
  for (const button of presets) {
    button.setAttribute("aria-pressed", String(valid && value === Number(button.dataset.time)));
  }
}

/** @param {number|string} value @returns {void} */
function set_minutes(value) {
  minutes.value = value;
  render();
}

/** @param {"manual"|"example"} next @returns {void} */
function set_mode(next) {
  if (mode === next) return;
  mode = next;
  editing = mode === "manual";
  render();
}

by_id("example").onclick = () => set_mode("example");
by_id("manual").onclick = () => set_mode("manual");
by_id("edit").onclick = () => {
  editing = true;
  render();
  by_id("from").focus();
};
form.onsubmit = event => {
  event.preventDefault();
  editing = false;
  render();
  if (!by_id("issue").hidden) {
    editing = true;
    form.hidden = false;
  }
  const target = editing ? by_id("issue") : by_id("saving");
  target.tabIndex = -1;
  target.focus();
};
form.oninput = event => {
  const price = /^(sse|mitte)_(90|150|day)$/.exec(event.target.id);
  if (price) by_id(price[1] + "_status").value = "";
  else if (["from", "through"].includes(event.target.id)) {
    by_id("sse_status").value = by_id("mitte_status").value = "";
  }
  render();
};
by_id("same_day").onclick = () => {
  by_id("from").value = day.value;
  by_id("through").value = day.value;
  by_id("sse_status").value = by_id("mitte_status").value = "";
  render();
};
minutes.oninput = render;
minutes.onfocus = () => minutes.select();
by_id("minus").onclick = () => set_minutes(Number(minutes.value) - 1);
by_id("plus").onclick = () => set_minutes(Number(minutes.value) + 1);
slider.oninput = () => set_minutes(slider.value);
for (const button of presets) button.onclick = () => set_minutes(button.dataset.time);
day.oninput = () => {
  by_id("sse_status").value = "";
  by_id("mitte_status").value = "";
  editing = mode === "manual";
  render();
};
by_id("sources_open").onclick = () => by_id("sources").showModal();
by_id("close").onclick = () => by_id("sources").close();

day.value = new Intl.DateTimeFormat("sv-SE", {timeZone: "Europe/Berlin"}).format(new Date());
render();
