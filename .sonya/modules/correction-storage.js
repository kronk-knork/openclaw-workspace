/**
 * Correction Storage Module — Sonya Learning Loop
 * 
 * File-based storage for corrections with categories:
 * - facts: Literal fact corrections
 * - preferences: Style and communication preferences  
 * - procedures: How-to-do-it-for-user patterns
 * - patterns: Generalized rules from multiple corrections
 */

const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

// Paths
const CORRECTIONS_DIR = path.join(__dirname, '..', 'memory', 'corrections');
const INDEX_FILE = path.join(CORRECTIONS_DIR, '_index.json');

const CATEGORIES = ['facts', 'preferences', 'procedures', 'patterns'];

/**
 * Load the master index
 */
function loadIndex() {
  try {
    const data = fs.readFileSync(INDEX_FILE, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    if (err.code === 'ENOENT') {
      // Initialize default index
      const defaultIndex = {
        version: "1.0",
        created: new Date().toISOString(),
        lastUpdated: new Date().toISOString(),
        stats: { total: 0, byCategory: {}, totalApplications: 0 },
        categories: {}
      };
      CATEGORIES.forEach(cat => {
        defaultIndex.stats.byCategory[cat] = 0;
        defaultIndex.categories[cat] = {
          path: `${cat}/`,
          description: getCategoryDescription(cat)
        };
      });
      return defaultIndex;
    }
    throw err;
  }
}

/**
 * Save the master index
 */
function saveIndex(index) {
  index.lastUpdated = new Date().toISOString();
  fs.writeFileSync(INDEX_FILE, JSON.stringify(index, null, 2), 'utf8');
}

/**
 * Get category description
 */
function getCategoryDescription(category) {
  const descriptions = {
    facts: "Literal fact corrections (people, places, things)",
    preferences: "Style and communication preferences",
    procedures: "How-to-do-it-for-user patterns",
    patterns: "Generalized rules learned over time"
  };
  return descriptions[category] || "Unknown category";
}

/**
 * Determine category from topic and correction content
 */
function inferCategory(topic, correction) {
  const topicLower = topic.toLowerCase();
  const correctLower = (correction.correct || '').toLowerCase();
  const wrongLower = (correction.wrong || '').toLowerCase();
  const noteLower = (correction.note || '').toLowerCase();
  
  // Check topic hints
  if (topicLower.includes('name') || topicLower.includes('person') || 
      topicLower.includes('date') || topicLower.includes('place') ||
      topicLower.includes('fact') || topicLower.includes('who') ||
      topicLower.includes('where') || topicLower.includes('what is')) {
    return 'facts';
  }
  
  if (topicLower.includes('prefer') || topicLower.includes('style') ||
      topicLower.includes('tone') || topicLower.includes('format') ||
      topicLower.includes('concise') || topicLower.includes('detail')) {
    return 'preferences';
  }
  
  if (topicLower.includes('when') || topicLower.includes('means') ||
      topicLower.includes('intent') || topicLower.includes('interpret') ||
      topicLower.includes('instead')) {
    return 'procedures';
  }
  
  // Check note/context hints
  if (noteLower.includes('always') || noteLower.includes('never') ||
      noteLower.includes('every time') || noteLower.includes('pattern')) {
    return 'patterns';
  }
  
  // Default to preferences for style/communication
  return 'preferences';
}

/**
 * Generate a correction filename
 */
function generateFilename(category) {
  const date = new Date().toISOString().split('T')[0].replace(/-/g, '');
  const shortId = uuidv4().split('-')[0];
  return `corr_${date}_${shortId}.md`;
}

/**
 * Format correction as Markdown file
 */
function formatCorrectionFile(correction, category) {
  const lines = [
    '---',
    `id: ${correction.id}`,
    `category: ${category}`,
    `topic: ${correction.topic}`,
  ];
  
  if (correction.wrong) {
    lines.push(`wrong: "${correction.wrong}"`);
  }
  if (correction.correct) {
    lines.push(`correct: "${correction.correct}"`);
  }
  
  lines.push(`created: ${correction.created}`);
  if (correction.updated) {
    lines.push(`updated: ${correction.updated}`);
  }
  
  lines.push(`times_applied: ${correction.times_applied || 0}`);
  lines.push(`last_applied: ${correction.last_applied || null}`);
  
  if (correction.context) {
    lines.push(`context: "${correction.context}"`);
  }
  
  lines.push('---');
  lines.push('');
  
  if (correction.note && correction.note !== correction.topic) {
    lines.push(correction.note);
  }
  
  return lines.join('\n');
}

/**
 * Parse a correction from Markdown file
 */
function parseCorrectionFile(content, filepath) {
  const lines = content.split('\n');
  const frontmatter = {};
  let inFrontmatter = false;
  let bodyLines = [];
  
  for (const line of lines) {
    if (line === '---') {
      inFrontmatter = !inFrontmatter;
      continue;
    }
    if (inFrontmatter) {
      const match = line.match(/^(\w+):\s*(.*)$/);
      if (match) {
        let value = match[2];
        // Remove quotes if present
        if ((value.startsWith('"') && value.endsWith('"')) ||
            (value.startsWith("'") && value.endsWith("'"))) {
          value = value.slice(1, -1);
        }
        frontmatter[match[1]] = value;
      }
    } else if (line.trim()) {
      bodyLines.push(line);
    }
  }
  
  return {
    id: frontmatter.id,
    category: frontmatter.category,
    topic: frontmatter.topic,
    wrong: frontmatter.wrong || null,
    correct: frontmatter.correct || null,
    created: frontmatter.created,
    updated: frontmatter.updated || null,
    times_applied: parseInt(frontmatter.times_applied || '0', 10),
    last_applied: frontmatter.last_applied || null,
    context: frontmatter.context || null,
    note: bodyLines.join(' ').trim() || null,
    _filepath: filepath
  };
}

/**
 * Add a new correction
 */
function addCorrection(correction) {
  const index = loadIndex();
  
  // Determine category
  const category = correction.category || inferCategory(correction.topic, correction);
  correction.id = correction.id || uuidv4();
  correction.created = correction.created || new Date().toISOString();
  correction.times_applied = correction.times_applied || 0;
  
  // Check for existing correction on same topic
  const existing = findByTopic(correction.topic);
  if (existing) {
    // Update existing
    correction.id = existing.id;
    correction.created = existing.created;
    correction.updated = new Date().toISOString();
    
    const categoryDir = path.join(CORRECTIONS_DIR, category);
    const filepath = path.join(categoryDir, path.basename(existing._filepath));
    
    fs.writeFileSync(filepath, formatCorrectionFile(correction, category), 'utf8');
    
    updateStats();
    return { success: true, message: `Updated correction for "${correction.topic}"`, correction, isUpdate: true };
  }
  
  // Create new correction file
  const categoryDir = path.join(CORRECTIONS_DIR, category);
  const filename = generateFilename(category);
  const filepath = path.join(categoryDir, filename);
  
  fs.writeFileSync(filepath, formatCorrectionFile(correction, category), 'utf8');
  
  updateStats();
  
  return { success: true, message: `Stored correction for "${correction.topic}"`, correction, isUpdate: false };
}

/**
 * Find a correction by topic
 */
function findByTopic(topic) {
  for (const category of CATEGORIES) {
    const categoryDir = path.join(CORRECTIONS_DIR, category);
    if (!fs.existsSync(categoryDir)) continue;
    
    const files = fs.readdirSync(categoryDir).filter(f => f.endsWith('.md'));
    for (const file of files) {
      const filepath = path.join(categoryDir, file);
      const content = fs.readFileSync(filepath, 'utf8');
      const correction = parseCorrectionFile(content, filepath);
      if (correction.topic === topic) {
        return correction;
      }
    }
  }
  return null;
}

/**
 * Get all corrections
 */
function getAllCorrections() {
  const corrections = [];
  
  for (const category of CATEGORIES) {
    const categoryDir = path.join(CORRECTIONS_DIR, category);
    if (!fs.existsSync(categoryDir)) continue;
    
    const files = fs.readdirSync(categoryDir).filter(f => f.endsWith('.md'));
    for (const file of files) {
      const filepath = path.join(categoryDir, file);
      const content = fs.readFileSync(filepath, 'utf8');
      corrections.push(parseCorrectionFile(content, filepath));
    }
  }
  
  return corrections.sort((a, b) => new Date(b.created) - new Date(a.created));
}

/**
 * Get corrections by category
 */
function getByCategory(category) {
  if (!CATEGORIES.includes(category)) {
    return [];
  }
  
  const categoryDir = path.join(CORRECTIONS_DIR, category);
  if (!fs.existsSync(categoryDir)) return [];
  
  const corrections = [];
  const files = fs.readdirSync(categoryDir).filter(f => f.endsWith('.md'));
  
  for (const file of files) {
    const filepath = path.join(categoryDir, file);
    const content = fs.readFileSync(filepath, 'utf8');
    corrections.push(parseCorrectionFile(content, filepath));
  }
  
  return corrections.sort((a, b) => new Date(b.created) - new Date(a.created));
}

/**
 * Get a specific correction by ID
 */
function getById(id) {
  for (const category of CATEGORIES) {
    const categoryDir = path.join(CORRECTIONS_DIR, category);
    if (!fs.existsSync(categoryDir)) continue;
    
    const files = fs.readdirSync(categoryDir).filter(f => f.endsWith('.md'));
    for (const file of files) {
      const filepath = path.join(categoryDir, file);
      const content = fs.readFileSync(filepath, 'utf8');
      const correction = parseCorrectionFile(content, filepath);
      if (correction.id === id) {
        return correction;
      }
    }
  }
  return null;
}

/**
 * Remove a correction
 */
function removeCorrection(id) {
  const correction = getById(id);
  if (!correction) {
    return { success: false, message: 'Correction not found' };
  }
  
  fs.unlinkSync(correction._filepath);
  updateStats();
  
  return { success: true, message: `Removed correction for "${correction.topic}"`, correction };
}

/**
 * Record that a correction was applied
 */
function recordApplication(id) {
  for (const category of CATEGORIES) {
    const categoryDir = path.join(CORRECTIONS_DIR, category);
    if (!fs.existsSync(categoryDir)) continue;
    
    const files = fs.readdirSync(categoryDir).filter(f => f.endsWith('.md'));
    for (const file of files) {
      const filepath = path.join(categoryDir, file);
      const content = fs.readFileSync(filepath, 'utf8');
      const correction = parseCorrectionFile(content, filepath);
      
      if (correction.id === id) {
        correction.times_applied = (correction.times_applied || 0) + 1;
        correction.last_applied = new Date().toISOString();
        fs.writeFileSync(filepath, formatCorrectionFile(correction, category), 'utf8');
        
        // Update global stats
        const index = loadIndex();
        index.stats.totalApplications = (index.stats.totalApplications || 0) + 1;
        saveIndex(index);
        
        return correction;
      }
    }
  }
  return null;
}

/**
 * Update statistics in index
 */
function updateStats() {
  const index = loadIndex();
  index.stats.total = 0;
  CATEGORIES.forEach(cat => {
    index.stats.byCategory[cat] = getByCategory(cat).length;
    index.stats.total += index.stats.byCategory[cat];
  });
  saveIndex(index);
}

/**
 * Get statistics
 */
function getStats() {
  return loadIndex().stats;
}

/**
 * Check if any correction matches the given topic/keyword
 */
function findRelevant(topic) {
  const topicLower = topic.toLowerCase();
  const all = getAllCorrections();
  
  return all.filter(c => 
    c.topic.toLowerCase().includes(topicLower) ||
    (c.correct && c.correct.toLowerCase().includes(topicLower)) ||
    (c.wrong && c.wrong.toLowerCase().includes(topicLower))
  );
}

/**
 * Generate a summary for display
 */
function generateSummary() {
  const corrections = getAllCorrections();
  
  if (corrections.length === 0) {
    return "I haven't learned anything yet — corrections you give me will show up here.";
  }
  
  // Group by category
  const byCategory = {};
  CATEGORIES.forEach(cat => { byCategory[cat] = []; });
  
  corrections.forEach(c => {
    const cat = c.category || 'preferences';
    if (!byCategory[cat]) byCategory[cat] = [];
    byCategory[cat].push(c);
  });
  
  let summary = `Here's what I've learned so far (${corrections.length} correction${corrections.length !== 1 ? 's' : ''}):\n\n`;
  
  const categoryEmoji = {
    facts: '📋',
    preferences: '💡',
    procedures: '⚙️',
    patterns: '🔄'
  };
  
  const categoryNames = {
    facts: 'Facts',
    preferences: 'Preferences',
    procedures: 'Procedures',
    patterns: 'Patterns'
  };
  
  for (const [cat, items] of Object.entries(byCategory)) {
    if (items.length === 0) continue;
    
    const catName = categoryNames[cat] || cat; summary += categoryEmoji[cat] || '📝'; summary += ' **' + catName + '\n';
    
    items.forEach((c, i) => {
      const topicDisplay = c.topic.replace(/[-_]/g, ' ');
      if (c.wrong) {
        summary += `  ${i + 1}. ${topicDisplay}\n`;
        summary += `     Was: "${c.wrong}" → Now: "${c.correct}"\n`;
      } else {
        summary += `  ${i + 1}. ${topicDisplay}: "${c.correct}"\n`;
      }
    });
    summary += '\n';
  }
  
  return summary.trim();
}

/**
 * Load corrections into memory format
 */
function loadIntoMemory() {
  const corrections = getAllCorrections();
  const memory = {};
  
  corrections.forEach(c => {
    memory[c.topic] = c;
  });
  
  return memory;
}

module.exports = {
  // Storage operations
  addCorrection,
  getAllCorrections,
  getByCategory,
  getById,
  findByTopic,
  findRelevant,
  removeCorrection,
  recordApplication,
  
  // Stats
  getStats,
  updateStats,
  
  // Output
  generateSummary,
  loadIntoMemory,
  
  // Constants
  CATEGORIES,
  CORRECTIONS_DIR
};
