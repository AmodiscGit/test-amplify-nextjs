/**
 * API Route: /api/generate-teaching-structure
 * Server-side proxy for generating teaching structure based on topic and audience
 * UPDATED: Now uses Vertex AI API with OAuth2 service account authentication
 * Protects API credentials from client-side exposure
 */

import { getVertexAiAccessToken, buildVertexAiEndpoint, getProjectId } from 'src/utils/vertexAiAuth';

// Vertex AI Configuration
const VERTEX_AI_REGION = process.env.VERTEX_AI_REGION || 'us-central1';
const VERTEX_AI_MODEL = process.env.VERTEX_AI_MODEL || 'gemini-2.5-flash';

const generateStructurePrompt = (teachTopic, teachPerson) => `You are an expert educational curriculum designer. I am building a teaching module directed towards ${teachPerson} and the topic is ${teachTopic}. 

Generate exactly 6 subheadings that would be pertinent to this topic and audience. For each subheading, provide a clear, concise one-sentence description.

CRITICAL: Return ONLY valid JSON with absolutely NO markdown formatting, NO code blocks, NO triple backticks, NO explanation text. Just the raw JSON.

Return in this exact format:
{
  "teachTopic": "${teachTopic}",
  "teachPerson": "${teachPerson}",
  "teachStructure": [
    {"subHeading": "...", "description": "..."},
    {"subHeading": "...", "description": "..."},
    {"subHeading": "...", "description": "..."},
    {"subHeading": "...", "description": "..."},
    {"subHeading": "...", "description": "..."},
    {"subHeading": "...", "description": "..."}
  ]
}`;

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { teachTopic, teachPerson } = req.body;

    if (!teachTopic || !teachPerson) {
      return res.status(400).json({ error: 'Missing required fields: teachTopic and teachPerson' });
    }

    // Get OAuth2 access token for Vertex AI
    let accessToken;
    try {
      accessToken = await getVertexAiAccessToken();
      console.log('[API] ✓ OAuth2 access token obtained successfully');
    } catch (tokenError) {
      console.error('[API] ✗ Failed to obtain OAuth2 access token:', tokenError.message);
      return res.status(500).json({
        error: 'Authentication error',
        details: 'Failed to obtain OAuth2 access token from service account',
        message: tokenError.message,
      });
    }

    console.log('[API] Generating teaching structure for:', { teachTopic, teachPerson });

    // Build Vertex AI endpoint
    const projectId = getProjectId();
    const endpoint = buildVertexAiEndpoint(projectId, VERTEX_AI_REGION, VERTEX_AI_MODEL);

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: generateStructurePrompt(teachTopic, teachPerson)
              }
            ]
          },
        ],
        generationConfig: {
          temperature: 0.7,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 2000,
        }
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('[API] Vertex AI API error:', {
        status: response.status,
        statusText: response.statusText,
        error: errorData,
      });
      return res.status(response.status).json({
        error: `Vertex AI API error: ${response.status} ${response.statusText}`,
        details: errorData?.error?.message,
      });
    }

    const data = await response.json();
    console.log('[API] Vertex AI response received');

    if (!data.candidates || data.candidates.length === 0) {
      console.error('[API] No response from Vertex AI');
      return res.status(500).json({ error: 'No response from Vertex AI API' });
    }

    const content = data.candidates[0].content.parts[0].text;
    console.log('[API] Raw Vertex AI content:', content.substring(0, 300));

    // Strip markdown code blocks if present
    let cleanedContent = content;
    if (cleanedContent.startsWith('```')) {
      cleanedContent = cleanedContent.replace(/^```json\n?/, '').replace(/\n?```$/, '');
      console.log('[API] Stripped markdown wrapper');
    }

    let teachingStructure;
    try {
      teachingStructure = JSON.parse(cleanedContent);
    } catch (parseError) {
      console.error('[API] Failed to parse JSON:', parseError);
      console.error('[API] Cleaned content was:', cleanedContent);
      return res.status(500).json({ error: 'Invalid JSON response from Vertex AI', details: cleanedContent });
    }

    console.log('[API] Teaching structure generated successfully');

    return res.status(200).json({
      success: true,
      data: teachingStructure,
    });
  } catch (error) {
    console.error('[API] Teaching structure generation error:', error);
    return res.status(500).json({ error: error.message || 'Internal server error' });
  }
}
