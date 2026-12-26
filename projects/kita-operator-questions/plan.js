"use strict";

const topics = {
  settling: "Wie gestalten Ihre Kitas die Eingewöhnung? Was kann je nach Haus anders sein?",
  meals: "Welche Regeln gelten für das Essen in Ihren Kitas? Wo gibt es Unterschiede?",
  parents: "Wie können Eltern in Ihren Kitas mitentscheiden? Was regelt jedes Haus selbst?",
};

const local_questions = {
  vacancy: "Ist zum gewünschten Start ein Platz frei?",
  application: "Wie und bis wann melde ich mein Kind hier an?",
};

const example_ids = ["01010460", "01010450", "01010280"];

function group_sites(sites, providers) {
  const groups = new Map();
  const seen = new Set();
  for (const site of sites) {
    const { e_nr, t_nr } = site;
    if (typeof e_nr !== "string" || !e_nr.trim() || seen.has(e_nr)) {
      throw new Error("Fehlende oder doppelte Kita-Nummer.");
    }
    if (typeof t_nr !== "string" || !t_nr.trim() || !Object.hasOwn(providers, t_nr)) {
      throw new Error("Unbekannter Träger.");
    }
    seen.add(e_nr);
    if (!groups.has(t_nr)) {
      groups.set(t_nr, { t_nr, provider: providers[t_nr], sites: [] });
    }
    groups.get(t_nr).sites.push(site);
  }
  return [...groups.values()];
}

// A changed shortlist may need a fresh answer about exceptions at that provider.
function build_plan(groups, selected_ids, topic) {
  if (!Object.hasOwn(topics, topic)) throw new Error("Unbekanntes Thema.");
  const remaining = new Set(selected_ids);
  const plan = [];
  for (const group of groups) {
    const sites = group.sites.filter(site => remaining.delete(site.e_nr));
    if (!sites.length) continue;
    const scope = sites.map(site => site.e_nr).join("-");
    plan.push({
      ...group,
      policy: { key: [group.t_nr, topic, scope].join(":"), text: topics[topic] },
      sites: sites.map(site => ({
        ...site,
        questions: Object.entries(local_questions).map(([kind, text]) => ({
          key: site.e_nr + ":" + kind, text,
        })),
      })),
    });
  }
  if (remaining.size) throw new Error("Unbekannte Kita in der Auswahl.");
  return plan;
}

if (typeof module !== "undefined") module.exports = { group_sites, build_plan, example_ids };
