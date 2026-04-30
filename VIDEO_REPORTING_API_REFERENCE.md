# Video Reporting System - Integration Points & API Reference

## Quick Integration Reference

### 1. Report Creation Flow

**Trigger Point:** User clicks Report button in VideoPlayerComponent

**Code Path:**
```
VideoPlayerComponent.handleReportClick()
    ↓
ReportVideoModal.handleSubmit()
    ↓
VideoPlayerComponent.handleReportSubmit()
    ↓
videoReportService.createVideoReport()
    ↓
S48 creates AMO.USER.VFP.CASE.STEP.REPORT object
    ↓
videoReportService.checkAndAutoHideIfThresholdMet()
    ↓
Auto-hide if thresholds met (3 serious OR 5 total)
```

### 2. Report Service API

#### Creating a Report
```javascript
import { createVideoReport } from 'src/services/videoReportService';

const report = await createVideoReport({
  videoStepId: videoStep.obId,
  reason: 'privacy_violation', // from dropdown
  description: 'Person identifiable in video',
  reporterId: user.id,
  reporterEmail: user.email,
  reporterName: user.name,
  objectFunctions: objectFunctions // from S48
});
```

#### Getting Reports for a Video
```javascript
import { getVideoReports } from 'src/services/videoReportService';

const reports = getVideoReports({
  videoStepId: videoStep.obId,
  useParentNamespaceList: useParentNamespaceList // React hook
});
```

#### Checking Auto-Hide Threshold
```javascript
import { checkAutoHideThreshold } from 'src/services/videoReportService';

const { shouldHide, reason } = checkAutoHideThreshold(reports);

if (shouldHide) {
  console.log('Auto-hide triggered:', reason);
  // reason: "Auto-hidden: 3 serious reports..." or "Auto-hidden: 5 total reports..."
}
```

#### Resolving a Report (Admin Only)
```javascript
import { resolveReport } from 'src/services/videoReportService';

const resolvedReport = await resolveReport({
  report: reportObject,
  adminAction: 'Video hidden due to privacy violations',
  adminId: adminUser.id,
  objectFunctions: objectFunctions
});
```

#### Hiding Video Directly
```javascript
import { autoHideVideo } from 'src/services/videoReportService';

await autoHideVideo({
  videoStep: videoStepObject,
  autoHideReason: 'Admin decision: manual hide',
  uploaderUser: uploaderUserObject, // needs .email property
  objectFunctions: objectFunctions
});

// Video will be:
// - Set to status: 'HIDDEN'
// - Marked with hiddenAt timestamp
// - hideReason stored
// - Uploader notified (logged to console, ready for email)
```

### 3. React Component Integration

#### Adding Report Modal to Component
```javascript
import ReportVideoModal from 'src/s48ReactComponents/ReportVideoModal';
import { useAuth } from 'src/s48/Hooks/useAuth';
import { createVideoReport } from 'src/services/videoReportService';
import objectFunctions from 'src/s48/Core/objectFunctions';

export function MyVideoComponent({ videoStep }) {
  const { user } = useAuth();
  const [reportModalOpen, setReportModalOpen] = useState(false);

  const handleReportSubmit = async (reportData) => {
    await createVideoReport({
      ...reportData,
      objectFunctions
    });
    setReportModalOpen(false);
  };

  return (
    <>
      <button onClick={() => setReportModalOpen(true)}>
        Report Video
      </button>

      <ReportVideoModal
        open={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        videoStep={videoStep}
        currentUser={user}
        onReportSubmitted={handleReportSubmit}
      />
    </>
  );
}
```

### 4. Admin Dashboard Access

**Route:** `/app/admin/reports`

**Requirements:**
- Must be authenticated (AuthGuard)
- Must have `manage:All` ability (enforced in component)

**Features:**
- View all reports by status
- Resolve reports with action logging
- Delete reports
- Hide videos directly

### 5. Configuration

**File:** `config/api.js`

```javascript
const VIDEO_REPORT_CONFIG = {
  // Thresholds (adjust these values as needed)
  SERIOUS_REPORT_THRESHOLD: 3,    // Reports of serious issues to hide
  TOTAL_REPORT_THRESHOLD: 5,      // Total reports to hide

  // Reasons shown in dropdown
  REPORT_REASONS: [
    { value: 'sensitive_content', label: 'Sensitive/Identifiable content' },
    { value: 'privacy_violation', label: 'Privacy violation (faces, names, voices)' },
    { value: 'inappropriate', label: 'Inappropriate/Graphic content' },
    { value: 'incorrect_info', label: 'Factually incorrect information' },
    { value: 'other', label: 'Other (please describe)' }
  ],

  // Which reasons count toward serious threshold
  SERIOUS_REASONS: ['sensitive_content', 'privacy_violation']
};
```

**Usage:**
```javascript
import { VIDEO_REPORT_CONFIG } from 'config/api';

// Get reasons for dropdown
const reasons = VIDEO_REPORT_CONFIG.REPORT_REASONS;

// Check if a reason is serious
const isSerious = VIDEO_REPORT_CONFIG.SERIOUS_REASONS.includes(reason);

// Get thresholds
const threshold = VIDEO_REPORT_CONFIG.SERIOUS_REPORT_THRESHOLD;
```

### 6. Data Model Details

#### Report Object Properties
```javascript
{
  obId: "uuid",
  nameSpace: "AMO.USER.VFP.CASE.STEP.REPORT",
  parentId: "videoStepId",
  
  // User info (visible to admin)
  reporterId: "userId",
  reporterEmail: "user@example.com",
  reporterName: "John Doe",
  
  // Report content
  reason: "privacy_violation",
  description: "Optional detailed description",
  
  // Status tracking
  status: "OPEN", // or "IN_REVIEW", "RESOLVED"
  reportedAt: "2026-01-15T10:30:00Z",
  
  // Admin action (when resolved)
  adminAction: "Video hidden and warning issued",
  resolvedBy: "adminUserId",
  resolvedAt: "2026-01-15T11:45:00Z"
}
```

#### Video Step Properties (Updated by auto-hide)
```javascript
{
  obId: "videoStepId",
  nameSpace: "AMO.USER.VFP.CASE.STEP",
  title: "Main Video",
  
  // Added when auto-hidden
  status: "HIDDEN",
  hiddenAt: "2026-01-15T11:00:00Z",
  hideReason: "Auto-hidden: 3 serious reports (privacy violations)"
}
```

### 7. Email Notification Integration

**Status:** Currently logs notifications, ready for integration

**Current Implementation:**
```javascript
// In videoReportService.js - sendAutoHideNotification()
console.log('📧 Sending auto-hide notification email:', {
  to: uploaderEmail,
  subject: `Your video "${videoTitle}" has been hidden`,
  reason
});
```

**To Enable Real Emails:**

1. Uncomment the fetch call in `sendAutoHideNotification()`:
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

2. Create backend endpoint `/api/send-email` that:
   - Takes email parameters
   - Connects to email service (AWS SES, SendGrid, etc.)
   - Sends formatted email to user

### 8. S48 Integration Notes

**Object Functions Used:**
```javascript
// Creating report object
objectFunctions.createEmptyObjectV2({ parentId, nameSpace, name, ... })

// Saving report
objectFunctions.saveObject({ object })

// Getting video step
objectFunctions.getObject(videoStepId)

// Getting reports for video
objectFunctions.getChildrenOf({ parentId, namespace })

// Getting uploader info
objectFunctions.getObject(videoStep.creatorSub)
```

**Namespaces:**
```
AMO.USER.VFP.CASE.STEP (Video Step - existing)
├─ id: String
├─ title: String
├─ stepNumber: Int
├─ status: String ('DRAFT', 'PUBLISHED', 'HIDDEN', 'REMOVED')
├─ creatorSub: String (user ID of uploader)
└─ files: [...] (video files)

AMO.USER.VFP.CASE.STEP.REPORT (Video Report - new)
├─ reason: String
├─ description: String
├─ reporterId: String
├─ reporterEmail: String
├─ reporterName: String
├─ status: String ('OPEN', 'IN_REVIEW', 'RESOLVED')
├─ reportedAt: String (ISO timestamp)
├─ adminAction: String
├─ resolvedBy: String
└─ resolvedAt: String (ISO timestamp)
```

### 9. Testing Hooks

**Test Creating Report:**
```javascript
// In browser console or test
import { createVideoReport } from 'src/services/videoReportService';
import objectFunctions from 'src/s48/Core/objectFunctions';

const videoStepId = 'your-video-step-id'; // From URL or props
const report = await createVideoReport({
  videoStepId,
  reason: 'privacy_violation',
  description: 'Test report',
  reporterId: 'user-id',
  reporterEmail: 'test@example.com',
  reporterName: 'Test User',
  objectFunctions
});
console.log('Report created:', report);
```

**Test Admin Dashboard:**
```
1. Navigate to /app/admin/reports
2. Should see summary cards and report table
3. Click "Review" on a report
4. Should see report details dialog
5. Enter action and click "Mark Resolved"
6. Should move to resolved section
```

**Test Auto-Hide:**
```
1. Create 3 reports with reason: 'privacy_violation'
2. After 3rd report, video should auto-hide
3. Check console for:
   - "Auto-hide threshold reached"
   - "Video auto-hidden and uploader notified"
4. Verify videoStep.status === 'HIDDEN'
```

### 10. Environment Variables

None required for video reporting. All config in `config/api.js`.

For email integration (future), you'll add:
```
SENDGRID_API_KEY=sk-...
or
AWS_SES_REGION=eu-west-3
AWS_SES_SENDER=noreply@vfp-studio.com
```

---

## Quick Start Checklist

- [x] Config variables added
- [x] Service functions created
- [x] Modal component created
- [x] Video player integrated
- [x] Admin dashboard created
- [ ] Test report creation
- [ ] Test admin dashboard
- [ ] Test auto-hide triggers
- [ ] Integrate email service
- [ ] Test end-to-end flow
