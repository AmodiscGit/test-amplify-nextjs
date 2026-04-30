class OpenAIClient {
  /**
   * Creates an instance of OpenAIClient.
   * @param {string} apiKey - Your OpenAI API key.
   * @param {object} [options] - Optional configuration.
   * @param {string} [options.baseUrl] - Base URL of the OpenAI API.
   */
  constructor(apiKey, options = {}) {
    if (!apiKey) {
      throw new Error('API key is required')
    }
    this.apiKey = apiKey
    this.baseUrl = options.baseUrl || 'https://api.openai.com/v1'
  }

  /**
   * Send a request to the OpenAI API.
   *
   * @param {string} endpoint - API endpoint (e.g., '/completions' or '/chat/completions').
   * @param {string} [method='POST'] - HTTP method.
   * @param {object} [data={}] - Request payload.
   * @returns {Promise<object>} - API response data.
   */
  async sendRequest(endpoint, method = 'POST', data = {}) {
    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`
      },
      body: JSON.stringify(data)
    })
    if (!response.ok) {
      const errorDetails = await response.text()
      throw new Error(`OpenAI API error: ${response.status} ${errorDetails}`)
    }
    return await response.json()
  }

  /**
   * Create a text completion using the OpenAI API.
   *
   * @param {string} prompt - The prompt text.
   * @param {object} [options] - Optional payload parameters.
   * @returns {Promise<object>} - Completion response.
   */
  async createCompletion(prompt, options = {}) {
    const payload = {
      model: options.model || 'text-davinci-003',
      prompt,
      max_tokens: options.max_tokens || 150,
      temperature: options.temperature || 0.7,
      ...options // Merge any additional options
    }
    return await this.sendRequest('/completions', 'POST', payload)
  }

  /**
   * Create a completion with a JSON schema defined via function calling.
   *
   * @param {string} prompt - The prompt text.
   * @param {object} jsonSchema - A JSON schema that defines the expected structure.
   * @param {object} [options] - Optional payload parameters.
   * @returns {Promise<object>} - Completion response containing structured JSON.
   *
   * @example
   * const schema = {
   *   type: "object",
   *   properties: {
   *     status: { type: "string" },
   *     result: {
   *       type: "object",
   *       properties: { message: { type: "string" } },
   *       required: ["message"]
   *     }
   *   },
   *   required: ["status", "result"]
   * };
   *
   * const response = await client.createCompletionWithSchema("Tell me a joke.", schema);
   */
  async createCompletionWithSchema(prompt, jsonSchema, options = {}) {
    const payload = {
      // Using a model supporting function calling (e.g., GPT-4-0613)
      model: options.model || 'gpt-4-0613',
      messages: [{ role: 'user', content: prompt }],
      // Pass the JSON schema as a function definition
      functions: [
        {
          name: 'output',
          description: 'Return output in the defined JSON structure.',
          parameters: jsonSchema
        }
      ],
      function_call: 'auto', // Let the model decide if a function call is needed
      max_tokens: options.max_tokens || 150,
      temperature: options.temperature || 0.7,
      ...options
    }
    return await this.sendRequest('/chat/completions', 'POST', payload)
  }
}

export default OpenAIClient

//   usage exmaple
//   import OpenAIClient from './OpenAIClient';

// const client = new OpenAIClient('your-api-key-here');

// /**
//  * Asynchronously fetches a structured completion from the OpenAI client based on a predefined JSON schema.
//  *
//  * The function defines a JSON schema with specific properties and uses it to request a structured response
//  * from the OpenAI client. The response is expected to conform to the schema, containing a status and a result
//  * with a message.
//  *
//  * @async
//  * @function getStructuredCompletion
//  * @returns {Promise<void>} Logs the structured response or an error to the console.
//  *
//  * @throws Will log an error to the console if the request fails.
//  */
// async function getStructuredCompletion() {
//   const jsonSchema = {
//     type: "object",
//     properties: {
//       status: { type: "string" },
//       result: {
//         type: "object",
//         properties: { message: { type: "string" } },
//         required: ["message"]
//       }
//     },
//     required: ["status", "result"]
//   };

//   try {
//     const response = await client.createCompletionWithSchema("Tell me a joke.", jsonSchema);
//     console.log('Structured Response:', response);
//   } catch (error) {
//     console.error('Error:', error);
//   }
// }

// getStructuredCompletion();
