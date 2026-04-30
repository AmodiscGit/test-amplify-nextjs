import { Amplify } from 'aws-amplify';
import amplifyConfig from '../amplifyconfiguration.json';

// Configure Amplify with the existing configuration
Amplify.configure(amplifyConfig);

export { amplifyConfig };
export default amplifyConfig;