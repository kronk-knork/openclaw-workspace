/**
 * Learned Commands — Sonya
 * 
 * User-facing commands to view and manage learned corrections.
 * Commands: !learned, !forget, !stats
 */

const storage = require('./correction-storage');
const learningLoop = require('./learning-loop');

// ============================================
// !learned — Show what Sonya has learned
// ============================================

function showLearned(category = null) {
  let corrections;
  
  if (category && storage.CATEGORIES.includes(category)) {
    corrections = storage.getByCategory(category);
    return formatLearnedByCategory(category, corrections);
  }
  
  return storage.generateSummary();
}

function formatLearnedByCategory(category, corrections) {
  if (corrections.length === 0) {
    return `No corrections in **${category}** yet.`;
  }
  
  const categoryNames = {
    facts: '📋 Facts',
    preferences: '💡 Preferences',
    procedures: '⚙️ Procedures',
    patterns: '🔄 Patterns'
  };
  
  let output = `${categoryNames[category] || category}:\n\n`;
  
  corrections.forEach((c, i) => {
    const topicDisplay = c.topic.replace(/[-_]/g, ' ');
    if (c.wrong) {
      output += `  ${i + 1}. ${topicDisplay}\n`;
      output += `     Was: "${c.wrong}" → Now: "${c.correct}"\n`;
    } else {
      output += `  ${i + 1}. ${topicDisplay}: "${c.correct}"\n`;
    }
    output += `     Applied ${c.times_applied || 0} time${c.times_applied !== 1 ? 's' : ''}\n`;
  });
  
  return output;
}

// ============================================
// !forget — Remove a learned correction
// ============================================

function forgetCorrection(idOrTopic) {
  // Try as ID first
  let result = storage.removeCorrection(idOrTopic);
  
  // If not found, try as topic
  if (!result.success) {
    const byTopic = storage.findByTopic(idOrTopic);
    if (byTopic) {
      result = storage.removeCorrection(byTopic.id);
    }
  }
  
  return result;
}

// ============================================
// !stats — Show learning statistics
// ============================================

function showStats() {
  const stats = learningLoop.getStats();
  const config = learningLoop.getConfig();
  
  let output = `📊 Learning Stats\n\n`;
  output += `• Total corrections: ${stats.total}\n`;
  output += `• Times applied: ${stats.totalApplications || 0}\n\n`;
  
  output += `By category:\n`;
  output += `• 📋 Facts: ${stats.byCategory?.facts || 0}\n`;
  output += `• 💡 Preferences: ${stats.byCategory?.preferences || 0}\n`;
  output += `• ⚙️ Procedures: ${stats.byCategory?.procedures || 0}\n`;
  output += `• 🔄 Patterns: ${stats.byCategory?.patterns || 0}\n\n`;
  
  output += `Status: ${config.enabled ? '✅ Enabled' : '❌ Disabled'}\n`;
  output += `Auto-apply: ${config.auto_apply ? '✅ Yes' : '❌ No'}`;
  
  return output;
}

// ============================================
// !pattern — Check for detected patterns
// ============================================

function showPattern() {
  const pattern = learningLoop.detectPattern();
  
  if (!pattern) {
    return "I haven't detected any patterns yet. Keep correcting me and I'll identify themes!";
  }
  
  return `🔄 **Pattern Detected!**\n\n` +
    `You've corrected me ${pattern.count} times about "${pattern.pattern}".\n\n` +
    `Would you like me to apply this as a general rule? Say "yes" to confirm.`;
}

// ============================================
// Command parser
// ============================================

function parseCommand(text) {
  const trimmed = text.trim();
  
  // !learned [category]
  if (trimmed === '!learned' || trimmed === '!learned all') {
    return { command: 'learned', args: null };
  }
  
  const learnedMatch = trimmed.match(/^!learned\s+(\w+)$/);
  if (learnedMatch) {
    return { command: 'learned', args: learnedMatch[1] };
  }
  
  // !forget <id|topic>
  const forgetMatch = trimmed.match(/^!forget\s+(.+)$/);
  if (forgetMatch) {
    return { command: 'forget', args: forgetMatch[1] };
  }
  
  // !stats
  if (trimmed === '!stats') {
    return { command: 'stats', args: null };
  }
  
  // !pattern
  if (trimmed === '!pattern') {
    return { command: 'pattern', args: null };
  }
  
  // !learning — toggle or show config
  const learningMatch = trimmed.match(/^!learning\s*(.*)$/);
  if (learningMatch) {
    return { command: 'learning', args: learningMatch[1] || null };
  }
  
  return null;
}

function handleCommand(text) {
  const parsed = parseCommand(text);
  
  if (!parsed) {
    return null; // Not a learned command
  }
  
  switch (parsed.command) {
    case 'learned':
      return showLearned(parsed.args);
    
    case 'forget':
      const result = forgetCorrection(parsed.args);
      if (result.success) {
        return `🗑️ Forgotten. ${result.message}`;
      }
      return `❌ Couldn't find that correction. Try \`!learned\` to see what I've stored.`;
    
    case 'stats':
      return showStats();
    
    case 'pattern':
      return showPattern();
    
    case 'learning':
      if (!parsed.args) {
        // Show current config
        const config = learningLoop.getConfig();
        return `⚙️ Learning Loop Config\n\n` +
          `• Enabled: ${config.enabled ? '✅' : '❌'}\n` +
          `• Auto-apply: ${config.auto_apply ? '✅' : '❌'}\n` +
          `• Confirm corrections: ${config.correction_confirmations ? '✅' : '❌'}\n` +
          `• Generalization threshold: ${config.generalization_threshold}`;
      }
      
      // Toggle or set
      const arg = parsed.args.toLowerCase();
      if (arg === 'on') {
        learningLoop.updateConfig({ enabled: true });
        return '✅ Learning loop enabled.';
      }
      if (arg === 'off') {
        learningLoop.updateConfig({ enabled: false });
        return '❌ Learning loop disabled.';
      }
      if (arg === 'auto on') {
        learningLoop.updateConfig({ auto_apply: true });
        return '✅ Auto-apply enabled.';
      }
      if (arg === 'auto off') {
        learningLoop.updateConfig({ auto_apply: false });
        return '❌ Auto-apply disabled.';
      }
      
      return `Unknown option. Use: !learning [on|off|auto on|auto off]`;
    
    default:
      return null;
  }
}

module.exports = {
  // Direct functions
  showLearned,
  forgetCorrection,
  showStats,
  showPattern,
  
  // Command interface
  parseCommand,
  handleCommand
};
