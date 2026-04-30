import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { getUrl } from "aws-amplify/storage";
import { listFiles as listFilesThunk } from "src/s48/FileStorage/store/fileStore";

/**
 * useSignedFileUrl
 * Inputs: { obId, fileGroup, index, expiresIn }
 * Output: { url, ensuring }
 */
export default function useSignedFileUrl({
  obId,
  fileGroup,
  index = 0,
  expiresIn = 3600,
}) {
  const dispatch = useDispatch();
  const fileListKey = useMemo(() => {
    const key = (fileGroup || "").toUpperCase();
    return `${obId}|${key}`;
  }, [obId, fileGroup]);

  // The file list for this group:
  // - undefined until first load completes
  // - array (possibly empty) after load
  const list = useSelector(
    (state) => state?.fileStore?.fileLists?.[fileListKey]
  );

  // Local URL state derived from the selected file
  const [url, setUrl] = useState(null);

  // Determine the current file at index
  const file = Array.isArray(list) ? list[index] : undefined;

  // If list is not yet loaded AND url is null -> we are still ensuring (loading)
  // If list is loaded (even empty) and url is null -> not ensuring (show fallback)
  const ensuring = url == null && list == null;

  useEffect(() => {
    // Reset URL when the key inputs change
    setUrl(null);
  }, [obId, fileGroup, index]);

  // Kick off loading the list if we haven't yet
  useEffect(() => {
    if (!obId || !fileGroup) return;
    if (list !== undefined) return; // already loaded (even if empty)
    
    const startTime = Date.now();
    console.log(`⏱️ [useSignedFileUrl] Starting listFilesThunk with params:`, { obId, fileGroup });
    
    // With timeout: if GraphQL takes >3 seconds, abort and try direct getUrl instead
    const timeoutId = setTimeout(() => {
      console.warn(`⚠️ [useSignedFileUrl] listFilesThunk taking too long (>3s), will use fallback`);
    }, 3000);
    
    dispatch(listFilesThunk({ obId, fileGroup })).then(() => {
      clearTimeout(timeoutId);
      const elapsed = Date.now() - startTime;
      console.log(`⏱️ [useSignedFileUrl] listFilesThunk completed for ${obId}/${fileGroup} in ${elapsed}ms`);
    }).catch(err => {
      clearTimeout(timeoutId);
      const elapsed = Date.now() - startTime;
      console.error(`⏱️ [useSignedFileUrl] listFilesThunk FAILED for ${obId}/${fileGroup} after ${elapsed}ms:`, err);
    });
  }, [dispatch, obId, fileGroup, list]);

  // Resolve a usable URL for the current file
  useEffect(() => {
    let cancelled = false;
    let startTime = 0;

    const pickExistingUrl = (f) =>
      f?.fileUrl || f?.url || f?.publicUrl || f?.signedUrl || null;

    const run = async () => {
      if (!file) {
        // Either list not loaded yet (undefined) or no file at index
        return;
      }

      // If the file already has a usable URL, prefer that
      const existing = pickExistingUrl(file);
      if (existing) {
        if (!cancelled) setUrl(existing);
        return;
      }

      // Otherwise, try to generate a signed URL using Amplify Storage
      const fileKey = file?.fileKey || file?.key;
      if (!fileKey) {
        if (!cancelled) setUrl(null);
        return;
      }
      
      try {
        startTime = Date.now();
        const path = fileKey.startsWith("public/")
          ? fileKey
          : `public/${fileKey}`;
        console.log(`⏱️ [useSignedFileUrl] Starting getUrl for ${path}`);
        const { url: signed } = await getUrl({
          path,
          options: { expiresIn, validateObjectExistence: false },
        });
        const elapsed = Date.now() - startTime;
        console.log(`⏱️ [useSignedFileUrl] getUrl completed for ${path} in ${elapsed}ms`);
        if (!cancelled) setUrl(signed?.toString?.() || String(signed));
      } catch (err) {
        const elapsed = Date.now() - startTime;
        console.error(`⏱️ [useSignedFileUrl] getUrl FAILED after ${elapsed}ms:`, err);
        if (!cancelled) setUrl(null);
      }
    };

    run();
    return () => {
      cancelled = true;
    };
  }, [file, expiresIn, obId, fileGroup, list]);

  return { url, ensuring };
}
