import React, { useEffect, useRef, useState, forwardRef, useImperativeHandle } from 'react';
import { useObject } from '../s48/Hooks/useObject';

// S48HTMLViewer now supports a secure postMessage receiver from the iframe.
// Props:
// - obId: object id used with useObject to retrieve rawObject.liveurl
// - onReadComplete: callback when user marks as read
// - onMessage: callback(message, event) invoked when a message is received from the iframe origin
const S48HTMLViewer = forwardRef(({ obId, width = '100%', height = '600px', style = {}, onReadComplete, onMessage, postOrigin, embedToken, embedTokenParamName = 's48token', onVerified, messageTypeWhitelist }, ref) => {
  const rawObject = useObject(obId);
  const iframeRef = useRef(null);
  const weburl = rawObject?.liveurl ?? null;
  // build iframe src: append embedToken and parentOrigin query params when provided so iframe can read them
  const iframeSrc = (() => {
    try {
      if (!weburl) return null;
      const u = new URL(weburl);
      // append embed token param if provided and missing
      if (embedToken && !u.searchParams.has(embedTokenParamName)) u.searchParams.set(embedTokenParamName, embedToken);
      // append parent origin so iframe can post replies securely
      if (postOrigin && !u.searchParams.has('parentOrigin')) u.searchParams.set('parentOrigin', postOrigin);
      return u.toString();
    } catch (e) {
      return weburl;
    }
  })();
  const [verified, setVerified] = useState(embedToken ? false : true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(null);

  // derive allowed origin from the weburl so we only accept messages from that origin
  const allowedOrigin = (() => {
    try {
      const src = iframeSrc ?? weburl;
      if (!src) return null;
      const u = new URL(src);
      return u.origin;
    } catch (e) {
      return null;
    }
  })();

  useEffect(() => {
    setLoaded(false);
    setError(null);
  }, [weburl, obId]);

  useEffect(() => {
    function handleMessage(event) {
      try {
        // If allowedOrigin is known, enforce it
        if (allowedOrigin && event.origin !== allowedOrigin) return;
        // Ensure message comes from our iframe window
        if (!iframeRef.current || event.source !== iframeRef.current.contentWindow) return;
        let data = event.data;
        // if string, try to parse JSON
        if (typeof data === 'string') {
          try { data = JSON.parse(data); } catch (e) { /* leave as string */ }
        }

        // If an embedToken is required, expect an ECHO_TOKEN message to verify iframe
        if (embedToken && !verified) {
          if (data && typeof data === 'object' && data.type === 'ECHO_TOKEN' && data.token === embedToken) {
            setVerified(true);
            try { onVerified?.(true); } catch (e) { console.error('onVerified threw', e); }
          }
          // do not forward other messages until verified
          return;
        }

        // If whitelist provided, only forward allowed types (if message is object with type)
        if (messageTypeWhitelist && Array.isArray(messageTypeWhitelist)) {
          const t = data && typeof data === 'object' ? data.type : null;
          if (t == null || !messageTypeWhitelist.includes(t)) {
            return; // ignore
          }
        }

        // forward to caller
        try {
          onMessage?.(data, event);
        } catch (e) {
          console.error('onMessage handler threw', e);
        }
      } catch (e) {
        console.error('Error handling postMessage', e);
      }
    }

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [allowedOrigin, onMessage, embedToken, verified, messageTypeWhitelist, postOrigin, onVerified]);

  // expose postMessage API via ref: ref.current.postMessage(message, [targetOrigin])
  useImperativeHandle(ref, () => ({
    postMessage: (message, targetOrigin) => {
      if (!iframeRef.current || !iframeRef.current.contentWindow) {
        console.warn('Iframe not available to post message');
        return false;
      }
      // prefer explicit targetOrigin, then iframe's allowedOrigin, then postOrigin prop, lastly '*' as fallback
      const origin = targetOrigin ?? allowedOrigin ?? postOrigin ?? '*';
      // debug info to help diagnose delivery issues
      console.debug('S48HTMLViewer.postMessage attempt', { message, targetOrigin, chosenOrigin: origin, iframeExists: !!iframeRef.current, contentWindowExists: !!iframeRef.current.contentWindow, loaded });
      try {
        iframeRef.current.contentWindow.postMessage(message, origin);
        console.debug('S48HTMLViewer.postMessage sent', { message, origin });
        return true;
      } catch (e) {
        console.error('Failed to postMessage to iframe', e);
        return false;
      }
    }
  }));

  if (!obId) return null;

  return (
    <div style={{ width, height, position: 'relative', ...style }}>
      {!weburl && (
        <div style={{ padding: 20, textAlign: 'center' }}>
          <p>No live URL provided for this object.</p>
        </div>
      )}

      {weburl && (
        <iframe
          ref={iframeRef}
          title={`s48-html-viewer-${obId}`}
          src={iframeSrc}
          style={{ width: '100%', height: '100%', border: 0 }}
          onLoad={() => setLoaded(true)}
          onError={(e) => { setError('Failed to load content'); console.error('S48HTMLViewer iframe error', e); }}
        />
      )}

      {error && (
        <div style={{ position: 'absolute', left: 12, top: 12, background: 'rgba(255,255,255,0.9)', padding: 8, borderRadius: 6 }}>
          <small style={{ color: 'red' }}>{error}</small>
        </div>
      )}
    </div>
  );
});

export default S48HTMLViewer;
