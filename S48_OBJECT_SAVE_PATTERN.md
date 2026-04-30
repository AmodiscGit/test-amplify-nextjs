# S48 Object Save Pattern Reference

**⚠️ CRITICAL: Follow this pattern exactly for ALL object save operations. Reference this file EVERY TIME you add a new feature that saves objects.**

## The Correct Pattern

### 1. Imports

Always import both `store` and `objectFunctions` at the top of your service file:

```javascript
import { store } from 'src/store'
import { objectFunctions } from 'src/s48/Store/slices/objectFunctions'
```

**DO NOT** try to import objectFunctions from a non-existent path like `'../s48/Core/objectFunctions'`.
**DO NOT** try to get objectFunctions from `store.getState()`.

### 2. Creating Objects

Use `objectFunctions.createEmptyObjectV2()` with the proper silo structure:

```javascript
const myObject = await objectFunctions.createEmptyObjectV2({
  parentId: parentId,                    // Required: parent object ID or user ID
  nameSpace: 'AMO.USER.VFP.CASE.STEP',  // Required: S48 namespace path
  name: `name||${new Date().toISOString()}`,  // Required: unique name with timestamp
  siloA: `userId||${userId}`,           // Metadata - organize by user
  siloB: `caseName||${caseName}`,        // Metadata - organize by case name
  siloC: `category||${category}`,       // Metadata - organize by category
  siloD: null,                           // Optional silos (null if unused)
  siloE: null,
  siloF: null,
  siloG: null,
})

if (!myObject?.obId) {
  throw new Error('Failed to create object - no obId returned')
}
```

**Key Points:**
- Always check for `obId` after creation - if missing, the create failed
- The `name` field should include a timestamp for uniqueness
- Silos are for filtering and organizing - use them for queryable metadata
- All other silos not used should be `null`

### 3. Setting Properties

After creation, set your custom properties on the object:

```javascript
myObject.title = String(data.title)
myObject.description = String(data.description)
myObject.status = 'ACTIVE'
myObject.createdAt = new Date().toISOString()
```

**Important:** Always convert strings to `String()` type for consistency.

### 4. Saving Objects - THE CRITICAL PART

**ALWAYS** use `store.dispatch()` when saving:

```javascript
// ✅ CORRECT - Use store.dispatch
store.dispatch(objectFunctions.saveObject({ object: myObject }))

// ❌ WRONG - DO NOT USE await
await objectFunctions.saveObject({ object: myObject })

// ❌ WRONG - DO NOT DO THIS
const state = store.getState()
const objectFunctions = state?.s48ObjectFunctions || {}
```

The dispatch pattern ensures the object is saved through Redux and properly synchronized with the backend.

### 5. Complete Example

Here's a complete service function example:

```javascript
import { store } from 'src/store'
import { objectFunctions } from 'src/s48/Store/slices/objectFunctions'

export async function createMyReport({
  parentId,
  title,
  description,
  userId,
}) {
  try {
    // Validate inputs
    if (!parentId || !title || !userId) {
      throw new Error('Missing required parameters')
    }

    // Create object with proper silo structure
    const reportObj = await objectFunctions.createEmptyObjectV2({
      parentId: parentId,
      nameSpace: 'AMO.USER.VFP.CASE.REPORT',
      name: `report||${new Date().toISOString()}`,
      siloA: `userId||${userId}`,
      siloB: `parentId||${parentId}`,
      siloC: `title||${title}`,
      siloD: null,
      siloE: null,
      siloF: null,
      siloG: null,
    })

    // Verify creation succeeded
    if (!reportObj?.obId) {
      throw new Error('Failed to create report object')
    }

    // Set properties
    reportObj.title = String(title)
    reportObj.description = String(description)
    reportObj.status = 'OPEN'
    reportObj.createdAt = new Date().toISOString()

    // SAVE using store.dispatch - MANDATORY PATTERN
    store.dispatch(objectFunctions.saveObject({ object: reportObj }))

    console.log('✅ Report created:', reportObj.obId)
    return reportObj
  } catch (err) {
    console.error('❌ Error creating report:', err)
    throw err
  }
}
```

## For Updating Existing Objects

```javascript
export async function updateMyReport({
  reportObj,
  newStatus,
}) {
  try {
    if (!reportObj?.obId) {
      throw new Error('Invalid report object')
    }

    // Modify properties
    reportObj.status = newStatus
    reportObj.updatedAt = new Date().toISOString()

    // SAVE using store.dispatch - MANDATORY PATTERN
    store.dispatch(objectFunctions.saveObject({ object: reportObj }))

    console.log('✅ Report updated:', reportObj.obId)
    return reportObj
  } catch (err) {
    console.error('❌ Error updating report:', err)
    throw err
  }
}
```

## For Fetching Objects and Children

**IMPORTANT: Do NOT use `objectFunctions.getObject()` or `objectFunctions.getChildrenOf()` - these don't exist!**

**Use React hooks instead:**

### Get a Single Object by ID
Use `useObject` hook (works in React components):

```javascript
import { useObject } from 'src/s48/Hooks/useObject'

// Inside a React component
const myObject = useObject(obId)  // Returns the object directly
```

### Get Children/Related Objects
**⚠️ IMPORTANT: `useParentNamespaceList` does NOT work as expected!**

Use `useParentList` hook and filter by namespace:

```javascript
import { useParentList } from 'src/s48/Hooks/useLists'

// Inside a React component - fetch ALL children first
const allChildren = useParentList({
  parentId: parentObjectId,
  stateOnly: !parentObjectId
})

// THEN filter by namespace
const reports = allChildren?.objects?.filter(obj => 
  obj.nameSpace === 'AMO.USER.VFP.CASE.STEP.REPORT'
) || []
```

**DO NOT USE:**
```javascript
// ❌ WRONG - useParentNamespaceList doesn't filter correctly
const reports = useParentNamespaceList({
  parentId: parentObjectId,
  namespace: 'AMO.USER.VFP.CASE.STEP.REPORT',
  stateOnly: !parentObjectId
})
```

### Filter Results from useParentList
Always fetch all children, then filter:

```javascript
import { useParentList } from 'src/s48/Hooks/useLists'

// Inside a React component
const allChildren = useParentList({
  parentId: parentObjectId,
  stateOnly: !parentObjectId
})

// Filter for specific namespace
const reports = allChildren?.objects?.filter(obj => 
  obj.nameSpace === 'AMO.USER.VFP.CASE.STEP.REPORT'
) || []

// Or filter by multiple namespaces
const importantObjects = allChildren?.objects?.filter(obj => 
  ['AMO.USER.VFP.CASE.REPORT', 'AMO.USER.VFP.CASE.STEP'].includes(obj.nameSpace)
) || []
```

### Complete Example - Getting Children in a Service
Since services can't use React hooks, pass the data from the component:

```javascript
// In React component
import { useParentList } from 'src/s48/Hooks/useLists'

const allChildren = useParentList({
  parentId: videoStepId,
  stateOnly: !videoStepId
})

// Filter for reports
const reports = allChildren?.objects?.filter(obj => 
  obj.nameSpace === 'AMO.USER.VFP.CASE.STEP.REPORT'
) || []

// Get video step object
const videoStep = useObject(videoStepId)

// Pass both to service
await checkAutoHideThreshold({
  videoStepId,
  videoStep,
  reports
})

// In service
export async function checkAutoHideThreshold({
  videoStepId,
  videoStep,
  reports = []
}) {
  const seriousReports = reports.filter(r => 
    VIDEO_REPORT_CONFIG.SERIOUS_REASONS.includes(r.reason)
  )
  
  if (seriousReports.length >= VIDEO_REPORT_CONFIG.SERIOUS_REPORT_THRESHOLD) {
    return { shouldHide: true }
  }
  
  return { shouldHide: false }
}
```

## Common Mistakes to Avoid

| ❌ MISTAKE | ✅ CORRECT |
|-----------|-----------|
| `import objectFunctions from '../s48/Core/objectFunctions'` | `import { objectFunctions } from 'src/s48/Store/slices/objectFunctions'` |
| `const state = store.getState(); const obj = state?.s48ObjectFunctions` | `import { objectFunctions } from 'src/s48/Store/slices/objectFunctions'` |
| `await objectFunctions.saveObject({...})` | `store.dispatch(objectFunctions.saveObject({...}))` |
| `await objectFunctions.getObject(id)` | `useObject(id)` (in React components) |
| `await objectFunctions.getChildrenOf({...})` | `useParentNamespaceList({...})` (in React components) |
| Skipping the `obId` check after create | Always check: `if (!obj?.obId) throw new Error(...)` |
| Storing raw values: `obj.status = status` | Convert to string: `obj.status = String(status)` |
| Using `createEmptyObject()` | Use `createEmptyObjectV2()` with silo structure |
| Trying to fetch objects in service layer | Pass fetched objects from component to service |

## Where This Pattern Is Used

- ✅ `src/services/s48BatchSaveService.js` - Reference implementation
- ✅ `src/services/videoReportService.js` - Video reporting (fixed to follow this pattern)
- ✅ Any new service that creates/saves S48 objects

## Checklist for New Features

When adding a feature that saves objects, verify:

- [ ] Imported `store` from `'src/store'`
- [ ] Imported `objectFunctions` from `'src/s48/Store/slices/objectFunctions'`
- [ ] Using `objectFunctions.createEmptyObjectV2()` with proper silo structure
- [ ] Checking for `obId` after creation
- [ ] Setting all properties as `String()` type
- [ ] Using `store.dispatch(objectFunctions.saveObject({...}))` for saves
- [ ] NOT using `await` with saveObject
- [ ] NOT trying to get objectFunctions from store.getState()
- [ ] Using `useObject()` hook to fetch single objects (React components only)
- [ ] Using `useParentList()` hook to fetch children (NOT useParentNamespaceList)
- [ ] Using `useParentList()` with manual filtering instead of `useListByNameSpace` - it doesn't work reliably
- [ ] Passing fetched objects from component to service (don't fetch in service layer)
- [ ] Proper error handling and console logging

## Hook Usage Clarification

### ❌ WRONG - useListByNameSpace with stateOnly doesn't work:
```javascript
const reports = useListByNameSpace({
  namespace: 'AMO.USER.VFP.CASE.STEP.REPORT',
  stateOnly: true  // ❌ This doesn't work!
});
```

### ✅ CORRECT - Use useParentList with filtering:
```javascript
const allReportsRaw = useParentList({
  parentId: null,  // null to get all objects
  stateOnly: true
});

const reports = useMemo(() => {
  if (!allReportsRaw?.objects) return [];
  return allReportsRaw.objects.filter(
    obj => obj.nameSpace === 'AMO.USER.VFP.CASE.STEP.REPORT'
  );
}, [allReportsRaw?.objects]);
```

---

## ⚠️ CRITICAL ARCHITECTURAL RULE: S48 Methods & Hooks

**THIS IS NOT OPTIONAL. This rule has significant impact on development time and code correctness.**

### The Problem

S48 objects have **instance methods** like `.clone()`, `.propsAsString()`, etc. that are NOT enumerable data properties. When an object is serialized (stored in state, passed through services, or fetched from Redux), these methods are lost.

### The Solution: Use Established S48 Patterns

**DO NOT** try to recreate object cloning or method binding yourself. Instead:

#### ✅ Rule 1: Use hooks like `useObject()` for object fetching in React components

```javascript
// In React component ✅
const myObject = useObject(objectId);  // Returns fresh S48 instance with all methods
```

#### ✅ Rule 2: Functions that need object cloning/manipulation MUST be in React components

If you need to call S48 methods like `.clone()` or `.propsAsString()`, the function MUST be:
- Defined in a React component (where hooks are available), OR
- Called from a React component using `store.dispatch(objectFunctions.fetchObject(id))`

```javascript
// ✅ CORRECT - In React component
const myComponent = () => {
  const handleAutoHide = async (videoStepId) => {
    // Can use store.dispatch here to get fresh S48 instances
    const videoStep = await store.dispatch(objectFunctions.fetchObject(videoStepId));
    const cloned = videoStep.clone();  // ✅ Works - methods are available
  };
};

// ❌ WRONG - In a utility service
export async function autoHideVideo({ videoStepId }) {
  const videoStep = await store.dispatch(objectFunctions.fetchObject(videoStepId));
  const cloned = videoStep.clone();  // ❌ FAILS - fetched objects are plain data, not instances
}
```

#### ✅ Rule 3: Pass IDs through service functions, not objects

```javascript
// ✅ CORRECT - Pass only the ID
export async function createReport({ videoStepId, ...params }) {
  // Do work here
  // Then call component handler: await checkAutoHide({ videoStepId })
}

// In component:
await checkAutoHideIfThresholdMet({ videoStepId });  // Component handles S48 object work

// ❌ WRONG - Passing the object
export async function createReport({ videoStep, ...params }) {
  const cloned = videoStep.clone();  // ❌ videoStep is plain data, no methods
}
```

### Architecture Pattern

```
React Component (has hooks)
    ↓
    └─→ Utility Service (pass IDs only)
            ↓
            ├─→ Data processing, business logic
            └─→ Return simple data/confirmations
    ↓
React Component handles S48 object operations:
    - Fetching fresh instances via dispatch
    - Cloning objects
    - Saving objects
    - Working with class methods
```

### Example: Video Auto-Hide (Correct Implementation)

**Service layer** - handles data logic, returns simple data:
```javascript
export async function createReport({ videoStepId, ...params }) {
  // ... create report ...
  return reportObj;  // Return data, not operations
}

export function checkAutoHideThreshold(reports) {
  // Pure function - no S48 object work
  return { shouldHide: true, reason: '...' };
}
```

**React component** - handles S48 operations using dispatch/hooks:
```javascript
const VideoComponent = () => {
  const checkAndAutoHide = async ({ videoStepId, reports }) => {
    // Fetch fresh S48 instance here
    const videoStep = await store.dispatch(objectFunctions.fetchObject(videoStepId));
    
    // Check threshold (utility function)
    const { shouldHide, reason } = checkAutoHideThreshold(reports);
    
    // Clone and save here
    if (shouldHide) {
      const updated = videoStep.clone();
      updated.status = 'HIDDEN';
      await store.dispatch(objectFunctions.saveObject({ object: updated }));
    }
  };
};
```

### Why This Matters

- **`createEmptyObjectV2()`** returns a fresh S48 **instance** with all methods bound
- **`fetchObject()`** returns plain **data** from Redux (methods are lost in serialization)
- **Cloning plain data** using spread/Object.assign won't restore methods
- **Hooks can only be called from React components or other hooks** - not from service functions
- Using the wrong approach can cause days of debugging (methods mysteriously disappear at runtime)

### Reference Files

- [S48_OBJECT_SAVE_PATTERN.md](./S48_OBJECT_SAVE_PATTERN.md) - How to save objects correctly
- [VideoPlayerComponent.js](./src/dashboardComponents/VideoPlayerComponent.js) - Example of component handling auto-hide
- [videoReportService.js](./src/services/videoReportService.js) - Example of service passing only IDs

