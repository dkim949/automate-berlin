/**
 * @typedef {{id:string, role:string, street:string, zip:string, codes:string[]}} Site
 * @typedef {{course:string, code:string, site:string, address:string, source:string,
 * checked:string, note:string, entrance?:string}} Evidence
 * @typedef {{id:string, name:string, url?:string, sites:Site[], evidence?:Evidence[]}} School
 */

/** @param {string} course @returns {string} */
function directory_code(course) {
  return course === "FS-SP" ? "FS" : course;
}

/** @param {Site} site @param {boolean} demo_mode @returns {string} */
function address(site, demo_mode) {
  return `${site.street}, ${site.zip} ${demo_mode ? "Musterstadt" : "Berlin"}`;
}

/**
 * Exact match only. An absent, conflicting or incomplete record gives no destination.
 * @param {School} school
 * @param {string} course
 * @param {boolean} [demo_mode]
 * @returns {{site: Site, evidence: Evidence} | null}
 */
function check(school, course, demo_mode = false, now = new Date()) {
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin" }).format(now);
  if (!school || !course) return null;
  const matches = school.evidence?.filter(item => item.course === course);
  if (matches?.length !== 1) return null;

  const evidence = matches[0];
  const sites = school.sites.filter(site => site.id === evidence.site);
  const date = new Date(evidence.checked);
  if (sites.length !== 1 || evidence.code !== directory_code(course) || !evidence.note?.trim() ||
      !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== evidence.checked || evidence.checked > today ||
      evidence.source !== (demo_mode ? "https://schule.example/" : school.url) ||
      !evidence.source?.startsWith("https://")) return null;

  const site = sites[0];
  if (!site.codes.includes(evidence.code) || address(site, demo_mode) !== evidence.address) return null;
  return { site, evidence };
}

if (typeof module !== "undefined") module.exports = { check, address };
