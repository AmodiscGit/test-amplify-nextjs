//to use emitters and subscription
//add the following line into one of your app roots:
//import { emitterWorkerService, emitterObjectSubscriberWorkerService, gqlSubscriptionWorkerService } from 'src/s48/Core/s48WorkerServices/workerServices'

import { EmitterWorkerService } from 'src/s48/Core/s48Emitters/emitterWorkerServiceClass';
import { ObjectSubscriberWorkerService } from 'src/s48/Core/s48EmitterSubscription/subscriberWorkerServiceClass';
import { gqlSubscriptionWorkerService } from 'src/s48/Core/s48GQLSubscription/gqlSubscriberWorkerServiceClass'

// Create a singleton instance of EmitterWorkerService
export const emitterWorkerServiceInst = new EmitterWorkerService(true);

// Create a singleton instance of SubscriberWorkerService
//the following provides a base for anything to subscribe to emits
export const emitterObjectSubscriberWorkerServiceInst = new ObjectSubscriberWorkerService();

export const gqlSubscriptionWorkerServiceInst = new gqlSubscriptionWorkerService();
