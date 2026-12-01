# Product plan & roadmap

**Status:** Planning / early evolution from the Plate Log gym tracker baseline.

## Vision

Evolve **Health Director** from a gym-only exercise tracker into a local-first daily planner and tracker for physical health, covering both **training/activity** and **nutrition/meals**.

## Planned areas of expansion

1. **Multi-modality exercise planning & tracking**
   - Gym / resistance training (already implemented)
   - Yoga & mobility sessions (duration, style/focus, notes)
   - Walking & running (duration, distance, pace/steps, route/notes)
   - Outdoor & recreational activities (hiking, cycling, sports, etc.)
   - Unified weekly planning and activity calendar/heatmap across all movement types

2. **Meal planning & nutrition**
   - Daily/weekly meal planning
   - Meal logging and repeatable staples/templates
   - Optional calorie/macro or habit tracking alongside body weight & training load

3. **Core quality & backlog from baseline**
   - Rest timer integration inside the top workout bar (`#wbar`)
   - Easier plan row deletion (swipe or long-press)
   - Mini trend indicators on collapsed lift cards
   - 7-day rolling average body weight option for strength standards
   - Optional local vendoring of chart assets for strict offline `file://` use

## Principles to keep

- Local-first storage and transparent JSON backup/restore (preserving compatibility with existing `platelog.v1` workout/body data unless an explicit migration is introduced).
- Fast daily logging with minimal friction on mobile.
- Honest metrics with clear separation between logged facts and estimates.
