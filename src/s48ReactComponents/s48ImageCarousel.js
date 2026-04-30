'use client';

import React, { useEffect, useState } from "react";
import Spinner from "src/@core/components/spinner";
import useFileStore from "src/s48/Hooks/useFileStore";
import { useSignedFileUrl } from "src/s48/Hooks";

export default function S48ImageCarousel({
  obId,
  fileGroup,
  startIndex = 0,
  className,
  containerStyle,
  imgClassName,
  imgStyle,
  maxWidth = 480,
  borderRadius = 8,
  showBorder = true,
  showIndicators = true,
  showCount = true,
  emptyFallback = <span>No images.</span>,
}) {
  const validStart = Math.max(0, startIndex | 0);
  const [current, setCurrent] = useState(validStart);

  const { files, loading } = useFileStore({ obId, fileGroup });
  const count = Array.isArray(files) ? files.length : 0;

  useEffect(() => {
    if (!count) {
      setCurrent(0);
      return;
    }
    if (current > count - 1) setCurrent(count - 1);
  }, [count, current]);

  const { url, ensuring } = useSignedFileUrl({
    obId,
    fileGroup,
    index: current,
  });

  const canPrev = current > 0;
  const canNext = current < Math.max(0, count - 1);

  const onPrev = () => canPrev && setCurrent((i) => Math.max(0, i - 1));
  const onNext = () => canNext && setCurrent((i) => Math.min(count - 1, i + 1));

  if (!obId || !fileGroup) return null;

  return (
    <div className={className} style={{ maxWidth, ...containerStyle }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <button
          onClick={onPrev}
          disabled={!canPrev}
          aria-label="Previous"
          style={navBtnStyle(disabledStyle(!canPrev))}
        >
          ◀
        </button>
        <div style={{ flex: 1, display: "flex", justifyContent: "center" }}>
          {loading || ensuring ? (
            <Spinner />
          ) : url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              className={imgClassName}
              src={url}
              alt={`Image ${current + 1}`}
              style={{
                maxWidth: "100%",
                height: "auto",
                borderRadius,
                border: showBorder ? "1px solid #ddd" : "none",
                display: "block",
                ...imgStyle,
              }}
            />
          ) : (
            emptyFallback
          )}
        </div>
        <button
          onClick={onNext}
          disabled={!canNext}
          aria-label="Next"
          style={navBtnStyle(disabledStyle(!canNext))}
        >
          ▶
        </button>
      </div>

      {(showIndicators || showCount) && (
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            gap: 8,
            marginTop: 8,
          }}
        >
          {showIndicators && (
            <div style={{ display: "flex", gap: 4 }}>
              {Array.from({ length: count }).map((_, i) => (
                <span
                  key={i}
                  onClick={() => setCurrent(i)}
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    background: i === current ? "#555" : "#ccc",
                    display: "inline-block",
                    cursor: "pointer",
                  }}
                />
              ))}
            </div>
          )}
          {showCount && (
            <span style={{ color: "#666" }}>
              {count ? `${current + 1} / ${count}` : "0 / 0"}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

const navBtnStyle = (extra = {}) => ({
  padding: "4px 8px",
  borderRadius: 4,
  border: "1px solid #ddd",
  background: "#f7f7f7",
  cursor: "pointer",
  ...extra,
});

const disabledStyle = (disabled) =>
  disabled ? { opacity: 0.5, cursor: "not-allowed" } : {};

export { S48ImageCarousel };
export const s48ImageCarousel = S48ImageCarousel;
