'use client';

import React, { useEffect, useState } from 'react';
import { Box, Typography, Card, CardContent, Divider, Chip, CircularProgress, Alert } from '@mui/material';
import { Icon } from '@iconify/react';
import { useSelector } from 'react-redux';
import { useParentNamespaceList } from 'src/s48/Hooks/useLists';
import { parseGeminiAnalysis } from 'src/utils/parseGeminiAnalysis';

const ProcSummaryComponent = ({ caseObjectId: propsId }) => {
  const [reportData, setReportData] = useState(null);
  const [tokenLimitReached, setTokenLimitReached] = useState(false);
  
  // Use caseObjectId from props first, fallback to Redux
  const reduxCaseId = useSelector(state => state.caseInfo?.caseObjectId);
  const caseObjectId = propsId || reduxCaseId;
  
  // Use the hook instead of manual useEffect and Redux dispatch
  const outputsList = useParentNamespaceList({ 
    parentId: caseObjectId,
    namespace: caseObjectId ? 'AMO.USER.VFP.CASE.AIOUTPUTS' : null,
    stateOnly: !caseObjectId
  });

  // Calculate loading state
  const isLoading = !outputsList || outputsList.loaded === false;

  // Parse the data whenever outputsList changes
  useEffect(() => {
    console.log('🔍 ProcSummaryComponent: caseObjectId:', caseObjectId);
    console.log('📊 outputsList status:', {
      exists: !!outputsList,
      loaded: outputsList?.loaded,
      count: outputsList?.count,
      objects: outputsList?.objects?.length
    });

    if (isLoading) {
      console.log('⏳ Still loading...');
      return;
    }

    // Parse data when loaded
    try {
      const objectsArray = outputsList.objects || [];
      console.log(`📦 Found ${objectsArray.length} objects in outputsList`);
      
      // Find any object with an analysisData field
      const firstOutputObj = objectsArray.find(obj => {
        const props = obj.props || [];
        const hasAnalysisData = props.some(p => p.key === 'analysisData');
        if (hasAnalysisData) {
          console.log(`✅ Object ${obj.obId} has analysisData prop`);
        }
        return hasAnalysisData;
      });
      
      if (firstOutputObj) {
        console.log('📄 Found object with analysisData:', firstOutputObj.obId);
        const dataProp = firstOutputObj.props?.find(p => p.key === 'analysisData');
        if (dataProp && dataProp.value) {
          try {
            // LOG THE RAW JSON FIRST
            console.log('🔍 === RAW analysisData.value (before parsing) ===');
            console.log('Type:', typeof dataProp.value);
            console.log('Value:', dataProp.value);
            if (typeof dataProp.value === 'string') {
              try {
                const parsed = JSON.parse(dataProp.value);
                console.log('Parsed JSON:', parsed);
              } catch (e) {
                console.log('Could not parse as JSON:', e.message);
              }
            }
            console.log('=== END RAW analysisData ===\n');
            
            // Parse the nested Gemini analysis structure
            const analysis = parseGeminiAnalysis(dataProp.value);
            console.log('📊 Parsed analysis after parseGeminiAnalysis:', analysis);
            
            // Check if token limit was reached
            if (analysis.tokenLimitReached) {
              console.log('⚠️ Token limit was reached during analysis');
              setTokenLimitReached(true);
            }
            
            // Extract procedureSummary from new format
            if (analysis.procedureSummary) {
              console.log('✅ Found Procedure Summary:', analysis.procedureSummary);
              // Create a summary section object compatible with rendering
              setReportData({
                title: 'Procedure Summary',
                details: analysis.procedureSummary
              });
            } else {
              console.log('⚠️ No procedureSummary found in analysis');
              setReportData(null);
            }
          } catch (parseErr) {
            console.error('❌ Error parsing analysis:', parseErr);
            setReportData(null);
          }
        } else {
          console.log('❌ analysisData prop not found in firstOutputObj');
          setReportData(null);
        }
      } else {
        console.log('❌ No object with analysisData found in outputsList');
        console.log('📦 Objects available:', objectsArray.map(obj => ({
          obId: obj.obId,
          propKeys: (obj.props || []).map(p => p.key)
        })));
        setReportData(null);
      }
    } catch (err) {
      console.error('❌ Error parsing procedure summary data:', err);
      setReportData(null);
    }
  }, [outputsList, isLoading]);
  
  // Fallback message if no data is available
  const report = reportData;
  
  console.log('🔍 ProcSummaryComponent render - reportData:', reportData);
  console.log('🔍 ProcSummaryComponent render - report:', report);
  console.log('🔍 ProcSummaryComponent render - isLoading:', isLoading);
  console.log('🔍 ProcSummaryComponent render - outputsList:', outputsList);
  
  // Show loading state
  if (isLoading) {
    return (
      <Box sx={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        minHeight: 'calc(100vh - 200px)',
        backgroundColor: '#f8fafc'
      }}>
        <Box sx={{ textAlign: 'center' }}>
          <CircularProgress size={50} sx={{ color: '#2563eb', mb: 2 }} />
          <Typography variant="body2" sx={{ color: '#64748b' }}>
            Loading procedure summary...
          </Typography>
        </Box>
      </Box>
    );
  }
  
  // If we have fetched data from the database, display it
  if (report && report.title && report.details) {
    return (
      <Box className="s48-fade-in" sx={{ 
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        overflow: 'auto',
        backgroundColor: '#f8fafc',
        minHeight: 'calc(100vh - 200px)',
        width: '100%'
      }}>
        <Box sx={{ width: '90%', maxWidth: '1000px', margin: '0 auto', px: { xs: '1rem', md: '2rem' }, py: { xs: '1rem', md: '2rem' } }}>
        {tokenLimitReached && (
          <Alert severity="warning" sx={{ mb: 3, backgroundColor: '#fef3c7', borderColor: '#f59e0b' }} icon={<Icon icon="mdi:alert-circle-outline" />}>
            <Typography variant="body2" sx={{ fontWeight: 'bold', mb: 0.5 }}>
              Analysis Incomplete - Token Limit Reached
            </Typography>
            <Typography variant="caption" sx={{ color: '#b45309' }}>
              Some content sections were not fully analyzed due to API token limits. Please upgrade to a pro account to access comprehensive analysis of all sections.
            </Typography>
          </Alert>
        )}
        
        <Card elevation={2} sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h4" gutterBottom sx={{ 
              color: '#1e293b', 
              display: 'flex', 
              alignItems: 'center', 
              mb: 3,
              fontWeight: 'bold'
            }}>
              <Icon icon="mdi:file-document-outline" style={{ fontSize: '1.8rem', marginRight: '0.75rem', color: '#2563eb' }} />
              {report.title}
            </Typography>
            
            <Divider sx={{ mb: 3 }} />
            
            <Typography 
              variant="body1" 
              sx={{ 
                lineHeight: 1.8, 
                color: '#374151',
                fontSize: '1.05rem',
                whiteSpace: 'pre-wrap',
                wordWrap: 'break-word'
              }}
            >
              {report.details}
            </Typography>
          </CardContent>
        </Card>
        </Box>
      </Box>
    );
  }

  const renderCaseDetails = () => (
    <Card elevation={2} sx={{ mb: 3 }}>
      <CardContent>
        <Typography variant="h5" gutterBottom sx={{ color: '#1e293b', display: 'flex', alignItems: 'center', mb: 3 }}>
          <Icon icon="mdi:clipboard-text" style={{ fontSize: '1.5rem', marginRight: '0.5rem', color: '#2563eb' }} />
          1.0 Case Details
        </Typography>
        
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 }}>
          <Box>
            <Typography variant="subtitle2" sx={{ fontWeight: 'bold', color: '#374151' }}>
              Patient Name:
            </Typography>
            <Typography variant="body2" sx={{ mb: 2, color: '#6b7280' }}>
              {report.caseDetails.patientName}
            </Typography>
            
            <Typography variant="subtitle2" sx={{ fontWeight: 'bold', color: '#374151' }}>
              Date of Surgery:
            </Typography>
            <Typography variant="body2" sx={{ mb: 2, color: '#6b7280' }}>
              {report.caseDetails.dateOfSurgery}
            </Typography>
            
            <Typography variant="subtitle2" sx={{ fontWeight: 'bold', color: '#374151' }}>
              Surgeon:
            </Typography>
            <Typography variant="body2" sx={{ mb: 2, color: '#6b7280' }}>
              {report.caseDetails.surgeon}
            </Typography>
          </Box>
          
          <Box>
            <Typography variant="subtitle2" sx={{ fontWeight: 'bold', color: '#374151' }}>
              Preoperative Diagnosis:
            </Typography>
            <Typography variant="body2" sx={{ mb: 2, color: '#6b7280' }}>
              {report.caseDetails.preoperativeDiagnosis}
            </Typography>
            
            <Typography variant="subtitle2" sx={{ fontWeight: 'bold', color: '#374151' }}>
              Postoperative Diagnosis:
            </Typography>
            <Typography variant="body2" sx={{ mb: 2, color: '#6b7280' }}>
              {report.caseDetails.postoperativeDiagnosis}
            </Typography>
            
            <Typography variant="subtitle2" sx={{ fontWeight: 'bold', color: '#374151' }}>
              Procedure Performed:
            </Typography>
            <Typography variant="body2" sx={{ color: '#6b7280' }}>
              {report.caseDetails.procedurePerformed}
            </Typography>
          </Box>
        </Box>
      </CardContent>
    </Card>
  );

  const renderSurgicalRationale = () => (
    <Card elevation={2} sx={{ mb: 3 }}>
      <CardContent>
        <Typography variant="h5" gutterBottom sx={{ color: '#1e293b', display: 'flex', alignItems: 'center', mb: 3 }}>
          <Icon icon="mdi:target" style={{ fontSize: '1.5rem', marginRight: '0.5rem', color: '#2563eb' }} />
          2.0 {report.surgicalRationale.title}
        </Typography>
        
        <Typography 
          variant="body1" 
          sx={{ mb: 3, lineHeight: 1.7, color: '#374151' }}
          data-field-type="surgical-rationale"
          data-section="content"
        >
          {report.surgicalRationale.content}
        </Typography>
        
        <Typography variant="h6" sx={{ mb: 2, color: '#1e293b' }}>
          Primary Benefits:
        </Typography>
        
        {report.surgicalRationale.benefits.map((benefit, index) => (
          <Box key={index} sx={{ mb: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'flex-start', mb: 1 }}>
              <Icon icon="mdi:check-circle" style={{ fontSize: '1.2rem', color: '#10b981', marginRight: '0.5rem', marginTop: '0.1rem' }} />
              <Typography variant="subtitle2" sx={{ fontWeight: 'bold', color: '#1e293b' }}>
                {benefit.title}
              </Typography>
            </Box>
            <Typography variant="body2" sx={{ ml: 4, color: '#6b7280', lineHeight: 1.6 }}>
              {benefit.description}
            </Typography>
          </Box>
        ))}
      </CardContent>
    </Card>
  );

  const renderProcedureSteps = () => (
    <Card elevation={2} sx={{ mb: 3 }}>
      <CardContent>
        <Typography variant="h5" gutterBottom sx={{ color: '#1e293b', display: 'flex', alignItems: 'center', mb: 3 }}>
          <Icon icon="mdi:format-list-numbered" style={{ fontSize: '1.5rem', marginRight: '0.5rem', color: '#2563eb' }} />
          3.0 Chronological Description of Procedure
        </Typography>
        
        {report.procedureSteps.map((step, index) => (
          <Box key={index} sx={{ mb: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
              <Chip 
                label={step.step} 
                size="small" 
                sx={{ 
                  mr: 2, 
                  backgroundColor: '#dbeafe', 
                  color: '#1e40af',
                  fontWeight: 'bold'
                }} 
              />
              <Typography variant="h6" sx={{ color: '#1e293b', fontWeight: '600' }}>
                {step.title}
              </Typography>
            </Box>
            <Typography variant="body1" sx={{ 
              color: '#374151', 
              lineHeight: 1.7,
              pl: 6,
              borderLeft: '3px solid #e5e7eb',
              paddingLeft: '1rem'
            }}>
              {step.content}
            </Typography>
            {index < report.procedureSteps.length - 1 && <Divider sx={{ mt: 3 }} />}
          </Box>
        ))}
      </CardContent>
    </Card>
  );

  const renderIntraoperativeFindings = () => (
    <Card elevation={2} sx={{ mb: 3 }}>
      <CardContent>
        <Typography variant="h5" gutterBottom sx={{ color: '#1e293b', display: 'flex', alignItems: 'center', mb: 3 }}>
          <Icon icon="mdi:magnify" style={{ fontSize: '1.5rem', marginRight: '0.5rem', color: '#2563eb' }} />
          4.0 {report.intraoperativeFindings.title}
        </Typography>
        
        <Typography variant="body1" sx={{ mb: 3, lineHeight: 1.7, color: '#374151' }}>
          {report.intraoperativeFindings.description}
        </Typography>
        
        <Typography variant="h6" sx={{ mb: 3, color: '#1e293b' }}>
          Key Pathological Findings:
        </Typography>
        
        {report.intraoperativeFindings.findings.map((finding, index) => (
          <Box key={index} sx={{ mb: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'flex-start', mb: 1 }}>
              <Typography variant="subtitle1" sx={{ 
                fontWeight: 'bold', 
                color: '#dc2626',
                mr: 1,
                minWidth: '1.5rem'
              }}>
                {index + 1}.
              </Typography>
              <Typography variant="subtitle1" sx={{ fontWeight: 'bold', color: '#1e293b' }}>
                {finding.title}:
              </Typography>
            </Box>
            <Typography variant="body1" sx={{ 
              ml: 3, 
              color: '#374151', 
              lineHeight: 1.6,
              borderLeft: '2px solid #fef3c7',
              paddingLeft: '1rem',
              backgroundColor: '#fffbeb',
              padding: '0.75rem',
              borderRadius: '0.375rem'
            }}>
              {finding.description}
            </Typography>
          </Box>
        ))}
        
        <Box sx={{ 
          mt: 4, 
          p: 3, 
          backgroundColor: '#f0f9ff', 
          borderRadius: '0.75rem',
          border: '1px solid #bae6fd'
        }}>
          <Typography variant="h6" sx={{ 
            color: '#0369a1', 
            mb: 1,
            display: 'flex',
            alignItems: 'center',
            userSelect: 'text'
          }}>
            <Icon icon="mdi:clipboard-check" style={{ fontSize: '1.2rem', marginRight: '0.5rem' }} />
            Conclusion:
          </Typography>
          <Typography variant="body1" sx={{ color: '#0c4a6e', lineHeight: 1.6 }}>
            {report.intraoperativeFindings.conclusion}
          </Typography>
        </Box>
      </CardContent>
    </Card>
  );

  // If no data available, show empty state
  if (!report && !reportData) {
    return (
      <Box className="s48-fade-in" sx={{ 
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: 'calc(100vh - 200px)',
        backgroundColor: '#f8fafc',
        padding: { xs: '1rem', md: '2rem' }
      }}>
        <Card elevation={2} sx={{ maxWidth: 400, textAlign: 'center' }}>
          <CardContent>
            <Icon icon="mdi:information-outline" style={{ fontSize: '3rem', color: '#94a3b8', marginBottom: '1rem', display: 'block' }} />
            <Typography variant="h6" sx={{ color: '#1e293b', mb: 1, fontWeight: 'bold' }}>
              No Information Provided
            </Typography>
            <Typography variant="body2" sx={{ color: '#64748b' }}>
              Procedure summary data is not available for this case yet.
            </Typography>
          </CardContent>
        </Card>
      </Box>
    );
  }

  // Render the AI analysis JSON structure
  if (report && report.sections) {
    return (
      <Box className="s48-fade-in" sx={{ 
        overflow: 'auto',
        padding: { xs: '1rem', md: '2rem' },
        backgroundColor: '#f8fafc',
        minHeight: 'calc(100vh - 200px)'
      }}>
        {report.sections.map((section, idx) => (
          <Card key={idx} elevation={2} sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant="h5" sx={{ color: '#1e293b', mb: 2, fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: 1, userSelect: 'text' }} data-field-type="name" data-item-index={idx}>
                <Icon icon="mdi:file-document-outline" style={{ fontSize: '1.5rem', color: '#2563eb' }} />
                {section.title}
              </Typography>
              
              <Divider sx={{ mb: 2 }} />
              
              {/* Render details text */}
              {section.details && (
                <Typography 
                  variant="body1" 
                  sx={{ 
                    lineHeight: 1.8, 
                    color: '#374151',
                    fontSize: '1.05rem',
                    whiteSpace: 'pre-wrap',
                    wordWrap: 'break-word',
                    userSelect: 'text'
                  }}
                  data-field-type="description"
                  data-item-index={idx}
                >
                  {section.details}
                </Typography>
              )}
              
              {/* Render steps */}
              {section.steps && Array.isArray(section.steps) && (
                <Box>
                  {section.steps.map((step, stepIdx) => (
                    <Box key={stepIdx} sx={{ mb: 3 }} data-field-type="step" data-step-index={stepIdx}>
                      <Typography variant="h6" sx={{ color: '#1e293b', fontWeight: 'bold', mb: 1, userSelect: 'text' }} data-field-type="heading" data-step-index={stepIdx}>
                        {step.heading}
                      </Typography>
                      {step.subheading && (
                        <Typography variant="subtitle2" sx={{ color: '#2563eb', fontWeight: 'bold', mb: 1, userSelect: 'text' }} data-field-type="subheading" data-step-index={stepIdx}>
                          {step.subheading}
                        </Typography>
                      )}
                      <Typography variant="body2" sx={{ color: '#374151', lineHeight: 1.6, userSelect: 'text' }} data-field-type="description" data-step-index={stepIdx}>
                        {step.description}
                      </Typography>
                      {stepIdx < section.steps.length - 1 && <Divider sx={{ mt: 2 }} />}
                    </Box>
                  ))}
                </Box>
              )}
              
              {/* Render items (for anatomical landmarks, etc) */}
              {section.items && Array.isArray(section.items) && (
                <Box>
                  {section.items.map((item, itemIdx) => (
                    <Box key={itemIdx} sx={{ mb: 2 }} data-field-type="item" data-item-index={itemIdx}>
                      <Typography variant="subtitle1" sx={{ color: '#1e293b', fontWeight: 'bold', mb: 1, userSelect: 'text' }} data-field-type="name" data-item-index={itemIdx}>
                        {item.name}
                      </Typography>
                      <Typography variant="body2" sx={{ color: '#374151', lineHeight: 1.6, userSelect: 'text' }} data-field-type="description" data-item-index={itemIdx}>
                        {item.description}
                      </Typography>
                      {itemIdx < section.items.length - 1 && <Divider sx={{ mt: 2 }} />}
                    </Box>
                  ))}
                </Box>
              )}
            </CardContent>
          </Card>
        ))}
      </Box>
    );
  }

  return (
    <Box className="s48-fade-in" sx={{ 
      overflow: 'auto',
      padding: { xs: '1rem', md: '2rem' },
      backgroundColor: '#f8fafc',
      minHeight: 'calc(100vh - 200px)'
    }}>
      <Typography variant="h3" sx={{ 
        color: '#1e293b', 
        fontWeight: 'bold',
        mb: 2,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: { xs: '1.5rem', sm: '2rem', md: '3rem' },
        userSelect: 'text'
      }}>
        Procedure Summary
      </Typography>
      
      <Card elevation={2} sx={{ textAlign: 'center', p: 4 }}>
        <Icon icon="mdi:information-outline" style={{ fontSize: '3rem', color: '#94a3b8', marginBottom: '1rem', display: 'block' }} />
        <Typography variant="h6" sx={{ color: '#1e293b', mb: 1, fontWeight: 'bold', userSelect: 'text' }}>
          No Information Provided
        </Typography>
        <Typography variant="body2" sx={{ color: '#64748b' }}>
          Unable to load procedure summary data.
        </Typography>
      </Card>
    </Box>
  );
};

export default ProcSummaryComponent;