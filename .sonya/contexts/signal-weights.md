# Context Detection — Signal Weights

## Overview
Signal weights define how much each indicator contributes to context detection.

## Signal Types & Weights

### 1. Emoji Density
**Weight: 0.15**
- High emoji (>1 per sentence): +0.3 casual
- Moderate emoji (1-3 total): +0.1 casual
- No emoji: no change

### 2. Contraction Usage
**Weight: 0.10**
- Common contractions (wanna, gonna, kinda, sorta, tbh, im, ive, dont): +0.2 casual
- Formal contractions avoided: +0.1 professional

### 3. Message Length
**Weight: 0.10**
- <20 chars: neutral
- 20-100 chars: +0.1 technical (if has keywords)
- 100-300 chars: neutral
- >300 chars: +0.1 emotional-support (if has emotional keywords)

### 4. Punctuation Patterns
**Weight: 0.10**
- Excessive ??? or !!!: +0.2 emotional-support
- Colons, semicolons in technical context: +0.1 technical
- Periods only: +0.1 professional
- Question marks mixed with casual: +0.1 casual

### 5. Keyword Matching
**Weight: 0.35**
See taxonomy.md for keyword lists per context.
Each keyword match adds context-specific weight.
Normalized by total keywords found.

### 6. Structural Patterns
**Weight: 0.20**
- Starts with greeting words (hey, hi, yo, hello): +0.3 casual
- Starts with "please", "could you", "would you": +0.3 professional
- Contains code block markers (\`\`\`, \`): +0.4 technical
- Error message patterns (Error:, Exception:, Traceback): +0.4 error-recovery
- All caps words: +0.1 emotional-support (frustration)
- Contains "?" as primary punctuation: context-dependent

## Detection Algorithm

```
1. Initialize scores = { casual: 0, professional: 0, technical: 0, emotional-support: 0, error-recovery: 0 }
2. For each signal type, calculate contribution
3. Sum weighted scores per context
4. Apply normalization
5. Return highest scoring context if confidence > threshold (0.35)
6. Otherwise return "mixed"
```

## Confidence Thresholds
- **Strong match:** >0.6
- **Moderate match:** 0.4-0.6
- **Weak match:** 0.25-0.4
- **Mixed:** <0.25 or top 2 within 0.1

## Priority Fallback
When mixed: professional > technical > casual > emotional-support > error-recovery
