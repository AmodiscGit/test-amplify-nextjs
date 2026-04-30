import React from 'react';
import dynamic from 'next/dynamic';
import Spinner from 'src/@core/components/spinner';
import { useFileStore, useSignedFileUrl } from 'src/s48/Hooks';
import { Icon } from '@iconify/react';
import { auto } from '@popperjs/core';

// Use Next.js dynamic import to completely bypass SSR for PDF.js
let pdfjsLib = null;
let pdfjsLoaded = false;
let loadingPromise = null;

const loadPdfjs = async (setPdfjsLoading) => {
  if (pdfjsLoaded) return pdfjsLib;
  if (typeof window === 'undefined') return null;
  
  // If already loading, wait for the existing promise
  if (loadingPromise) return loadingPromise;
  
  loadingPromise = new Promise(async (resolve, reject) => {
    try {
      if (setPdfjsLoading) setPdfjsLoading(true);
      
      // Import PDF.js only on client side using dynamic import
      pdfjsLib = await import('pdfjs-dist/build/pdf');
      
      // Set worker path for version 2.16.105
      pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js`;
      
      pdfjsLoaded = true;
      if (setPdfjsLoading) setPdfjsLoading(false);
      resolve(pdfjsLib);
    } catch (error) {
      console.error('Failed to load PDF.js:', error);
      if (setPdfjsLoading) setPdfjsLoading(false);
      reject(error);
    }
  });
  
  return loadingPromise;
};

/**
 * S48Pdf
 * Simple PDF viewer that uses the same file extraction principle as S48Video.
 * Renders the signed file URL in an iframe and exposes a download button.
 *
 * Props:
 * - obId: string|number
 * - fileGroup: string (defaults to 'pdf')
 * - index?: number (default 0)
 * - className, style
 * - frameStyle?: style object applied to iframe
 * - showDownloadButton?: boolean (default true)
 * - downloadButtonClassName?: string
 * - downloadIcon?: iconify key
 * - loadingFallback, emptyFallback
 */
export default function S48Pdf({
  obId,
  fileGroup = 'pdf',
  index = 0,
  className,
  style,
  frameStyle,
  showDownloadButton = true,
  downloadButtonClassName,
  downloadIcon,
  iconSize = 22,
  loadingFallback,
  emptyFallback,
  buttonStyles,
  sx,
  downloadSliderColorBG = '#eee', // background of download progress slider
  downloadSliderColorFG = '#666', // foreground of download progress slider
  nextPageIcon,
  prevPageIcon,
  zoomInIcon,
  zoomOutIcon,
  resetIcon,
  // PDF.js rendering options; these control the initial view and
  // viewer controls
  startPage = 1,
  startZoom = (typeof window !== 'undefined' && window.innerWidth >= 768) ? 125 : 75,
  zoomStep = 5,
  minZoom = 25,
  maxZoom = 400,
  onReadComplete, readThresholdSeconds = 3,
  bottomBarStyles,
}) {
  const { files, loading } = useFileStore({ obId, fileGroup, autoFetch: true });
  const file = Array.isArray(files) ? files[index] : null;
  const { url, ensuring } = useSignedFileUrl({ obId, fileGroup, index });

  const isLoading = ensuring || loading;

  const getFileName = (f) => f?.fileName || f?.name || f?.key || f?.fileKey || undefined;
  const downloadName = getFileName(file) || 'document.pdf';

  const [isDownloading, setIsDownloading] = React.useState(false);
  const [downloadProgress, setDownloadProgress] = React.useState(0);
  const [page, setPage] = React.useState(startPage);
  const [zoom, setZoom] = React.useState(startZoom);
  const [numPages, setNumPages] = React.useState(null);
  const [downloadTop, setDownloadTop] = React.useState(12);
  const [pdfjsLoading, setPdfjsLoading] = React.useState(false);
  const [isMounted, setIsMounted] = React.useState(false);
  const canvasRef = React.useRef(null);
  const [modalUrl, setModalUrl] = React.useState(null);
  const iframeRef = React.useRef(null);
  const [iframeLoaded, setIframeLoaded] = React.useState(false);
  const [iframeBlocked, setIframeBlocked] = React.useState(false);
  const containerRef = React.useRef(null);
  const overlaysRef = React.useRef(null);

  // props

  // existing state: page, numPages, ...
  const viewedPagesRef = React.useRef(new Set());
  const dwellTimerRef = React.useRef(null);
  const completedRef = React.useRef(false);

  // Set mounted state after component mounts (client-side only)
  React.useEffect(() => {
    setIsMounted(true);
  }, []);

  // mark page viewed whenever `page` or `numPages` changes
  React.useEffect(() => {
    if (!page) return;
    viewedPagesRef.current.add(page);

    // Option A: all pages visited
    if (!completedRef.current && numPages && viewedPagesRef.current.size === numPages) {
      completedRef.current = true;
      onReadComplete?.();
      return;
    }

    // Option B: last page dwell
    clearTimeout(dwellTimerRef.current);
    if (!completedRef.current && numPages && page === numPages) {
      // start dwell timer
      dwellTimerRef.current = setTimeout(() => {
        if (!completedRef.current) {
          completedRef.current = true;
          onReadComplete?.();
        }
      }, readThresholdSeconds * 1000);
    }

    // cleanup on page change/unmount
    return () => clearTimeout(dwellTimerRef.current);
  }, [page, numPages, onReadComplete, readThresholdSeconds]);

  // optional: expose manual reset (if you remount or want to re-enable)
  React.useEffect(() => {
    return () => {
      clearTimeout(dwellTimerRef.current);
    };
  }, []);

  // load and render PDF page when url, page or zoom changes
  const loadAndRender = React.useCallback(async () => {
    if (!url) return;
    
    // Skip loading on server side
    if (typeof window === 'undefined') {
      console.log('PDF rendering skipped on server side');
      return;
    }
    
    // Load PDF.js dynamically if not already loaded
    const pdfjs = await loadPdfjs(setPdfjsLoading);
    if (!pdfjs) {
      console.error('PDF.js failed to load');
      return;
    }
    
    let cancelled = false;
    try {
      const loadingTask = pdfjs.getDocument({ url });
      const pdf = await loadingTask.promise;
      if (cancelled) return;
      setNumPages(pdf.numPages);
      const p = Math.max(1, Math.min(page, pdf.numPages));
      const pageObj = await pdf.getPage(p);
      if (cancelled) return;
      const viewport = pageObj.getViewport({ scale: zoom / 100 });
      const canvas = canvasRef.current;
      if (!canvas) return;

      // Device pixel ratio handling for crisp rendering on HiDPI screens.
      // Cap outputScale to avoid extremely large canvases on very high-DPI devices.
      const deviceDPR = (typeof window !== 'undefined' && window.devicePixelRatio) ? window.devicePixelRatio : 1;
      const outputScale = Math.max(1, Math.min(deviceDPR, 2));

      // Create a viewport scaled for the output pixel ratio, but keep CSS size equal
      // to the unscaled viewport so layout stays consistent.
      const pixelViewport = pageObj.getViewport({ scale: (zoom / 100) * outputScale });

      const w = Math.floor(pixelViewport.width);
      const h = Math.floor(pixelViewport.height);

      // set canvas drawing buffer to pixel dimensions
      canvas.width = w;
      canvas.height = h;

      // keep CSS size at logical (unscaled) pixels so layout doesn't change
      canvas.style.width = `${Math.floor(viewport.width)}px`;
      canvas.style.height = `${Math.floor(viewport.height)}px`;

      const ctx = canvas.getContext('2d');
      // clear and ensure high-quality rendering settings
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (typeof ctx.imageSmoothingEnabled !== 'undefined') ctx.imageSmoothingEnabled = true;

      const renderContext = {
        canvasContext: ctx,
        viewport: pixelViewport,
      };
      await pageObj.render(renderContext).promise;

      // Render link annotations as absolutely-positioned <a> overlays on top of the canvas.
      try {
        if (overlaysRef.current) overlaysRef.current.innerHTML = '';
        const annotations = await pageObj.getAnnotations({ intent: 'display' });
        if (annotations && annotations.length > 0) {
          annotations.forEach((ann) => {
            // Only handle external links (URI). Some annotations may be internal destinations.
            const uri = ann?.url || ann?.unsafeUrl || (ann?.action && ann.action?.uri) || null;
            if (!uri) return;
            // convert annotation rect to viewport (pixel) coordinates
            const rect = pixelViewport.convertToViewportRectangle(ann.rect);
            const left = Math.min(rect[0], rect[2]);
            const top = Math.min(rect[1], rect[3]);
            const width = Math.abs(rect[0] - rect[2]);
            const height = Math.abs(rect[1] - rect[3]);

            // Map pixel coordinates to CSS/logical pixels by dividing by outputScale
            const cssLeft = left / outputScale;
            const cssTop = top / outputScale;
            const cssWidth = width / outputScale;
            const cssHeight = height / outputScale;

            if (!overlaysRef.current) return;
            const a = document.createElement('a');
            a.href = uri;
            // open in modal instead of new tab: prevent default and call setModalUrl
            a.style.position = 'absolute';
            a.style.left = `${cssLeft}px`;
            a.style.top = `${cssTop}px`;
            a.style.width = `${cssWidth}px`;
            a.style.height = `${cssHeight}px`;
            a.style.display = 'block';
            a.style.background = 'transparent';
            a.style.pointerEvents = 'auto';
            a.style.cursor = 'pointer';
            a.setAttribute('aria-label', ann.title || 'PDF link');
            a.addEventListener('click', (ev) => {
              try {
                ev.preventDefault();
              } catch (e) {}
              setModalUrl(uri);
            });
            overlaysRef.current.appendChild(a);
          });
        }
      } catch (e) {
        // non-fatal: annotation rendering failed
        // console.debug('Annotation overlay error', e);
      }
    } catch (err) {
      console.error('PDF render error', err);
    }
    return () => {
      cancelled = true;
    };
  }, [url, page, zoom, setPdfjsLoading]);

  React.useEffect(() => {
    let mounted = true;
    // schedule render on next animation frame so layout is settled and canvas has measured size
    const id = typeof window !== 'undefined' && window.requestAnimationFrame
      ? window.requestAnimationFrame(() => { if (mounted) loadAndRender(); })
      : setTimeout(() => { if (mounted) loadAndRender(); }, 50);
    // also try a delayed retry for cases where layout is completed slightly later
    const t = setTimeout(() => { if (mounted) loadAndRender(); }, 300);
    return () => {
      mounted = false;
      if (typeof window !== 'undefined' && window.cancelAnimationFrame) window.cancelAnimationFrame(id);
      clearTimeout(t);
    };
  }, [loadAndRender]);

  // cleanup overlays on unmount
  React.useEffect(() => {
    return () => {
      try {
        if (overlaysRef.current) overlaysRef.current.innerHTML = '';
      } catch (e) {}
    };
  }, []);

  // detect iframe blocking (some sites silently refuse to load in an iframe)
  React.useEffect(() => {
    if (!modalUrl) return;
    setIframeLoaded(false);
    setIframeBlocked(false);
    const t = setTimeout(() => {
      if (!iframeLoaded) {
        // If iframe hasn't fired load after a short delay, assume it may be blocked
        setIframeBlocked(true);
      }
    }, 5000);
    return () => clearTimeout(t);
  }, [modalUrl, iframeLoaded]);

  const handleDownload = React.useCallback(
    async (e) => {
      if (e && e.preventDefault) e.preventDefault();
      if (!url) return;
      setIsDownloading(true);
      setDownloadProgress(0);
      try {
        const resp = await fetch(url);
        if (!resp.ok) throw new Error(`Failed to fetch file: ${resp.status}`);

        const contentLength = resp.headers.get('content-length');
        const total = contentLength ? parseInt(contentLength, 10) : null;

        if (!resp.body) {
          const blob = await resp.blob();
          const blobUrl = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = blobUrl;
          a.download = downloadName;
          document.body.appendChild(a);
          a.click();
          a.remove();
          setDownloadProgress(100);
          setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
          return;
        }

        const reader = resp.body.getReader();
        const chunks = [];
        let received = 0;
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          chunks.push(value);
          received += value.length || value.byteLength || 0;
          if (total) {
            const pct = Math.round((received / total) * 100);
            setDownloadProgress(Math.min(100, pct));
          } else {
            setDownloadProgress(Math.min(99, Math.round((received / 1024 / 1024) % 100)));
          }
        }

        const blob = new Blob(chunks, { type: 'application/pdf' });
        const blobUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = downloadName;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setDownloadProgress(100);
        setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
      } catch (err) {
        try {
          window.open(url, '_blank', 'noopener');
        } catch (e) {
          console.error('Download fallback failed', e);
        }
        console.error('Download failed', err);
      } finally {
        setTimeout(() => {
          setIsDownloading(false);
          setTimeout(() => setDownloadProgress(0), 400);
        }, 600);
      }
    },
    [url, downloadName]
  );

  if (!obId) return null;

  if (isLoading) {
    return (
      <div className={className} style={{ ...(sx || {}), ...(style || {}), display: 'flex', alignItems: 'center', gap: 8 }}>
        {loadingFallback || <Spinner />}
        <span>Loading PDF…</span>
      </div>
    );
  }

  if (!file || !url) {
    if (emptyFallback !== undefined) return <>{emptyFallback}</>;
    return null;
  }

  // compute iframe src with fragment params for page & zoom
  const baseUrl = String(url).split('#')[0];
  const computeSrc = () => {
    // Many PDF viewers support #page=<n>&zoom=<scale>
    // Zoom can be percentage (e.g. 100) or predefined keywords; we use percentage
    const frag = `page=${page}&zoom=${zoom}`;
    return `${baseUrl}#${frag}`;
  };
  const iframeSrc = computeSrc();

  // Ensure we have a sensible icon key. If the passed icon is not available
  // Iconify will render nothing, so provide a safe default.
  const effectiveDownloadIcon = downloadIcon || 'mdi:download';

  // Don't render PDF content on server side
  if (!isMounted) {
    return (
      <div
        className={className}
        style={{ ...(sx || {}), ...(style || {}), minWidth: 0, overflowX: 'visible' }}
      >
        <div style={{ textAlign: 'center', padding: '20px', color: '#666' }}>
          Loading PDF viewer...
        </div>
      </div>
    );
  }

  return (
    <div
      className={className}
      style={{ ...(sx || {}), ...(style || {}), minWidth: 0, overflowX: 'visible' }}
    >
      {pdfjsLoading && (
        <div style={{ textAlign: 'center', padding: '20px', color: '#666' }}>
          Loading PDF viewer...
        </div>
      )}
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
        {showDownloadButton ? (
          <div data-s48pdf-download
            style={(() => {
              // treat width >= 768 as desktop; guard for SSR
              const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 768;
              const base = {
                position: 'fixed',
                zIndex: 1000,
                display: 'inline-flex',
                gap: 12,
                alignItems: 'center',
                top: downloadTop,
              };
              if (isDesktop) {
                // position the control 450px to the right of the center of the viewport
                return {
                  ...base,
                  left: 'calc(50% + 450px)',
                };
              }
              // mobile / small screens: keep right: 12
              return {
                ...base,
                right: 12,
              };
            })()}
          >
            {downloadIcon ? (
              <button
                className={downloadButtonClassName}
                onClick={handleDownload}
                aria-label="Download PDF"
                title="Download PDF"
                style={buttonStyles}
              >
                <Icon icon={effectiveDownloadIcon} width={iconSize} height={iconSize} color={buttonStyles.color} aria-hidden />
              </button>
            ) : (
              <button className={downloadButtonClassName} onClick={handleDownload} style={{ padding: 6 }}>Download</button>
            )}
            {isDownloading ? (
              <div style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
                 <input
                  type="range"
                  min={0}
                  max={100}
                  value={downloadProgress}
                  readOnly
                  style={{
                    width: 100,
                    height: 8,
                    borderRadius: 8,
                    // draw filled portion (sliderColorFG) then remaining (grey)
                    background: `linear-gradient(to right, ${downloadSliderColorFG} ${downloadProgress}%, ${downloadSliderColorBG} ${downloadProgress}%)`,
                    WebkitAppearance: 'none',
                    appearance: 'none',
                    outline: 'none',
                    // make it non-interactive since it's readOnly
                    pointerEvents: 'none',
                  }}
                  aria-label="Download progress"
                />
                <style>{`
                  /* Remove native appearance for WebKit thumb and make track rounded */
                  input[type="range"][aria-label="Download progress"] {
                    margin: 0;
                  }
                  input[type="range"][aria-label="Download progress"]::-webkit-slider-runnable-track {
                    height: 8px;
                    border-radius: 8px;
                    background: transparent; /* we use inline background */
                  }
                  input[type="range"][aria-label="Download progress"]::-webkit-slider-thumb {
                    -webkit-appearance: none;
                    appearance: none;
                    width: 0px;
                    height: 0px;
                    background: transparent;
                    border: none;
                    box-shadow: none;
                  }

                  /* Firefox: use progress pseudo element for filled portion */
                  input[type="range"][aria-label="Download progress"]::-moz-range-track {
                    height: 8px;
                    border-radius: 8px;
                    background: ${downloadSliderColorBG };
                  }
                  input[type="range"][aria-label="Download progress"]::-moz-range-progress {
                    height: 8px;
                    border-radius: 8px;
                    background: ${downloadSliderColorFG };
                  }
                  input[type="range"][aria-label="Download progress"]::-moz-range-thumb {
                    width: 0;
                    height: 0;
                    border: none;
                  }

                  /* IE / Edge legacy */
                  input[type="range"][aria-label="Download progress"]::-ms-fill-lower {
                    background: ${downloadSliderColorFG };
                    border-radius: 8px;
                  }
                  input[type="range"][aria-label="Download progress"]::-ms-fill-upper {
                    background: ${downloadSliderColorBG };
                    border-radius: 8px;
                  }
                  input[type="range"][aria-label="Download progress"]::-ms-thumb {
                    width: 0;
                    height: 0;
                    border: none;
                  }
                `}</style>  <span style={{ fontSize: 12 }}>{downloadProgress}%</span>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Compute downloadTop to match the back button position */}
      <DownloadTopSync />

      <div style={{ width: '100%', minHeight: 200 }}>
        {/* Scrollable viewport so large canvases can be panned */}
        <div
          style={{
            overflowX: 'auto',
            overflowY: 'auto',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            /* allow children to be wider than container and still scroll */
            minWidth: 0,
            width: '100%',
          }}
        >
          <div style={{ display: 'inline-block', minWidth: 0, position: 'relative' }} ref={containerRef}>
            <canvas
              ref={canvasRef}
              style={{ border: '0px solid #eee', display: 'block', width: 'auto', maxWidth: 'none', margin: 0 }}
            />
           { /* overlays container positioned on top of the canvas for clickable annotations */}
                  <div
                    ref={overlaysRef}
                    style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none', width: '100%', height: '100%' }}
                  />
                  </div>
                </div>
                </div>
              <div style={{ 
                // default bottom bar style (can be overridden via bottomBarStyles prop)
                ...{
                  position: 'fixed',
                  display: 'flex',
                  justifyContent: 'space-between',
                  marginTop: 8,
                  zIndex: 1000,
                  width: '96%',
                  maxWidth: 650,
                  bottom: 0,
                  // left: 20,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  background: 'rgba(255,255,255,0.9)',
                  padding: 8,
                  boxShadow: '0 -2px 8px rgba(0,0,0,0.15)',
                  borderRadius: '8px 8px 0 0',
                },
                ...(bottomBarStyles || {})
                }}>
                <div style={{ display: 'flex', gap: 10, justifyContent: 'center', alignItems: 'center', marginBottom: 8 }}>
                  {prevPageIcon? <button  style={buttonStyles} type="button" onClick={() => setPage((p) => Math.max(1, p - 1))} aria-label="Previous page"><Icon icon={prevPageIcon} width={iconSize} height={iconSize} /></button>
            : <button type="button" onClick={() => setPage((p) => Math.max(1, p - 1))} aria-label="Previous page">Prev</button>}
                  <span style={{ fontSize: 13 }}>{page}{numPages ? ` / ${numPages}` : ''}</span>
                  {nextPageIcon? <button  style={buttonStyles} type="button" onClick={() => setPage((p) => Math.min((numPages || p + 1), p + 1))} aria-label="Next page"><Icon icon={nextPageIcon}  width={iconSize} height={iconSize}  /></button> : <button type="button" onClick={() => setPage((p) => Math.min((numPages || p + 1), p + 1))} aria-label="Next page">Next</button>}
                  <div style={{ width: 1, height: 24, background: '#ddd', marginLeft: 8 }} />
                 {zoomOutIcon? <button  style={buttonStyles} type="button" onClick={() => setZoom((z) => Math.max(minZoom, z - zoomStep))} aria-label="Zoom out"><Icon icon={zoomOutIcon}  width={iconSize} height={iconSize} /></button> : <button type="button" onClick={() => setZoom((z) => Math.max(minZoom, z - zoomStep))} aria-label="Zoom out">-</button>} 
                  <span style={{ fontSize: 13 }}>{zoom}%</span>
                  {zoomInIcon? <button  style={buttonStyles} type="button" onClick={() => setZoom((z) => Math.min(maxZoom, z + zoomStep))} aria-label="Zoom in"><Icon icon={zoomInIcon}  width={iconSize} height={iconSize} /></button> : <button type="button" onClick={() => setZoom((z) => Math.min(maxZoom, z + zoomStep))} aria-label="Zoom in">+</button>}
                  {resetIcon? <button  style={buttonStyles} type="button" onClick={() => { setPage(startPage); setZoom(startZoom); }} aria-label="Reset"><Icon icon={resetIcon}  width={iconSize} height={iconSize} /></button> : <button type="button" onClick={() => { setPage(startPage); setZoom(startZoom); }} style={{ marginLeft: 8 }}>Reset</button>}
        </div>
        </div>
          {/* Modal for link previews */}
      {modalUrl ? (
            <div
              role="dialog"
              aria-modal="true"
              style={{
                position: 'fixed',
                left: 0,
                top: 0,
                right: 0,
                bottom: 0,
                background: 'rgba(0,0,0,0.6)',
                zIndex: 2000,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 20,
              }}
              onClick={() => setModalUrl(null)}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                style={{
                  width: '90%',
                  height: '90%',
                  background: '#fff',
                  borderRadius: 8,
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 8, borderBottom: '1px solid #eee' }}>
                  <div style={{ fontSize: 14, fontWeight: 600 }}>Link preview</div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <a href={modalUrl} target="_blank" rel="noopener noreferrer" style={{ fontSize: 13 }}>Open in new tab</a>
                    <button onClick={() => setModalUrl(null)} aria-label="Close preview" style={{ padding: 6 }}>Close</button>
                  </div>
                </div>
                {iframeBlocked ? (
                  <div style={{ padding: 20, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, flex: 1 }}>
                    <div style={{ fontSize: 16, fontWeight: 600 }}>This site cannot be previewed</div>
                    <div style={{ color: '#666', maxWidth: 600, textAlign: 'center' }}>
                      This site has blocked previews. You can open it in a new tab instead.
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <a href={modalUrl} target="_blank" rel="noopener noreferrer"><button style={{ padding: '8px 12px' }}>Open in new tab</button></a>
                      <button onClick={() => setModalUrl(null)} style={{ padding: '8px 12px' }}>Close</button>
                    </div>
                  </div>
                ) : (
                  <div style={{ position: 'relative', flex: 1 }}>
                    {!iframeLoaded ? (
                      <div style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fff' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                          <div style={{ width: 36, height: 36, borderRadius: 18, border: '4px solid #eee', borderTopColor: '#333', animation: 's48pdf-spin 1s linear infinite' }} />
                          <div style={{ color: '#666' }}>Loading preview…</div>
                        </div>
                      </div>
                    ) : null}
                    <iframe
                      ref={iframeRef}
                      src={modalUrl}
                      title="preview"
                      style={{ flex: 1, border: 0, width: '100%', height: '100%' }}
                      onLoad={() => {
                        setIframeLoaded(true);
                        setIframeBlocked(false);
                        // clear any previous blocked flag
                      }}
                      onError={() => {
                        setIframeBlocked(true);
                      }}
                    />
                    <style>{`@keyframes s48pdf-spin { from { transform: rotate(0deg) } to { transform: rotate(360deg) } }`}</style>
                  </div>
                )}
              </div>
            </div>
          ) : null}
    </div>
  );
}

function DownloadTopSync() {
  // This component synchronizes the download control top offset with the page back button.
  const [, setDownloadTop] = React.useContext?.(React.createContext?.()) || [null, () => {}];
  // Instead of context wiring, we'll implement a DOM-driven update here to avoid changing signatures.
  React.useEffect(() => {
    const compute = () => {
      try {
        const back = document.querySelector('.amo-BACK-btn');
        if (!back) return;
        const rect = back.getBoundingClientRect();
        // keep a small offset so they're vertically centered relative to the button
        const top = Math.max(8, Math.round(rect.top + rect.height / 2 - 18));
        // find the download control(s) and set their inline style.top
        const downloads = document.querySelectorAll('[data-s48pdf-download]');
        downloads.forEach((el) => {
          el.style.top = `${top}px`;
        });
      } catch (e) {
        // ignore DOM errors
      }
    };
    compute();
    window.addEventListener('resize', compute);
    // also recompute after a short delay for layouts that paint late
    const t = setTimeout(compute, 250);
    return () => {
      window.removeEventListener('resize', compute);
      clearTimeout(t);
    };
  }, []);
  return null;
}

export { S48Pdf };
