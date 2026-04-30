# ASInput Testing Checklist

## Pre-Deployment Testing

Use this checklist to verify ASInput is working correctly before deploying to production.

---

## 🧪 Test Phase 1: Environment Setup

### Localhost Configuration
- [ ] vfp-gen running on `http://localhost:3000`
- [ ] awrtc_browser build served on `http://localhost:3001`
- [ ] `.env.local` has `NEXT_PUBLIC_CALLAPP_URL=http://localhost:3001/callapp.html`
- [ ] Both servers are fully loaded (check console for startup logs)

### Console Verification
- [ ] No CORS errors in console
- [ ] No missing dependency warnings
- [ ] RecordingStorage initialized (check callapp.html console logs)

---

## 🎭 Test Phase 2: Authentication & Access Control

### ASInput Page Access
- [ ] Super-user can access `http://localhost:3000/app/asinput` ✅
- [ ] Admin user is NOT redirected (has correct role) ✅
- [ ] Standard user redirects to `/app/home-vfp` (if not admin) ✅
- [ ] Non-authenticated user redirects to home ✅

### Logout Functionality  
- [ ] Logout button works from ASInput page ✅
- [ ] User is redirected to login after logout ✅
- [ ] Re-login allows access again ✅

---

## 📹 Test Phase 3: Video Recording & Storage

### Recording in callapp.html
- [ ] Can record video in callapp.html ✅
- [ ] Recording appears in storage modal ✅
- [ ] Recording metadata displays correctly:
  - [ ] Filename shows ✅
  - [ ] File size shows ✅
  - [ ] Duration shows ✅
  - [ ] Date/time shows ✅

### Orange AI Button
- [ ] Orange AI button (🔮 icon) is visible on each recording ✅
- [ ] Button is clickable (cursor changes) ✅
- [ ] Button does NOT show immediately if RecordingStorage not ready ✅

---

## 🔄 Test Phase 4: Cross-Window Communication

### Window Opening
- [ ] Clicking orange AI button opens new window ✅
- [ ] New window navigates to `http://localhost:3000/app/asinput` ✅
- [ ] No popup blocker warning (or user unblocks it) ✅
- [ ] ASInput page loads fully in new window ✅

### Message Reception
In both console windows, verify:
- [ ] callapp.html console shows: `✅ Recording blob retrieved, size: XXXXX` ✅
- [ ] callapp.html console shows: `📤 Sending video data to ASInput...` ✅
- [ ] callapp.html console shows: `✅ Video data sent to ASInput` ✅
- [ ] ASInput console shows: `📨 Message received from:` ✅
- [ ] ASInput console shows: `🎥 Video received from callapp.html:` ✅

### Error Handling
Test error scenarios:
- [ ] Close ASInput window immediately - callapp.html shows error gracefully ✅
- [ ] Disable popup blocker and try turning it back on - proper error message ✅
- [ ] RecordingStorage fails - error shown to user ✅

---

## 🎥 Test Phase 5: Video Display in ASInput

### Video Card Rendering
- [ ] Video appears as a card in ASInput ✅
- [ ] Card shows all metadata:
  - [ ] Video icon + filename ✅
  - [ ] Duration (MM:SS format) ✅
  - [ ] File size (in KB/MB) ✅
  - [ ] Received timestamp ✅
  - [ ] Recording ID (partial) ✅

### Multiple Videos
- [ ] Send 2-3 videos from callapp.html ✅
- [ ] All videos appear in ASInput list ✅
- [ ] Newest video appears at top ✅
- [ ] Grid layout is responsive ✅

### Empty State
- [ ] When no videos: shows "No videos received yet" message ✅
- [ ] Empty state shows helpful instructions ✅

---

## 🎯 Test Phase 6: Video Management

### Analyze Button
- [ ] "Analyze" button visible on each video ✅
- [ ] Clicking opens modal dialog ✅
- [ ] Modal shows selected video name ✅
- [ ] Modal shows start analysis button ✅

### Video Analysis Flow
- [ ] Click "Start Analysis" ✅
- [ ] Button shows "Processing..." state ✅
- [ ] Modal closes after analysis (or shows results) ✅
- [ ] User sees success message ✅

### Delete Button
- [ ] Delete button (trash icon) visible on each video ✅
- [ ] Clicking shows confirmation dialog ✅
- [ ] Confirming removes video from list ✅
- [ ] Canceling keeps video in list ✅

### Multiple Operations
- [ ] Delete one video - others remain ✅
- [ ] Delete and then analyze another - works correctly ✅

---

## 🎨 Test Phase 7: UI & UX

### Layout
- [ ] Header bar present with title & buttons ✅
- [ ] Gradient background displays correctly ✅
- [ ] Info box shows helpful message ✅
- [ ] Videos displayed in responsive grid ✅
- [ ] Cards have proper shadows/hover effects ✅

### Responsive Design
- [ ] Test on desktop (1920x1080) - 3+ columns ✅
- [ ] Test on tablet (768x1024) - 2 columns ✅
- [ ] Test on mobile (375x667) - 1 column ✅

### Styling Consistency
- [ ] Matches vfp-gen color scheme ✅
- [ ] Matches PromptMaker.js styling patterns ✅
- [ ] Font sizes readable ✅
- [ ] Button colors consistent with app ✅

---

## 🔍 Test Phase 8: Console Logging

### callapp.html Console Should Show
```
🤖 AI Assistant button clicked for recording: [id]
📹 Found recording: [filename]
✅ Recording blob retrieved, size: [size]
🌐 Opening ASInput at: [url]
📤 Sending video data to ASInput...
✅ Video data sent to ASInput
```

### ASInput Console Should Show
```
📨 Message received from: http://localhost:3001
🎥 Video received from callapp.html: {videoData}
✅ Super user confirmed - allowing access to ASInput
🎬 Starting analysis for: [filename]
```

---

## 🛡️ Test Phase 9: Error Scenarios

### Network/Timing Issues
- [ ] If ASInput slow to load: message still arrives ✅
- [ ] If recording retrieval fails: error message shown ✅
- [ ] If network fails: appropriate error feedback ✅

### Data Validation
- [ ] Invalid recording ID: handled gracefully ✅
- [ ] Missing recording metadata: no crash ✅
- [ ] Corrupted blob data: error message shown ✅

### Cross-Origin Issues
- [ ] No CORS errors in console ✅
- [ ] PostMessage works despite different ports (localhost:3000 vs 3001) ✅

---

## 📊 Test Phase 10: Performance

### Loading Time
- [ ] callapp.html loads in < 3 seconds ✅
- [ ] ASInput loads in < 2 seconds ✅
- [ ] Video appears after message received < 1 second ✅

### Memory
- [ ] Sending 5+ videos doesn't cause lag ✅
- [ ] Deleting videos frees memory ✅
- [ ] Closing ASInput window doesn't leave memory leak ✅

### Responsiveness
- [ ] Buttons respond immediately ✅
- [ ] No UI freezing during video reception ✅
- [ ] Scrolling smooth if many videos ✅

---

## ✅ Pre-Production Checklist

Before deploying to production, ensure:

### Code Quality
- [ ] No `console.error` messages in logs ✅
- [ ] No security warnings ✅
- [ ] All imports resolve correctly ✅
- [ ] No commented-out debugging code ✅

### Security
- [ ] PostMessage origin validated (restrict from `'*'`) ✅
- [ ] No sensitive data in console logs ✅
- [ ] Authentication enforced on both sides ✅
- [ ] HTTPS enforced in production URLs ✅

### Documentation
- [ ] ASINPUT_SETUP.md reviewed ✅
- [ ] All TODO comments addressed ✅
- [ ] Production URLs configured ✅
- [ ] Team notified of new feature ✅

### Dependencies
- [ ] All required packages installed ✅
- [ ] No version conflicts ✅
- [ ] recordingStorage available in callapp.html ✅

---

## 🚀 Production Deployment Steps

Once testing complete:

1. **Update Environment Variables**
   ```env
   NEXT_PUBLIC_CALLAPP_URL=https://your-production-callapp-url
   NEXT_PUBLIC_ASINPUT_URL=https://your-production-vfp-url/app/asinput
   ```

2. **Update callapp.html**
   - Change localhost check to use production URL
   - Verify RecordingStorage deployed

3. **Update vfp-gen**
   - Build React for production
   - Update nginx/server configuration if needed
   - Test full flow on staging

4. **Security Hardening**
   - Restrict PostMessage origin
   - Add rate limiting
   - Monitor for errors

5. **Monitoring**
   - Add analytics for button clicks
   - Monitor error rates
   - Track video reception success rate

---

## 📝 Signature

**Tested By:** _________________
**Date:** _________________
**Status:** ☐ PASSED ☐ FAILED
**Notes:** ________________________________________________

---

*Last Updated: April 8, 2024*
*ASInput Implementation v1.0*
