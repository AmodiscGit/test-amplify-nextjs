'use client';

import React from "react";
import Spinner from "src/@core/components/spinner";
import { useFileStore } from "src/s48/Hooks";
import S48Download from "./S48Download";
import S48MultiDownload from "./S48MultiDownload";

/**
 * S48AutoDownload
 * Chooses between S48Download and S48MultiDownload based on file count.
 *
 * Props: combines both single and multi props.
 */
export default function S48AutoDownload(props) {
  const { obId, fileGroup, className, style, loadingFallback, emptyFallback } =
    props;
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

  const count = files?.length || 0;
  if (count === 0) {
    if (emptyFallback !== undefined) return <>{emptyFallback}</>;
    return null;
  }

  if (count === 1) {
    // Single
    return <S48Download {...props} index={0} />;
  }

  // Multi
  return <S48MultiDownload {...props} />;
}

export { S48AutoDownload };
