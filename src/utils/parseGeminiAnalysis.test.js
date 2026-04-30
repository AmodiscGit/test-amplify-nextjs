/**
 * Quick test to verify the Gemini analysis parser works correctly
 * Run this in browser console or Node.js to validate
 */

import { parseGeminiAnalysis, getSectionByTitle, getAllSections } from './parseGeminiAnalysis'

// Test data - simulating real Gemini response structure
const testGeminiResponse = {
  jobId: 'test-job-123',
  status: 'completed',
  analysis: {
    text: '```json\n{"sections": [{"title": "Summary", "details": "This is a test summary"}, {"title": "Multiple Choice Questions", "mcq": [{"question": "Test?", "options": {"A": "Yes", "B": "No"}, "correct_answer": "A"}]}, {"title": "Quickfire Flashcards", "flashcards": [{"front": "What is X?", "back": "X is..."}]}, {"title": "Deep Dive", "content": "Detailed analysis..."}]}\n```'
  }
}

// Test 1: Parse full response
console.log('🧪 TEST 1: Parse full Gemini response')
try {
  const result = parseGeminiAnalysis(testGeminiResponse)
  console.log('✅ Parsed successfully')
  console.log('📊 Sections found:', result.sections.length)
  console.log('📋 Section titles:', result.sections.map(s => s.title))
  
  if (result.sections.length === 4) {
    console.log('✅ TEST 1 PASSED: Found all 4 sections')
  } else {
    console.log('❌ TEST 1 FAILED: Expected 4 sections, got', result.sections.length)
  }
} catch (err) {
  console.error('❌ TEST 1 FAILED:', err.message)
}

// Test 2: Get specific section
console.log('\n🧪 TEST 2: Get Summary section')
try {
  const summary = getSectionByTitle(testGeminiResponse, 'Summary')
  if (summary && summary.title === 'Summary' && summary.details === 'This is a test summary') {
    console.log('✅ TEST 2 PASSED: Found Summary section correctly')
    console.log('📝 Summary:', summary)
  } else {
    console.log('❌ TEST 2 FAILED: Summary not found or incorrect')
    console.log('Result:', summary)
  }
} catch (err) {
  console.error('❌ TEST 2 FAILED:', err.message)
}

// Test 3: Get MCQ section
console.log('\n🧪 TEST 3: Get MCQ section')
try {
  const mcq = getSectionByTitle(testGeminiResponse, 'Multiple Choice Questions')
  if (mcq && mcq.mcq && Array.isArray(mcq.mcq) && mcq.mcq.length === 1) {
    console.log('✅ TEST 3 PASSED: Found MCQ section with questions')
    console.log('📝 MCQ:', mcq)
  } else {
    console.log('❌ TEST 3 FAILED: MCQ section not found or incorrect')
    console.log('Result:', mcq)
  }
} catch (err) {
  console.error('❌ TEST 3 FAILED:', err.message)
}

// Test 4: Get Quickfire section
console.log('\n🧪 TEST 4: Get Quickfire section')
try {
  const quickfire = getSectionByTitle(testGeminiResponse, 'Quickfire Flashcards')
  if (quickfire && quickfire.flashcards && Array.isArray(quickfire.flashcards) && quickfire.flashcards.length === 1) {
    console.log('✅ TEST 4 PASSED: Found Quickfire section with flashcards')
    console.log('📝 Quickfire:', quickfire)
  } else {
    console.log('❌ TEST 4 FAILED: Quickfire section not found or incorrect')
    console.log('Result:', quickfire)
  }
} catch (err) {
  console.error('❌ TEST 4 FAILED:', err.message)
}

// Test 5: Get all sections
console.log('\n🧪 TEST 5: Get all sections')
try {
  const sections = getAllSections(testGeminiResponse)
  if (sections && Array.isArray(sections) && sections.length === 4) {
    console.log('✅ TEST 5 PASSED: Got all sections')
    console.log('📋 Titles:', sections.map(s => s.title))
  } else {
    console.log('❌ TEST 5 FAILED: Expected 4 sections, got', sections.length)
  }
} catch (err) {
  console.error('❌ TEST 5 FAILED:', err.message)
}

// Test 6: Handle stringified input
console.log('\n🧪 TEST 6: Handle stringified input')
try {
  const stringified = JSON.stringify(testGeminiResponse)
  const result = parseGeminiAnalysis(stringified)
  if (result.sections && result.sections.length === 4) {
    console.log('✅ TEST 6 PASSED: Correctly parsed stringified input')
  } else {
    console.log('❌ TEST 6 FAILED: Failed to parse stringified input')
  }
} catch (err) {
  console.error('❌ TEST 6 FAILED:', err.message)
}

console.log('\n✅ All parser tests completed!')
