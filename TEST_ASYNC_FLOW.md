# Testing Async Transcription Flow

## Architecture Summary
✅ **Frontend → S3:** Direct upload via presigned URL (bypasses gateway)
✅ **Frontend → Lambda:** Queue job via `/queue-transcription` endpoint (returns immediately)
✅ **Lambda → SQS:** Job enqueued for async processing
✅ **SQS → Worker Lambda:** Auto-triggered when messages arrive
✅ **Worker → S3:** Status updates stored as JSON (`jobs/{jobId}/status.json`)
✅ **Frontend → Lambda:** Poll `/transcription-status/{jobId}` every 2 seconds until complete

## Pre-Test Checklist

- [x] Main Lambda deployed: CodeSha256 `w8MZHCe/I3Mg+NcQY2nRvce6aljZ+mlnl7prGWJsNn4=`
- [x] Worker Lambda created and deployed
- [x] SQS queue created: `vfp-transcription-jobs`
- [x] SQS event source mapping created (auto-triggers worker)
- [x] API health check passed: All 6 endpoints live
  - `/perplexity`
  - `/analyze-transcript`
  - `/transcribe` (deprecated)
  - `/presign-upload` (new)
  - `/queue-transcription` (new)
  - `/transcription-status/{jobId}` (new)

## Test Procedure

### Step 1: Browser Preparation
```bash
# Hard refresh browser to clear cache
Cmd + Shift + R
```

### Step 2: Upload Large Video File (403MB+)
1. Navigate to VFP Studio app
2. Click "Upload Video" 
3. Select a 403MB+ video file
4. Monitor browser console (F12 → Console tab)

### Step 3: Console Output Expected
You should see log messages like:
```
✓ Video file detected. Extracting audio from video...
✓ Audio extracted successfully. New file size: 45237120 bytes
Requesting presigned S3 upload URL from Lambda...
✓ Got presigned URL, S3 key: public/CASE123/AUDIO/1234567890-extracted-audio.mp3
Uploading audio directly to S3...
✓ Audio uploaded to S3 successfully
Queuing transcription job...
✓ Transcription queued with jobId: a1b2c3d4-e5f6-47g8-h9i0-j1k2l3m4n5o6
✓ Audio file saved to S3: public/CASE123/AUDIO/1234567890-extracted-audio.mp3
Polling for transcription completion...
Transcription status: queued... (0s)
Transcription status: processing... (2s)
Transcription status: processing... (4s)
[... every 2 seconds until completion ...]
✓ Transcription completed
```

### Step 4: Monitor CloudWatch Logs (if polling takes >30 seconds)

**Main Lambda Logs:**
```bash
aws logs tail /aws/lambda/vfp-api-proxy --follow --region eu-west-3
```
Should show:
- `POST /queue-transcription` - Job queued to SQS
- Job status JSON written to S3

**Worker Lambda Logs:**
```bash
aws logs tail /aws/lambda/vfp-transcription-worker --follow --region eu-west-3
```
Should show:
- `Processing job {jobId}`
- `Updating job status: processing`
- `Submitting transcription to AssemblyAI`
- `Polling AssemblyAI for completion`
- `Transcription completed: {duration}s`
- `Updating job status: completed`
- `SQS message deleted`

### Step 5: Verify S3 Job Status Files
```bash
# List all jobs
aws s3 ls s3://vfp-studio-storage-prod/jobs/ --recursive --region eu-west-3

# Check a specific job status
aws s3 cp s3://vfp-studio-storage-prod/jobs/{jobId}/status.json - | jq '.'
```

Expected output:
```json
{
  "jobId": "a1b2c3d4-e5f6-47g8-h9i0-j1k2l3m4n5o6",
  "status": "completed",
  "s3Key": "public/CASE123/AUDIO/1234567890-extracted-audio.mp3",
  "caseId": "CASE123",
  "fileName": "extracted-audio.mp3",
  "text": "The patient presented with...",
  "completedAt": "2024-01-15T10:30:45.123Z"
}
```

## Expected Results

### Success Case (403MB Video)
- **Total time:** 30-90 seconds (depends on AssemblyAI processing)
- **Sequence:**
  1. Audio extracted from video (2-5 seconds)
  2. Audio converted to MP3 (1-3 seconds)
  3. S3 upload completes (2-5 seconds)
  4. Job queued, returns immediately (1 second)
  5. Frontend polls every 2 seconds
  6. Worker processes transcription (20-60 seconds via AssemblyAI)
  7. Frontend displays transcript

### NO More 503 Errors
- ✅ Gateway timeout eliminated (return jobId immediately)
- ✅ Lambda processes in background (900s timeout available)
- ✅ No more 29-35 second race condition

## Troubleshooting

### Issue: "ResourceNotFoundException" on `/queue-transcription`
**Fix:** Check if SQS queue exists
```bash
aws sqs list-queues --region eu-west-3 | grep vfp-transcription-jobs
```

### Issue: Polling returns 404 for jobId
**Cause:** Status file not created in S3
**Fix:** Check if main Lambda saved status:
```bash
aws s3 ls s3://vfp-studio-storage-prod/jobs/ --recursive --region eu-west-3
```

### Issue: Polling times out after 20 minutes
**Cause:** Worker Lambda not processing or AssemblyAI failed
**Fix:** Check worker logs:
```bash
aws logs tail /aws/lambda/vfp-transcription-worker --follow --region eu-west-3 \
  --start-time 10m ago
```

### Issue: SQS messages not being processed
**Cause:** Event source mapping not configured
**Fix:** Create mapping:
```bash
aws lambda create-event-source-mapping \
  --event-source-arn arn:aws:sqs:eu-west-3:333612100454:vfp-transcription-jobs \
  --function-name vfp-transcription-worker \
  --enabled true \
  --batch-size 5 \
  --region eu-west-3
```

## Rollback Plan

If async flow has issues, rollback to sync flow:
```bash
# Checkout previous commit
cd /Users/adgandhe/Documents/GitHub/VFP
git checkout CHECKPOINT-SYNC-TRANSCRIPTION vfp-api-lambda/

# Redeploy main Lambda
cd vfp-api-lambda
zip -r function.zip index.js node_modules/ package.json package-lock.json
aws lambda update-function-code --function-name vfp-api-proxy \
  --zip-file fileb://function.zip --region eu-west-3
```

## Key AWS Resources

| Resource | Value |
|----------|-------|
| API Gateway | `https://64918wqp1e.execute-api.eu-west-3.amazonaws.com/prod` |
| Main Lambda | `vfp-api-proxy` (CodeSha256: `w8MZHCe/I3Mg+NcQY2nRvce6aljZ+mlnl7prGWJsNn4=`) |
| Worker Lambda | `vfp-transcription-worker` |
| SQS Queue | `vfp-transcription-jobs` |
| S3 Bucket | `vfp-studio-storage-prod` |
| Job Status Path | `jobs/{jobId}/status.json` |
| Region | `eu-west-3` |
