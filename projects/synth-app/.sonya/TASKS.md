# Sonya Task Templates

## Analyze Phase
```
mode:analyze project:sonya duration:20min
mode:review project:sonya duration:5min
mode:summarize project:sonya duration:5min
```

**Instructions:**
1. Read `/home/kronk/.openclaw/workspace/projects/synth-app/.sonya/PROJECT.md`
2. Read `/home/kronk/.openclaw/workspace/projects/synth-app/.sonya/PROGRESS.md`
3. Analyze the source code at `/home/kronk/.openclaw/workspace/projects/synth-app/src/App.tsx`
4. Update CHANGELOG.md with findings
5. Summarize in your response

---

## Brainstorm Phase
```
mode:brainstorm project:sonya duration:20min
```

**Instructions:**
1. Read `/home/kronk/.openclaw/workspace/projects/synth-app/.sonya/PROJECT.md`
2. Read `/home/kronk/.openclaw/workspace/projects/synth-app/.sonya/PROGRESS.md`
3. Read `/home/kronk/.openclaw/workspace/projects/synth-app/.sonya/BRAINSTORM.md` (existing ideas)
4. Generate new evolution ideas building on existing ones
5. Update BRAINSTORM.md with new ideas, keeping existing ones
6. Identify top 5 priorities

---

## Plan Phase
```
mode:plan project:sonya duration:20min
```

**Instructions:**
1. Read `/home/kronk/.openclaw/workspace/projects/synth-app/.sonya/PROJECT.md`
2. Read `/home/kronk/.openclaw/workspace/projects/synth-app/.sonya/BRAINSTORM.md`
3. Read `/home/kronk/.openclaw/workspace/projects/synth-app/.sonya/PLAN.md` (template)
4. Select the highest priority item from BRAINSTORM.md that hasn't been implemented
5. Fill out PLAN.md completely with:
   - Selected feature
   - Problem it solves
   - Files to modify
   - Implementation steps
   - Time estimate
   - Success criteria
6. Commit PLAN.md

---

## Implement Phase
```
mode:execute project:sonya duration:40min
```

**Instructions:**
1. Read `/home/kronk/.openclaw/workspace/projects/synth-app/.sonya/PROJECT.md`
2. Read `/home/kronk/.openclaw/workspace/projects/synth-app/.sonya/PLAN.md`
3. Read `/home/kronk/.openclaw/workspace/projects/synth-app/.sonya/EXECUTE.md` (template)
4. Implement the feature described in PLAN.md
5. Update EXECUTE.md with progress, code changes, and issues
6. Ensure build succeeds (`npm run build`)
7. Commit all changes with descriptive message
