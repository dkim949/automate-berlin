# Automate Berlin

A civic-tech monorepo for everyday life in Berlin.

What changed in your neighborhood, where did that information come from, and what can you do next? Each project starts with a question a resident actually needs to answer.

## Projects

- [Berlin Now](projects/berlin-now/) offers an offline pixel-art map of Alexanderplatz and Tegel, plus a separate Alexanderplatz time and weather pilot. Movement in the pilot is simulated.
- [Berlin Crime Map](projects/crime-map/) — explore the former standalone map locally with synthetic records. Follow the [official publications](https://www.berlin.de/polizei/polizeimeldungen/) for actual reports. Counts on this map do not measure personal safety.

## Project structure

Each project lives under `projects/<name>/` and keeps its own setup, data sources, limitations, and verification instructions. The Crime Map migration does not start a hosted service or a data collection schedule.
