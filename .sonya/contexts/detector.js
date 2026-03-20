/**
 * Context Detection Engine
 * Detects conversation context from text input
 */

const CONTEXTS = {
  casual: {
    keywords: ['hey', 'hi', 'yo', "what's up", 'howdy', 'lol', 'lmao', 'haha', 'nice', 'cool', 'awesome', 'fun', 'bored', 'tired', 'hungry', 'weekend', 'party', 'movie', 'music', 'game', 'pet', 'dog', 'cat', 'food', 'coffee', 'sleep', 'workout', 'gym', 'tv', 'show', 'netflix', 'youtube', 'video', 'reddit', 'meme', 'joke', 'laugh', 'great', 'good', 'bad', 'love', 'hate', 'like', 'dislike'],
    weight: 1.0
  },
  professional: {
    keywords: ['meeting', 'deadline', 'project', 'report', 'presentation', 'client', 'team', 'email', 'schedule', 'review', 'budget', 'task', 'deliverable', 'status', 'update', 'progress', 'quarterly', 'annual', 'contract', 'proposal', 'business', 'office', 'manager', 'boss', 'colleague', 'stakeholder', 'decision', 'approve', 'confirm', 'send', 'share', 'document', 'agenda', 'minutes', 'action item', 'follow up', 'priority'],
    weight: 1.0
  },
  technical: {
    keywords: ['error', 'bug', 'fix', 'code', 'function', 'variable', 'api', 'server', 'database', 'deploy', 'build', 'test', 'debug', 'config', 'setup', 'install', 'crash', 'exception', 'stack', 'trace', 'port', 'cpu', 'memory', 'disk', 'network', 'docker', 'git', 'commit', 'branch', 'file', 'path', 'directory', 'folder', 'script', 'command', 'run', 'execute', 'process', 'thread', 'connection', 'timeout', 'request', 'response', 'json', 'xml', 'html', 'css', 'javascript', 'python', 'node', 'npm', 'yarn', 'package', 'dependency'],
    weight: 1.0
  },
  'emotional-support': {
    keywords: ['frustrated', 'upset', 'angry', 'sad', 'depressed', 'anxious', 'stressed', 'overwhelm', 'exhaust', 'hurt', 'disappointed', 'confused', 'lost', "can't", "i can't", "i'm stuck", "nothing works", 'why is this', 'hate this', 'terrible', 'awful', 'worst', 'sucks', 'stupid', 'annoying', 'rough', 'hard', 'struggling', 'failing', 'hopeless', 'useless', 'worthless', 'scared', 'worried', 'freaked', 'panic', 'chaos', 'drowning', 'burned out', 'at my limit'],
    weight: 1.0
  },
  'error-recovery': {
    keywords: ['not working', "doesn't work", 'failed', 'broken', 'fix', 'help', 'how to', 'why does', 'stuck', 'problem', 'issue', 'troubleshoot', 'debug', 'crash', 'exception', 'cannot', "can't", 'unable', 'trouble', 'error message', 'wrong', 'incorrect', 'solve', 'resolution', 'need help', 'support', 'assist', 'rescue'],
    weight: 1.0
  }
};

const GREETING_PATTERNS = /^(hey|hi|yo|hello|howdy|sup)\b/i;
const CODE_BLOCK_PATTERN = /```[\s\S]*?```|`[^`]+`/;
const ERROR_MESSAGE_PATTERN = /(error|exception|failed|fatal|warning|crash):.*/i;
const EXCESSIVE_PUNCTUATION = /[!?]{2,}/;
const QUESTION_MARKS = /\?/;
const EMOJI_PATTERN = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu;
const CAPS_WORDS = /\b[A-Z]{2,}\b/;
const CASUAL_CONTRACTIONS = /\b(wanna|gonna|kinda|sorta|tbh|ive|dont|wouldnt|couldnt|shouldnt|wont|youre|theyre|were)\b/gi;

/**
 * Extract signal contributions from text
 */
function extractSignals(text, textLower) {
  const signals = {
    emoji: 0,
    contractions: 0,
    length: 0,
    punctuation: 0,
    keywords: {},
    structure: {
      greeting: 0,
      codeBlock: 0,
      errorMessage: 0,
      excessivePunctuation: 0,
      capsWords: 0
    }
  };

  // Emoji detection
  const emojiMatches = text.match(EMOJI_PATTERN);
  if (emojiMatches) {
    const sentenceCount = text.split(/[.!?]+/).filter(s => s.trim().length > 0).length || 1;
    signals.emoji = Math.min(emojiMatches.length / Math.max(sentenceCount, 1), 3) * 0.1;
  }

  // Contraction detection
  const contractionMatches = text.match(CASUAL_CONTRACTIONS);
  if (contractionMatches) {
    signals.contractions = Math.min(contractionMatches.length * 0.1, 0.3);
  }

  // Message length
  const charCount = text.length;
  const wordCount = text.split(/\s+/).length;
  if (charCount < 20) signals.length = 0;
  else if (charCount < 100) signals.length = 0.05;
  else if (charCount > 300) signals.length = 0.1;

  // Punctuation
  if (EXCESSIVE_PUNCTUATION.test(text)) {
    signals.punctuation = 0.2;
  }

  // Structural patterns
  if (GREETING_PATTERNS.test(text)) {
    signals.structure.greeting = 0.3;
  }

  if (CODE_BLOCK_PATTERN.test(text)) {
    signals.structure.codeBlock = 0.4;
  }

  if (ERROR_MESSAGE_PATTERN.test(text)) {
    signals.structure.errorMessage = 0.4;
  }

  const capsMatches = text.match(CAPS_WORDS);
  if (capsMatches && capsMatches.length >= 2) {
    signals.structure.capsWords = 0.15;
  }

  // Keyword matching per context
  for (const [context, config] of Object.entries(CONTEXTS)) {
    let keywordScore = 0;
    for (const keyword of config.keywords) {
      if (textLower.includes(keyword.toLowerCase())) {
        keywordScore += 1;
      }
    }
    signals.keywords[context] = keywordScore;
  }

  return signals;
}

/**
 * Calculate context scores from signals
 */
function calculateScores(signals, textLower) {
  const scores = {
    casual: 0,
    professional: 0,
    technical: 0,
    'emotional-support': 0,
    'error-recovery': 0
  };

  // Emoji → casual
  if (signals.emoji > 0.1) {
    scores.casual += signals.emoji * 0.5;
  }

  // Contractions → casual
  scores.casual += signals.contractions;

  // Length
  scores['emotional-support'] += signals.length * 0.5;

  // Punctuation
  scores['emotional-support'] += signals.punctuation;

  // Structural signals
  scores.casual += signals.structure.greeting;
  scores.technical += signals.structure.codeBlock;
  scores['error-recovery'] += signals.structure.errorMessage;
  scores['emotional-support'] += signals.structure.capsWords;

  // Keyword matching - stronger weighting for emotional-support and error-recovery
  const totalKeywords = Object.values(signals.keywords).reduce((a, b) => a + b, 0);
  if (totalKeywords > 0) {
    for (const [context, count] of Object.entries(signals.keywords)) {
      const multiplier = context === 'emotional-support' || context === 'error-recovery' ? 2.5 : 2;
      scores[context] += (count / totalKeywords) * multiplier;
    }
  }

  // Strong emotional-support signals
  const emotionalWords = ['overwhelmed', 'stressed', 'anxious', 'exhausted', 'frustrated', 'upset', 'sad', 'angry', 'depressed', 'chaos', 'drowning'];
  for (const word of emotionalWords) {
    if (textLower.includes(word)) {
      scores['emotional-support'] += 0.4;
    }
  }

  // Strong error-recovery signals
  const errorRecoveryPhrases = ['not working', "doesn't work", 'how to fix', 'how do i fix', 'need help', 'stuck on', 'troubleshoot'];
  for (const phrase of errorRecoveryPhrases) {
    if (textLower.includes(phrase)) {
      scores['error-recovery'] += 0.5;
    }
  }

  return scores;
}

/**
 * Normalize scores to confidence values
 */
function normalizeScores(scores) {
  const maxScore = Math.max(...Object.values(scores));
  if (maxScore === 0) return null;

  const normalized = {};
  for (const [context, score] of Object.entries(scores)) {
    normalized[context] = score / maxScore;
  }

  return normalized;
}

/**
 * Detect context from input text
 * @param {string} text - Input text to analyze
 * @returns {{ context: string, confidence: number, scores: object }}
 */
function detectContext(text) {
  if (!text || typeof text !== 'string' || text.trim().length === 0) {
    return { context: 'casual', confidence: 0, scores: {}, signals: {} };
  }

  const textLower = text.toLowerCase();
  const signals = extractSignals(text, textLower);
  const scores = calculateScores(signals, textLower);
  const normalized = normalizeScores(scores);

  if (!normalized) {
    return { context: 'mixed', confidence: 0, scores: {}, signals };
  }

  // Sort contexts by confidence
  const sorted = Object.entries(normalized)
    .sort(([, a], [, b]) => b - a);

  const topContext = sorted[0][0];
  const topConfidence = sorted[0][1];
  const secondConfidence = sorted[1] ? sorted[1][1] : 0;

  // Determine final context
  let context = topContext;
  let confidence = topConfidence;

  // Mixed detection: top 2 within 0.1 of each other
  if (topConfidence - secondConfidence < 0.1 && topConfidence < 0.5) {
    context = 'mixed';
  }
  // Low confidence
  else if (topConfidence < 0.35) {
    context = 'mixed';
    confidence = topConfidence;
  }

  return {
    context,
    confidence: Math.round(confidence * 100) / 100,
    scores: Object.fromEntries(
      sorted.map(([c, s]) => [c, Math.round(s * 100) / 100])
    ),
    signals: {
      emoji: signals.emoji,
      contractions: signals.contractions > 0,
      hasCode: signals.structure.codeBlock > 0,
      hasError: signals.structure.errorMessage > 0,
      isLong: signals.length > 0,
      keywordCounts: signals.keywords
    }
  };
}

/**
 * Get tone preset for a context
 */
function getTonePreset(context) {
  const presets = {
    casual: { formality: 3, warmth: 4, verbosity: 'long' },
    professional: { formality: 5, warmth: 2, verbosity: 'medium' },
    technical: { formality: 4, warmth: 2, verbosity: 'short' },
    'emotional-support': { formality: 2, warmth: 5, verbosity: 'long' },
    'error-recovery': { formality: 4, warmth: 3, verbosity: 'medium' },
    mixed: { formality: 3, warmth: 3, verbosity: 'medium' }
  };

  return presets[context] || presets.mixed;
}

// Export for use as module
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { detectContext, getTonePreset, extractSignals, calculateScores };
}

// Export for ES modules
if (typeof globalThis !== 'undefined') {
  globalThis.ContextDetector = { detectContext, getTonePreset, extractSignals, calculateScores };
}
