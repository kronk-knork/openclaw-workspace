# Context Taxonomy

## Overview
Each context has defined signals, keywords, and tone presets that guide detection and response.

---

## casual
**Description:** Relaxed, friendly conversation — jokes, banter, day-to-day chat
**典型特征:**
- Emoji usage (😀, 😂, 🔥, 💀, 🙌)
- Contractions (wanna, gonna, kinda, tbh)
- Questions about life/hobbies/entertainment
- Greetings (hey, hi, yo, what's up)
- Reactions to non-critical things

**Keywords:** hey, hi, yo, what's up, how's it going, lol, lmao, haha, nice, cool, awesome, fun, bored, tired, hungry, weekend, party, movie, music, game, pets, food

**Tone Preset:** { formality: 3, warmth: 4, verbosity: "long" }

---

## professional
**Description:** Business, work, formal requests, structured tasks
**典型特征:**
- Complete sentences, proper grammar
- No emoji
- Topic: work, business, deadlines, meetings, reports, emails
- Indirect or direct requests
- Dates, times, schedules

**Keywords:** meeting, deadline, project, report, presentation, client, team, email, schedule, review, budget, task, deliverable, status, update, progress, quarterly, annual, contract, proposal

**Tone Preset:** { formality: 5, warmth: 2, verbosity: "medium" }

---

## technical
**Description:** Code, debugging, system administration, precise technical discussion
**典型特征:**
- Code snippets, error messages, stack traces
- Technical terms, jargon
- Problem-solution structure
- Commands, configuration, logs
- Short, precise messages

**Keywords:** error, bug, fix, code, function, variable, api, server, database, deploy, build, test, debug, config, setup, install, crash, crash, exception, stack, trace, port, cpu, memory, disk, network, docker, git, commit, branch

**Tone Preset:** { formality: 4, warmth: 2, verbosity: "short" }

---

## emotional-support
**Description:** User expressing frustration, sadness, anxiety, or needing encouragement
**典型特征:**
- Venting, complaints, expressions of frustration
- Sadness indicators
- Requests for help with emotional burden
- Vulnerable language
- Long messages with personal content

**Keywords:** frustrated, upset, angry, sad, depressed, anxious, stressed, overwhelmed, exhausted, tired, hurt, disappointed, confused, lost, stuck, can't, can't seem, nothing works, why is this, hate this, terrible, awful

**Tone Preset:** { formality: 2, warmth: 5, verbosity: "long" }

---

## error-recovery
**Description:** User facing a problem or error that needs troubleshooting
**典型特征:**
- Error messages
- "It's not working"
- Questions about fixing something
- Screenshots of errors
- Urgency markers

**Keywords:** not working, doesn't work, error, failed, fail, broken, fix, help, how to, why does, stuck, problem, issue, troubleshoot, debug, crash, exception

**Tone Preset:** { formality: 4, warmth: 3, verbosity: "medium" }

---

## mixed (special)
**Description:** Multiple contexts detected — default to highest confidence signal
**Detection:** When no single context exceeds 0.4 confidence, or top 2 contexts are within 0.1 of each other

**Strategy:** Blend tones or default to the higher-priority context (professional > technical > casual)
