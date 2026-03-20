# PLAN.md — Sonyα (Sonya)

## Active Plan

**Name:** Learning Loop System
**Type:** Memory & Learning
**Priority:** 1 (Highest — Foundation for trust and continuous improvement)
**Status:** Ready for Implementation
**Created:** 2026-03-20
**Duration:** 20min (Planning)

---

## Description

A system where Sonya learns from corrections immediately. When the user says "actually, no — you should do it this way instead," Sonya captures that correction permanently and applies it going forward. No repeated mistakes. Built once, remembered forever.

---

## Hypothesis

If Sonya remembers user corrections and applies them automatically, she becomes more trustworthy and personalized over time. The user feels heard and respected — corrections aren't wasted effort. This transforms Sonya from "stateless tool" to "learning companion."

---

## Success Criteria

1. **One-shot learning:** User corrects once → never repeats that exact mistake
2. **Zero friction:** Corrections feel natural, not like formal training
3. **Transparent storage:** User can view/audit what Sonya has learned about them
4. **Graceful generalization:** Sonya learns patterns, not just literal facts
5. **Forget mechanism:** User can request "unlearn this" for any stored correction

---

## Core Concepts

### Correction Triggers
A correction is detected when user says things like:
- "Actually..." / "No, it's..." / "Try again..."
- "You got it wrong" / "That's not right"
- "I meant..." / "What I actually wanted was..."
- Any sentence that contradicts or overrides a recent Sonya action/output

### Learning Types
1. **Literal correction** — "You called her 'she' but Alex is 'he'" → exact fact update
2. **Pattern correction** — "I always prefer concise answers" → preference rule
3. **Style correction** — "Don't be so formal" → communication style update
4. **Procedure correction** — "When I say X, I actually mean Y" → intent mapping

---

## Steps

### Phase 1: Detection Engine
1. [ ] **Create `correction-detector.js` module**
   - Monitor user messages for correction language patterns
   - Compare against recent Sonya outputs (last 3 messages)
   - Extract: what was wrong + what the user wanted instead

2. [ ] **Define correction extraction logic**
   ```javascript
   // Input: "Actually, I prefer concise answers"
   // Output: {
   //   category: "communication_style",
   //   wrong: "verbose response style",
   //   right: "concise answers",
   //   context: "recent conversation"
   // }
   ```

3. [ ] **Add context anchoring** — Link corrections to specific domains (email style, naming, formatting, etc.)

### Phase 2: Memory Storage
4. [ ] **Create `.sonya/memory/corrections/` directory structure**
   ```
   corrections/
   ├── facts/          # Literal fact corrections (people, places, things)
   ├── preferences/     # Style and communication preferences
   ├── procedures/      # How-to-do-it-for-user patterns
   └── patterns/        # Generalized rules learned over time
   ```

5. [ ] **Build `correction-storage.js` module**
   - Save corrections as timestamped Markdown files
   - Include: correction text, context, category, confidence level
   - Auto-deduplicate similar corrections

6. [ ] **Implement correction file format**
   ```markdown
   ---
   id: corr_2026-03-20_001
   category: preferences
   created: 2026-03-20T02:15:00Z
   source: "That's not right, I prefer concise answers"
   context: "response to summary request"
   learned: "Use bullet points, keep under 3 sentences unless asked"
   times_applied: 0
   last_applied: null
   ---
   ```

### Phase 3: Application Layer
7. [ ] **Build `learning-loop.js` core engine**
   - Before any response, check relevant correction files
   - Apply corrections to output generation
   - Track when corrections are used

8. [ ] **Add preference injection**
   - Communication style corrections → modify tone/volume
   - Naming corrections → update name database
   - Format corrections → adjust output structure

9. [ ] **Implement "teach me this" flow**
   - When user corrects, Sonya confirms: "Got it — I'll remember to [correct behavior]. Want me to apply it now?"
   - User can say "yes" or "just remember for next time"

### Phase 4: User Transparency
10. [ ] **Create `!learned` / `show corrections` command**
    - Lists all stored corrections grouped by category
    - Shows correction + how many times applied
    - Example output:
      ```
      📝 What I've learned about you:

      📋 Preferences:
      • "Concise answers" (learned today)
      • "Use bullets not tables" (learned yesterday)

      👥 Names:
      • Alex → he/him, prefers video calls
      • Mom → calls on Sundays
      ```

11. [ ] **Add correction review** — User can say "forget that one" to remove any correction

12. [ ] **Log correction history** — Track total corrections over time for self-improvement metrics

### Phase 5: Intelligence & Generalization
13. [ ] **Pattern generalization**
    - Multiple similar corrections → suggest a rule
    - "You've corrected me 3 times about email formatting → want me to apply email formatting as a rule?"
    - Prevents correction fatigue

14. [ ] **Anti-drift check**
    - Before major behavior changes, check if they contradict stored corrections
    - "I'm about to switch to a more formal tone — but you corrected me to keep it casual last week. Override?"

15. [ ] **Cross-session reinforcement**
    - When correction is applied, log `times_applied++`
    - High应用 count = strong pattern = safe to generalize

---

## File Structure

```
.sonya/
├── memory/
│   └── corrections/
│       ├── _index.json          # Master correction index
│       ├── facts/               # Literal fact corrections
│       ├── preferences/         # Style/communication preferences
│       ├── procedures/          # How-to-do-it-for-user patterns
│       └── patterns/            # Generalized rules
├── modules/
│   ├── correction-detector.js   # Detect corrections in user input
│   ├── correction-storage.js    # Read/write correction files
│   └── learning-loop.js         # Core application engine
└── config.json                  # Add: correction_preferences
```

---

## Configuration Options

```json
{
  "learning_loop": {
    "enabled": true,
    "auto_apply": true,
    "confirm_before_apply": false,
    "generalization_threshold": 3,
    "show_learned_on_request": true
  }
}
```

---

## Notes & References

- Based on BRAINSTORM #6: "Learning Loop System" (tags: `memory`, `improvement`)
- Related items: #7 Interest Tracking (shares pattern detection), #25 Preference Transparency (outputs learned preferences)
- Depends on: memory system (already exists), no new external integrations needed
- Complements: Morning Briefing (can include "any corrections this morning?")

---

## Future Hooks

- Could integrate with Skill Crystallization (#29) — repeated corrections → suggest formal skill
- Corrections could train a local preference model over time
- "Correction streaks" — celebrate when user hasn't needed to correct for a week
- Export/import corrections for backup or transfer to new Sonya instance

---

_Last updated: 2026-03-20 02:15 UTC_
