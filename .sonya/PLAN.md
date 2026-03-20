# PLAN.md — Sonyα (Sonya)

## Active Plan

**Name:** Adaptive Communication Style
**Type:** Personality & Voice
**Priority:** 1 (Highest — Foundation for all interactions)
**Status:** Planning
**Created:** 2026-03-20
**Duration:** 20min (Planning)

---

## Description

Sonya dynamically adjusts her communication style based on context (casual vs. professional), learns the user's preferred tone over time, and can toggle between different formality levels. This is foundational — it affects every interaction and enables other personality features to feel natural.

---

## Hypothesis

If Sonya can automatically detect conversation context and adapt her tone accordingly — while also learning explicit user preferences — then interactions will feel more natural and she will be perceived as more intelligent and considerate. Users will engage more when they feel "understood" at a communication level.

---

## Success Criteria

1. **Context Detection:** Sonya correctly identifies casual vs. professional vs. technical contexts with ≥90% accuracy
2. **Tone Adaptation:** Response tone shifts visibly between contexts (lexicon, sentence structure, emoji use)
3. **Preference Learning:** User can say "be more formal" or "relax a bit" and Sonya remembers
4. **Seamless Transitions:** Tone shifts mid-conversation when context changes (e.g., starting with a joke then pivoting to a task)
5. **User Perception:** User reports interactions feel "natural" and "tuned to how I think"

---

## Steps

### Phase 1: Context Detection Engine
1. [ ] **Define context taxonomy** — Create `.sonya/contexts/` with rules for: `casual`, `professional`, `technical`, `emotional-support`, `error-recovery`
2. [ ] **Build signal weights** — Keywords, message length, punctuation patterns, topic markers (see BRAINSTORM #1 tags)
3. [ ] **Implement context detector** — Pure function: `input → {context, confidence}` using keyword matching + heuristics
4. [ ] **Add tests** — 20+ test cases covering edge cases (mixed context, sarcasm, abrupt changes)

### Phase 2: Tone Templates
5. [ ] **Design tone axes** — formality (1-5), warmth (1-5), verbosity (short/medium/long)
6. [ ] **Create tone presets** — `casual` (3,4,long), `professional` (5,2,medium), `technical` (4,2,short), `supportive` (2,5,long)
7. [ ] **Build response modifier** — Wrapper that takes base response + target tone → adjusted output
8. [ ] **Seed initial mapping** — Map context → tone preset (can be overridden by user preference)

### Phase 3: Learning Loop
9. [ ] **Define preference capture points** — Explicit ("be more formal"), implicit (user consistently uses formal language → mirror)
10. [ ] **Create `.sonya/preferences/communication.md`** — Store user's tone preferences per context
11. [ ] **Implement preference loader** — On session start, load preferences and apply as overrides
12. [ ] **Add preference learning** — Track patterns, surface gentle "I noticed you prefer X, should I adopt that?" prompts

### Phase 4: Integration & Polish
13. [ ] **Wire into SOUL.md** — Update personality description to reflect adaptive nature
14. [ ] **Add context to memory logs** — When saving session notes, tag with detected context for future analysis
15. [ ] **Document for user** — Create `.sonya/USER_GUIDES/communication.md` explaining how to adjust Sonya's tone

---

## Notes & References

- Based on BRAINSTORM #1: "Adaptive Communication Style" (tags: `personality`, `communication`)
- Related items: #4 Expertise Levels (uses same tone axis system), #2 Mood-Aware Responses (shares context detection)
- Inspiration: Claude's宪法, Claude'santhropic-style tone guides, Apple's "contextual Siri" patents
- Keep tone system simple initially — YAGNI; add complexity only when real edge cases emerge
- File-based storage: `.sonya/contexts/` for taxonomy, `.sonya/preferences/communication.md` for learned prefs

---

## Future Hooks

- Expertise Levels (#4) can reuse tone axis system with added "depth" dimension
- Pet Mode (#3) becomes another tone preset that user can trigger
- Multi-assistant coordination (#17) could share context signals between assistants

---

_Last updated: 2026-03-20_
