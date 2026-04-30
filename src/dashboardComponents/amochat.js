'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Box, Typography, Button, Dialog, DialogTitle, DialogContent, DialogActions } from '@mui/material';
import { Icon } from '@iconify/react';
import { KNEE_SURGERY_DOC } from '../data/medicalDocuments';

const AmoChat = ({ messages, onNewMessage, onClearMessages, onPerplexityTokens }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [citationUrl, setCitationUrl] = useState('');
  const messagesEndRef = useRef(null);

  // Initialize cache with a persistent ref
  const cache = useRef(new Map());

  useEffect(() => {
    // Load cached responses from localStorage when component mounts
    loadCacheFromStorage();
  }, []);

  useEffect(() => {
    // Auto-scroll to bottom when new messages arrive
    scrollToBottom();
  }, [messages]);

  const loadCacheFromStorage = () => {
    try {
      const storedCache = localStorage.getItem('amochat_responseCache');
      if (storedCache) {
        cache.current = new Map(JSON.parse(storedCache));
        console.log('Loaded cache from storage:', Array.from(cache.current.entries()));
      }
    } catch (error) {
      console.error('Error loading cache:', error);
    }
  };

  const saveCacheToStorage = () => {
    try {
      const cacheEntries = Array.from(cache.current.entries());
      localStorage.setItem('amochat_responseCache', JSON.stringify(cacheEntries));
    } catch (error) {
      console.error('Error saving cache:', error);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Convert app messages to API format
  const formatMessagesForAPI = (currentInput) => {
    const systemPrompt = `You are AmoBot, an AI assistant with access to specialized medical documentation. When answering questions, prioritize information from the following reference document when relevant:

${KNEE_SURGERY_DOC}

When medical or surgical topics are discussed, reference this detailed document content where applicable. For non-medical questions, provide general assistance. Be precise and concise. Display citations at the end.`;

    // For the first message, just send system + user message
    if (messages.length === 0 || messages.filter((msg) => !msg.error && msg.sender === 'bot').length === 0) {
      return [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: currentInput },
      ];
    }

    // Build conversation ensuring strict alternation
    const apiMessages = [{ role: 'system', content: systemPrompt }];

    // Get non-error messages and build proper pairs
    const validMessages = messages.filter((msg) => !msg.error);

    // Only include complete user-assistant pairs
    for (let i = 0; i < validMessages.length - 1; i += 2) {
      const userMsg = validMessages[i];
      const botMsg = validMessages[i + 1];

      if (userMsg && userMsg.sender === 'user' && botMsg && botMsg.sender === 'bot') {
        apiMessages.push({ role: 'user', content: userMsg.text });
        apiMessages.push({ role: 'assistant', content: botMsg.text });
      }
    }

    // Add the current user input
    apiMessages.push({ role: 'user', content: currentInput });

    return apiMessages;
  };

  // Create a simpler cache key just based on the input
  const createCacheKey = (input) => {
    return input.toLowerCase().trim();
  };

  const fetchBotResponse = async (userMessage) => {
    setIsLoading(true);

    try {
      const cacheKey = createCacheKey(userMessage);

      console.log('Checking cache before API call. Cache size:', cache.current.size);
      console.log('Looking for key:', cacheKey);

      if (cache.current.has(cacheKey)) {
        console.log('Cache hit! Using cached response');
        const cachedResponse = cache.current.get(cacheKey);

        const botMessage = {
          id: Date.now(),
          text: `[previous response]\n\n${cachedResponse.text}\n\n...[To get a new response, please clear chat or ask a different query]`,
          sender: 'bot',
          timestamp: new Date(),
          citations: cachedResponse.citations,
        };

        onNewMessage(botMessage);
        setIsLoading(false);
        return;
      }

      console.log('Cache miss. Making API call...');

      const apiMessages = formatMessagesForAPI(userMessage);
      console.log('Messages being sent to API:', JSON.stringify(apiMessages, null, 2));

      // Call Lambda HTTP API instead of calling Perplexity from the browser.
      // This avoids CORS and keeps the API key secret.
      const apiGatewayUrl = 'https://64918wqp1e.execute-api.eu-west-3.amazonaws.com/prod/perplexity';
      const response = await fetch(apiGatewayUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'sonar',
          messages: apiMessages,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Proxy API Error Response:', {
          status: response.status,
          statusText: response.statusText,
          contentType: response.headers.get('content-type'),
          body: errorText.substring(0, 500),
        });

        let errorMessage = `API request failed: ${response.status} ${response.statusText}`;
        if (response.status === 401) {
          errorMessage = `Authentication failed (401). Server key may be missing/invalid.`;
        }

        const errorBot = {
          id: Date.now(),
          text: `Error: ${errorMessage}`,
          sender: 'bot',
          timestamp: new Date(),
        };
        onNewMessage(errorBot);
        setIsLoading(false);
        return;
      }

      const responseData = await response.json();
      
      // DEBUG: Log full response structure
      console.log('[DEBUG] Perplexity response keys:', Object.keys(responseData));
      console.log('[DEBUG] Perplexity tokenUsage:', responseData.tokenUsage);
      console.log('[DEBUG] Perplexity usage:', responseData.usage);
      
      // 🎯 CAPTURE PERPLEXITY TOKEN USAGE
      // Try both tokenUsage.tokens.perplexity and direct usage field
      const pplxTokens = responseData.tokenUsage?.tokens?.perplexity || responseData.usage || responseData.tokenUsage;
      if (pplxTokens) {
        const inputTokens = pplxTokens.inputTokens || pplxTokens.prompt_tokens || 0;
        const outputTokens = pplxTokens.outputTokens || pplxTokens.completion_tokens || 0;
        const totalTokens = pplxTokens.totalTokens || (inputTokens + outputTokens) || 0;
        const cost = pplxTokens.cost?.total_cost || 0;
        
        console.log('🎯 [PERPLEXITY TOKENS]', {
          inputTokens,
          outputTokens,
          totalTokens,
          cost,
          timestamp: responseData.tokenUsage?.timestamp,
        });
        
        // 🎯 SEND TOKENS TO PARENT COMPONENT FOR ACCUMULATION
        if (onPerplexityTokens) {
          onPerplexityTokens({
            inputTokens,
            outputTokens,
            totalTokens,
            cost,
          });
        }
      }

      const botResponse = responseData?.choices?.[0]?.message?.content ?? '(No response content)';
      const citations = responseData?.citations ?? [];

      // Cache the result
      const responseObj = { text: botResponse, citations };
      cache.current.set(cacheKey, responseObj);
      console.log('Added to cache. New cache size:', cache.current.size);

      saveCacheToStorage();

      const botMessage = {
        id: Date.now(),
        text: botResponse,
        sender: 'bot',
        timestamp: new Date(),
        citations,
      };

      onNewMessage(botMessage);
    } catch (error) {
      console.error('Error:', error);
      const errorMessage = {
        id: Date.now(),
        text: `Error: ${error?.message ?? String(error)}`,
        sender: 'bot',
        timestamp: new Date(),
        error: true,
      };
      onNewMessage(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  // Process new user messages and generate bot responses
  useEffect(() => {
    const lastMessage = messages[messages.length - 1];
    if (lastMessage && lastMessage.sender === 'user' && !isLoading) {
      const hasMatchingBotResponse = messages.some(
        (msg, index) => index > messages.indexOf(lastMessage) && msg.sender === 'bot'
      );

      if (!hasMatchingBotResponse) {
        fetchBotResponse(lastMessage.text);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages]);

  const handleReferencePress = (citationIndex, citations) => {
    if (citations && citations[citationIndex]) {
      console.log('Citation details:', citations[citationIndex]);
      setCitationUrl(citations[citationIndex]);
      setModalVisible(true);
    }
  };

  const renderMessageText = (text, citations) => {
    if (!citations || citations.length === 0) {
      return <Typography variant="body1">{text}</Typography>;
    }

    const parts = text.split(/(\[\d+\])/);
    return (
      <Typography variant="body1" component="div">
        {parts.map((part, index) => {
          const match = part.match(/\[(\d+)\]/);
          if (match) {
            const citationIndex = parseInt(match[1], 10) - 1;
            return (
              <span
                key={index}
                onClick={() => handleReferencePress(citationIndex, citations)}
                style={{
                  color: '#2563eb',
                  cursor: 'pointer',
                  textDecoration: 'underline',
                  fontWeight: 'bold',
                }}
              >
                {part}
              </span>
            );
          }
          return <span key={index}>{part}</span>;
        })}
      </Typography>
    );
  };

  const clearConversation = () => {
    cache.current.clear();
    localStorage.removeItem('amochat_responseCache');
    console.log('Cache cleared.');

    if (onClearMessages) {
      onClearMessages();
    }
  };

  return (
    <div className="s48-fade-in" style={{ padding: '1rem', height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <Typography variant="h4" sx={{ color: '#1e293b' }}>
          <Icon icon="mdi:robot" style={{ fontSize: '2rem', marginRight: '0.5rem', verticalAlign: 'middle' }} />
          AmoBot - AI
        </Typography>

        <Button variant="outlined" size="small" onClick={clearConversation} sx={{ color: '#2563eb', borderColor: '#2563eb' }}>
          Clear Chat
        </Button>
      </div>

      {/* Messages Area */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '1rem',
          backgroundColor: '#f8fafc',
          borderRadius: '1rem',
          minHeight: '300px',
          marginBottom: '1rem',
        }}
      >
        {messages.length === 0 ? (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              height: '100%',
              color: '#64748b',
              textAlign: 'center',
            }}
          >
            <Typography variant="body1">
              No current messages. Send a message using the chat input below to start the conversation with AmoBot AI.
            </Typography>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {messages.map((message) => (
              <div
                key={message.id}
                style={{
                  display: 'flex',
                  justifyContent: message.sender === 'user' ? 'flex-end' : 'flex-start',
                }}
              >
                <div
                  style={{
                    maxWidth: '80%',
                    padding: '0.75rem 1rem',
                    borderRadius: '1rem',
                    backgroundColor: message.sender === 'user' ? '#2563eb' : message.error ? '#FFDDDD' : '#ffffff',
                    color: message.sender === 'user' ? '#ffffff' : message.error ? '#CC0000' : '#1e293b',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                    position: 'relative',
                    wordBreak: 'break-word',
                  }}
                >
                  {message.sender === 'user' || message.error ? (
                    <Typography variant="body1">{message.text}</Typography>
                  ) : (
                    renderMessageText(message.text, message.citations)
                  )}
                  <Typography
                    variant="caption"
                    sx={{
                      opacity: 0.7,
                      display: 'block',
                      mt: 0.5,
                      fontSize: '0.7rem',
                    }}
                  >
                    {message.timestamp.toLocaleTimeString()}
                  </Typography>
                </div>
              </div>
            ))}

            {/* Loading indicator */}
            {isLoading && (
              <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
                <div
                  style={{
                    padding: '0.75rem 1rem',
                    borderRadius: '1rem',
                    backgroundColor: '#ffffff',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                  }}
                >
                  <Icon icon="mdi:dots-horizontal" className="s48-loading" />
                  <Typography variant="body2" sx={{ color: '#64748b' }}>
                    AmoBot is thinking...
                  </Typography>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Citation Modal */}
      <Dialog open={modalVisible} onClose={() => setModalVisible(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          Reference
          <Button onClick={() => setModalVisible(false)} sx={{ float: 'right' }}>
            <Icon icon="mdi:close" />
          </Button>
        </DialogTitle>
        <DialogContent>
          {citationUrl && <iframe src={citationUrl} style={{ width: '100%', height: '400px', border: 'none' }} title="Citation Reference" />}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setModalVisible(false)}>Close</Button>
          {citationUrl && (
            <Button onClick={() => window.open(citationUrl, '_blank')} variant="contained">
              Open in New Tab
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </div>
  );
};

export default AmoChat;
