"use strict";

const by_id = id => document.getElementById(id);
const options = by_id("options");
const groups_view = by_id("groups");
const topic = by_id("topic");
const done = new Set();

function element(tag, class_name, text) {
  const node = document.createElement(tag);
  if (class_name) node.className = class_name;
  if (text) node.textContent = text;
  return node;
}

function icon(symbol, class_name) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  const use = document.createElementNS(ns, "use");
  use.setAttribute("href", "#" + symbol);
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("class", class_name);
  svg.append(use);
  return svg;
}

function source_link(title, url) {
  const link = element("a", "", title);
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.append(icon("arrow", "icon"));
  return link;
}

function provider_name(provider, tag) {
  const title = element(tag, "provider");
  title.append(icon(provider.symbol, "symbol"), provider.name);
  return title;
}

function checkbox(value, checked) {
  const input = element("input");
  input.type = "checkbox";
  input.value = value;
  input.checked = checked;
  input.autocomplete = "off";
  return input;
}

function picker_group(group) {
  const fieldset = element("fieldset");
  fieldset.append(provider_name(group.provider, "legend"));
  for (const site of group.sites) {
    const row = element("label", "option");
    const name = element("span", "", site.name);
    name.append(element("small", "", site.address));
    row.append(checkbox(site.e_nr, example_ids.includes(site.e_nr)), name);
    fieldset.append(row);
  }
  return fieldset;
}

function task(question) {
  const row = element("label", "task");
  row.append(checkbox(question.key, done.has(question.key)), element("span", "", question.text));
  return row;
}

function plan_card(group) {
  const card = element("article", "panel");
  const header = element("div", "row");
  const { provider } = group;
  header.append(provider_name(provider, "h3"), source_link("Zum Träger", provider.policy_url));

  const policy = element("fieldset", "policy");
  policy.append(element("legend", "", "Einmal beim Träger"), task(group.policy));
  card.append(header, policy, element("h4", "", "Bei jeder Kita einzeln"));
  for (const site of group.sites) {
    const fieldset = element("fieldset", "site");
    const legend = element("legend");
    legend.append(source_link(site.name, site.url), element("small", "", site.address));
    fieldset.append(legend, ...site.questions.map(task));
    card.append(fieldset);
  }
  return card;
}

function start() {
  const groups = group_sites(sites, providers);
  options.replaceChildren(...groups.map(picker_group));
  const picks = [...options.querySelectorAll("input")];
  const sample_ready = example_ids.every(id => picks.some(input => input.value === id));
  by_id("site-count").textContent = picks.length + " Kitas in Mitte · Stand 31.12.2025";
  by_id("sample-error").hidden = sample_ready;
  by_id("example").disabled = !sample_ready;
  const print_button = by_id("print-sheet");

  function update_summary() {
    const selected = picks.filter(input => input.checked);
    const count = selected.length;
    const example = count === example_ids.length && selected.every(input => example_ids.includes(input.value));
    const providers_count = groups_view.childElementCount;
    const total = groups_view.querySelectorAll("input").length;
    by_id("summary").textContent = (example ? "Beispiel · " : "") + count + (count === 1 ? " Kita" : " Kitas")
      + " · " + providers_count + " Träger · " + done.size + " von " + total + " geklärt";
  }

  function render() {
    const selected = picks.filter(input => input.checked).map(input => input.value);
    const plan = build_plan(groups, selected, topic.value);
    groups_view.replaceChildren(...plan.map(plan_card));
    const active = new Set([...groups_view.querySelectorAll("input")].map(input => input.value));
    for (const key of done) {
      if (!active.has(key)) done.delete(key);
    }
    by_id("empty").hidden = plan.length > 0;
    by_id("clear").disabled = print_button.disabled = plan.length === 0;
    update_summary();
  }

  function select(ids) {
    for (const input of picks) input.checked = ids.includes(input.value);
    render();
  }

  groups_view.addEventListener("change", ({ target }) => {
    if (target.checked) done.add(target.value);
    else done.delete(target.value);
    update_summary();
  });
  options.addEventListener("change", render);
  by_id("clear").onclick = () => select([]);
  by_id("example").onclick = () => select(example_ids);
  topic.onchange = render;
  print_button.onclick = () => window.print();
  render();
}

by_id("about").onclick = () => by_id("sources").showModal();
by_id("close").onclick = () => by_id("sources").close();
try {
  start();
} catch (error) {
  document.querySelector(".workspace").hidden = true;
  by_id("error").hidden = false;
  console.error(error);
}
