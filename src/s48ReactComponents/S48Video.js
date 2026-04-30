'use client';

import React from "react";
import { Icon } from "@iconify/react";
import Spinner from "src/@core/components/spinner";
import { useFileStore, useSignedFileUrl } from "src/s48/Hooks";
import { padding } from "@mui/system";

/**
 * S48Video
 * Video player using s48 file system hooks, mirroring VideoStreamDownloadScreen behavior.
 *
 * Props:
 * - obId: string|number
 * - fileGroup: string
 * - index?: number (default 0)
 * - autoPlay?: boolean (default false)
 * - controls?: boolean (default true)
 * - skipSeconds?: number (default 10)
 * - showPlayPauseButton?: boolean (default true)
 * - showSkipButtons?: boolean (default true)
 * - showDownloadButton?: boolean (default false)
 * - downloadFileGroup?: string (defaults to fileGroup)
 * - downloadIndex?: number (defaults to index)
 * - onComplete?: (info) => void — called once when watched >95% or ended
 * - onStart?: (info) => void — called once on first play
 * - className, style
 * - videoClassName, videoStyle
 * - controlsClassName, controlsStyle
 * - playPauseButtonClassName, skipBackButtonClassName, skipForwardButtonClassName, downloadButtonClassName
 * - loadingFallback?: ReactNode
 * - emptyFallback?: ReactNode
 */
export default function S48Video({
  obId,
  fileGroup,
  index = 0,
  autoPlay = false,
  controls = true,
  skipSeconds = 10,
  showPlayPauseButton = true,
  showSkipButtons = true,
  showDownloadButton = false,
  downloadFileGroup,
  downloadIndex,
  onComplete,
  onStart,
  className,
  style,
  videoClassName,
  videoStyle,
  controlsClassName,
  controlsStyle,
  playPauseButtonClassName,
  skipBackButtonClassName,
  skipForwardButtonClassName,
  downloadButtonClassName,
  loadingFallback,
  emptyFallback,
  // sx: root styles; may include { video, controls, overlay } to target sub-elements
  sx,
  // optional Iconify icon keys for skip buttons (e.g. 'mdi:chevron-left')
  skipBackIcon,
  skipForwardIcon,
  playIcon,
  pauseIcon,
  buttonStyles = { backgroundColor: 'transparent', borderRadius: '10px', padding: '12px', justifyContent: 'center', display: 'flex', alignItems: 'center' },
  downloadIcon,
  iconSize = 38,
 downloadSliderColorFG = 'orange', downloadSliderColorBG = 'lightgrey',
}) {
  const videoRef = React.useRef(null);
  const [isPlaying, setIsPlaying] = React.useState(false);
  const [isBuffering, setIsBuffering] = React.useState(false);
  const [hasCompleted, setHasCompleted] = React.useState(false);
  const [hasStarted, setHasStarted] = React.useState(false);

  const { files, loading } = useFileStore({ obId, fileGroup, autoFetch: true });
  const file = Array.isArray(files) ? files[index] : null;

  const { url, ensuring } = useSignedFileUrl({ obId, fileGroup, index });

  const dGroup = downloadFileGroup || fileGroup;
  const dIndex = Number.isInteger(downloadIndex) ? downloadIndex : index;
  const { url: downloadUrl } = useSignedFileUrl({
    obId,
    fileGroup: dGroup,
    index: dIndex,
  });

  const [isDownloading, setIsDownloading] = React.useState(false);
  const [downloadProgress, setDownloadProgress] = React.useState(0);

  const isLoading = ensuring || loading;

  const getFileName = (f) =>
    f?.fileName || f?.name || f?.key || f?.fileKey || undefined;
  const downloadName =
    getFileName(Array.isArray(files) ? files[dIndex] : null) || "download";

  const handleDownload = React.useCallback(
    async (e) => {
      if (e && e.preventDefault) e.preventDefault();
      if (!downloadUrl) return;
      setIsDownloading(true);
      setDownloadProgress(0);
      try {
        const resp = await fetch(downloadUrl);
        if (!resp.ok) throw new Error(`Failed to fetch file: ${resp.status}`);

        const contentLength = resp.headers.get('content-length');
        const total = contentLength ? parseInt(contentLength, 10) : null;

        if (!resp.body) {
          // No streaming body available — fallback to blob
          const blob = await resp.blob();
          const blobUrl = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = blobUrl;
          a.download = downloadName || 'download';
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
            // Unknown total — show indeterminate-ish progress (cap at 99 until done)
            const approx = Math.min(99, Math.round((received / 1024 / 1024) % 100));
            setDownloadProgress(approx);
          }
        }

        const blob = new Blob(chunks);
        const blobUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = downloadName || 'download';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setDownloadProgress(100);
        setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
      } catch (err) {
        try {
          window.open(downloadUrl, '_blank', 'noopener');
        } catch (e) {
          console.error('Download fallback failed', e);
        }
        console.error('Download failed', err);
      } finally {
        // leave progress at 100 briefly then clear
        setTimeout(() => {
          setIsDownloading(false);
          setTimeout(() => setDownloadProgress(0), 400);
        }, 600);
      }
    },
    [downloadUrl, downloadName]
  );

  const markCompleteOnce = React.useCallback(() => {
    if (hasCompleted) return;
    setHasCompleted(true);
    try {
      onComplete?.({ obId, fileGroup, index });
    } catch (_) { }
  }, [hasCompleted, onComplete, obId, fileGroup, index]);

  const markStartedOnce = React.useCallback(() => {
    if (hasStarted) return;
    setHasStarted(true);
    try {
      onStart?.({ obId, fileGroup, index });
    } catch (_) { }
  }, [hasStarted, onStart, obId, fileGroup, index]);

  // Make video responsive by default; root sx width will constrain it
  const baseVideoStyle = React.useMemo(
    () => ({
      width: "100%",
      maxWidth: "100%",
      height: "auto",
      display: "block",
    }),
    []
  );

  const togglePlayPause = React.useCallback(() => {
    const el = videoRef.current;
    if (!el) return;
    if (isPlaying) {
      el.pause();
    } else {
      el.play?.();
    }
  }, [isPlaying]);

  const skipTime = React.useCallback((secs) => {
    const el = videoRef.current;
    if (!el) return;
    const dur = el.duration || 0;
    const cur = el.currentTime || 0;
    let next = cur + secs;
    if (Number.isFinite(dur) && dur > 0)
      next = Math.max(0, Math.min(next, dur));
    el.currentTime = next;
  }, []);

  if (!obId || !fileGroup) return null;

  if (isLoading) {
    return (
      <div
        className={className}
        style={{
          ...(sx || {}),
          ...(style || {}),
          display: (sx?.display || style?.display) ?? "flex",
          alignItems: (sx?.alignItems || style?.alignItems) ?? "center",
          justifyContent:
            (sx?.justifyContent || style?.justifyContent) ?? "flex-start",
          gap: (sx?.gap || style?.gap) ?? 8,
        }}
      >
        {loadingFallback || <Spinner />}
        <span>Loading video…</span>
      </div>
    );
  }

  if (!file || !url) {
    if (emptyFallback !== undefined) return <>{emptyFallback}</>;
    return null;
  }

  return (
    <div className={className} style={{ ...(sx || {}), ...(style || {}) }}>
      <div style={{ position: "relative" }}>
        {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
        <video
          ref={videoRef}
          src={url}
          controls={controls}
          autoPlay={autoPlay}
          className={videoClassName}
          style={{
            ...baseVideoStyle,
            ...(sx?.video || {}),
            ...(videoStyle || {}),
          }}
          onWaiting={() => setIsBuffering(true)}
          onPlaying={() => {
            setIsBuffering(false);
            setIsPlaying(true);
          }}
          onPause={() => setIsPlaying(false)}
          onPlay={() => {
            setIsPlaying(true);
            markStartedOnce();
          }}
          onTimeUpdate={(e) => {
            const el = e.currentTarget;
            const dur = el?.duration || 0;
            const cur = el?.currentTime || 0;
            if (!hasCompleted && dur > 0) {
              const progress = cur / dur;
              if (progress > 0.95) {
                markCompleteOnce();
              }
            }
          }}
          onEnded={() => {
            markCompleteOnce();
          }}
        />
        {isBuffering ? (
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              ...(sx?.overlay || {}),
            }}
          >
            <Spinner />
          </div>
        ) : null}
      </div>

      {showPlayPauseButton ||
        showSkipButtons ||
        (showDownloadButton && downloadUrl) ? (
          <div style={{ display: 'flex', alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' }}>
        <div
          className={controlsClassName}
          style={{
            display: "flex",
            gap: 8,
            alignItems: "center",
            marginTop: 8,
            ...(sx?.controls || {}),
            ...(controlsStyle || {}),
          }}
        >
         

          {showSkipButtons ? (
            <div style={{ display: "inline-flex", gap: 8 }}>
              <button
                className={skipBackButtonClassName}
                type="button"
                aria-label={`Skip back ${Math.abs(skipSeconds)} seconds`}
                onClick={() => skipTime(-Math.abs(skipSeconds))}
                style={buttonStyles}
              >
                {skipBackIcon ? (
                  <Icon icon={skipBackIcon} width={iconSize} height={iconSize} aria-hidden />
                ) : (
                  <>
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      {/* <path d="M19 12H7" /> */}
                      <path d="M11 5l-7 7 7 7" />
                    </svg>
                    <span style={{ fontSize: 12, textAlign: 'center', alignSelf: 'center', justifyContent: 'center', display: 'flex' }}>
                      -{Math.abs(skipSeconds)}s
                      </span>
                  </>
                )}
              </button>
               {showPlayPauseButton ? (
            <button
              className={playPauseButtonClassName}
              type="button"
              onClick={togglePlayPause}
              style={buttonStyles}
            >
              {isPlaying ? pauseIcon ? <Icon icon={pauseIcon} width={iconSize} height={iconSize} aria-hidden /> : 'Pause' : <Icon icon={playIcon} width={iconSize} height={iconSize} aria-hidden />}
            </button>
          ) : null}
              <button
                className={skipForwardButtonClassName}
                type="button"
                aria-label={`Skip forward ${Math.abs(skipSeconds)} seconds`}
                onClick={() => skipTime(Math.abs(skipSeconds))}
                style={buttonStyles}
              >
                {skipForwardIcon ? (
                  <Icon icon={skipForwardIcon} width={iconSize} height={iconSize} aria-hidden />
                ) : (
                  <> <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    {/* <path d="M5 12h12" /> */}
                    <path d="M13 19l7-7-7-7" />
                  </svg>
                  <span style={{ fontSize: 12, textAlign: 'center', alignSelf: 'center', justifyContent: 'center', display: 'flex' }}>
                    +{Math.abs(skipSeconds)}s
                    </span>
                  </>
                )}
              </button>
            </div>
          ) : null}

          
        </div>
        <div>
        {showDownloadButton && downloadUrl ? (
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>

            {isDownloading ? (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexDirection: 'column' }}>
                <span style={{ fontSize: 12, marginBottom: 2 }}>
                  {downloadProgress}% 
                </span>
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
                `}</style>
              </div>
            ) : <>            {downloadIcon ? (
              <button
                className={downloadButtonClassName}
                onClick={handleDownload}
                style={buttonStyles}
                aria-label="Download"
              >
                <Icon icon={downloadIcon} width={iconSize} height={iconSize} aria-hidden />
              </button>
            ) : (
              <button
                className={downloadButtonClassName}
                onClick={handleDownload}
                style={buttonStyles}
              >
                Download
              </button>
            )}</>}
          </div>
        ) : null}
        </div> </div>
      ) : null}
    </div>
  );
}

export { S48Video };
