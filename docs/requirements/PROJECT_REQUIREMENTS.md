# Solid Period Tracker - AI Implementation Brief

## Goal
Build a privacy-first period tracking web app using the Solid ecosystem. The app must keep the user’s personal health data in their own Solid pod and preserve the existing data model already defined in this repository.

## Core constraints
- The app must use Solid for personal data storage.
- The existing ontology and data model must be kept as the source of truth.
- The web app is the first priority.
- A Java backend may be added later as an API layer, but it must not replace the Solid pod as the user data store.
- A mobile app might be added later.
- The system must be designed for privacy, user control, and future extension.

## Existing model to preserve
Use and respect the current vocabulary already defined in:
- data/SolidPeriodTrackerVocabulary.ttl
- data/SolidPeriodTrackerVocabulary.js

Important concept names:
- PeriodEntry
- CycleStatistic
- PeriodStatistic
- startDate
- endDate
- periodLength
- cycleLength
- averageCycleLength
- averagePeriodLength

## MVP requirements
### User identity
- User can log in with a Solid identity.
- App can read the user WebID and storage location.
- Login/logout flow should work smoothly.

### Period tracking
- User can create period entries.
- Each entry includes start date and end date.
- User can edit and delete entries.
- Entries must be stored in a Solid-compatible way.

### Statistics / derived data
- App can display cycle data using the project vocabulary.
- App can compute or display period length and cycle length.
- Data should remain consistent with the ontology.

### Web app behavior
- Modern, usable interface for managing data.
- Clear views for adding/editing entries and viewing statistics.
- Should feel like a real web app, not an experimental prototype.

## Architecture guidance
### Current phase
- Build a web app using Solid-compatible frontend patterns.
- Use the user’s Solid pod as the storage layer.
- Keep the app focused on the pod data and the existing RDF vocabulary.

### Later phase
- Add a Java backend as a REST API for future web/mobile clients.
- The API should read/write through the Solid pod where needed.
- Do not duplicate personal health data in a separate database unless required for a clear optimization.

## Non-goals for the first version
- Full mobile app
- Large Java backend
- Complex analytics platform
- Social sharing or collaborative features
- Heavy data duplication outside Solid

## Acceptance criteria
The implementation is successful if:
- the user can log in with a Solid identity
- the app can read and write period data in the user pod
- the system keeps the existing vocabulary and model intact
- the app is structured as a usable web app
- the design supports future Java API integration without redesigning the data model

## Implementation notes for the AI
- Do not move away from the Solid-first model.
- Do not replace the RDF vocabulary with ad hoc JSON-only structures.
- Keep domain objects aligned with the project ontology.
- Prefer clear, maintainable structure over framework-heavy complexity.
- For now, focus on the web app and Solid interaction.
- Treat the Java backend as a future layer, not the starting point.

# Resources
* to read for design & features: https://www.vox.com/the-goods/2018/11/13/18079458/menstrual-tracking-surveillance-glow-clue-apple-health