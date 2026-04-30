'use client';

import React from "react";
import Spinner from "src/@core/components/spinner";
import { useFileStore } from "src/s48/Hooks";
import S48Video from "./S48Video";

/**
 * S48AutoVideo
 * Picks index 0 and renders S48Video when a file exists, with the same props.
 */
export default function S48AutoVideo(props) {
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
        <span>Loading video…</span>
      </div>
    );
  }

  if (!files || files.length === 0) {
    if (emptyFallback !== undefined) return <>{emptyFallback}</>;
    return null;
  }

  return <S48Video {...props} index={0} />;
}

export { S48AutoVideo };
