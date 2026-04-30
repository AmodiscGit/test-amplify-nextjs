/**
 * Service: Gemini Teaching Structure Generator
 * Generates custom teaching structure based on topic and audience
 */

export async function generateTeachingStructure(teachTopic, teachPerson) {
  try {
    console.log('[Service] Generating teaching structure for:', { teachTopic, teachPerson });

    const response = await fetch('/api/generate-teaching-structure', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        teachTopic,
        teachPerson,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('[Service] Error generating teaching structure:', errorData);
      throw new Error(errorData.error || 'Failed to generate teaching structure');
    }

    const result = await response.json();
    console.log('[Service] Teaching structure generated successfully:', result.data);

    return result.data;
  } catch (error) {
    console.error('[Service] Teaching structure generation error:', error);
    throw error;
  }
}
