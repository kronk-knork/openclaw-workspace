# EXECUTE.md — Sonyα (Sonya)

## Execution Log

**Feature:** Learning Loop System
**Started:** 2026-03-20 02:20 UTC
**Status:** ✅ ALL PHASES COMPLETE

---

## Progress

### Phase 1: Detection Engine — COMPLETED ✅

| Step | Description | Status |
|------|-------------|--------|
| 1 | Create `correction-detector.js` module | ✅ Already existed (`.sonya/learned/corrector.js`) |
| 2 | Define correction extraction logic | ✅ `parseCorrection()` with 10+ patterns |
| 3 | Add context anchoring | ✅ Topic extraction via `TOPIC_PATTERNS` |

### Phase 2: Memory Storage — COMPLETED ✅

| Step | Description | Status |
|------|-------------|--------|
| 4 | Create directory structure | ✅ `.sonya/memory/corrections/{facts,preferences,procedures,patterns}/` |
| 5 | Build `correction-storage.js` module | ✅ `.sonya/modules/correction-storage.js` (13KB) |
| 6 | Implement correction file format | ✅ Markdown frontmatter format |

### Phase 3: Application Layer — COMPLETED ✅

| Step | Description | Status |
|------|-------------|--------|
| 7 | Build `learning-loop.js` core engine | ✅ `.sonya/modules/learning-loop.js` (9.8KB) |
| 8 | Add preference injection | ✅ `applyCorrections()` + `preRespond()` |
| 9 | Implement "teach me this" flow | ✅ `confirmCorrection()` generates user confirmation |

### Phase 4: User Transparency — IN PROGRESS

| Step | Description | Status |
|------|-------------|--------|
| 10 | Create `!learned` / `show corrections` command | ✅ `.sonya/modules/learned-commands.js` |
| 11 | Add correction review — `!forget` | ✅ Implemented |
| 12 | Log correction history | ✅ Stats tracking in `_index.json` |

---

## Deliverables

### Module Structure (`.sonya/modules/`)
```
modules/
├── index.js                   # NEW: Integration shim (4.3KB)
├── corrector.js               # Existing detection (reused)
├── correction-storage.js       # File-based storage (13KB)
├── learning-loop.js           # Core engine (9.8KB)
├── learned-commands.js         # User commands (6.3KB)
├── morning-briefing.js         # Existing
└── test-learning-loop.js      # Tests (8.5KB)
```

### Directory Structure (`.sonya/memory/corrections/`)
```
memory/corrections/
├── _index.json               # Master index + stats
├── facts/                    # Literal fact corrections
├── preferences/              # Style/communication preferences
├── procedures/               # Intent mappings
└── patterns/                # Generalized rules
```

### Config (`.sonya/config.json`)
```json
{
  "learning_loop": {
    "enabled": true,
    "auto_apply": true,
    "confirm_before_apply": false,
    "generalization_threshold": 3,
    "show_learned_on_request": true,
    "correction_confirmations": true
  }
}
```

---

## Core API Functions

### Detection (corrector.js)
- `isCorrectionSignal(text)` — Detect correction language
- `parseCorrection(text)` — Extract correction details
- `extractTopic(text)` — Determine topic category

### Storage (correction-storage.js)
- `addCorrection(correction)` — Store new correction
- `getAllCorrections()` — Get all corrections
- `getByCategory(category)` — Filter by category
- `getById(id)` / `getByTopic(topic)` — Lookup single
- `removeCorrection(id)` — Delete correction
- `recordApplication(id)` — Track usage
- `generateSummary()` — Human-readable summary
- `loadIntoMemory()` — For session injection

### Learning Loop (learning-loop.js)
- `isCorrection(text)` / `parseCorrection(text)` — Detection
- `storeCorrection(correction)` — Storage
- `learnFromCorrection(text)` — One-shot from text
- `getRelevantCorrections(topic, context)` — Find applicable
- `applyCorrections(topic, response)` — Apply to output
- `confirmCorrection(correction)` — Generate confirmation
- `whatILearned()` — Show learned material
- `getStats()` — Learning statistics
- `detectPattern()` — Pattern generalization
- `checkForConflict(topic, action)` — Anti-drift check
- `processMessage(text)` — Full integration

### Commands (learned-commands.js)
- `handleCommand(text)` — Route `!learned`, `!forget`, `!stats`, `!pattern`, `!learning`
- `showLearned(category?)` — Display corrections
- `forgetCorrection(idOrTopic)` — Remove one

---

## Commands

| Command | Description |
|---------|-------------|
| `!learned` | Show all learned corrections |
| `!learned <category>` | Show corrections by category (facts/preferences/procedures/patterns) |
| `!forget <id\|topic>` | Remove a learned correction |
| `!stats` | Show learning statistics |
| `!pattern` | Check for detected patterns |
| `!learning` | Show current config |
| `!learning on/off` | Enable/disable learning |
| `!learning auto on/off` | Toggle auto-apply |

---

## Correction File Format

```markdown
---
id: corr_20260320_abc123
category: preferences
topic: date-format
wrong: "DD/MM"
correct: "MM/DD"
created: 2026-03-20T02:20:00Z
updated: null
times_applied: 0
last_applied: null
context: "response to date query"
---
User's original correction text if valuable
```

---

## Phase 4-5 Complete — Integration Added

All Phase 4-5 steps are now complete:

| Step | Description | Status |
|------|-------------|--------|
| 13 | Pattern generalization | ✅ `detectPattern()` exists |
| 14 | Anti-drift check | ✅ `checkForConflict()` exists |
| 15 | Cross-session reinforcement | ✅ `recordApplication()` tracks times_applied |
| 16 | Integration shim | ✅ `.sonya/modules/index.js` |

---

## Integration Points

Use `.sonya/modules/index.js` for clean integration:

```javascript
const learningLoop = require('.sonya/modules');

// In message handler:
const result = await learningLoop.process(userText, sonyaLastResponse);

if (result.needsConfirmation) {
  // Send confirmation to user
  return result.confirmationText;
}

// Before responding:
const { modified } = await learningLoop.preRespond(topic, plannedResponse);
```

See `.sonya/INTEGRATION.md` for full integration patterns.

---

## Notes

- Uses existing `corrector.js` detection patterns (proven working)
- File-based storage with Markdown frontmatter (human-readable)
- Modular design — each component is independent
- Config-driven behavior (enable/disable, thresholds)
- Correction categories auto-inferred from topic/keywords

---

_Last updated: 2026-03-20 02:45 UTC_
