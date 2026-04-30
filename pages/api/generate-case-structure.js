/**
 * API Route: /api/generate-case-structure
 * Two-phase Gemini analysis with prompt caching for cost optimization
 * UPDATED: Now uses Vertex AI API with OAuth2 service account authentication
 * 
 * Phase 1: Quick summary - Extract 6 subheadings from transcript
 * Phase 2: Detailed analysis - Full surgical analysis in complete JSON format
 */
import TokenTracker from 'src/utils/tokenTracking'
import { getVertexAiAccessToken, buildVertexAiEndpoint, getProjectId } from 'src/utils/vertexAiAuth'

// Lambda endpoint from Amplify environment variables
// Try multiple sources to ensure it's available on server-side
const LAMBDA_API_ENDPOINT = (() => {
  let endpoint = process.env.NEXT_PUBLIC_API_ENDPOINT || 
                   process.env.LAMBDA_ENDPOINT || 
                   'https://64918wqp1e.execute-api.eu-west-3.amazonaws.com/prod';
  
  // Remove trailing slash
  endpoint = endpoint.replace(/\/$/, '');
  
  // Ensure /prod stage is included
  if (!endpoint.includes('/prod')) {
    endpoint = endpoint + '/prod';
  }
  
  return endpoint;
})();

// Vertex AI Configuration
const VERTEX_AI_REGION = process.env.VERTEX_AI_REGION || 'us-central1';
const VERTEX_AI_MODEL = process.env.VERTEX_AI_MODEL || 'gemini-2.5-flash';

// Log at module load time - this will appear once when the Lambda function starts up
console.log('[API-INIT] generate-case-structure.js module loading...');
console.log('[API-INIT] NODE_ENV:', process.env.NODE_ENV);
console.log('[API-INIT] GOOGLE_CLOUD_CREDENTIALS:', process.env.GOOGLE_CLOUD_CREDENTIALS ? '✓ Loaded' : '✗ NOT SET');
console.log('[API-INIT] VERTEX_AI_REGION:', process.env.VERTEX_AI_REGION || 'NOT SET');
console.log('[API-INIT] VERTEX_AI_MODEL:', process.env.VERTEX_AI_MODEL || 'NOT SET');
console.log('[API-INIT] NEXT_PUBLIC_API_ENDPOINT env:', process.env.NEXT_PUBLIC_API_ENDPOINT || '⚠️ NOT SET - using default');
console.log('[API-INIT] LAMBDA_API_ENDPOINT resolved to:', LAMBDA_API_ENDPOINT);
console.log('[API-INIT] ✅ Migrated to Vertex AI API with OAuth2 authentication');

const generateQuickSummaryPrompt = (transcript, topic, audience = '') => {
  const audienceStatement = audience ? `\n\nTarget Audience: Teaching for ${audience}` : '';
  const topicStatement = topic ? `\n\nSpecific Topic Focus: ${topic}` : '';
  
  return `You are an expert surgical educator. Analyze the following surgical transcript and identify the key topic, then generate exactly 6 educational subheadings that would be essential for teaching this topic.${audienceStatement}${topicStatement}

For each subheading, provide a SHORT one-sentence description that is PRESCRIPTIVE - meaning it tells what SHOULD be generated in Phase 2, not what is in the transcript. Focus on the learning objective, not on listing items.

Examples of good descriptions:
- "This should provide a comprehensive step-by-step account of the procedure"
- "This should identify and explain key anatomical structures involved"
- "This should highlight important technical parameters and measurements"

CRITICAL: Return ONLY valid JSON with NO markdown, NO code blocks. Just raw JSON.

Format:
{
  "topic": "The main surgical procedure/topic identified",
  "subheadings": [
    {"title": "Subheading 1", "description": "Short prescriptive description of what this section should generate..."},
    {"title": "Subheading 2", "description": "Short prescriptive description of what this section should generate..."},
    {"title": "Subheading 3", "description": "Short prescriptive description of what this section should generate..."},
    {"title": "Subheading 4", "description": "Short prescriptive description of what this section should generate..."},
    {"title": "Subheading 5", "description": "Short prescriptive description of what this section should generate..."},
    {"title": "Subheading 6", "description": "Short prescriptive description of what this section should generate..."}
  ]
}

Transcript:
${transcript}`;
};

const generateDetailedAnalysisPrompt = (transcript, topic, editedSubheadings, cacheControl = null, audience = '') => {
  // Format subheadings for the prompt - handle both old and new format
  let subheadingsFormatted = '';
  
  if (editedSubheadings && editedSubheadings.length > 0) {
    // Check if it's the new category-based format
    if (editedSubheadings[0]?.category) {
      // New format with categories
      subheadingsFormatted = editedSubheadings
        .map(cat => {
          const items = cat.subheadings
            .map(sh => `  - ${sh.title}: ${sh.description}`)
            .join('\n');
          return `${cat.category}:\n${items}`;
        })
        .join('\n\n');
  
    } else {
      // Old format - flat list of subheadings
      subheadingsFormatted = editedSubheadings
        .map((sh, idx) => `${idx + 1}. ${sh.title} - ${sh.description}`)
        .join('\n');
    }
  }

  return {
    systemPrompt: `You are an expert surgical educator. Analyze transcripts and return VALID JSON only - no markdown, no code blocks.

Your response must be well-formed JSON matching the exact structure provided. Include:
- procedureSummary: Concise overview
- deepDive: Array with category and subheadings containing detailed explanations
- mcqStructure: 8-10 multiple choice questions
- quickfireStructure: 8-12 flashcard Q&A pairs
- tokenLimitReached: false (or true if token limit reached)

Return ONLY JSON. No extra text.`,
    userPrompt: `Analyze this surgical transcript and provide detailed educational content for the topic: "${topic}"

The following are the key educational areas to focus on:
${subheadingsFormatted}

Return the analysis as VALID JSON with this exact structure. DO NOT include markdown code blocks or backticks:

{
  "procedureSummary": "A concise 2-3 sentence overview of the entire procedure and main steps involved",
  "deepDive": [
    {
      "category": "Category name from subheadings",
      "subheadings": [
        {
          "title": "Specific subheading from above",
          "details": "Detailed explanation with detailed steps broken down. If about anatomy, include blood and nerve supply. If about measurements, explain when/how they apply clinically."
        }
      ]
    }
  ],
  "mcqStructure": [
    {"id": "q1", "question": "What is...?", "options": {"A": "Option A", "B": "Option B", "C": "Option C", "D": "Option D"}, "correct_answer": "A", "rationale": "Explanation"}
  ],
  "quickfireStructure": [
    {"question": "What is [term]?", "answer": "Brief answer"}
  ],
  "tokenLimitReached": false
}

INSTRUCTIONS:
- Return ONLY valid JSON, no markdown, no code blocks
- "deepDive": Map transcript content to the categories and subheadings above. For "steps" sections, provide detailed steps with granular breakdown
- "procedureSummary": 2-3 sentence overview mentioning key procedural steps
- "mcqStructure": 8-10 questions with A/B/C/D options
- "quickfireStructure": 8-12 flashcards with question as sentence, answer concise
- For anatomy subheadings: Include detailed blood supply and nerve supply information
- For measurements subheadings: Explain clinical relevance and application timing
- For any "steps" sections: Break down into detailed steps with specific sequence and rationale
- Ensure all JSON properties are properly quoted and formatted
- Make sure all 6 headings from Phase 1 are addressed in the "deepDive" section with appropriate mapping.

Full Transcript:
${transcript}`,
    cacheControl
  };
};

export default async function handler(req, res) {
  // Global error boundary
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  console.log('[API] ============ HANDLER CALLED ============');
  
  try {
    const { phase, transcript, topic, editedSubheadings, audience, aiFirstPrompt } = req.body;

    console.log('[API] ============ NEW REQUEST ============');
    console.log('[API] Received request - phase:', phase, 'transcript length:', transcript?.length || 0);
    console.log('[API-DEBUG] GOOGLE_CLOUD_CREDENTIALS env var:', process.env.GOOGLE_CLOUD_CREDENTIALS ? '✓ SET' : '✗ NOT SET');

    if (!phase || !transcript) {
      return res.status(400).json({ error: 'Missing required fields: phase and transcript' });
    }

    console.log('[API-HANDLER] Request received at:', new Date().toISOString());
    console.log('[API-HANDLER] Processing phase:', phase);
    console.log('[API-HANDLER] Using Vertex AI API with OAuth2 service account authentication');

    // Get OAuth2 access token for Vertex AI
    let accessToken;
    try {
      console.log('[API-HANDLER] About to call getVertexAiAccessToken()...');
      accessToken = await getVertexAiAccessToken();
      console.log('[API-HANDLER] ✓ OAuth2 access token obtained successfully');
    } catch (tokenError) {
      console.error('[API-HANDLER] ✗ Failed to obtain OAuth2 access token');
      console.error('[API-HANDLER] Error message:', tokenError.message);
      console.error('[API-HANDLER] Error stack:', tokenError.stack);
      return res.status(500).json({
        error: 'Authentication error',
        details: 'Failed to obtain OAuth2 access token from service account',
        message: tokenError.message,
        envVarStatus: {
          GOOGLE_CLOUD_CREDENTIALS: process.env.GOOGLE_CLOUD_CREDENTIALS ? '✓ SET' : '✗ NOT SET',
          VERTEX_AI_REGION: process.env.VERTEX_AI_REGION ? '✓ SET' : '✗ NOT SET',
          VERTEX_AI_MODEL: process.env.VERTEX_AI_MODEL ? '✓ SET' : '✗ NOT SET',
        },
        timestamp: new Date().toISOString()
      });
    }

    if (phase === 'quick-summary') {
      console.log('[API] Calling Vertex AI for Phase 1 quick-summary');
      return await handleQuickSummary(res, accessToken, transcript, topic, audience);
    } else if (phase === 'detailed-analysis') {
      console.log('[API] Queueing Phase 2 detailed-analysis to Lambda for async processing');
      return await queueToLambda(res, transcript, topic, { editedSubheadings, audience, aiFirstPrompt }, 'detailed-analysis');
    } else {
      return res.status(400).json({ error: 'Invalid phase. Must be "quick-summary" or "detailed-analysis"' });
    }
  } catch (error) {
    console.error('[API] UNHANDLED ERROR in handler:', error.message);
    console.error('[API] ERROR STACK:', error.stack);
    return res.status(500).json({ 
      error: 'Internal server error',
      message: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
      timestamp: new Date().toISOString()
    });
  }
}

async function queueToLambda(res, transcript, topic, optionsOrAudience, phase = 'detailed-analysis') {
  try {
    console.log(`[queueToLambda] Starting with phase: ${phase}, topic: ${topic}`);
    const { v4: uuidv4 } = require('uuid');
    
    const jobId = uuidv4();
    
    // Use Lambda API endpoint from config
    const lambdaEndpoint = LAMBDA_API_ENDPOINT;
    
    console.log(`[queueToLambda] Lambda endpoint: ${lambdaEndpoint}`);
    console.log(`[queueToLambda] Full URL: ${lambdaEndpoint}/queue-analysis (phase: ${phase})`);
    
    // Extract options based on phase
    let editedSubheadings, audience, aiFirstPrompt;
    
    if (phase === 'detailed-analysis' && typeof optionsOrAudience === 'object' && !Array.isArray(optionsOrAudience)) {
      // Phase 2: optionsOrAudience is { editedSubheadings, audience, aiFirstPrompt }
      editedSubheadings = optionsOrAudience.editedSubheadings;
      audience = optionsOrAudience.audience;
      aiFirstPrompt = optionsOrAudience.aiFirstPrompt;
    } else {
      // Phase 1: optionsOrAudience is just the audience string
      audience = optionsOrAudience;
    }
    
    // DECLARE PAYLOAD HERE - OUTSIDE try/catch SO IT'S ALWAYS IN SCOPE FOR ERROR HANDLING
    const payload = {
      jobId,
      transcript,
      topic: topic || '',
      analysisType: phase,
      caseObjectId: 'pending',
      userId: 'pending',
      caseName: topic || 'Untitled',
    };
    
    console.log(`[queueToLambda] optionsOrAudience type: ${typeof optionsOrAudience}`);
    
    // For detailed analysis, include editedSubheadings and aiFirstPrompt; for quick-summary, include audience
    if (phase === 'detailed-analysis') {
      payload.editedSubheadings = editedSubheadings || [];
      payload.audience = audience || '';
      payload.aiFirstPrompt = aiFirstPrompt || null;
    } else if (phase === 'quick-summary') {
      payload.audience = audience || '';
    }
    
    console.log(`[queueToLambda] Payload prepared, transcript length: ${transcript?.length || 0}`);
    
    // Fetch from Lambda
    const fullUrl = `${lambdaEndpoint}/queue-analysis`;
    console.log(`[queueToLambda] 🚀 LAMBDA_API_ENDPOINT raw: ${lambdaEndpoint}`);
    console.log(`[queueToLambda] 🚀 Calling Lambda at: ${fullUrl}`);
    console.log(`[queueToLambda] 🚀 Payload size: ${JSON.stringify(payload).length} bytes`);
    console.log(`[queueToLambda] 🚀 Fetch headers: Content-Type: application/json`);
    
    const response = await fetch(fullUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      timeout: 60000, // 60 second timeout
    });
    
    console.log(`[queueToLambda] ✅ Response received - status: ${response.status}, statusText: ${response.statusText}`);
    console.log(`[queueToLambda] Response headers:`, {
      contentType: response.headers.get('content-type'),
      contentLength: response.headers.get('content-length'),
    });
      
      if (!response.ok) {
        console.error(`[queueToLambda] ❌ Non-200 response from Lambda. Status: ${response.status}`);
        console.error(`[queueToLambda] ❌ URL called: ${fullUrl}`);
        console.error(`[queueToLambda] ❌ LAMBDA_API_ENDPOINT value: ${lambdaEndpoint}`);
        let errorText = '';
        try {
          errorText = await response.text();
          console.error('[queueToLambda] ❌ Raw error response text:', errorText.substring(0, 500));
        } catch (readErr) {
          console.error('[queueToLambda] ❌ Failed to read error response:', readErr.message);
        }
        
        let errorData = {};
        try {
          errorData = JSON.parse(errorText);
        } catch (parseErr) {
          console.error('[queueToLambda] ❌ Failed to parse error as JSON:', parseErr.message);
          errorData = { error: `HTTP ${response.status}: ${response.statusText}`, raw: errorText.substring(0, 200) };
        }
        console.error(`[queueToLambda] ❌ Parsed error:`, JSON.stringify(errorData, null, 2));
        throw new Error(errorData.error || errorData.details || `Queue analysis failed with status ${response.status}`);
      }
      
      let result = {};
      let responseText = '';
      try {
        responseText = await response.text();
        console.log(`[queueToLambda] Response body (first 500 chars): ${responseText.substring(0, 500)}`);
        
        // Only try to parse if there's actual content
        if (!responseText || responseText.trim().length === 0) {
          console.warn('[queueToLambda] Empty response body from Lambda - using fallback');
          result = { jobId };
        } else {
          result = JSON.parse(responseText);
          console.log(`[queueToLambda] Parsed result:`, JSON.stringify(result, null, 2).substring(0, 300) + '...');
        }
      } catch (parseErr) {
        console.error('[queueToLambda] Failed to parse success response:', parseErr.message, 'body:', responseText.substring(0, 300));
        console.error('[queueToLambda] Parse error stack:', parseErr.stack);
        result = { jobId };
      }
      
      // CRITICAL: Defensive checks before accessing result properties
      if (!result) {
        console.error('[queueToLambda] CRITICAL: result is null/undefined after parsing!');
        result = { jobId };
      }
      
      // Check if Lambda returned immediate data (sync quick-summary) vs just jobId (async queue)
      if (result?.data && phase === 'quick-summary') {
        console.log('[queueToLambda] Lambda returned immediate data for quick-summary - returning synchronously');
        return res.status(200).json({
          success: true,
          phase: 'quick-summary',
          data: result.data,
        });
      }
      
      // Otherwise, return async polling response
      const returnJobId = result?.jobId || jobId;
      console.log(`[queueToLambda] Analysis job queued: ${jobId}, returning jobId: ${returnJobId}`);
      
      return res.status(202).json({
        success: true,
        phase: `${phase}-async`,
        jobId: returnJobId,
        message: 'Transcript queued for async processing. Poll status for results.',
        pollingUrl: `/api/analysis-job-status?jobId=${jobId}`,
      });
  } catch (error) {
    console.error('[queueToLambda] ❌ ERROR - Failed to queue job:', error.message);
    console.error('[queueToLambda] Error stack:', error.stack);
    return res.status(500).json({ 
      error: 'Failed to queue transcript for processing',
      details: error.message,
      timestamp: new Date().toISOString(),
    });
  }
}


async function handleQuickSummary(res, accessToken, transcript, topic, audience = '', retryCount = 0) {
  const MAX_RETRIES = 3;
  const tokenTracker = new TokenTracker();
  
  console.log('[API] ========== QUICK SUMMARY PHASE ==========');
  console.log('[API] Phase 1: Quick Summary');
  console.log('[API] Access Token present:', accessToken ? `✓ (${accessToken.substring(0, 20)}...)` : '✗ MISSING');
  if (topic) console.log('[API] Topic:', topic);
  if (audience) console.log('[API] Target Audience:', audience);
  if (retryCount > 0) console.log(`[API] Retry attempt ${retryCount}/${MAX_RETRIES}`);

  const prompt = generateQuickSummaryPrompt(transcript, topic, audience);

  try {
    // Build Vertex AI endpoint
    const projectId = getProjectId();
    const endpoint = buildVertexAiEndpoint(projectId, VERTEX_AI_REGION, VERTEX_AI_MODEL);
    
    console.log('[API] About to call Vertex AI API endpoint...');
    console.log('[API] Vertex AI endpoint:', endpoint);
    console.log('[API] Access token (first 20 chars):', accessToken.substring(0, 20) + '...');
    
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
                text: prompt,
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.7,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 3000,
        },
      }),
    });

    console.log('[API] Vertex AI API response received - Status:', response.status, response.statusText);

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('[API] ERROR: Vertex AI API returned non-OK status:', response.status);
      console.error('[API] Error details:', errorData);
      
      // If 429 (rate limited), retry with exponential backoff (max 3 retries)
      if (response.status === 429 && retryCount < MAX_RETRIES) {
        const delayMs = Math.pow(2, retryCount + 1) * 1000; // 2s, 4s, 8s exponential backoff
        console.warn(`[API] Rate limited (429) - retrying with ${delayMs}ms delay (attempt ${retryCount + 1}/${MAX_RETRIES})`);
        await new Promise(resolve => setTimeout(resolve, delayMs));
        return handleQuickSummary(res, accessToken, transcript, topic, audience, retryCount + 1);
      }
      
      return res.status(response.status).json({ error: `Vertex AI API error: ${response.statusText}` });
    }

    const data = await response.json();

    if (!data.candidates || data.candidates.length === 0) {
      console.error('[API] No response from Vertex AI');
      return res.status(500).json({ error: 'No response from Vertex AI API' });
    }

    // DEBUG: Log all top-level fields in Vertex AI response
    console.log('[DEBUG] Vertex AI response keys:', Object.keys(data));
    console.log('[DEBUG] Vertex AI usageMetadata:', data.usageMetadata);
    console.log('[DEBUG] Vertex AI usage:', data.usage);

    const content = data.candidates[0].content.parts[0].text;

    // Record token usage for Vertex AI Quick Summary
    // Try both usageMetadata and usage field names
    const tokenData = data.usageMetadata || data.usage;
    if (tokenData) {
      console.log('[DEBUG] Recording token data:', tokenData);
      tokenTracker.recordGeminiQuickSummary(tokenData);
    } else {
      console.log('[DEBUG] No token data found in Vertex AI response');
    }

    // Parse JSON response
    let summary;
    try {
      let cleanedContent = content;
      if (cleanedContent.startsWith('```')) {
        cleanedContent = cleanedContent.replace(/^```json\n?/, '').replace(/\n?```$/, '');
      }
      summary = JSON.parse(cleanedContent);
    } catch (parseError) {
      console.error('[API] Failed to parse quick summary JSON:', parseError);
      return res.status(500).json({ error: 'Invalid JSON response from Vertex AI' });
    }

    console.log('[API] ✓ Quick summary generated successfully');
    console.log('[API] Response has', summary?.subheadings?.length || 0, 'subheadings');
    
    // Log token summary
    tokenTracker.logSummary();
    
    return res.status(200).json({
      success: true,
      phase: 'quick-summary',
      data: summary,
      tokenUsage: tokenTracker.toResponse(),
    });
  } catch (error) {
    console.error('[API] Unexpected error in handleQuickSummary:', error);
    return res.status(500).json({ error: error.message });
  }
}



async function handleDetailedAnalysis(res, accessToken, transcript, topic, editedSubheadings, audience = '', aiFirstPrompt = null, retryCount = 0) {
  const MAX_RETRIES = 3;
  const tokenTracker = new TokenTracker();
  
  console.log('[API] Phase 2: Detailed Analysis with Prompt Caching');
  console.log('[API] Topic:', topic);
  console.log('[API] Subheadings count:', editedSubheadings?.length || 0);
  console.log('[API] Transcript length:', transcript?.length || 0, 'characters');
  if (retryCount > 0) console.log(`[API] Retry attempt ${retryCount}/${MAX_RETRIES}`);

  const { systemPrompt, userPrompt, cacheControl } = generateDetailedAnalysisPrompt(
    transcript,
    topic,
    editedSubheadings,
    null,
    audience
  );

  console.log('[API] System prompt length:', systemPrompt?.length || 0);
  console.log('[API] User prompt length:', userPrompt?.length || 0);
  console.log('[API] Total prompt length:', (systemPrompt?.length || 0) + (userPrompt?.length || 0));


  // Combine system and user prompt into single message (Vertex AI API format)
  const combinedPrompt = systemPrompt + '\n\n' + userPrompt;

  // Build request without systemInstruction field (not supported in generateContent)
  const requestBody = {
    contents: [
      {
        role: 'user',
        parts: [
          {
            text: combinedPrompt,
          },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.7,
      topK: 40,
      topP: 0.95,
      maxOutputTokens: 60000, // Large for comprehensive analysis
    },
  };
  
  console.log('[API] ========== DETAILED ANALYSIS PHASE ==========');
  console.log('[API] Sending request to Vertex AI API for detailed analysis');
  console.log('[API] Access Token present:', accessToken ? `✓ (${accessToken.substring(0, 20)}...)` : '✗ MISSING');
  console.log('[API] Request body keys:', Object.keys(requestBody));
  console.log('[API] System prompt length:', systemPrompt?.length || 0);
  console.log('[API] User prompt length:', userPrompt?.length || 0);

  try {
    // Build Vertex AI endpoint
    const projectId = getProjectId();
    const endpoint = buildVertexAiEndpoint(projectId, VERTEX_AI_REGION, VERTEX_AI_MODEL);
    
    console.log('[API] About to call Vertex AI API endpoint for detailed analysis...');
    console.log('[API] Endpoint:', endpoint);
    
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
      body: JSON.stringify(requestBody),
      timeout: 120000,
    });

    console.log('[API] Vertex AI detailed analysis response received - Status:', response.status, response.statusText);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[API] ERROR: Vertex AI API returned non-OK status:', response.status);
      console.error('[API] Error response:', errorText.substring(0, 500));

      console.error('[API] Vertex AI API error response:', errorText);
      
      // If 429 (rate limited), retry with exponential backoff (max 3 retries)
      if (response.status === 429 && retryCount < 3) {
        const delayMs = Math.pow(2, retryCount + 1) * 1000; // 2s, 4s, 8s exponential backoff
        console.warn(`[API] Rate limited (429) on detailed analysis - retrying with ${delayMs}ms delay (attempt ${retryCount + 1}/3)`);
        await new Promise(resolve => setTimeout(resolve, delayMs));
        return handleDetailedAnalysis(res, accessToken, transcript, topic, editedSubheadings, audience, aiFirstPrompt, retryCount + 1);
      }
      
      return res.status(response.status).json({ error: `Vertex AI API error: ${errorText.substring(0, 200)}` });
    }

    const data = await response.json();

    if (!data.candidates || data.candidates.length === 0) {
      console.error('[API] No response from Vertex AI');
      return res.status(500).json({ error: 'No response from Vertex AI API' });
    }

    // DEBUG: Log all top-level fields in Vertex AI response
    console.log('[DEBUG] Vertex AI Phase 2 response keys:', Object.keys(data));
    console.log('[DEBUG] Vertex AI Phase 2 usageMetadata:', data.usageMetadata);
    console.log('[DEBUG] Vertex AI Phase 2 usage:', data.usage);

    const content = data.candidates[0].content.parts[0].text;

    // Record token usage for Vertex AI Deep Analysis
    // Try both usageMetadata and usage field names
    const tokenData = data.usageMetadata || data.usage;
    if (tokenData) {
      console.log('[DEBUG] Recording Phase 2 token data:', tokenData);
      tokenTracker.recordGeminiDeepAnalysis(tokenData);
    } else {
      console.log('[DEBUG] No token data found in Vertex AI Phase 2 response');
    }

    // Parse JSON response
    let analysis;
    try {
      let cleanedContent = content;
      if (cleanedContent.startsWith('```')) {
        cleanedContent = cleanedContent.replace(/^```json\n?/, '').replace(/\n?```$/, '');
      }
      analysis = JSON.parse(cleanedContent);
    } catch (parseError) {
      console.error('[API] Failed to parse detailed analysis JSON:', parseError);
      return res.status(500).json({ error: 'Invalid JSON response from Vertex AI' });
    }

    // Log cache usage if available
    if (data.usageMetadata) {
      console.log('[API] Cache usage:', {
        cacheCreationInputTokens: data.usageMetadata.cacheCreationInputTokens || 0,
        cacheReadInputTokens: data.usageMetadata.cacheReadInputTokens || 0,
        inputTokens: data.usageMetadata.inputTokens,
        outputTokens: data.usageMetadata.outputTokens,
      });
    }

    console.log('[API] Detailed analysis generated successfully');
    console.log('[API] ✓ Detailed analysis generated successfully');
    console.log('[API] Preparing response with trainingData:', {
      aiFirstPrompt: aiFirstPrompt ? '✓ present' : '✗ missing',
      editedSubheadings: editedSubheadings?.length || 0,
      topic,
      audience,
    });

    // Log token summary
    tokenTracker.logSummary();

    return res.status(200).json({
      success: true,
      phase: 'detailed-analysis',
      data: analysis,
      tokenUsage: tokenTracker.toResponse(),
      cacheStats: data.usageMetadata || {},
      trainingData: {
        aiFirstPrompt: aiFirstPrompt,
        userPrompt: editedSubheadings,
        topic: topic,
        audience: audience,
      },
    });
  } catch (error) {
    console.error('[API] handleDetailedAnalysis error:', error);
    return res.status(500).json({ error: error.message || 'Failed to generate detailed analysis' });
  }
}
