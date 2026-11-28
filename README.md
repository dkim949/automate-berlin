# Automate Berlin

A civic-tech monorepo for everyday life in Berlin.

What changed in your neighborhood, where did that information come from, and what can you do next? Each project starts with a question a resident actually needs to answer.

## Project structure (proposed)

Independent projects live in one repository. Each keeps its own README, data sources, and setup, and can be run or deployed separately. The grouping directory below is a placeholder; no project folders exist yet. Share code when more than one project needs it.

```text
automate-berlin/
├── README.md
└── projects/                 # Provisional grouping directory
    └── roadworks-tracker/    # Example: track changes to planned roadwork dates
        ├── README.md
        ├── sources.md
        └── src/
```

A project README should explain the resident problem, what the project does, and how to verify the result. Source notes should record where the data came from, when it was checked, and what it cannot tell us.

## Status

Planning only. This repository does not yet contain any project code or offer a live service.
