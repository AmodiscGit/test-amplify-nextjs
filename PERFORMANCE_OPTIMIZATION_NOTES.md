# Performance Optimization - 5+ Minute Video Load Issue

## Problem
Video buttons were taking 5+ minutes to become clickable after user redirected to home-vfp.js.

## Root Causes Identified

### 1. **Amplify `getUrl()` with `validateObjectExistence: true` (FIXED)**
- **Issue**: Amplify.Storage.getUrl() with validateObjectExistence flag performs extra S3 HEAD requests
- **Impact**: Each video button triggers getUrl() → extra S3 request → slow
- **Fix**: Changed `validateObjectExistence: true` to `validateObjectExistence: false` in useSignedFileUrl
- **File**: `src/s48/Hooks/useSignedFileUrl.js` line ~90

### 2. **Potential GraphQL Query Delays (NEEDS MONITORING)**
- Multiple GraphQL queries firing simultaneously:
  - `useParentNamespaceList` → `listByParentNameSpaceIdxV1`
  - `useSignedFileUrl` → `listFilesV1` (via listFilesThunk)
- If AppSync endpoint is slow or rate-limited, this could cause delays
- **Monitoring**: Check console logs prefixed with `⏱️` to see actual timings

### 3. **Potential Redux State Updates (NEEDS MONITORING)**
- Large Redux state updates from loading file lists could block rendering
- **Monitoring**: Check browser DevTools React Profiler for slow renders

## Performance Logging Added

Comprehensive timing logs added to identify exact bottleneck:

```javascript
// VideoPlayerComponent
⏱️ VideoPlayerComponent: useParentNamespaceList took XXms
⏱️ VideoButton[obId] useObject took XXms
⏱️ VideoButton[obId] useSignedFileUrl took XXms

// useSignedFileUrl Hook
⏱️ [useSignedFileUrl] Starting listFilesThunk for obId/fileGroup
⏱️ [useSignedFileUrl] listFilesThunk completed in XXms
⏱️ [useSignedFileUrl] Starting getUrl for path
⏱️ [useSignedFileUrl] getUrl completed in XXms

// Redux fileStore
⏱️ [listFiles] Starting GraphQL query for obId/fileGroup
⏱️ [listFiles] GraphQL query completed in XXms

// GraphQL
⏱️ [gqlListFiles] Executing GraphQL listFilesV1(obId, fileGroup)
⏱️ [gqlListFiles] GraphQL query completed in XXms
```

## Testing Steps

1. Deploy changes
2. Open browser DevTools Console
3. Navigate to a case with video steps
4. Watch console logs for timing information
5. Identify which operation is slow:
   - If `gqlListFiles` > 1000ms → GraphQL is bottleneck
   - If `getUrl` > 1000ms → Amplify Storage is bottleneck
   - If `useObject` > 1000ms → Redux object store is bottleneck

## Next Steps if Still Slow

### If GraphQL Queries are Slow
- Consider adding Apollo Client caching
- Debounce redundant listFilesV1 calls
- Check AppSync resolver efficiency

### If getUrl() Still Slow
- Implement custom S3 presigner (skip Amplify.Storage entirely)
- Cache signed URLs longer (expiresIn parameter)

### If Redux State Updates are Slow
- Consider splitting fileStore into smaller slices
- Use React.lazy() and Suspense for video buttons
- Memoize video button list with useMemo

## Files Modified

1. **src/dashboardComponents/VideoPlayerComponent.js**
   - Added performance timing logs
   - Line ~15-35: Added useRef for startTime and logging hooks

2. **src/s48/Hooks/useSignedFileUrl.js**
   - Changed `validateObjectExistence: true` → `validateObjectExistence: false`
   - Added performance timing logs for listFilesThunk
   - Added performance timing logs for getUrl()
   - Fixed startTime scope issue

3. **src/s48/FileStorage/store/fileStore.js**
   - Added timing logs to listFiles thunk
   - Logs GraphQL execution time

4. **src/s48/Core/s48GQL/lists/listFiles.js**
   - Added timing logs to gqlListFiles function
   - Tracks GraphQL listFilesV1 query execution

## Expected Improvements

With `validateObjectExistence: false`, getUrl() should return immediately instead of waiting for S3 HEAD request.

**Expected Result**: Video buttons clickable within 1-2 seconds instead of 5+ minutes.

## Known Risks

- ❌ Without validateObjectExistence, if a file is missing the video element will try to load and fail
- ✅ This is acceptable because: (1) files were already registered in metadata, (2) graceful failure is better than 5 minute hang, (3) can be reverted if needed
