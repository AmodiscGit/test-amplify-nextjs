'use client';

import React from "react";
import Spinner from "src/@core/components/spinner";
import { useSignedFileUrl, useFileStore } from "src/s48/Hooks";

/**
 * S48Download
 * A lightweight single-file download control that shows a filename and size.
 *
 * Props:
 * - obId: object id
 * - fileGroup: storage group key
 * - index?: number (default 0)
 * - label?: string | ReactNode (overrides filename display)
 * - className, style: container styling
 * - linkClassName, linkStyle: anchor styling
 * - showIcon?: boolean (default true)
 * - icon?: ReactNode (custom icon, defaults to a simple unicode icon)
 * - openInNewTab?: boolean (default true)
 * - sizeFormatter?: (bytes:number) => string
 * - loadingFallback?: ReactNode
 * - emptyFallback?: ReactNode
 */
export default function S48Download({
  obId,
  fileGroup,
  index = 0,
  label,
  className,
  style,
  linkClassName,
  linkStyle,
  showIcon = true,
  icon,
  openInNewTab = true,
  sizeFormatter = defaultSizeFormatter,
  loadingFallback,
  emptyFallback,
}) {
  const { files, loading } = useFileStore({ obId, fileGroup, autoFetch: true });
  const file = Array.isArray(files) ? files[index] : null;

  const { url, ensuring } = useSignedFileUrl({ obId, fileGroup, index });

  const isLoading = ensuring || loading;

  if (!obId || !fileGroup) return null;

  if (isLoading) {
    return (
      <div
        className={className}
        style={{
          display: "flex",
          gap: 8,
          alignItems: "center",
          ...(style || {}),
        }}
      >
        {loadingFallback || <Spinner />}
        <span>Preparing download…</span>
      </div>
    );
  }

  if (!file || !url) {
    if (emptyFallback !== undefined) return <>{emptyFallback}</>;
    return null;
  }

  const name =
    label ||
    file.fileName ||
    file.name ||
    file.key ||
    file.fileKey ||
    "Download";
  const size = file.size || file.fileSize;

  const anchor = (
    <a
      href={url}
      className={linkClassName}
      style={linkStyle}
      target={openInNewTab ? "_blank" : undefined}
      rel={openInNewTab ? "noopener noreferrer" : undefined}
      download={typeof name === "string" ? name : undefined}
    >
      <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
        {showIcon ? icon ?? <span aria-hidden="true">⬇️</span> : null}
        <span>{name}</span>
        {Number.isFinite(size) ? (
          <span style={{ color: "#6b7280", fontSize: 12 }}>
            ({sizeFormatter(size)})
          </span>
        ) : null}
      </span>
    </a>
  );

  // If a Next.js internal link was desired, we'd use <Link>; for signed URLs an <a> is correct.
  return (
    <div className={className} style={style}>
      {anchor}
    </div>
  );
}

export function defaultSizeFormatter(bytes) {
  if (!Number.isFinite(bytes)) return "";
  const thresh = 1024;
  if (Math.abs(bytes) < thresh) return bytes + " B";
  const units = ["KB", "MB", "GB", "TB", "PB", "EB", "ZB", "YB"];
  let u = -1;
  do {
    bytes /= thresh;
    ++u;
  } while (Math.abs(bytes) >= thresh && u < units.length - 1);
  return `${bytes.toFixed(bytes >= 100 ? 0 : bytes >= 10 ? 1 : 2)} ${units[u]}`;
}

export { S48Download };
