# Automate Berlin

Small tools for everyday life in Berlin. The goal is to turn public information into something residents can act on: what changed, where the information came from, and what to do next.

## Project structure (proposed)

Start with one small project. Give each project its own README, source notes, and instructions for running it locally. Add shared code only when two projects actually need it.

```text
automate-berlin/
├── README.md
└── projects/                 # Add folders as projects start
    └── roadworks-tracker/    # Example: track changes to planned roadwork dates
        ├── README.md
        ├── sources.md
        └── src/
```

A project README should explain the resident problem, what the tool does, and how to verify the result. Source notes should record where the data came from, when it was checked, and what it cannot tell us.

## Status

Planning only. This repository does not yet contain any project code or offer a live service.
