/**
 * API Route: /api/analysis-job-status
 * Get async Phase 2 job results from DynamoDB
 * 
 * Queries DynamoDB for Phase 2 analysis results saved by Lambda.
 * Returns the real job status (processing vs completed) + analysis + token data.
 * 
 * DynamoDB stores results with:
 * - Namespace: AMO.VFP.ANALYSIS.PHASE2
 * - obId: jobId (partition key)
 * - props: analysis data, token usage, status
 * 
 * Returns: {jobId, status, analysis: {procedureSummary, deepDive, ...}, tokenUsage}
 */

const { DynamoDBClient, GetItemCommand } = require('@aws-sdk/client-dynamodb');
const { unmarshall } = require('@aws-sdk/util-dynamodb');

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { jobId } = req.query;

    if (!jobId) {
      return res.status(400).json({ error: 'Missing jobId parameter' });
    }

    const timestamp = new Date().toISOString();
    console.log(`[JobStatus] ${timestamp} Querying DynamoDB for job: ${jobId}`);

    const dynamoClient = new DynamoDBClient({ region: process.env.AWS_REGION || 'eu-west-3' });
    const tableName = process.env.DYNAMODB_TABLE || 's48Object-n6mvbphwvjgd3p5pwjxclu6oh4-dev';

    try {
      console.log(`[JobStatus] ${timestamp} Sending GetItemCommand to table: ${tableName}`);
      const response = await dynamoClient.send(new GetItemCommand({
        TableName: tableName,
        Key: {
          obId: { S: jobId },
          // NOTE: DynamoDB table only has 'obId' as partition key (HASH), no sort key
          // So we query by obId only and rely on jobId being unique per job
        },
      }));

      if (!response.Item) {
        console.log(`[JobStatus] ${timestamp} ⚠️  DynamoDB item NOT FOUND for jobId: ${jobId}`);
        return res.status(202).json({
          success: true,
          jobId,
          status: 'processing',
          message: 'Job is still being processed...',
        });
      }

      console.log(`[JobStatus] ${timestamp} ✅ DynamoDB item found! Unmarshalling...`);
      const item = unmarshall(response.Item);
      console.log(`[JobStatus] ${timestamp} Item keys:`, Object.keys(item));
      console.log(`[JobStatus] ${timestamp} item.jobStatus (root):`, item.jobStatus);
      
      // Convert props array to object (Lambda saves as [{key, type, value}, ...])
      const propsObj = {};
      if (Array.isArray(item.props)) {
        console.log(`[JobStatus] ${timestamp} Props is array with ${item.props.length} entries`);
        item.props.forEach(p => {
          console.log(`[JobStatus] ${timestamp}   - prop key: "${p.key}", type: "${p.type}"`);
          try {
            if (p.type === 'JSON') {
              propsObj[p.key] = JSON.parse(p.value);
            } else {
              propsObj[p.key] = p.value;
            }
          } catch (e) {
            console.log(`[JobStatus] ${timestamp}   ⚠️  Error parsing prop "${p.key}":`, e.message);
            propsObj[p.key] = p.value; // Fallback to raw value if parse fails
          }
        });
      } else {
        console.log(`[JobStatus] ${timestamp} Props is NOT array:`, typeof item.props);
        Object.assign(propsObj, item.props || {});
      }
      
      // Check both root level and props (Lambda saves jobStatus at both locations)
      const jobStatus = item.jobStatus || propsObj.jobStatus || 'processing';
      console.log(`[JobStatus] ${timestamp} ✅ RESOLVED jobStatus: "${jobStatus}" (root: "${item.jobStatus}", props: "${propsObj.jobStatus}")`);
      const statusCode = jobStatus === 'processing' ? 202 : 200;

      const responseBody = {
        success: true,
        jobId,
        status: jobStatus,
        createdAt: item.createdAt,
        completedAt: item.completedAt,
      };

      // Include analysis data if present
      if (propsObj.analysisData) {
        const analysisData = typeof propsObj.analysisData === 'string' 
          ? JSON.parse(propsObj.analysisData) 
          : propsObj.analysisData;
        responseBody.data = analysisData;
        console.log(`[JobStatus] ${timestamp} ✅ Including analysis data (${typeof analysisData === 'object' ? Object.keys(analysisData).join(', ') : 'string'})`);
      }

      // Include token tracking data if present
      if (propsObj.tokenUsage) {
        const tokenUsage = typeof propsObj.tokenUsage === 'string'
          ? JSON.parse(propsObj.tokenUsage)
          : propsObj.tokenUsage;
        responseBody.tokenUsage = tokenUsage;
        console.log(`[JobStatus] ${timestamp} ✅ Including token tracking data`);
      }

      if (propsObj.error) {
        responseBody.error = propsObj.error;
        console.log(`[JobStatus] ${timestamp} ⚠️  Error in job: ${propsObj.error}`);
      }

      console.log(`[JobStatus] ${timestamp} 📤 Returning HTTP ${statusCode} with status: "${jobStatus}"`);
      return res.status(statusCode).json(responseBody);

    } catch (dbErr) {
      const timestamp = new Date().toISOString();
      console.error(`[JobStatus] ${timestamp} ❌ DynamoDB query error:`, dbErr.message);
      console.error(`[JobStatus] ${timestamp} Error code:`, dbErr.code);
      console.error(`[JobStatus] ${timestamp} Error details:`, JSON.stringify(dbErr, null, 2));
      // If DynamoDB fails, return 202 to keep polling
      return res.status(202).json({
        success: true,
        jobId,
        status: 'processing',
        message: 'Job is still being processed...',
      });
    }
  } catch (error) {
    console.error('[JobStatus] Error:', error.message);
    
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch job status',
      error: error.message,
    });
  }
}
