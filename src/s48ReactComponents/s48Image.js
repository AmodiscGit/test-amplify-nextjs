'use client';

import React from "react";
import Link from "next/link";
import Spinner from "src/@core/components/spinner";
import { useSignedFileUrl } from "src/s48/Hooks";

export default function S48Image({
  obId,
  fileGroup,
  index = 0,
  alt = "Image",
  className,
  imgClassName,
  containerStyle,
  imgStyle,
  // sx: root styles; may include { img } to target the image element
  sx,
  maxWidth = 360,
  borderRadius = 8,
  showBorder = true,
  px,
  href,
  target,
  rel,
  loadingFallback,
  emptyFallback,
  // New fallback options when there is no image (or image fails to load)
  fallbackText, // string | ReactNode
  fallbackImageUrl, // string
  fallbackImageAlt = "Fallback image",
  fallbackControl, // ReactNode
  addDarkScreen = false,
}) {
  const { url, ensuring } = useSignedFileUrl({ obId, fileGroup, index });
  const [imgError, setImgError] = React.useState(false);

  if (!obId || !fileGroup) return null;

  if (ensuring)
    return (
      <div
        className={className}
        style={{
          ...(sx || {}),
          ...(containerStyle || {}),
          display: (sx?.display || containerStyle?.display) ?? "flex",
          alignItems:
            (sx?.alignItems || containerStyle?.alignItems) ?? "center",
          justifyContent:
            (sx?.justifyContent || containerStyle?.justifyContent) ?? "center",
        }}
      >
        {loadingFallback || <Spinner />}
      </div>
    );

  // Helper to wrap children in link when href is provided
  const wrapWithLink = (child) =>
    href ? (
      href.startsWith("/") ? (
        <Link href={href}>{child}</Link>
      ) : (
        <a href={href} target={target} rel={rel}>
          {child}
        </a>
      )
    ) : (
      child
    );

  const computedWidth = Number.isFinite(px) ? px : maxWidth;

  // Build image styles with precedence: defaults < sx.img < imgStyle
  const baseImgStyle = {
    width: Number.isFinite(px) ? computedWidth : undefined,
    maxWidth: Number.isFinite(px) ? undefined : computedWidth,
    height: "auto",
    borderRadius,
    border: showBorder ? "1px solid #ddd" : "none",
    display: "block",
  };

  const imageEl = (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={imgClassName}
      src={url}
      alt={alt}
      style={{
        ...baseImgStyle,
        ...(sx?.img || {}),
        ...(imgStyle || {}),
      }}
      onError={() => setImgError(true)}
    />
  );

  const wrapped = wrapWithLink(imageEl);

  // Decide what to render when the image URL is missing or broken
  const renderFallback = () => {
    if (fallbackText !== undefined && fallbackText !== null) {
      return typeof fallbackText === "string" ? (
        <span>{fallbackText}</span>
      ) : (
        fallbackText
      );
    }
    if (fallbackImageUrl) {
      const fallbackImg = (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          className={imgClassName}
          src={fallbackImageUrl}
          alt={fallbackImageAlt}
          style={{
            ...baseImgStyle,
            ...(sx?.img || {}),
            ...(imgStyle || {}),
          }}
          onError={() => setImgError(true)}
        />
      );
      return wrapWithLink(fallbackImg);
    }
    if (fallbackControl) return fallbackControl;
    if (emptyFallback !== undefined && emptyFallback !== null)
      return emptyFallback;
    return null;
  };

  if (!url || imgError) {
    const fb = renderFallback();
    if (fb == null) return null;
    return (
      <div
        className={className}
        style={{
          ...(sx || {}),
          ...(containerStyle || {}),
          display: (sx?.display || containerStyle?.display) ?? "flex",
          alignItems:
            (sx?.alignItems || containerStyle?.alignItems) ?? "center",
          justifyContent:
            (sx?.justifyContent || containerStyle?.justifyContent) ?? "center",
           
        }}
      >
        {fb}
      </div>
    );
  }

  // Root container styles precedence: sx (root) < containerStyle
  // When we have a real image, optionally render a dark radial overlay to improve
  // contrast for superimposed text. Overlay uses pointer-events: none so it does
  // not block clicks on the image/link.
  const shouldShowDarkScreen = addDarkScreen && url && !imgError;

  return (
    <div
      className={className}
      style={{ ...(sx || {}), ...(containerStyle || {}), position: 'relative' }}
    >
      {wrapped}
      {shouldShowDarkScreen ? (
        <div
          aria-hidden
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            background: 'radial-gradient(ellipse at center, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0.45) 60%, rgba(0,0,0,0.6) 100%)',
            borderRadius,
          }}
        />
      ) : null}
    </div>
  );
}

export { S48Image };
export const s48Image = S48Image;
