# Video Reporting System - Implementation Guide

## Overview
Complete video reporting and content moderation system for VFP Studio. Allows users to report inappropriate videos, auto-hides videos when thresholds are met, and provides admins with a full moderation dashboard.

## Architecture

### Data Model
```
AMO.USER.VFP.CASE.STEP (Video Step)
└─ AMO.USER.VFP.CASE.STEP.REPORT (Video Report)
   ├── reason: enum [sensitive_content, privacy_violation, inappropriate, incorrect_info, other]
   ├── description: string (optional)
   ├── reporterId: string (UUID of reporter)
   ├── reporterEmail: string (auto-filled from user.email)
   ├── reporterName: string (auto-filled from user.name)
   ├── status: enum [OPEN, IN_REVIEW, RESOLVED]
   ├── reportedAt: timestamp
   ├── adminAction: string (logged by admin when resolving)
   ├── resolvedBy: string (admin user ID)
   └── resolvedAt: timestamp
```

### Configuration
Located in `config/api.js`:
```javascript
VIDEO_REPORT_CONFIG = {
  SERIOUS_REPORT_THRESHOLD: 3,        // Reports needed to auto-hide (serious reasons)
  TOTAL_REPORT_THRESHOLD: 5,           // Reports needed to auto-hide (any reason)
  SERIOUS_REASONS: ['sensitive_content', 'privacy_violation']
}
```

## Components

### 1. ReportVideoModal (`src/s48ReactComponents/ReportVideoModal.js`)
Modal dialog for users to report videos from the video player.

**Features:**
- Dropdown reason selection
- Optional description field
- Auto-filled reporter email
- Anonymity notice (uploader won't see reporter identity)
- Error/success feedback
- Requires authentication

**Usage in VideoPlayerComponent:**
```javascript
<ReportVideoModal
  open={reportModalOpen}
  onClose={() => setReportModalOpen(false)}
  videoStep={currentVideo}
  currentUser={user}
  onReportSubmitted={handleReportSubmit}
/>
```

### 2. VideoPlayerComponent (`src/dashboardComponents/VideoPlayerComponent.js`)
Updated to include Report button and modal integration.

**Changes:**
- Added Report flag button (top-right of video player)
- Imported and integrated ReportVideoModal
- Added `handleReportSubmit()` to create reports via service

### 3. Admin Reports Dashboard (`pages/app/admin/reports.js`)
Full moderation dashboard at `/app/admin/reports`.

**Features:**
- Summary cards (open, in review, resolved counts)
- Sortable tables by status
- View report details (reason, description, reporter email, timestamps)
- Resolve reports with required admin action logging
- Delete reports
- Auto-hide video directly with notification to uploader
- Requires admin ability (`manage:All`)

**Access:**
- Only users with `manage:All` ability can view
- Protected by `AuthGuard`

## Services

### videoReportService.js
Core business logic for report management.

**Exported Functions:**

#### `createVideoReport(params)`
Creates a new report and checks auto-hide threshold.
```javascript
await createVideoReport({
  videoStepId: 'xxx',
  reason: 'privacy_violation',
  description: 'Person identifiable',
  reporterId: userId,
  reporterEmail: user.email,
  reporterName: user.name,
  objectFunctions: objectFunctions
});
```

#### `checkAutoHideThreshold(reports)`
Determines if video should be hidden based on reports.
```javascript
const { shouldHide, reason } = checkAutoHideThreshold(reports);
```

#### `autoHideVideo(params)`
Hides video and sends notification to uploader.
```javascript
await autoHideVideo({
  videoStep: videoObj,
  autoHideReason: 'Auto-hidden: 3 serious reports',
  uploaderUser: uploaderObj,
  objectFunctions: objectFunctions
});
```

#### `checkAndAutoHideIfThresholdMet(params)`
Called after each report creation to check thresholds.
Automatically hides video if threshold is met.

#### `resolveReport(params)`
Marks report as resolved with admin action logged.
```javascript
await resolveReport({
  report: reportObj,
  adminAction: 'Video hidden',
  adminId: adminUserId,
  objectFunctions: objectFunctions
});
```

#### `getReportReasons()`
Returns configured report reasons for dropdowns.

## User Flow

### Reporter's Flow
1. User viewing video clicks **Report** button (flag icon)
2. Modal opens showing video title
3. User selects reason from dropdown
4. User optionally adds description
5. User submits report
6. System shows success message
7. Report is created and auto-hide threshold is checked

### Admin's Flow
1. Admin navigates to `/app/admin/reports`
2. Dashboard shows summary and report tables
3. Admin clicks **Review** on a report
4. Dialog opens with report details (auto-anonymized)
5. Admin describes action taken
6. Admin clicks **Mark Resolved**
7. Report status changes to RESOLVED
8. Admin can delete reports or hide videos directly

### Auto-Hide Flow
1. User submits report for video
2. Service checks all reports for that video
3. If **3+ serious reports** OR **5+ total reports** reached:
   - Video status set to HIDDEN
   - `hiddenAt` and `hideReason` recorded
   - Uploader notified via email
4. Video no longer appears in video player list

## Integration Checklist

- [x] Config variables added (`VIDEO_REPORT_CONFIG`)
- [x] Report service created (`videoReportService.js`)
- [x] Modal component created (`ReportVideoModal.js`)
- [x] Video player updated with report button
- [x] Admin dashboard created (`/app/admin/reports`)
- [x] Auto-hide logic implemented
- [ ] Email notification service integration (TODO - placeholder only)
- [ ] Test reporting workflow end-to-end
- [ ] Test admin dashboard functionality
- [ ] Verify auto-hide triggers correctly
- [ ] Test uploader email notification

## Testing Guide

### 1. Report Creation
```
1. Navigate to home-vfp.js with a case
2. Play a video
3. Click Report button (flag icon)
4. Select reason and optionally add description
5. Click "Submit Report"
6. Verify success message
7. Check S48 backend for new AMO.USER.VFP.CASE.STEP.REPORT object
```

### 2. Admin Dashboard
```
1. Navigate to /app/admin/reports
2. Verify you see report(s) from step 1
3. Click "Review" on report
4. Add admin action and click "Mark Resolved"
5. Verify report moves to "Resolved" section
```

### 3. Auto-Hide Threshold
```
1. Create 3 reports with "Privacy violation" reason on same video
2. After 3rd report, video should auto-hide
3. Verify video step status = HIDDEN
4. Verify uploader gets email notification
5. Verify video no longer shows in video player list
```

### 4. Reporter Anonymity
```
1. Create report
2. Go to admin dashboard
3. Verify reporter email is visible to admin
4. Have uploader check video - verify they don't see reporter info
```

## Email Notification (Future Enhancement)

Currently, the auto-hide email is logged but not sent. To implement:

1. Set up email service (AWS SES, SendGrid, etc.)
2. Uncomment and update the fetch call in `sendAutoHideNotification()`:
```javascript
const response = await fetch('/api/send-email', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    to: uploaderEmail,
    template: 'video-auto-hidden',
    data: {
      uploaderName,
      videoTitle,
      reason,
      supportUrl: 'https://vfp-studio.com/support'
    }
  })
});
```

3. Create backend API endpoint `/api/send-email` to send emails

## Security Notes

- **Reporter Anonymity**: Reporter email only visible to admins via backend
- **Authorization**: Only authenticated users can report
- **Admin Only**: Only users with `manage:All` ability can access `/app/admin/reports`
- **Audit Trail**: All actions logged with timestamps and user IDs
- **Notification**: Uploader gets email about their video being hidden

## Files Created/Modified

**Created:**
- `src/services/videoReportService.js` - Report business logic
- `src/s48ReactComponents/ReportVideoModal.js` - Report form modal
- `pages/app/admin/reports.js` - Admin moderation dashboard

**Modified:**
- `config/api.js` - Added VIDEO_REPORT_CONFIG
- `src/dashboardComponents/VideoPlayerComponent.js` - Added report button

**Updated Files Should Import:**
- `objectFunctions` from `src/s48/Core/objectFunctions`
- `useAuth()` from `src/s48/Hooks/useAuth`
- `useAbility()` from `@casl/react`

## Next Steps

1. Test the reporting workflow end-to-end
2. Implement email notifications
3. Add verification status checks (medical verification)
4. Add upload checklist before allowing video uploads
5. Implement metadata stripping for uploaded videos
