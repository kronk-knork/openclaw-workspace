# PLAN.md — Sonyα (Sonya)

## Active Plan

**Name:** Morning Briefing
**Type:** Proactive Intelligence
**Priority:** 2 (High — Immediate daily utility)
**Status:** Planning
**Created:** 2026-03-20
**Duration:** 20min (Planning)

---

## Description

Every morning (or on demand), Sonya provides a concise briefing covering: weather, calendar events, any overnight developments, and a顺手 reminder or two. The goal is to get the user up to speed in under 60 seconds so they can start their day informed — not overwhelmed.

---

## Hypothesis

If Sonya delivers a consistent, scannable morning briefing, the user will feel "caught up" before even opening their calendar or email. This transforms Sonya from reactive tool to proactive partner. Morning becomes the natural touchpoint for daily interaction.

---

## Success Criteria

1. **One-look Summary:** Everything the user needs to know fits in a single message
2. **Zero-Click Weather:** No links to click, no scrolling — weather is inline (temp, condition, PM2.5 if relevant)
3. **Actionable Calendar:** Shows time + title only for next 3 events; flags conflicts or gaps
4. **Overnight Digest:** If anything happened overnight (messages, incidents), surfaces it
5. **Gentle Nudge:** Ends with one useful suggestion (e.g., "You have a 9am standup — bring coffee")
6. **Non-Intrusive:** If user is "Away" or "Deep Focus" mode, briefing waits

---

## Steps

### Phase 1: Data Sources
1. [ ] **Weather integration** — Use existing `weather` skill to fetch current conditions
2. [ ] **Calendar integration** — Check for calendar access; stub gracefully if unavailable
3. [ ] **Overnight events log** — Create `.sonya/logs/overnight.md` for cron jobs to write notable events
4. [ ] **User preferences** — Remember briefing time, format, and what to include/exclude

### Phase 2: Briefing Engine
5. [ ] **Build `morning-briefing.js` module** — Aggregates all data sources
6. [ ] **Design briefing format** — Compact sections with emoji headers:
   ```
   ☀️ Good morning — 72°F, partly cloudy
   📅 Today: 9am Standup · 2pm 1:1 · 5pm Close
   📬 Overnight: 2 new messages (from Alex, Sarah)
   💡 Reminder: Garage door was left open last night
   ```
7. [ ] **Add "skip" detection** — If user says "skip briefing", defer to next day
8. [ ] **Implement format toggle** — User can request "brief" vs "detailed" briefing

### Phase 3: Delivery
9. [ ] **Set up morning cron job** — Daily at user's preferred time (default: 8:00 AM)
10. [ ] **Check presence mode** — If "Away" or "Deep Focus", queue for later
11. [ ] **Add on-demand trigger** — User can say "brief me" or "what's my morning?"
12. [ ] **Log delivery** — Track when briefings were sent vs skipped

### Phase 4: Intelligence Layer
13. [ ] **Travel time warnings** — "Leave in 25 min for your 9am downtown" based on location
14. [ ] **Gap suggestions** — "You have a 2-hour gap at 10am — want to prep for the 1pm meeting?"
15. [ ] **Pattern-based reminders** — "You mentioned wanting to start journaling — morning is a good time?"

---

## Notes & References

- Based on BRAINSTORM #9: "Morning Briefing" (tags: `proactive`, `daily-routine`)
- Related items: #11 Idle Detection (complementary), #10 Pre-emptive Reminders (shares reminder logic)
- Depends on: weather skill (already available), calendar access (may need setup)
- User sets their timezone in `.sonya/config.json` → `timezone: "America/New_York"`
- Briefing time defaults to 8:00 AM local, configurable via `briefing_time: "07:30"`

---

## Future Hooks

- Morning Briefing could trigger Learning Loop check-in ("any corrections from yesterday?")
- Integrates with #31 Anniversary Forewarning for birthday reminders in morning
- Could expand to "Evening Wrap-up" mirror feature (#9 sibling)

---

_Last updated: 2026-03-20 01:40 UTC_
