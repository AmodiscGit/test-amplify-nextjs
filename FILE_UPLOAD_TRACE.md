# File Upload Flow: Where Objects Are Saved

## Complete Flow for Audio/Video File Uploads

### 1. **home.js** - Initial File Selection

#### Audio File Upload Handler (Line 419-496)
```javascript
const handleAudioFileChange = async (e) => {
  const file = e.target.files?.[0];
  
  // 1. Transcribe the audio
  const transcribedText = await transcribeAudio(file);
  
  // 2. Save transcript to S48 backend
  const savedObj = await saveTranscriptToS48(transcribedText, file.name, caseObjectId, userId);
  
  // 3. Create audio file object for non-video files
  if (!isVideoFile(file)) {
    const audioFileResult = await saveAudioFileToS48(file, caseObjectId, userId);
    setUploadingAudioObjectId(audioFileResult?.obId);  // ← Store the object ID
  }
};
```

---

### 2. **Audio File Service** - Creates the Object

#### src/services/s48AudioFileService.js (Line 18-70)
```javascript
export const saveAudioFileToS48 = async (file, caseObjectId, userId) => {
  // Step 1: CREATE the object in S48
  const audioObj = await objectFunctions.createEmptyObjectV2({
    parentId: caseObjectId,
    nameSpace: 'AMO.USER.VFP.CASE.AUDIO',  // ← Object type
    name: `Audio - ${file.name}...`,
    siloA: `caseObjectId:${caseObjectId}`,
    siloB: `userId:${userId}`,
    // ... other silos ...
  });

  // Step 2: SET properties on the object
  audioObj.fileName = file.name;
  audioObj.fileSize = file.size.toString();
  audioObj.fileType = file.type || 'audio/mp3';
  audioObj.createdAt = new Date().toISOString();

  // Step 3: SAVE the object to S48 backend
  store.dispatch(objectFunctions.saveObject({ object: audioObj }));
  // ↑ Uses same flow as saveObject.js (see SAVE_OBJECT_TRACE.md)

  return {
    audioObject: audioObj,
    obId: audioObj.obId,  // ← Return the object ID for next step
  };
};
```

---

### 3. **React Hook** - Initiates File Upload (Lines 725-742)

#### src/s48/Hooks/useFiles.js
```javascript
// In home.js effect (Line 725)
useEffect(() => {
  if (uploadingAudioObjectId && audioFile) {
    // Initialize file list in state
    audioFilesHook.refresh();
    
    // TRIGGER the file upload process
    audioFilesHook.uploadFiles([audioFile]);
    // ↑ Calls initiateUploadProcessor Redux thunk
  }
}, [uploadingAudioObjectId, audioFile]);
```

The `uploadFiles` hook action:
```javascript
const uploadFiles = useCallback(
  filesToUpload => {
    return dispatch(
      initiateUploadProcessor({ 
        object: { obId },
        propMetaData: { key: fileGroup },  // e.g., 'AUDIO' or 'VIDEO'
        files: filesToUpload
      })
    );
  },
  [dispatch, obId, fileGroup]
);
```

---

### 4. **File Store** - Manages Upload Process

#### src/s48/FileStorage/store/fileStore.js (Line 23-57)
```javascript
export const initiateUploadProcessor = createAsyncThunk(
  `fileStore/initiateUploadProcessor`,
  async (params, { dispatch }) => {
    const { object, propMetaData } = params;
    const processorId = `${object.obId}|${propMetaData.key.toUpperCase()}`;
    
    // Create upload processor for this object
    const processor = new FileStoreUploadProcessor(params);
    
    // START the upload
    processor.startUpload();
    
    return { processorId, processor };
  }
);
```

---

### 5. **Upload Processor** - Uploads to AWS & Saves to S48

#### src/s48/FileStorage/store/fileStoreProcessor.js

**Step 1: Upload to AWS S3** (Line 25-75)
```javascript
startUpload = async () => {
  const fileGroup = this.fileGroup.replace(' ', '').toUpperCase();
  const listKey = `${this.object.obId}/${fileGroup}`;
  
  for (const file of this.processingList) {
    await this.upload(file);
  }
};

upload = async file => {
  const timeStamp = Date.now();
  const fileKeyName = `${timeStamp}-${file.name...}`;
  const fileGroup = this.fileGroup.replace(' ', '').toUpperCase();
  
  // Build S3 key: obId/AUDIO/filename
  const key = `${this.object.obId}/${fileGroup}/${fileKeyNameLowered}`;
  
  file['key'] = key;
  file['group'] = fileGroup;
  file['parentId'] = this.object.obId;
  
  // UPLOAD to AWS S3
  const uploadResult = await this.client.files.uploadFileRaw(key, file);
  console.log(`Upload done`, uploadResult);
  
  // SAVE file metadata to S48 backend
  this.dispatch(fileComplete({ 
    obId: this.object.obId, 
    listKey: listKey, 
    fileInfo: file 
  }));
};
```

---

### 6. **File Store Thunk** - Saves File Metadata to S48

#### src/s48/FileStorage/store/fileStore.js (Line 88-110)
```javascript
export const fileComplete = createAsyncThunk(
  `fileStore/fileComplete`, 
  async (params, { dispatch }) => {
    // Mark as waiting for save
    dispatch(setCompleteWaiting({ fileListKey: params.listKey, status: true }));
    
    // SAVE FILE METADATA to S48 backend
    const result = await gqlAPI.gqlAPIAddFileToObject(params.fileInfo);
    
    return {
      listKey: params.listKey,
      result: result
    };
  }
);
```

---

### 7. **GraphQL Mutation** - Saves to Backend Database

#### src/s48/Core/s48GQL/mutations/addFileToObject.js (Line 1-50)
```javascript
export const gqlAddFileToObject = async fileInfo => {
  const awsBucket = awsmobile.aws_user_files_s3_bucket;
  const awsRegion = awsmobile.aws_user_files_s3_bucket_region;
  
  // Build mutation with file metadata
  const addFileToObjectMutation = `mutation addFileToObjectMutation {
    addFileToObjectV1(fileUploadInfo: {
      awsRegion: "${awsRegion}",
      awsBucket: "${awsBucket}",
      fileKey: "${fileInfo.key}",           // ← S3 key where file lives
      fileContentType: "${fileInfo.type}",
      fileGroup: "${fileInfo.group}",       // ← AUDIO or VIDEO
      fileLastMod: "${fileInfo.lastModified}",
      fileName: "${fileInfo.name}",
      fileSize: "${fileInfo.size}",
      parentId: "${fileInfo.parentId}"      // ← Links to audio/video object
    }) {
      statusCode
      fileInfo { ... }
    }
  }`;
  
  let response = await executeMutation(addFileToObjectMutation, 'addFileToObjectV1');
  return response;
};
```

---

## Complete Flow Diagram

```
home.js (handleAudioFileChange)
  ↓
1. transcribeAudio() - transcribe audio file
  ↓
2. saveTranscriptToS48() - save transcript to backend
  ↓
3. saveAudioFileToS48(file, caseObjectId, userId)
   └─ Create audio object in S48 with:
      - namespace: AMO.USER.VFP.CASE.AUDIO
      - parentId: caseObjectId
      - props: fileName, fileSize, fileType, createdAt
   └─ dispatch(objectFunctions.saveObject()) - Save object
   └─ Return audioObject.obId
  ↓
4. setUploadingAudioObjectId(obId) - Store ID in state
  ↓
5. useEffect() triggers when uploadingAudioObjectId changes
   └─ audioFilesHook.uploadFiles([audioFile])
   └─ dispatch(initiateUploadProcessor) Redux thunk
  ↓
6. FileStoreUploadProcessor.startUpload()
   └─ For each file: this.upload(file)
      ├─ Build S3 key: obId/AUDIO/filename
      ├─ Upload to AWS S3: client.files.uploadFileRaw(key, file)
      └─ dispatch(fileComplete({ fileInfo: file }))
  ↓
7. fileComplete Redux thunk
   └─ gqlAPI.gqlAPIAddFileToObject(fileInfo)
  ↓
8. gqlAddFileToObject() - Execute GraphQL mutation
   └─ Build addFileToObjectV1 mutation with:
      - fileKey: S3 path (obId/AUDIO/filename)
      - parentId: the audio object ID
      - fileName, fileSize, fileType, etc.
   └─ executeMutation() sends to backend
  ↓
9. Backend receives mutation and:
   ├─ Validates file exists in S3
   ├─ Creates file record in database
   ├─ Links file to parent audio object
   └─ Returns file metadata
  ↓
10. Redux state updated with file list
```

---

## Summary: Where Objects Are Saved

| Step | Location | What's Saved | How |
|------|----------|-------------|-----|
| 1 | **saveAudioFileToS48()** | Audio metadata object | `dispatch(objectFunctions.saveObject())` → saveObject.js → GraphQL mutation |
| 2 | **AWS S3** | Actual file bytes | `client.files.uploadFileRaw()` |
| 3 | **gqlAddFileToObject()** | File metadata link | `addFileToObjectV1` GraphQL mutation to backend database |

---

## Key Files Summary

| File | Purpose | Key Method |
|------|---------|-----------|
| [home.js](pages/app/home.js#L419) | Triggers file upload flow | `handleAudioFileChange()` |
| [s48AudioFileService.js](src/services/s48AudioFileService.js#L18) | Creates audio object in S48 | `saveAudioFileToS48()` |
| [useFiles.js](src/s48/Hooks/useFiles.js) | React hook for file operations | `uploadFiles()` |
| [fileStore.js](src/s48/FileStorage/store/fileStore.js#L23) | Redux thunk for upload | `initiateUploadProcessor()` |
| [fileStoreProcessor.js](src/s48/FileStorage/store/fileStoreProcessor.js#L25) | Orchestrates S3 + S48 save | `startUpload()`, `upload()` |
| [addFileToObject.js](src/s48/Core/s48GQL/mutations/addFileToObject.js#L4) | GraphQL mutation | `gqlAddFileToObject()` |

---

## Video Upload Flow

Video uploads are similar but use [home.js handleVideoInputChange()](pages/app/home.js#L598) and the `VIDEO` file group instead of `AUDIO`. They create objects in namespace `AMO.USER.VFP.CASE.STEP`.
