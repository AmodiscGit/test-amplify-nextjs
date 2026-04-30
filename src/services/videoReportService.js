/**
 * Video Report Service
 * Handles creation, retrieval, and management of video reports
 * Integrates with S48 object model for report storage
 */

import { VIDEO_REPORT_CONFIG } from '../../config/api';
import { store } from 'src/store';
import { objectFunctions } from 'src/s48/Store/slices/objectFunctions';
import { useObject } from 'src/s48/Hooks/useObject';


/**
 * Create a new video report
 * @param {Object} params
 * @param {string} params.videoStepId - The S48 object ID of the video step being reported
 * @param {string} params.reason - Report reason (from VIDEO_REPORT_CONFIG.REPORT_REASONS)
 * @param {string} params.description - Optional description
 * @param {string} params.reporterId - User ID of person making report
 * @param {string} params.reporterEmail - Email of reporter
 * @param {string} params.reporterName - Name of reporter
 * @param {Object} params.videoStep - The full video step object (needed for auto-hide)
 * @param {Array} params.reports - Array of existing reports for threshold checking
 * @returns {Promise<Object>} Created report object
 */
export async function createVideoReport({
  videoStepId,
  reason,
  description = '',
  reporterId,
  reporterEmail,
  reporterName,
  videoStep = null,
  reports = []
}) {
  try {
    if (!videoStepId || !reason || !reporterId) {
      //throw new Error('Missing required report parameters');
      console.log('❌ Missing required videostep and report parameters');
      return
    }

    console.log('📝 Creating report for videoStepId:', videoStepId);
    console.log('📝 videoStep object received:', !!videoStep, videoStep?.obId);
    
    // Extract creator ID from video step (siloB format: "creatorId||creatorUserId")
    const creatorId = videoStep?.siloB?.split('||')[1] || null;
    console.log('📝 Extracted creatorId:', creatorId);
    console.log('📝 videoStep.siloB:', videoStep?.siloB);
    
    // Fetch creator user object to get their email
    let creatorEmail = null;
    if (creatorId) {
      try {
        const creatorUser = await store.dispatch(objectFunctions.fetchObject(creatorId));
        creatorEmail = creatorUser?.objName || null;
        console.log(`📧 Creator email fetched for report: ${creatorEmail}`);
      } catch (err) {
        console.warn(`⚠️ Could not fetch creator user ${creatorId}:`, err.message);
      }
    } else {
      console.warn('⚠️ No creatorId found in videoStep.siloB');
    }

    // Create report object as child of video step
    const reportObj = await objectFunctions.createEmptyObjectV2({
      parentId: videoStepId,
      nameSpace: 'AMO.USER.VFP.CASE.STEP.REPORT',
      name: `report||${new Date().toISOString()}`,
      siloA: `videoStepId||${videoStepId}`,
      siloB: `reporterId||${reporterId}`,
      siloC: `reason||${reason}`,
      siloD: creatorId ? `creatorId||${creatorId}` : null,
      siloE: creatorEmail ? `creatorEmail||${creatorEmail}` : null,
      siloF: null,
      siloG: null,
    });

    if (!reportObj?.obId) {
      throw new Error('Failed to create report object');
    }

    // Set report properties
    reportObj.reason = reason;
    reportObj.description = description;
    reportObj.reporterId = reporterId;
    reportObj.reporterEmail = reporterEmail;
    reportObj.reporterName = reporterName;
    reportObj.creatorId = creatorId;
    reportObj.creatorEmail = creatorEmail;
    reportObj.status = 'OPEN';
    reportObj.reportedAt = new Date().toISOString();
    reportObj.adminAction = null;
    reportObj.resolvedBy = null;
    reportObj.resolvedAt = null;

    console.log('📝 Report object before save:', {
      obId: reportObj.obId,
      creatorId: reportObj.creatorId,
      creatorEmail: reportObj.creatorEmail,
      siloD: reportObj.siloD,
      siloE: reportObj.siloE
    });


    // Save report object using store.dispatch (S48 pattern)
    await store.dispatch(objectFunctions.saveObject({ object: reportObj }));

    console.log('✅ Video report created:', reportObj.obId);

    return reportObj;
  } catch (err) {
    console.error('❌ Error creating video report:', err);
    throw err;
  }
}

/**
 * Get all reports for a video step
 * @param {Object} params
 * @param {string} params.videoStepId - The S48 object ID of the video step
 * @param {Function} params.useParentNamespaceList - Hook to fetch children
 * @returns {Array} Array of report objects
 */
export function getVideoReports({ videoStepId, useParentNamespaceList }) {
  console.log("getting reports ")
  const reportsList = useParentNamespaceList({
    parentId: videoStepId,
    namespace: videoStepId ? 'AMO.USER.VFP.CASE.STEP.REPORT' : null,
    stateOnly: !videoStepId
  });

  return reportsList?.objects || [];
}

/**
 * Check if video should be auto-hidden based on reports
 * @param {Array} reports - Array of report objects
 * @returns {Object} { shouldHide: boolean, reason: string }
 */
export function checkAutoHideThreshold(reports) {
  if (!reports || reports.length === 0) {
    return { shouldHide: false, reason: null };
  }

  // Filter out resolved reports - only count OPEN reports
  const activeReports = reports.filter(r => r.status !== 'RESOLVED');

  if (activeReports.length === 0) {
    return { shouldHide: false, reason: null };
  }

  // Count serious reports among active reports only
  const seriousReports = activeReports.filter(r => 
    VIDEO_REPORT_CONFIG.SERIOUS_REASONS.includes(r.reason)
  );

  // Check serious threshold
  if (seriousReports.length >= VIDEO_REPORT_CONFIG.SERIOUS_REPORT_THRESHOLD) {
    return {
      shouldHide: true,
      reason: `Auto-hidden: ${seriousReports.length} serious reports (threshold: ${VIDEO_REPORT_CONFIG.SERIOUS_REPORT_THRESHOLD})`
    };
  }

  // Check total threshold
  if (activeReports.length >= VIDEO_REPORT_CONFIG.TOTAL_REPORT_THRESHOLD) {
    return {
      shouldHide: true,
      reason: `Auto-hidden: ${activeReports.length} total reports (threshold: ${VIDEO_REPORT_CONFIG.TOTAL_REPORT_THRESHOLD})`
    };
  }

  return { shouldHide: false, reason: null };
}

/**
 * Send email notification to uploader about auto-hidden video
 * @param {Object} params
 * @param {string} params.uploaderEmail - Email of uploader
 * @param {string} params.uploaderName - Name of uploader
 * @param {string} params.videoTitle - Title of video
 * @param {string} params.reason - Reason for hiding
 * @returns {Promise<void>}
 */
export async function sendAutoHideNotification({
  uploaderEmail,
  uploaderName,
  videoTitle,
  reason
}) {
  try {
    // This would integrate with your email service (AWS SES, SendGrid, etc.)
    // For now, we'll log it - you can implement actual email sending later
    
    console.log('📧 Sending auto-hide notification email:', {
      to: uploaderEmail,
      subject: `Your video "${videoTitle}" has been hidden`,
      reason
    });

    // TODO: Integrate with your email service
    // const response = await fetch('/api/send-email', {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify({
    //     to: uploaderEmail,
    //     template: 'video-auto-hidden',
    //     data: {
    //       uploaderName,
    //       videoTitle,
    //       reason,
    //       supportUrl: 'https://vfp-studio.com/support'
    //     }
    //   })
    // });

    return true;
  } catch (err) {
    console.error('❌ Error sending auto-hide notification:', err);
    // Don't throw - email failure shouldn't block the hiding process
    return false;
  }
}

/**
 * Resolve a report with admin action
 * @param {Object} params
 * @param {Object} params.report - The report object to resolve
 * @param {string} params.adminAction - Description of action taken
 * @param {string} params.adminId - User ID of admin resolving
 * @returns {Promise<Object>} Updated report object
 */
export async function resolveReport({
  report,
  adminAction,
  adminId
}) {
  try {
    if (!report || !report.obId || !adminAction) {
      throw new Error('Missing required resolve parameters');
    }

    // Clone the report object - use .clone() method to preserve S48 object methods
    const updatedReport = report.clone ? report.clone() : Object.assign(Object.create(Object.getPrototypeOf(report)), report);
    
    updatedReport.status = 'RESOLVED';
    updatedReport.adminAction = adminAction;
    updatedReport.resolvedBy = adminId;
    updatedReport.resolvedAt = new Date().toISOString();

    console.log('💾 Saving resolved report:', updatedReport.obId);
    // Save using store.dispatch (S48 pattern)
    await store.dispatch(objectFunctions.saveObject({ object: updatedReport }));

    console.log('✅ Report resolved:', updatedReport.obId);
    return updatedReport;
  } catch (err) {
    console.error('❌ Error resolving report:', err);
    throw err;
  }
}

/**
 * Get report reasons for display
 * @returns {Array} Array of { value, label } for dropdown
 */
export function getReportReasons() {
  return VIDEO_REPORT_CONFIG.REPORT_REASONS;
}

