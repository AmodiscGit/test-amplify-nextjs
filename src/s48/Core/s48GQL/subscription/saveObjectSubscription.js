// import { executeMutation } from '../mutations/mutationExecutor'

// const onSaveObjectV1Subscription = /* GraphQL */ `
//   subscription OnSaveObjectV1 {
//  onSaveObjectV1 {
//       object {
//         obId
//         vid
//         objName
//         parentId
//         nameSpace
//       }
//     }
//   }
// `;

// export const setupOnSaveObjectSubscription = (onEventReceived) => {
//   return API.graphql(graphqlOperation(onSaveObjectV1Subscription)).subscribe({
//     next: (eventData) => {
//       const objectResponse = eventData.value.data.onSaveObjectV1;
//       // Call the onEventReceived callback and pass the objectResponse
//       console.log("onSaveObjectV1Subscription objectResponse", objectResponse)
//       onEventReceived(objectResponse);
//     },
//     error: (error) => {
//       console.error('Subscription error:', error);
//     },
//   });
// };
