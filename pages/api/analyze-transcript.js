/**
 * API Route: /api/analyze-transcript
 * Server-side proxy for Gemini analysis
 * UPDATED: Now uses Vertex AI API with OAuth2 service account authentication
 * Protects API credentials from client-side exposure
 */

import { getVertexAiAccessToken, buildVertexAiEndpoint, getProjectId } from 'src/utils/vertexAiAuth';

// Vertex AI Configuration
const VERTEX_AI_REGION = process.env.VERTEX_AI_REGION || 'us-central1';
const VERTEX_AI_MODEL = process.env.VERTEX_AI_MODEL || 'gemini-2.5-flash';

const promptText_ScrubSetup = `Analyze this transcript that is a commentator teaching how to set up an orthopaedic instrument tray for a knee replacement and extract comprehensive information. Return ONLY valid JSON (no markdown, no extra text).

Extract and organize the information into these sections:

1. AI OVERVIEW - Provide a general overview of the set up procedure
2. SETUP STEPS - Break down the procedure into detailed sequential steps, each with heading, subheading, and description

3. INSTRUMENTS & EQUIPMENT - For each instrument, provide name and description (purpose/usage)
4. MEASUREMENTS & TECHNICAL DETAILS - Extract all specific measurements, angles, dimensions (parameter and value) that may be mentioned or how the instruments may be used for different measurements and techniques.
5. KEY TEACHING POINTS - For each teaching point, provide point and explanation

6. TIPS & TRICKS - For each tip/trick, provide tip name and explanation
7. SUMMARY - Detailed summary of the entire set up procedure , including a synopsis of how to organise the instruments
8. MULTIPLE CHOICE QUESTIONS - Generate 5-8 medical MCQs with options A-D, correct answer, and rationale
9. QUICKFIRE FLASHCARDS - Generate 8-10 rapid-fire flashcard questions with question and answer

IMPORTANT: If you run out of tokens while generating this response, ensure the JSON remains valid by:
- Closing all open arrays and objects properly
- Stopping at the last complete section
- Adding a "tokenLimitReached" field set to true at the end

Return in this format:
{
  "sections": [
    {
      "title": "AI Overview",
      "details": "..."
    },
    {
      "title": "SETUP Steps",
      "steps": [
        {"heading": "...", "subheading": "...", "description": "..."}
      ]
    },
    {
      "title": "Instruments & Equipment",
      "items": [
        {"name": "...", "description": "..."}
      ]
    },
    {
      "title": "Measurements & Technical Details",
      "items": [
        {"parameter": "...", "value": "..."}
      ]
    },
    {
      "title": "Key Teaching Points",
      "items": [
        {"point": "...", "explanation": "..."}
      ]
    },
    {
      "title": "Tips & Tricks",
      "items": [
        {"tip": "...", "explanation": "..."}
      ]
    },
    {
      "title": "Summary",
      "details": "..."
    },
    {
      "title": "Multiple Choice Questions",
      "mcq": [
        {"id": "q1", "question": "...", "options": {"A": "...", "B": "...", "C": "...", "D": "..."}, "correct_answer": "A", "rationale": "..."}
      ]
    },
    {
      "title": "Quickfire Flashcards",
      "flashcards": [
        {"question": "...", "answer": "..."}
      ]
    }
  ],
  "tokenLimitReached": false
}
`


const promptText_SurgicalSteps = `Analyze this surgical transcript and extract comprehensive information. Return ONLY valid JSON (no markdown, no extra text).

Extract and organize the information into these sections:

1. AI OVERVIEW - Provide a general overview of the surgical procedure
2. SURGICAL STEPS - Break down the procedure into detailed sequential steps, each with heading, subheading, and description
3. ANATOMICAL LANDMARKS - For each landmark, provide name and description (including location, relationships, blood supply, innervation)
4. INSTRUMENTS & EQUIPMENT - For each instrument, provide name and description (purpose/usage)
5. MEASUREMENTS & TECHNICAL DETAILS - Extract all specific measurements, angles, dimensions (parameter and value)
6. KEY TEACHING POINTS - For each teaching point, provide point and explanation
7. COMPLICATION RISKS & PRECAUTIONS - For each risk, provide risk and precaution
8. Q&A - Extract questions and answers from the transcript
9. TIPS & TRICKS - For each tip/trick, provide tip name and explanation
10. SUMMARY - Detailed summary of the entire procedure
11. MULTIPLE CHOICE QUESTIONS - Generate 5-8 medical MCQs with options A-D, correct answer, and rationale
12. QUICKFIRE FLASHCARDS - Generate 8-10 rapid-fire flashcard questions with question and answer

IMPORTANT: If you run out of tokens while generating this response, ensure the JSON remains valid by:
- Closing all open arrays and objects properly
- Stopping at the last complete section
- Adding a "tokenLimitReached" field set to true at the end

Return in this format:
{
  "sections": [
    {
      "title": "AI Overview",
      "details": "..."
    },
    {
      "title": "Surgical Steps",
      "steps": [
        {"heading": "...", "subheading": "...", "description": "..."}
      ]
    },
    {
      "title": "Anatomical Landmarks",
      "items": [
        {"name": "...", "description": "..."}
      ]
    },
    {
      "title": "Instruments & Equipment",
      "items": [
        {"name": "...", "description": "..."}
      ]
    },
    {
      "title": "Measurements & Technical Details",
      "items": [
        {"parameter": "...", "value": "..."}
      ]
    },
    {
      "title": "Key Teaching Points",
      "items": [
        {"point": "...", "explanation": "..."}
      ]
    },
    {
      "title": "Complication Risks & Precautions",
      "items": [
        {"risk": "...", "precaution": "..."}
      ]
    },
    {
      "title": "Q&A",
      "items": [
        {"question": "...", "answer": "..."}
      ]
    },
    {
      "title": "Tips & Tricks",
      "items": [
        {"tip": "...", "explanation": "..."}
      ]
    },
    {
      "title": "Summary",
      "details": "..."
    },
    {
      "title": "Multiple Choice Questions",
      "mcq": [
        {"id": "q1", "question": "...", "options": {"A": "...", "B": "...", "C": "...", "D": "..."}, "correct_answer": "A", "rationale": "..."}
      ]
    },
    {
      "title": "Quickfire Flashcards",
      "flashcards": [
        {"question": "...", "answer": "..."}
      ]
    }
  ],
  "tokenLimitReached": false
}
`

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { transcript, caseObjectId, userId, caseName } = req.body;

    if (!transcript) {
      return res.status(400).json({ error: 'Missing required field: transcript' });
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

    console.log('[API] Sending transcript to Vertex AI for analysis...');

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
                text: `${promptText_SurgicalSteps}\n Transcript: ${transcript}`
              }
            ]
          },
        ],
        generationConfig: {
          temperature: 0.7,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 32000,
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
    console.log('[API] Raw Vertex AI content:', content.substring(0, 200));

    let analysisResult;
    try {
      analysisResult = JSON.parse(content);
    } catch (parseError) {
      console.error('[API] Failed to parse JSON:', parseError);
      return res.status(500).json({ error: 'Invalid JSON response from Vertex AI' });
    }

    console.log('[API] Vertex AI analysis completed successfully');

    return res.status(200).json({
      success: true,
      analysis: analysisResult,
    });
  } catch (error) {
    console.error('[API] Analysis error:', error);
    return res.status(500).json({ error: error.message || 'Internal server error' });
  }
}
