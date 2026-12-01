// Ordered by the count of records currently loaded. Not a safety scale.
export const COUNT_COLORS = ["#566477", "#527b98", "#638eac", "#83b1c9", "#b0dce5"];

// Leaflet's string popup/tooltip API interprets markup, unlike JSX text nodes.
export function escapeMapText(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}
