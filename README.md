# Automate Berlin

A civic-tech monorepo for everyday life in Berlin.

What changed in your neighborhood, where did that information come from, and what can you do next? Each project starts with a question a resident actually needs to answer.

## Live tools

[Automate Berlin](https://dkim949.github.io/automate-berlin/) · [Apartment Layout Planner](https://dkim949.github.io/automate-berlin/projects/apartment-layout-planner/) · [Check fit](https://dkim949.github.io/automate-berlin/projects/apartment-layout-planner/#fit) · [Sample plans](https://dkim949.github.io/automate-berlin/projects/apartment-layout-planner/#examples)

GitHub Pages publishes only the homepage and the standalone planner. After changing planner source, run `npm run check` inside [the project](projects/apartment-layout-planner/) and commit its rebuilt HTML. Changes to either HTML file or the Pages workflow on main trigger deployment.

## Projects

- [Berlin Crime Map](projects/crime-map/) — explore the former standalone map locally with synthetic records. Follow the [official publications](https://www.berlin.de/polizei/polizeimeldungen/) for actual reports. Counts on this map do not measure personal safety.

## Try the local pilots

Open [pilots.html](pilots.html) in a browser **from the local checkout**. Start in Korean or switch to German. No server, sign-in or installation is required; only following an official source link needs internet access. These examples use a fixed **1 December 2026** source snapshot, not live conditions.

| Resident question | What to try |
| --- | --- |
| [Has my roadworks end date changed?](projects/roadworks-changes/) | Compare the correction with the later works estimate; see why neither is a confirmed reopening. |
| [Can I take this item to a Lichtenberg Kieztag?](projects/kieztag-check/) | Compare a mattress, paint and an unlisted item before deciding whether to make the trip. |
| [Can I comment on plan 11-191 on this date?](projects/participation-window/) | Compare the published last day with the next day. This pilot links out; it never takes submissions. |

The three are alternatives for review, not three ongoing services. See [verification instructions](pilot-assets/README.md).

## Project structure

Each project lives under `projects/<name>/` and keeps its own setup, data sources, limitations, and verification instructions. The Crime Map migration does not start a hosted service or a data collection schedule.
