# HEARTBEAT.md

This file is updated by cron jobs to trigger periodic check-ins.

## When you see a heartbeat entry:

1. Read the last few lines of this file to see when it was triggered
2. Check for any pending tasks or projects that need attention
3. Look at recent memory files for context
4. If nothing urgent, reply with a brief status update

## Current Cron Schedule:

- **4:00 AM** - Capability Evolver runs (analyzes and improves system)
- **8:00 AM** - Heartbeat ping (check-in)
- **8:00 PM** - Heartbeat ping (check-in)

## Cost-Conscious Mode:

Keep responses brief. Only escalate if:
- Errors detected in logs
- Projects overdue
- User explicitly requested follow-up

---

## Heartbeat Log:
mode:execute project:dashboard duration:45min
mode:review project:dashboard duration:15min
mode:plan project:dashboard duration:20min
