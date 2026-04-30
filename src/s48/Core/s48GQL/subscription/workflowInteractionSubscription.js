import { generateClient } from 'aws-amplify/api';
const client = generateClient()

const onInteractWorkflowV1Subscription = /* GraphQL */ `
  subscription OnInteractWorkflowV1 {
 onInteractWorkflowV1 {
      object {
      nameSpace
      nodeId
      obId
      vid
      wfId
      }
    }
  }
`;

