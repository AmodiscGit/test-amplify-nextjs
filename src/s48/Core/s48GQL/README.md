# s48GQL Aggregators (Modular)

This folder provides small, focused aggregator modules with simple names. They wrap the underlying GraphQL helpers and keep `gqlAPI.js` for backward compatibility.

## Modules

- `gqlCreate.js` — create flows
  - `createObject(obj)`
  - `createMetaData(obj)`
  - `createUser(obj, stateName)`
  - `duplicateObject(obId)`
- `gqlUpdate.js` — updates/mutations
  - `saveObject(obj, wrap?, enableMerge?)`
  - `archiveObject(object)`
  - `moveObject(targetId, obId)`
  - `quickEditProperty(obId, key, value, wrap?, enableMerge?)`
  - `addFileToObject(fileInfo, emitData?)`, `deleteFileFromObject(fileKey, emitData?)`
  - `addLinkToObject(...)`, `removeLinkFromObject(linkId)`
- `gqlSecurity.js` — abilities/registration
  - `getAbilities()`
  - `seedUserRegistration({ obId, seedNsChange, parentId, group, archiveSeed?, wrap? })`
  - `completeRegistration({ wfId?, fullName?, firstName?, lastName?, displayName?, company?, otherProps? })`
- `gqlWorkflow.js` — workflow operations
  - `workflowInit(wfObId, propsAsString, emitData?)`
  - `workflowInteraction(actionId, obId, obVid, emitData?, wrap?)`
- `gqlQuery.js` — reads & metadata
  - `makeEmpty(parentId, nameSpace, objName)`
  - `getById(obId, useCache?, wrap?, clearCache?)`
  - `getByIdNoWrap(obId, useCache?)`
  - `getByIdCheck(obId)`
  - `getMetaData(obId)`
- `gqlLists.js` — list endpoints
  - `listByNameSpaceAndName(...)`, `listByNameSpaceAndNameV2({...})`, `listByNameSpaceAndNameCount(...)`
  - `listByParentAndName(...)`, `listByParentNameSpaceAndName(...)`
  - `listByNameSpaceSilo(...)`, `listByNameSpaceSiloV2({...})`
  - `listAncestors(...)`, `listHistory(...)`, `listTree(...)`
  - `listLinkedObjects(...)`, `listFiles(...)`
  - `listByWorkflowId(...)`, `listByWorkflowNodeId(...)`, `listByWorkflowNodeIdV2({...})`, `listByWorkflowNodeIdCount(...)`
- `gqlSubscriptions.js` — subscription trigger
  - `triggerSubscription(params)`

## Import patterns

You can import individual modules:

```js
import { createObject } from 'src/s48/Core/s48GQL/gqlCreate'
import { saveObject } from 'src/s48/Core/s48GQL/gqlUpdate'
import { getAbilities } from 'src/s48/Core/s48GQL/gqlSecurity'
import { getById } from 'src/s48/Core/s48GQL/gqlQuery'
import { listByNameSpaceAndName } from 'src/s48/Core/s48GQL/gqlLists'
```

Or use the barrel index to group imports:

```js
import { Create, Update, Security, Query, Lists, Workflow, Subscriptions } from 'src/s48/Core/s48GQL'

const obj = await Create.createObject(myObj)
const saved = await Update.saveObject(obj)
const abilities = await Security.getAbilities()
const item = await Query.getById('OB-123')
const list = await Lists.listByNameSpaceAndName('S48.NS.FOO')
```

## Migration from `gqlAPI`

- `gqlAPI.js` is still available, exported as `gqlAPI` from `index.js`.
- Prefer the new modules for new code.
- Migrate gradually by replacing `gqlAPI*` calls with the equivalent functions above.

## Notes

- Functions preserve existing behavior and signatures where practical.
- Some helpers return `result?.object` instead of the full response to simplify usage (same as prior `gqlAPI` convenience methods). Adjust if you need response metadata.
- Security and some flows use `aws-amplify/api` `generateClient()` directly, consistent with existing patterns.
