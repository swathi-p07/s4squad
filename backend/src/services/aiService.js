async function suggestScriptImprovements(content) {
  const suggestions = [];
  if (!content || content.length < 20) {
    suggestions.push('Consider expanding scene descriptions for clarity.');
  } else {
    suggestions.push('Tighten dialogue by removing filler words.');
    suggestions.push('Add a clear conflict in the first 5 pages.');
    suggestions.push('Ensure each scene advances plot or character.');
  }
  const sampleDialogue = 'Character A: We need to talk.\nCharacter B: About what?\nCharacter A: About us.';
  return { suggestions, sampleDialogue };
}

module.exports = { suggestScriptImprovements };
