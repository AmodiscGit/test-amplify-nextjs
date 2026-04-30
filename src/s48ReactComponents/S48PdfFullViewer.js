import React from 'react';
import Spinner from 'src/@core/components/spinner';
import { useFileStore, useSignedFileUrl } from 'src/s48/Hooks';

/**
 * S48PdfFullViewer
 * Embeds the official PDF.js web viewer in an iframe using the CDN packaged viewer.
 * This gives a full-featured reader (fit-to-width, continuous scroll, toolbar, page nav)
 * without copying the pdf.js web viewer assets into the repo.
 *
 * Props:
 * - obId, fileGroup, index
 * - className, style
 * - viewerUrl (optional) - if provided this URL will be used instead of the CDN viewer; useful if you self-host the viewer
 */
export default function S48PdfFullViewer({ obId, fileGroup = 'pdf', index = 0, className, style, viewerUrl }) {
  const { files, loading } = useFileStore({ obId, fileGroup, autoFetch: true });
  const file = Array.isArray(files) ? files[index] : null;
  const { url, ensuring } = useSignedFileUrl({ obId, fileGroup, index });

  const isLoading = ensuring || loading;

  // Default to the stable pdfjs-dist viewer on unpkg (version pick matches your package.json if needed)
  const cdnViewer = 'https://unpkg.com/pdfjs-dist@2.16.105/web/viewer.html';
  const viewerBase = viewerUrl || cdnViewer;

  if (!obId) return null;

  if (isLoading) return (
    <div className={className} style={{ ...(style || {}), display: 'flex', gap: 8, alignItems: 'center' }}>
      <Spinner />
      <span>Loading PDF viewer…</span>
    </div>
  );

  if (!file || !url) return null;

  const src = `${viewerBase}?file=${encodeURIComponent(url)}`;

  return (
    <div className={className} style={{ ...(style || {}), width: '100%', height: '100%' }}>
      <iframe
        title={file?.fileName || file?.name || 'PDF viewer'}
        src={src}
        style={{ width: '100%', height: '100vh', border: 'none' }}
      />
    </div>
  );
}

export { S48PdfFullViewer };
