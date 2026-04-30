'use client';

import React from "react";
import Spinner from "src/@core/components/spinner";
import { useFileStore, useSignedFileUrl } from "src/s48/Hooks";
import { defaultSizeFormatter } from "./S48Download";

/**
 * S48MultiDownload
 * Renders a list of downloadable files in a group with filenames and sizes.
 *
 * Props:
 * - obId, fileGroup
 * - className, style: container
 * - itemClassName, itemStyle: wrapper around each link row
 * - linkClassName, linkStyle: anchor styling
 * - showIcon?: boolean (default true)
 * - icon?: ReactNode
 * - openInNewTab?: boolean (default true)
 * - sizeFormatter?: (bytes:number) => string
 * - loadingFallback?: ReactNode
 * - emptyFallback?: ReactNode
 */
export default function S48MultiDownload({
  obId,
  fileGroup,
  className,
  style,
  itemClassName,
  itemStyle,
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

  if (!obId || !fileGroup) return null;

  if (loading) {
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
        <span>Loading files…</span>
      </div>
    );
  }

  if (!files || files.length === 0) {
    if (emptyFallback !== undefined) return <>{emptyFallback}</>;
    return null;
  }

  return (
    <div className={className} style={style}>
      {files.map((file, idx) => (
        <FileRow
          key={file.fileKey || file.key || idx}
          obId={obId}
          fileGroup={fileGroup}
          index={idx}
          file={file}
          itemClassName={itemClassName}
          itemStyle={itemStyle}
          linkClassName={linkClassName}
          linkStyle={linkStyle}
          showIcon={showIcon}
          icon={icon}
          openInNewTab={openInNewTab}
          sizeFormatter={sizeFormatter}
        />
      ))}
    </div>
  );
}

function FileRow({
  obId,
  fileGroup,
  index,
  file,
  itemClassName,
  itemStyle,
  linkClassName,
  linkStyle,
  showIcon,
  icon,
  openInNewTab,
  sizeFormatter,
}) {
  const { url, ensuring } = useSignedFileUrl({ obId, fileGroup, index });

  if (ensuring) {
    return (
      <div
        className={itemClassName}
        style={{
          display: "flex",
          gap: 8,
          alignItems: "center",
          ...(itemStyle || {}),
        }}
      >
        <Spinner sx={{ width: 20, height: 20 }} />
        <span>Preparing…</span>
      </div>
    );
  }

  if (!url) return null;

  const name =
    file.fileName ||
    file.name ||
    file.key ||
    file.fileKey ||
    `File ${index + 1}`;
  const size = file.size || file.fileSize;

  return (
    <div className={itemClassName} style={itemStyle}>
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
    </div>
  );
}

export { S48MultiDownload };
