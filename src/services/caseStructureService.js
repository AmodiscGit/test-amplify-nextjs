/**
 * Service: Case Structure Generation (Two-Phase Gemini Analysis)
 * Handles quick summary and detailed analysis phases
 */

import { use } from "react";
import { fetchJsonWithRetry } from '../utils/retryFetch';
import { pollJobStatusWithBackoff } from '../utils/pollJobStatus';

/**
 * Phase 1: Generate quick summary with 6 editable subheadings
 * @param {string} transcript - Full transcript text
 * @param {string} topic - Topic/title for analysis
 * @param {string} audience - Target audience/who this is being taught to
 * @returns {Promise<Object>} { topic, subheadings: [{title, description}] }
 */
export async function generateQuickSummary(transcript, topic, audience = '',userId = null) {
  try {
    console.log('🚀 [Service] Phase 1: Generating quick summary...');
    if (topic) console.log('📝 [Service] Topic:', topic);
    if (audience) console.log('👥 [Service] Audience:', audience);

    const result = await fetchJsonWithRetry(
      '/api/generate-case-structure',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          phase: 'quick-summary',
          transcript,
          topic,
          audience,
          userId,
        }),
      },
      5, // maxRetries
      1000 // initialDelayMs
    );
    console.log('✅ [Service] Quick summary generated:', result.data);
    
    // 🎯 LOG GEMINI QUICK SUMMARY TOKEN USAGE
    if (result.tokenUsage?.tokens?.geminiQuickSummary) {
      console.log('🎯 [GEMINI PHASE 1 TOKENS]', {
        inputTokens: result.tokenUsage.tokens.geminiQuickSummary.inputTokens,
        outputTokens: result.tokenUsage.tokens.geminiQuickSummary.outputTokens,
        cacheCreationTokens: result.tokenUsage.tokens.geminiQuickSummary.cacheCreationInputTokens,
        totalTokens: result.tokenUsage.tokens.geminiQuickSummary.totalTokens,
        cacheUsed: result.tokenUsage.tokens.geminiQuickSummary.cacheUsed,
      });
    }
    
    return {
      data: result.data,
      tokenUsage: result.tokenUsage,
    };
  } catch (error) {
    console.error('❌ [Service] Quick summary error:', error);
    throw error;
  }
}

/**
 * Phase 2: Generate detailed analysis with edited subheadings
 * Uses prompt caching for cost optimization (for small transcripts)
 * or async Lambda processing (for large transcripts >25KB)
 * @param {string} transcript - Full transcript text
 * @param {string} topic - Topic/title for analysis
 * @param {Array} editedSubheadings - User-edited subheadings [{title, description}]
 * @param {string} audience - Who the teaching is for (e.g., "Medical students", "Residents")
 * @returns {Promise<Object>} Complete analysis with all sections OR {jobId, isAsync: true}
 */
export async function generateDetailedAnalysis(transcript, topic, editedSubheadings, audience = '', aiFirstPrompt = null) {
  try {
    console.log('🚀 [Service] Phase 2: Generating detailed analysis...');
    console.log('📝 [Service] Topic:', topic);
    console.log('👥 [Service] Audience:', audience || '(not specified)');
    console.log('📝 [Service] Using subheadings:', editedSubheadings);
    console.log('📊 [Service] Transcript length (chars):', transcript?.length || 0);
    console.log('📊 [Service] Subheadings count:', Array.isArray(editedSubheadings) ? editedSubheadings.length : 0);

    const result = await fetchJsonWithRetry(
      '/api/generate-case-structure',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          phase: 'detailed-analysis',
          transcript,
          topic,
          editedSubheadings,
          audience,
          aiFirstPrompt,
        }),
      },
      5, // maxRetries
      1000 // initialDelayMs
    );
    
    // Handle async response (large transcript)
    if (result.phase === 'detailed-analysis-async') {
      console.log('⏳ [Service] Large transcript queued for async processing');
      console.log('📋 [Service] Job ID:', result.jobId);
      return {
        isAsync: true,
        jobId: result.jobId,
        pollingUrl: result.pollingUrl,
        message: result.message,
      };
    }
    
    // Handle sync response (small transcript)
    console.log('✅ [Service] Detailed analysis generated');
    
    // 🎯 LOG GEMINI DEEP ANALYSIS TOKEN USAGE
    if (result.tokenUsage?.tokens?.geminiDeepAnalysis) {
      console.log('🎯 [GEMINI PHASE 2 TOKENS]', {
        inputTokens: result.tokenUsage.tokens.geminiDeepAnalysis.inputTokens,
        outputTokens: result.tokenUsage.tokens.geminiDeepAnalysis.outputTokens,
        cacheCreationTokens: result.tokenUsage.tokens.geminiDeepAnalysis.cacheCreationInputTokens,
        cacheReadTokens: result.tokenUsage.tokens.geminiDeepAnalysis.cacheReadInputTokens,
        totalTokens: result.tokenUsage.tokens.geminiDeepAnalysis.totalTokens,
        cacheUsed: result.tokenUsage.tokens.geminiDeepAnalysis.cacheUsed,
        savings: result.tokenUsage.tokens.geminiDeepAnalysis.cacheReadInputTokens ? 
          `Saved ~${Math.round(result.tokenUsage.tokens.geminiDeepAnalysis.cacheReadInputTokens * 0.9)} input tokens (90% discount)` : 'N/A'
      });
    }
    
    // Log cache stats if available (legacy)
    if (result.cacheStats) {
      console.log('💾 [Service] Cache stats:', {
        cacheReadInputTokens: result.cacheStats.cacheReadInputTokens || 0,
        cacheCreationInputTokens: result.cacheStats.cacheCreationInputTokens || 0,
        inputTokens: result.cacheStats.inputTokens,
        outputTokens: result.cacheStats.outputTokens,
        savings: result.cacheStats.cacheReadInputTokens ? 
          `Saved ~${Math.round(result.cacheStats.cacheReadInputTokens * 0.9)} input tokens` : 'N/A'
      });
    }

    return {
      isAsync: false,
      data: result.data,
      tokenUsage: result.tokenUsage,
      trainingData: result.trainingData,
    };
  } catch (error) {
    console.error('❌ [Service] Detailed analysis error:', error);
    throw error;
  }
}

/**
 * Poll for async analysis job results
 * @param {string} jobId - Job ID from async response
 * @param {number} maxRetries - Max polling attempts (default: 120 = 10 mins at 5s intervals)
 * @returns {Promise<Object>} Complete analysis when ready
 */
export async function pollAnalysisJob(jobId, maxRetries = 120) {
  try {
    console.log(`⏳ [Service] Starting job polling for ${jobId}...`);
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const response = await fetch(`/api/analysis-job-status?jobId=${jobId}`);
        
        if (!response.ok) {
          // Job not yet started
          if (response.status === 404) {
            console.log(`⏳ [Service] Job not yet started (attempt ${attempt}/${maxRetries})`);
            await new Promise(resolve => setTimeout(resolve, 5000)); // Wait 5 seconds
            continue;
          }
          // Rate limited - retry with backoff
          if (response.status === 429) {
            const retryAfter = response.headers.get('Retry-After');
            const delayMs = retryAfter ? parseInt(retryAfter, 10) * 1000 : Math.pow(2, attempt) * 1000;
            console.log(`⚠️ [Service] Rate limited on attempt ${attempt}/${maxRetries}, waiting ${delayMs}ms...`);
            await new Promise(resolve => setTimeout(resolve, delayMs));
            continue;
          }
          throw new Error(`Failed to check job status: ${response.status}`);
        }

        const result = await response.json();

        if (result.status === 'processing') {
          console.log(`⏳ [Service] Job processing (attempt ${attempt}/${maxRetries})`);
          await new Promise(resolve => setTimeout(resolve, 5000)); // Wait 5 seconds
          continue;
        }

        if (result.status === 'completed') {
          console.log('✅ [Service] Job completed!');
          return {
            isAsync: true,
            data: result.data,
            completedAt: result.completedAt,
          };
        }

        if (result.status === 'failed') {
          throw new Error(`Job failed: ${result.error}`);
        }
      } catch (pollError) {
        console.warn(`⚠️ [Service] Error on attempt ${attempt}/${maxRetries}:`, pollError.message);
        if (attempt === maxRetries) {
          throw pollError;
        }
        // Continue to next attempt
        continue;
      }
    }

    throw new Error(`Job polling timeout after ${maxRetries * 5} seconds`);
  } catch (error) {
    console.error('❌ [Service] Job polling error:', error);
    throw error;
  }
}
