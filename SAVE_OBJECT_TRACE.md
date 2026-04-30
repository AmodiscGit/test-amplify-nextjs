# Object Save Trace: From home.js to saveObject.js

## Complete Flow

### 1. **home.js** - Where props are SET (Lines 305-349 and 650-710)

#### Full Video Step Creation (Line 336)
```javascript
// CREATE the object
const stepObj = objectFunctions.createEmptyObjectV2({
  parentId: caseObjectId,
  nameSpace: 'AMO.USER.VFP.CASE.STEP',
  name: 'full-video-step',
  siloA: `caseObjectId:${caseObjectId}`,
  siloB: `userId:${user?.id}`,
  // ... other silos ...
});

// SET THE PROPS
stepObj.title = 'Main Video';           // ← Props set here
stepObj.stepNumber = 0;                 // ← Props set here
stepObj.createdAt = new Date().toISOString(); // ← Props set here

// SAVE
dispatch(objectFunctions.saveObject({ object: stepObj }));  // ← Dispatch to Redux
```

#### Video Step from Title Dialog (Line 676)
```javascript
const stepObj = await objectFunctions.createEmptyObjectV2({
  // ... creation params ...
});

// SET THE PROPS
stepObj.title = stepTitle;              // ← Props set here
stepObj.stepNumber = nextStepNum;       // ← Props set here
stepObj.createdAt = new Date().toISOString(); // ← Props set here

// SAVE
dispatch(objectFunctions.saveObject({ object: stepObj }));  // ← Dispatch to Redux
```

---

### 2. **Redux Store** - Thunk passes to Middleware

#### src/s48/Store/slices/objectFunctions.js
- `objectFunctions.saveObject` is a wrapper that dispatches the Redux thunk
```javascript
saveObject: ({ object }) => {
  dispatch(saveObject({ object }))
}
```

#### src/s48/Store/slices/objects.js (Line 18)
```javascript
export const saveObject = createAsyncThunk(`objects/saveObject`, async params => {})
```
- This is a **thunk skeleton** - actual implementation is in middleware

---

### 3. **Middleware** - Core Logic

#### src/s48/Store/middleware/objectsMid.js (Lines 790-815)
```javascript
const handleSaveObject = async (store, action) => {
  const { dispatch } = store
  const { objects } = store.getState()
  const params = action.meta.arg
  const { obId, object } = params

  // Get the object (with props already set from home.js)
  const formObjectToSave = object ?? objects.objectData[obId]

  if (formObjectToSave) {
    // Call the API layer
    const savedObject = await gqlAPI.gqlAPISaveObjectAndEmit(formObjectToSave, {})
    
    if (savedObject) {
      // Refresh from server and update store
      const refreshed = await gqlAPI.gqlAPIGetById(savedObject.obId, false, true, true)
      // ...update store...
    }
  }
}
```

---

### 4. **API Layer** - Wrapper

#### src/s48/Core/s48GQL/gqlAPI.js (Lines 290-303)
```javascript
export const gqlAPISaveObjectAndEmit = async (obj, emitData = {}, wrap = true, enableMerge = false) => {
  // Call the actual GraphQL mutation
  const result = await gqlSaveObject(obj, wrap, enableMerge, emitData)
  
  if (result?.statusCode === 200) {
    if (result?.object) {
      return result.object
    } else {
      throw new Error('DAL gqlAPISaveObjectAndEmit no object returned from save')
    }
  }
}
```

---

### 5. **GraphQL Mutation** - Where Props are CONVERTED

#### src/s48/Core/s48GQL/mutations/saveObject.js (The file you're looking at!)
```javascript
export const gqlSaveObject = async (object, wrap = true, enableMerge = false, emitData = null) => {
  try {
    // GET the props as a string (from the object passed in)
    const propsString = object.propsAsString()  // ← Reads: title, stepNumber, createdAt
    
    // Build GraphQL mutation with ALL object fields
    saveObjectMutation = `mutation saveObject {
      saveObjectV1(enableMerge: ${enableMerge.toString()},
        object: {
          props: ${propsString},        // ← THE PROPS GO HERE
          subObsJson: "${subObsJsonString}",
          nameSpace: "${object.nameSpace}",
          obId: "${object.obId}",
          objName: "${object.objName}",
          // ... other fields ...
        }) {
          ${responseReturn}
          object {
            ${objectReturn}
          }
        }
    }`
    
    // Execute the mutation
    let response = await executeMutation(saveObjectMutation, 'saveObjectV1')
    
    // Wrap response and return
    if (wrap === true) {
      await wrapResponse(response, false)
    }
    
    // Cache management
    if (response && response.statusCode === 200) {
      clearObjectFromCache(object.obId, response?.object)
      if (emitData && response?.object) {
        emitterWorkerServiceInst.emitObjectLocalEditEvent(...)
      }
    }
    return response
  }
}
```

---

## Summary: Props Journey

```
home.js (SET PROPS)
  ↓ stepObj.title = 'Full Video'
  ↓ stepObj.stepNumber = 0
  ↓ stepObj.createdAt = new Date()
  ↓
Redux dispatch(objectFunctions.saveObject({ object: stepObj }))
  ↓
objectsMid.js handleSaveObject()
  ↓
gqlAPI.gqlAPISaveObjectAndEmit(formObjectToSave)
  ↓
saveObject.js gqlSaveObject(object)
  ↓
object.propsAsString() → gets: { title: "Main Video", stepNumber: 0, ... }
  ↓
Builds GraphQL mutation with props field
  ↓
executeMutation() sends to backend
  ↓
Backend saves and returns response
  ↓
wrapResponse() processes response
  ↓
clearObjectFromCache() invalidates cache
  ↓
Returns to middleware → updates Redux store
```

## Key Files Summary

| File | Purpose | What it does with props |
|------|---------|------------------------|
| [home.js](pages/app/home.js#L305-L349) | UI Component | **SETS** props on stepObj object |
| [objectFunctions.js](src/s48/Store/slices/objectFunctions.js) | Redux wrapper | Dispatches thunk with object |
| [objectsMid.js](src/s48/Store/middleware/objectsMid.js#L790) | Redux middleware | Orchestrates the save flow |
| [gqlAPI.js](src/s48/Core/s48GQL/gqlAPI.js#L290) | API wrapper | Bridges middleware to GraphQL |
| [saveObject.js](src/s48/Core/s48GQL/mutations/saveObject.js) | **GraphQL Mutation** | **CONVERTS** props to GraphQL string and sends to backend |
