/**
 * Parses Gemini analysis output which may contain nested stringified JSON
 * wrapped in markdown code fences.
 * 
 * Expected input structure:
 * {
 *   jobId: "...",
 *   status: "completed",
 *   analysis: {
 *     text: "```json\n{\"sections\": [...]}\n```"
 *   }
 * }
 * 
 * Returns the parsed analysis object with sections array
 */
export function parseGeminiAnalysis(analysisData) {
  try {
    // Handle case where analysisData is a string (needs parsing first)
    let data = analysisData;
    if (typeof analysisData === 'string') {
      data = JSON.parse(analysisData);
    }

    // NEW FORMAT: Return as-is (procedureSummary, deepDive, mcqStructure, quickfireStructure)
    if (data?.procedureSummary || data?.deepDive || data?.mcqStructure || data?.quickfireStructure) {
      console.log('✅ NEW FORMAT detected: Returning directly');
      return data;
    }

    // OLD FORMAT: Parse from nested analysis.text structure (for backward compatibility)
    if (data?.analysis?.text) {
      let textContent = data.analysis.text;
      
      console.log('🔍 OLD FORMAT detected: Raw text content length:', textContent.length);
      
      // Remove markdown code fence markers
      textContent = textContent.replace(/^```(?:json)?\n/, '').replace(/\n```$/, '');
      
      // Attempt to parse
      let parsedAnalysis;
      try {
        parsedAnalysis = JSON.parse(textContent);
      } catch (jsonErr) {
        console.warn('⚠️ First JSON parse attempt failed, trying repair strategies...');
        
        // Try to extract just the sections array
        const sectionsMatch = textContent.match(/"sections"\s*:\s*\[/);
        if (sectionsMatch) {
          try {
            const startIdx = textContent.indexOf('[', sectionsMatch.index);
            let bracketCount = 0;
            let endIdx = -1;
            for (let i = startIdx; i < textContent.length; i++) {
              if (textContent[i] === '[') bracketCount++;
              if (textContent[i] === ']') {
                bracketCount--;
                if (bracketCount === 0) {
                  endIdx = i;
                  break;
                }
              }
            }
            
            if (endIdx > -1) {
              const sectionsJson = textContent.substring(startIdx, endIdx + 1);
              const sections = JSON.parse(sectionsJson);
              parsedAnalysis = { sections };
            } else {
              parsedAnalysis = { sections: [] };
            }
          } catch (extractErr) {
            console.error('❌ Failed to extract sections array:', extractErr.message);
            parsedAnalysis = { sections: [] };
          }
        } else {
          console.error('❌ Could not find sections array marker in response');
          parsedAnalysis = { sections: [] };
        }
      }
      
      return parsedAnalysis;
    }
    
    // If no nested analysis.text, check if it's already properly structured
    if (data?.analysis?.sections) {
      return data.analysis;
    }
    
    // If sections are at top level (old format)
    if (data?.sections) {
      return data;
    }
    
    // Return as-is if it's the new format
    return data;
  } catch (err) {
    console.error('❌ Error parsing Gemini analysis:', err);
    return { error: err.message };
  }
}

/**
 * Gets a specific section from the analysis by title
 */
export function getSectionByTitle(analysisData, title) {
  try {
    const analysis = parseGeminiAnalysis(analysisData);
    return analysis.sections?.find(s => s.title === title) || null;
  } catch (err) {
    console.error(`❌ Error getting section "${title}":`, err);
    return null;
  }
}

/**
 * Gets all sections from the analysis
 */
export function getAllSections(analysisData) {
  try {
    const analysis = parseGeminiAnalysis(analysisData);
    return analysis.sections || [];
  } catch (err) {
    console.error('❌ Error getting sections:', err);
    return [];
  }
}
