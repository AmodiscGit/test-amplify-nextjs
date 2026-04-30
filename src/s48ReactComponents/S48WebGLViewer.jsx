import React, { useEffect, useRef, useState, forwardRef, useImperativeHandle, useCallback } from 'react';
import { useObject } from '../s48/Hooks/useObject';
import { Unity, useUnityContext } from "react-unity-webgl"
import { Icon } from '@iconify/react';


// S48HTMLViewer now supports a secure postMessage receiver from the iframe.
// Props:
// - obId: object id used with useObject to retrieve rawObject.liveurl
// - onReadComplete: callback when user marks as read
// - onMessage: callback(message, event) invoked when a message is received from the iframe origin
const S48WebGLViewer = forwardRef(({ obId, width = '100%', 
    height = '600px', 
    style = {}, 
    onReadComplete, 
    onMessage, 
    postOrigin, 
    embedToken, 
    embedTokenParamName = 's48token', 
    onVerified, 
    messageTypeWhitelist, 
    showBounceArrow }, 
    ref) => {
    const rawObject = useObject(obId);
    console.log('S48WebGLViewer obId', obId);
    console.log('S48WebGLViewer rawObject', rawObject);
    const iframeRef = useRef(null);
    const weburl = rawObject?.webgl ?? null;



    // build iframe src: append embedToken and parentOrigin query params when provided so iframe can read them
    const { unityProvider, sendMessage, isLoaded } = useUnityContext({
        loaderUrl: `${weburl}.loader.js`,
        dataUrl: `${weburl}.data`,
        frameworkUrl: `${weburl}.framework.js`,
        codeUrl: `${weburl}.wasm`,
    });

    // queue messages until unity is ready
    const messageQueueRef = useRef([]);
    const [verified, setVerified] = useState(embedToken ? false : true);
    const [loaded, setLoaded] = useState(false);
    const [error, setError] = useState(null);

        useEffect(() => {
        setLoaded(false);
        setError(null);
    }, [weburl, obId]);

    // derive allowed origin from the weburl so we only accept messages from that origin
    // const allowedOrigin = (() => {
    //     try {
    //         const src = iframeSrc ?? weburl;
    //         if (!src) return null;
    //         const u = new URL(src);
    //         return u.origin;
    //     } catch (e) {
    //         return null;
    //     }
    // })();

React.useEffect(() => {
    const spinnerId = 's48-unity-spinner';
    const styleId = spinnerId + '-style';

    const createSpinner = () => {
        if (document.getElementById(spinnerId)) return;
        const spinnerEl = document.createElement('div');
        spinnerEl.id = spinnerId;
        spinnerEl.style.position = 'fixed';
        spinnerEl.style.left = '50%';
        spinnerEl.style.top = '50%';
        spinnerEl.style.transform = 'translate(-50%,-50%)';
        spinnerEl.style.zIndex = '9999';
        spinnerEl.style.pointerEvents = 'none';
        spinnerEl.innerHTML = `
            <div style="
                width:48px;
                height:48px;
                border:6px solid rgba(0,0,0,0.12);
                border-top-color:#1976d2;
                border-radius:50%;
                animation:s48-spin 1s linear infinite;
            "></div>
        `;
        const styleTag = document.createElement('style');
        styleTag.id = styleId;
        styleTag.textContent = `
            @keyframes s48-spin { to { transform: rotate(360deg); } }
        `;
        document.head.appendChild(styleTag);
        document.body.appendChild(spinnerEl);
    };

    const removeSpinner = () => {
        const el = document.getElementById(spinnerId);
        if (el) el.remove();
        const st = document.getElementById(styleId);
        if (st) st.remove();
    };

    if (!isLoaded) {
        createSpinner();
    } else {
        removeSpinner();
        onVerified?.();
    }

    return () => removeSpinner();
}, [isLoaded]);


// receive a request from the webGL package  /////////////////
    const handleIncomingMessage = useCallback((data) => {
        // Normalize and inspect incoming message from window/Unity
        console.log("incoming message from WebView/...:", JSON.stringify(data));
        const message = data;
        console.log('Received message from WebView:', message);
        if (typeof message !== 'string') {
            return;
        }
        const messageArray = message.split('||');

        switch (messageArray[0]) {
            case 'getData':
                // If you have a getData implementation, call it here
                if (typeof getData === 'function') getData();
                break;
            default:
                // forward to Unity/sendMessage helper
                handleMessageSend(messageArray[0], messageArray[1] ?? '', messageArray.slice(2).join('||'));
                break;
        }
    }, [/* dependencies: none of the locals are changing */]);

    useEffect(() => {
        const handler = (event) => {
            const data = event?.data ?? {};
            // Detect messages posted by the Unity instance itself (same window). When Unity posts
            // back to the embedding page it will typically originate from the same window.
            // In that case we should treat it as an incoming message for the parent (onMessage)
            // rather than forwarding it back into Unity which would cause loops.
            const isFromUnity = (event.source === window);
            console.log('event triggered : ', { data: event.data, origin: event.origin, isFromUnity });
            if (isFromUnity) {
                try {
                    if (data) {
                       console.log('surface to caller');
                       
                          onMessage?.(data, event);
                        
                    }
                }
                 catch (e) {
                    console.error('onMessage handler threw', e);
                }
                return;
            }

            // otherwise treat as external/parent message and forward into Unity
            if (data) handleIncomingMessage(data);
        };

        window.addEventListener('message', handler);
        return () => window.removeEventListener('message', handler);
    }, [handleIncomingMessage]);


const handleMessageSend = (gameObject, methodName, value) => {
    // Protect against sending enormous payloads which can exhaust wasm memory/grow the heap
    try {
        if (typeof value === 'string' && value.length > 200000) {
            console.error('Refusing to send very large payload to Unity (length=' + value.length + '). Consider chunking or reducing payload size.');
            return;
        }
    } catch (e) {
        console.warn('Error checking payload size', e);
    }

    // If unity isn't loaded yet, queue the message
    if (!isLoaded) {
        console.debug('Unity not loaded yet - queueing message', { gameObject, methodName, value });
        messageQueueRef.current.push({ gameObject, methodName, value });
        return;
    }

    // call asynchronously to avoid re-entrancy into the Unity player
    try {
        setTimeout(() => {
            try {
                sendMessage(gameObject, methodName, value);
                console.log('Message sent', { gameObject, methodName, valueLength: typeof value === 'string' ? value.length : undefined });
            } catch (inner) {
                console.warn('sendMessage threw during async send, re-queueing', inner);
                messageQueueRef.current.push({ gameObject, methodName, value });
            }
        }, 0);
    } catch (e) {
        console.warn('sendMessage scheduling failed, re-queueing', e);
        messageQueueRef.current.push({ gameObject, methodName, value });
    }
}

// flush queued messages once unity is loaded
useEffect(() => {
    if (!isLoaded) return;
    if (!messageQueueRef.current.length) return;
    console.debug('Flushing queued messages to Unity', messageQueueRef.current.length);
    while (messageQueueRef.current.length) {
        const m = messageQueueRef.current.shift();
        try {
            handleMessageSend(m.gameObject, m.methodName, m.value);
        } catch (e) {
            console.warn('flush send failed, re-queueing', e);
            messageQueueRef.current.unshift(m);
            break;
        }
    }
}, [isLoaded, handleMessageSend]);

    // expose methods to parent via ref - important to call messase send

    useImperativeHandle(ref, () => ({
        handleMessageSend,
        // backward-compatible public API: expose sendMessage wrapper
        sendMessage: (gameObject, methodName, value) => {
            try {
                // route through the queue-aware helper so parent code cannot call into Unity
                // before it's ready (this avoids wasm/memory errors).
                handleMessageSend(gameObject, methodName, value);
                return true;
            } catch (e) { console.error(e); return false; }
        },
        // readiness flag so parent can check
        isLoaded: !!isLoaded,
        unityProvider,
        // debug helpers
        rawSendMessage: (gameObject, methodName, value) => {
            try {
                if (typeof window !== 'undefined' && window.unityInstance && typeof window.unityInstance.SendMessage === 'function') {
                    window.unityInstance.SendMessage(gameObject, methodName, value);
                    console.log('rawSendMessage invoked via window.unityInstance', { gameObject, methodName, value });
                    return true;
                }
                console.warn('rawSendMessage: window.unityInstance not available');
                return false;
            } catch (e) {
                console.error('rawSendMessage error', e);
                return false;
            }
        },
        diagnose: () => {
            try {
                console.log('S48WebGLViewer diagnose:', {
                    isLoaded: !!isLoaded,
                    unityInstance: typeof window !== 'undefined' ? window.unityInstance : undefined,
                    queuedMessages: messageQueueRef.current.length,
                });
            } catch (e) { console.error('diagnose failed', e); }
        }
    }), [handleMessageSend, sendMessage, isLoaded, unityProvider]);

const isMobile = typeof window !== 'undefined' && /Mobi|Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(window.navigator.userAgent);
const [showArrow, setShowArrow] = useState(false);

useEffect(() => {
    if (showBounceArrow && isMobile) {
        setShowArrow(true);
        const hideArrowOnTouch = (e) => {
            const y = e.touches ? e.touches[0].clientY : e.clientY;
            if (y <= window.innerHeight * 0.3) {
                setShowArrow(false);
            }
        };
        const hideArrowOnScroll = () => {
            if (window.scrollY <= window.innerHeight * 0.3) {
                setShowArrow(false);
            }
        };
        window.addEventListener('touchstart', hideArrowOnTouch, { passive: true });
        window.addEventListener('scroll', hideArrowOnScroll, { passive: true });
        return () => {
            window.removeEventListener('touchstart', hideArrowOnTouch);
            window.removeEventListener('scroll', hideArrowOnScroll);
        };
    }
}, [showBounceArrow]);

    if (!obId) return null;

        return (
            <div style={{ width, height, position: 'relative', ...style, justifyContent: 'center', alignItems: 'center', display: 'flex', flexDirection: 'column', marginTop: 20, marginBottom: 10, maxHeight: 'calc(80vh - 80px)', overflow: 'hidden' }}>
                {showArrow && (
            <div style={{ position: 'fixed', left: '50%', top: '15%', transform: 'translateX(-50%)', zIndex: 999999, pointerEvents: 'none' }}>
            <Icon
              icon="material-symbols:arrow-warm-up-rounded"
              width={48}
              height={48}
              color="#fff"
              // shadow applied to the icon itself (not the container)
              style={{ animation: 'bounceUp 1s infinite', filter: 'drop-shadow(1px 1px 2px rgba(0,0,0,0.65))' }}
            />
            <style>{`
                @keyframes bounceUp {
                0%, 100% { transform: translateY(0); }
                50% { transform: translateY(-24px); }
                }
            `}</style>
            </div>
        )}
            {!weburl && (
            <div style={{ padding: 20, textAlign: 'center' }}>
                <p>No content provided for this object.</p>
            </div>
            )}

            {weburl && (

                    <div style={{ width: '100%', flex: '1 1 auto', minHeight: 0, display: 'flex' }}>
                        <Unity unityProvider={unityProvider} style={{ width: '100%', height: '100%' }} />
                    </div>

            )}

            {error && (
            <div style={{ position: 'absolute', left: 12, top: 12, background: 'rgba(255,255,255,0.9)', padding: 8, borderRadius: 6 }}>
                <small style={{ color: 'red' }}>{error}</small>
            </div>
            )}
        </div>
        );
});

export default S48WebGLViewer;
