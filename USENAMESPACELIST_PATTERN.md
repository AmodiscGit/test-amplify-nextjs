# useNamespaceList Hook Pattern

## Problem
The `useNamespaceList` hook has internal dependency array issues that cause React hooks errors when called incorrectly.

## Solution
Always call `useNamespaceList` with an **object parameter** containing `namespace` and `loadMode`, not just a string.

### ✅ CORRECT PATTERN

```javascript
const reportsData = useNamespaceList({ 
  namespace: 'AMO.USER.VFP.CASE.STEP.REPORT',
  loadMode: 'auto'
});
```

### ❌ INCORRECT PATTERNS

**Don't pass just a string:**
```javascript
const reportsData = useNamespaceList('AMO.USER.VFP.CASE.STEP.REPORT');
// This causes hook ordering errors
```

**Don't pass an inline object without proper initialization:**
```javascript
const reportsData = useNamespaceList({
  namespace: 'AMO.USER.VFP.CASE.STEP.REPORT',
  loadMode: 'auto'
}); // If this object changes reference, hook breaks
```

## Complete Implementation Example

```javascript
import { useNamespaceList } from 'src/s48/Hooks/useLists';
import { useSelector } from 'react-redux';

function AdminReportsPage() {
  // 1. Call useNamespaceList with proper object parameter
  const reportsData = useNamespaceList({ 
    namespace: 'AMO.USER.VFP.CASE.STEP.REPORT',
    loadMode: 'auto'
  });

  // 2. Also fetch from Redux as fallback (state.objects.objectData)
  const allObjectsRedux = useSelector(state => state?.objects?.objectData || {});
  const reduxReports = Object.values(allObjectsRedux).filter(obj => 
    obj?.nameSpace === 'AMO.USER.VFP.CASE.STEP.REPORT'
  );

  // 3. Use hook data if available, otherwise use Redux backup
  const allReports = reportsData?.objects?.length > 0 ? reportsData.objects : reduxReports;

  // 4. Use allReports in your component
  return (
    <div>
      {allReports.map(report => (
        <div key={report.obId}>{report.reason}</div>
      ))}
    </div>
  );
}
```

## Key Points

1. **Parameter Format**: Pass an object with `namespace` and `loadMode` properties
2. **loadMode Options**: 
   - `'auto'` - Load if not already loaded
   - `'force'` - Force reload from backend
3. **Fallback Pattern**: Always have a Redux backup selector in case hook returns empty
4. **Redux Path**: Use `state?.objects?.objectData` NOT `state.objectFunctions?.objects`
5. **Hook Stability**: Never create inline objects for the parameter - keep it stable

## Why This Works

- The hook has internal dependency tracking that expects a specific parameter structure
- Passing an object (not string) allows the hook to track changes correctly
- Including `loadMode` ensures proper initialization
- The `state?.objects?.objectData` path is where the actual object cache lives in Redux
- Having both sources (hook + Redux) ensures data availability even if one fails

## Reference Implementation

See `CasesSidebar.js` for a working example of this pattern in production.
