# CodeStorm Hackathon

A flexible, modular project workspace for CodeStorm Karachi Hack Day 2026.

> **Challenge: To be announced at the event.** This repository is intentionally prepared as a lightweight foundation. The product, problem statement, features, data model, and visual identity will be decided only after the official challenge is revealed.

## Approach

We will first understand the assigned problem, identify its primary users, and define the smallest useful solution. The application will then be specialized around that problem rather than forcing an early idea into the project.

### Repository structure

```text
.
├── frontend/     # React + TypeScript application
└── README.md     # Project overview and team notes
```

## Getting started

See [frontend/README.md](./frontend/README.md) for frontend setup and development commands.

## Architecture principles

- **Modular:** Keep features isolated so they can be added, changed, or removed quickly.
- **Backend-independent:** Frontend communicates through a small API layer; backend modules can be developed independently.
- **Configurable:** Challenge-specific navigation, labels, and enabled features should be defined centrally.
- **Understandable:** Prefer clear names, small components, and straightforward data flow over unnecessary abstractions.
- **Demo-ready:** Prioritize a reliable end-to-end user journey and clear feedback for loading, empty, success, and error states.

## Hackathon workflow

1. Read and clarify the official challenge.
2. Identify users, their problem, and the core user journey.
3. Agree on API contracts and divide backend work into independent modules.
4. Specialize the frontend configuration and implement the essential screens.
5. Integrate, test, deploy, and prepare the demonstration.

## Status

- [x] Repository initialized
- [x] Frontend foundation added
- [ ] Official challenge selected
- [ ] Product scope and user journey defined
- [ ] Backend modules and API contracts agreed
- [ ] MVP implemented and tested

## Team

Update this section with team members and responsibilities once the team is finalized.
