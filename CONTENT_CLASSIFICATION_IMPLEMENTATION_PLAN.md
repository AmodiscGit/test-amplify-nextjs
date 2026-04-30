# Content Classification & Warning System Implementation Plan

## Overview
Implement Amodisc's surgical content classification system (3.1 & 3.2) where users must specify a content level when uploading videos, and viewers see appropriate warnings before accessing graphic content.

---

## Architecture Overview

### Classification Levels
- **Level 1**: Educational Imagery (non-invasive, external exams, medical imaging)
- **Level 2**: Moderate Surgical Content (minor procedures, limited blood, endoscopic)
- **Level 3**: Graphic Surgical Content (major procedures, significant blood, open surgeries, trauma)

### Key Principles
1. **Content Rating at Upload**: Users specify level when uploading video
2. **Database Storage**: `contentLevel` prop stored on video objects
3. **Warning Display**: Levels 2 & 3 show warning before viewing
4. **No Auto-play**: Users must opt-in to view Level 2/3 content
5. **Universal**: Applied across all upload locations (PromptMaker, Editor, Home)

---

## Implementation Components

### 1. Content Level Configuration
**File**: `src/config/contentLevelConfig.js` (NEW)

**Contents**:
```javascript
export const CONTENT_LEVELS = {
  LEVEL_1: {
    id: 1,
    name: 'Level 1 - Educational',
    description: 'Non-invasive procedures, external examinations, medical imaging',
    requiresWarning: false,
    color: 'success',
    badgeColor: 'rgb(34, 197, 94)', // green
  },
  LEVEL_2: {
    id: 2,
    name: 'Level 2 - Moderate Surgical',
    description: 'Minor surgical procedures with limited blood exposure, endoscopic procedures',
    requiresWarning: true,
    color: 'warning',
    badgeColor: 'rgb(234, 179, 8)', // amber
  },
  LEVEL_3: {
    id: 3,
    name: 'Level 3 - Graphic Surgical',
    description: 'Major surgical procedures with significant blood exposure, open surgeries, trauma cases',
    requiresWarning: true,
    color: 'error',
    badgeColor: 'rgb(239, 68, 68)', // red
  },
};

export const getContentLevelById = (id) => {
  return Object.values(CONTENT_LEVELS).find(level => level.id === id);
};

export const getWarningMessage = (level) => {
  const levelData = getContentLevelById(level);
  if (!levelData?.requiresWarning) return null;
  
  return `This video contains ${levelData.name.toLowerCase()}: ${levelData.description}`;
};
```

---

### 2. Content Level Selector Component
**File**: `src/dashboardComponents/ContentLevelSelector.js` (NEW)

A reusable MUI component with:
- Radio buttons for Level 1, 2, 3
- Clear descriptions for each level
- Visual indicators (colors/badges)
- Required field validation
- Used in upload workflows (PromptMaker, Editor)

**Key Features**:
- Responsive design
- Keyboard accessible
- Default to Level 1
- Clear labeling

---

### 3. Content Classification Warning Modal
**File**: `src/dashboardComponents/ContentClassificationWarning.js` (NEW)

Modal shown before viewing Level 2/3 content with:
- Warning title/icon
- Content description
- Explicit content description
- "I understand" checkbox (required)
- Cancel and Acknowledge buttons
- No auto-play

**Behavior**:
- Shows on video selection (if Level 2/3)
- User must check "I understand" 
- User must click "Acknowledge" to proceed
- Cancel returns to video list

---

### 4. Update Video Upload Flows

#### 4.1 PromptMaker.js
**Location**: `/pages/app/PromptMaker.js`

**Changes**:
- Import `ContentLevelSelector` 
- Import `CONTENT_LEVELS` config
- Add state for `selectedContentLevel`
- Add content level selector UI to audio/video upload section
- Store `contentLevel` when creating video objects

**Current Flow**:
```
Audio file selected → Consent modal → Transcribe
```

**New Flow**:
```
Audio file selected → Consent modal → Content level selection → Transcribe
```

#### 4.2 Editor.js
**Location**: `/pages/app/editor.js`

**Changes**:
- Import `ContentLevelSelector`
- Import `CONTENT_LEVELS` config
- Add state for `selectedContentLevel`
- Show content level selector after title dialog (when creating new step)
- Store `contentLevel` in video step object properties

**Current Flow**:
```
Video selected → Consent modal → Title dialog → Create step
```

**New Flow**:
```
Video selected → Consent modal → Title dialog → Content level selection → Create step
```

#### 4.3 Home.js
**Location**: `/pages/app/home.js` (legacy but needs update)

**Changes**:
- Import `ContentLevelSelector`
- Add content level selector to video upload workflow
- Store `contentLevel` in video properties

---

### 5. Update VideoPlayerComponent
**File**: `src/dashboardComponents/VideoPlayerComponent.js`

**Changes**:
- Import `ContentClassificationWarning` modal
- Extract `contentLevel` from video object properties
- Track warning acknowledgment state per video per session
- Show warning when user selects Level 2/3 video
- Pass `contentLevel` to video selection handler

**Logic**:
```javascript
const handleVideoSelect = (videoId) => {
  const video = getVideoData(videoId);
  const contentLevel = video?.props?.find(p => p.key === 'contentLevel')?.value;
  
  if (contentLevel >= 2 && !acknowledgedVideos.has(videoId)) {
    // Show warning modal
    setWarningVideoId(videoId);
  } else {
    // Play video
    playVideo(video);
  }
};
```

---

### 6. Video Object Schema Updates

**Current Video Object**:
```javascript
{
  obId: 'video-123',
  type: 'video',
  title: 'Knee Surgery',
  props: [
    { key: 'title', value: 'Knee Surgery' },
    // ... other props
  ]
}
```

**Updated Video Object**:
```javascript
{
  obId: 'video-123',
  type: 'video',
  title: 'Knee Surgery',
  props: [
    { key: 'title', value: 'Knee Surgery' },
    { key: 'contentLevel', value: 2 }, // NEW
    // ... other props
  ]
}
```

---

## File Changes Summary

### New Files (3)
1. `src/config/contentLevelConfig.js`
2. `src/dashboardComponents/ContentLevelSelector.js`
3. `src/dashboardComponents/ContentClassificationWarning.js`

### Modified Files (3)
1. `/pages/app/PromptMaker.js`
2. `/pages/app/editor.js`
3. `/src/dashboardComponents/VideoPlayerComponent.js`

### Optional (Legacy)
- `/pages/app/home.js` (update if still in use)

---

## Implementation Sequence

### Phase 1: Foundation (Config + Modals)
1. Create `contentLevelConfig.js`
2. Create `ContentLevelSelector.js` component
3. Create `ContentClassificationWarning.js` modal

### Phase 2: Upload Integration
4. Update `PromptMaker.js` to collect content level
5. Update `Editor.js` to collect content level
6. Update `Home.js` (if needed)

### Phase 3: Playback Integration
7. Update `VideoPlayerComponent.js` to show warnings
8. Implement warning acknowledgment logic

### Phase 4: Testing & Refinement
9. Test full upload→playback flow
10. Test warning display logic
11. Verify data persistence

---

## UI/UX Considerations

### Upload Flow
- Content level selector appears after file selection
- Clear, simple radio button interface
- Default to Level 1 (least restrictive)
- Can change selection before confirming

### Warning Modal
- Clear, professional tone
- Explicit content description
- No auto-play
- Session-based acknowledgment (reset on page reload)
- User must actively check "I understand"

### Video Buttons
- Optional: Show small badge/icon indicating content level
- Color coding: Green (L1), Amber (L2), Red (L3)
- Visible to all users

---

## Data Flow Diagram

```
Upload Flow:
┌─────────────────┐
│ Select File     │
└────────┬────────┘
         │
┌─────────▼────────┐
│ Consent Modal    │
└────────┬────────┘
         │
┌─────────▼──────────────────┐
│ Content Level Selection    │
│ (Level 1, 2, or 3)        │
└────────┬──────────────────┘
         │
┌─────────▼─────────────────┐
│ Create/Save Video Object  │
│ (with contentLevel prop)   │
└───────────────────────────┘

Playback Flow:
┌─────────────────────────┐
│ User Clicks Video       │
└────────┬────────────────┘
         │
┌─────────▼──────────────────────────┐
│ Check contentLevel from props       │
│ Level 1 → Play directly            │
│ Level 2/3 → Show warning modal     │
└────────┬──────────────────────────┘
         │
    ┌────┴────┐
    │          │
(L1 play)   (L2/3)
    │          │
    │    ┌─────▼──────────────────┐
    │    │ Warning Modal          │
    │    │ - Confirm required     │
    │    │ - Checkbox validation  │
    │    └─────┬──────────────────┘
    │          │
    │    ┌─────▼──────────┐
    │    │ User Confirms  │
    │    └─────┬──────────┘
    │          │
    └──────┬───┘
           │
      ┌────▼────────┐
      │ Play Video  │
      └─────────────┘
```

---

## Validation & Edge Cases

### Content Level Required
- Validate that content level is selected before creating video object
- Show error if submission attempted without level

### Backward Compatibility
- Handle old video objects without `contentLevel` prop
- Default to Level 1 for videos without content level
- Display "Not classified" badge for legacy videos (optional)

### Warning State Management
- Session-based: Reset on page reload
- Per-video tracking: Track which videos user has acknowledged
- Use Set/Map for efficient lookup

---

## Testing Checklist

### Unit Tests
- [ ] Content level config exports correct data
- [ ] Selector component renders all three options
- [ ] Warning modal validates checkbox
- [ ] Content level extracted correctly from props

### Integration Tests
- [ ] Upload flow in PromptMaker captures content level
- [ ] Upload flow in Editor captures content level
- [ ] Video object saved with contentLevel prop
- [ ] Video button displays warning on selection
- [ ] User must acknowledge warning
- [ ] After acknowledgment, video plays
- [ ] Page reload resets warning state

### Manual Testing
- [ ] Upload Level 1 video → plays immediately
- [ ] Upload Level 2 video → shows warning
- [ ] Upload Level 3 video → shows warning
- [ ] Cancel warning → video doesn't play
- [ ] Confirm warning → video plays
- [ ] Different videos tracked independently

---

## Future Enhancements

1. **Admin Moderation**: Admin can override content level
2. **Analytics**: Track warning view rates per content level
3. **User Preferences**: Users can adjust warning sensitivity
4. **Age Gating**: Combine with age verification for Level 3
5. **Institutional Controls**: Organizations can set minimum level restrictions
6. **Automatic Classification**: ML-based detection of surgical footage level

---

## Notes

- All components use Material-UI (MUI) for consistency
- Follows existing codebase patterns
- Integrates with S48 object system
- Respects existing Redux state management
- Backward compatible with existing videos
