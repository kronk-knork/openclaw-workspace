# Learning Loop — Integration Guide

This document shows how to integrate the Learning Loop System into Sonya's message processing.

## Quick Start

```javascript
const learningLoop = require('.sonya/modules');

// In your message handler:
const result = await learningLoop.process(userText, sonyaLastResponse);

if (result.isCommand) {
  // !learned, !forget, !stats commands
  return result.response;
}

if (result.needsConfirmation) {
  // Send confirmation to user
  await sendMessage(result.confirmationText);
  return; // Don't respond yet, wait for user confirmation
}

if (result.applied.length > 0) {
  // Corrections were auto-applied to this response
  log(`Applied ${result.applied.length} corrections`);
}
```

## Integration Patterns

### Pattern 1: Full Integration (Recommended)

```javascript
const learningLoop = require('.sonya/modules');

async function handleMessage(userText, conversationHistory) {
  // 1. Check for learned commands
  if (userText.startsWith('!')) {
    const result = learningLoop.commands.handleCommand(userText);
    if (result.handled) return result.response;
  }

  // 2. Process through learning loop
  const loopResult = learningLoop.process(userText);
  
  if (loopResult.needsConfirmation) {
    // User corrected something, confirm before continuing
    return { 
      type: 'correction_confirmation',
      text: loopResult.confirmationText,
      correction: loopResult.correction
    };
  }

  // 3. Generate Sonya's response
  let sonyaResponse = await generateResponse(userText);
  
  // 4. Apply corrections to response
  const { modified, applied } = await learningLoop.preRespond(
    extractTopic(userText), 
    sonyaResponse
  );
  
  if (applied.length > 0) {
    // Log which corrections were applied
    logCorrections(applied);
  }

  return { type: 'response', text: modified };
}
```

### Pattern 2: Minimal Integration

```javascript
const learningLoop = require('.sonya/modules');

async function handleMessage(userText) {
  // Just detect and store corrections
  const result = learningLoop.process(userText);
  
  if (result.needsConfirmation) {
    return result.confirmationText;
  }
  
  return generateResponse(userText);
}
```

### Pattern 3: Silent Integration (Auto-Apply Only)

```javascript
const learningLoop = require('.sonya/modules');

async function handleMessage(userText) {
  // Detect corrections silently (no confirmation)
  learningLoop.process(userText);
  
  let response = generateResponse(userText);
  
  // Apply corrections without telling user
  const { modified } = await learningLoop.preRespond(
    extractTopic(userText),
    response
  );
  
  return modified;
}
```

## Topic Extraction

The learning loop needs topics to apply corrections appropriately. Provide a topic:

```javascript
// Topics can be:
const TOPICS = [
  'email', 'calendar', 'summaries', 'code', 'writing',
  'naming', 'formatting', 'tone', 'general'
];

// Extract from user text or conversation context
function extractTopic(text) {
  const lower = text.toLowerCase();
  for (const topic of TOPICS) {
    if (lower.includes(topic)) return topic;
  }
  return 'general';
}
```

## Confirmation Flow

When a correction is detected, you can confirm before applying:

```javascript
const result = learningLoop.process(userText);

if (result.needsConfirmation) {
  // Show user what was learned
  showToUser(result.confirmationText);
  
  // Wait for user to confirm (yes/no)
  // On yes: correction is stored permanently
  // On no: correction is discarded
}
```

## Loading Learned Into Context

For injecting into LLM context:

```javascript
// At session start
const learned = learningLoop.loadIntoMemory();
addToSystemContext(learned);

// Result looks like:
// "## What I've learned about you:
// • Preferences: concise answers, use bullets
// • Names: Alex (he/him)
// • Procedures: ..."

// Before responding
const { modified } = await learningLoop.preRespond(topic, planned);
```

## Commands Reference

| Command | Description |
|---------|-------------|
| `!learned` | Show all learned corrections |
| `!learned preferences` | Show only preference corrections |
| `!forget <id>` | Remove a specific correction |
| `!stats` | Show learning statistics |
| `!pattern` | Check for pattern detection |
| `!learning` | Show current config |
| `!learning auto off` | Disable auto-apply |

## Configuration

Edit `.sonya/config.json`:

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

## Testing Integration

```bash
# Run the integration test
npm run test:learning
```

This runs `modules/test-learning-loop.js` which tests the full flow.

---

For more details, see `EXECUTE.md` Phase 4-5 sections.
