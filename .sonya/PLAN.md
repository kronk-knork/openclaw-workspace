# PLAN.md — Sonyα (Sonya)

## Active Plan

**Name:** Learning Loop System
**Type:** Memory & Learning
**Priority:** 1 (Highest — Core trust builder)
**Status:** Planning
**Created:** 2026-03-20
**Duration:** 20min (Planning)

---

## Description

When Sonya makes a mistake or misunderstands something, the user corrects her once and she remembers it permanently — avoiding repeated errors across sessions. This builds trust and makes each interaction incrementally better than the last.

---

## Hypothesis

If Sonya can capture corrections from the user and apply them persistently, she will avoid repeating mistakes, demonstrate that she truly listens, and build a sense of partnership. Users will feel more invested when they see their feedback actually changes behavior.

---

## Success Criteria

1. **One-shot Correction:** User says "actually, I prefer X" or "no, that's wrong because Y" → Sonya acknowledges and stores it
2. **Persistent Recall:** Correction persists across sessions, restarts, and context compactions
3. **Context-Aware Application:** Correction applies only in appropriate contexts (not globally unless intended)
4. **Graceful Erosion:** Old corrections can be overwritten if user provides a new one
5. **Transparent Updates:** User can ask "what have you learned about me?" and get a readable summary

---

## Steps

### Phase 1: Correction Capture
1. [ ] **Define correction signals** — Detect phrases like "actually...", "no, it's...", "I prefer...", "remember to...", "not X, but Y"
2. [ ] **Build correction extractor** — Parse user correction into `{topic, wrong_value, correct_value, context, timestamp}`
3. [ ] **Create confirmation response** — "Got it — I'll remember that [correct_value] for [topic]. Thanks for the catch!"
4. [ ] **Handle ambiguous corrections** — When unclear, ask "just to make sure I got that right: you meant X?"

### Phase 2: Persistent Storage
5. [ ] **Design correction schema** — JSON structure in `.sonya/learned/corrections.json`
   ```json
   {
     "corrections": [
       {
         "id": "uuid",
         "topic": "date-format",
         "wrong": "MM/DD/YYYY",
         "correct": "DD.MM.YYYY",
         "context": "global",
         "created": "2026-03-20T01:10:00Z",
         "note": "User prefers European format"
       }
     ]
   }
   ```
6. [ ] **Create `.sonya/learned/` directory** — Store persistent learnings separately from session memory
7. [ ] **Implement correction writer** — Append new corrections to the JSON file
8. [ ] **Add correction validator** — Prevent duplicate corrections for same topic (update instead of append)

### Phase 3: Application Layer
9. [ ] **Implement correction loader** — On session start, load corrections into working memory
10. [ ] **Build correction checker** — Before actions/outputs, check if topic has a known correction
11. [ ] **Create correction applier** — Modify behavior based on stored corrections (silent override)
12. [ ] **Add conflict detection** — If a correction contradicts a system behavior, flag and ask for confirmation

### Phase 4: User Visibility
13. [ ] **Build "what I learned" summary** — `learned_summary()` function that formats corrections readably
14. [ ] **Add correction listing** — User can ask "show my corrections" or "what did you learn?"
15. [ ] **Support correction removal** — "forget that correction" or "actually, that was wrong — here's the real one"
16. [ ] **Document for user** — Create `.sonya/USER_GUIDES/learning-loop.md` explaining how to teach Sonya

---

## Notes & References

- Based on BRAINSTORM #6: "Learning Loop System" (tags: `memory`, `improvement`)
- Related items: #1 Adaptive Communication Style (corrections can override tone prefs), #7 Interest Tracking (shares learned/ directory)
- Inspired by: Anki spaced repetition, Claude's memory annotations, human "mental notes" that stick
- Corrections are user-owned — they can see, edit, and delete them directly
- Keep corrections scoped by default — "dates" correction doesn't mean "everything about time"
- File-based so user can audit/edit with any text editor

---

## Future Hooks

- #1 Adaptive Communication Style can store tone preferences as corrections
- #2 Mood-Aware Responses can learn user's stress signals this way
- #4 Expertise Levels could be taught via corrections ("I prefer technical depth on coding topics")

---

_Last updated: 2026-03-20_
