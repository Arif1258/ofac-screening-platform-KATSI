/**
 * Calculates Jaro similarity between two strings
 */
function getJaroSimilarity(s1, s2) {
  s1 = s1.toLowerCase().trim();
  s2 = s2.toLowerCase().trim();

  if (s1 === s2) return 1.0;

  const len1 = s1.length;
  const len2 = s2.length;

  const matchWindow = Math.floor(Math.max(len1, len2) / 2) - 1;

  const matches1 = new Array(len1).fill(false);
  const matches2 = new Array(len2).fill(false);

  let matches = 0;
  let transpositions = 0;

  for (let i = 0; i < len1; i++) {
    const start = Math.max(0, i - matchWindow);
    const end = Math.min(len2 - 1, i + matchWindow);

    for (let j = start; j <= end; j++) {
      if (matches2[j]) continue;
      if (s1[i] === s2[j]) {
        matches1[i] = true;
        matches2[j] = true;
        matches++;
        break;
      }
    }
  }

  if (matches === 0) return 0.0;

  let k = 0;
  for (let i = 0; i < len1; i++) {
    if (!matches1[i]) continue;
    while (!matches2[k]) k++;
    if (s1[i] !== s2[k]) transpositions++;
    k++;
  }

  transpositions = Math.floor(transpositions / 2);

  return (matches / len1 + matches / len2 + (matches - transpositions) / matches) / 3.0;
}

/**
 * Calculates Jaro-Winkler similarity
 */
function getJaroWinklerSimilarity(s1, s2) {
  const jaro = getJaroSimilarity(s1, s2);
  if (jaro < 0.7) return jaro;

  // Winkler prefix scale (standard is 0.1)
  const p = 0.1;
  const maxPrefixLength = 4;
  let prefix = 0;

  for (let i = 0; i < Math.min(s1.length, s2.length, maxPrefixLength); i++) {
    if (s1[i].toLowerCase() === s2[i].toLowerCase()) {
      prefix++;
    } else {
      break;
    }
  }

  return jaro + prefix * p * (1.0 - jaro);
}

/**
 * Calculates Levenshtein Distance similarity score
 */
function getLevenshteinSimilarity(s1, s2) {
  s1 = s1.toLowerCase().trim();
  s2 = s2.toLowerCase().trim();

  const len1 = s1.length;
  const len2 = s2.length;
  const matrix = Array.from({ length: len1 + 1 }, () => new Array(len2 + 1).fill(0));

  for (let i = 0; i <= len1; i++) matrix[i][0] = i;
  for (let j = 0; j <= len2; j++) matrix[0][j] = j;

  for (let i = 1; i <= len1; i++) {
    for (let j = 1; j <= len2; j++) {
      const cost = s1[i - 1] === s2[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1, // deletion
        matrix[i][j - 1] + 1, // insertion
        matrix[i - 1][j - 1] + cost // substitution
      );
    }
  }

  const distance = matrix[len1][len2];
  const maxLen = Math.max(len1, len2);
  if (maxLen === 0) return 1.0;
  return (maxLen - distance) / maxLen;
}

/**
 * Normalizes a name for matching (removes punctuation, spaces, common designator words)
 */
function normalizeName(name) {
  if (!name) return '';
  return name
    .toLowerCase()
    .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Screens a customer's name against a list of sanctions records
 * Returns all records matching with a score >= threshold
 */
function screenName(customerName, sanctionsRecords, threshold = 75) {
  const normCustomer = normalizeName(customerName);
  if (!normCustomer) return [];

  const results = [];

  for (const record of sanctionsRecords) {
    const normRecord = normalizeName(record.full_name);
    
    // Calculate Jaro-Winkler and Levenshtein scores
    const jwScore = getJaroWinklerSimilarity(normCustomer, normRecord) * 100;
    const levScore = getLevenshteinSimilarity(normCustomer, normRecord) * 100;
    
    // Combined weight: 70% Jaro-Winkler, 30% Levenshtein
    const finalScore = parseFloat((jwScore * 0.7 + levScore * 0.3).toFixed(1));

    if (finalScore >= threshold) {
      results.push({
        record,
        score: finalScore,
        algorithms: `Jaro-Winkler (${jwScore.toFixed(0)}%) & Levenshtein (${levScore.toFixed(0)}%)`
      });
    }
  }

  // Sort by highest score descending
  return results.sort((a, b) => b.score - a.score);
}

module.exports = {
  getJaroWinklerSimilarity,
  getLevenshteinSimilarity,
  screenName
};
