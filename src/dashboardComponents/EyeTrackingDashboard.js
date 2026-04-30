import React from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Grid,
  Chip,
  Paper,
  Divider
} from '@mui/material';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  RadialBarChart,
  RadialBar
} from 'recharts';
import { Icon } from '@iconify/react';
import eyeTrackingData from '../data/eyeTrackingScores.json';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D'];

const EyeTrackingDashboard = () => {
  const data = eyeTrackingData;

  // Safety check for data structure
  if (!data || !data.panels) {
    return (
      <Box sx={{ p: 3, textAlign: 'center' }}>
        <Typography variant="h5" color="error">
          Error: Eye tracking data not available
        </Typography>
      </Box>
    );
  }

  // Prepare data for timeline segments chart with null safety
  const fixationTimelineData = data.panels.attentionHub?.fixationDuration?.timelineSegments?.map(segment => ({
    phase: segment.segment.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
    fixationMs: segment.meanMs || 0,
    hesitationScore: data.panels.cognitiveLoadBar?.hesitationScore?.timelineSegments?.find(h => h.segment === segment.segment)?.score || 0
  })) || [];

  // Prepare ROI dwell time data for pie chart with null safety
  const roiDwellData = data.panels.attentionHub?.dwellTimePerRoi?.rois?.map(roi => ({
    name: roi.label,
    value: roi.percentOfTotal || 0,
    dwellMs: roi.dwellMs || 0
  })) || [];

  // Prepare transition matrix data for heatmap visualization with null safety
  const transitionData = data.panels.workflowEfficiencyPanel?.transitionMatrix?.rois?.map((sourceRoi, i) => ({
    source: sourceRoi.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
    primary_field: Math.round((data.panels.workflowEfficiencyPanel?.transitionMatrix?.matrix?.[i]?.[0] || 0) * 100),
    monitor_main: Math.round((data.panels.workflowEfficiencyPanel?.transitionMatrix?.matrix?.[i]?.[1] || 0) * 100),
    instrument_tray: Math.round((data.panels.workflowEfficiencyPanel?.transitionMatrix?.matrix?.[i]?.[2] || 0) * 100),
    assistant: Math.round((data.panels.workflowEfficiencyPanel?.transitionMatrix?.matrix?.[i]?.[3] || 0) * 100)
  })) || [];

  // Performance metrics for radial chart with null safety
  const performanceMetrics = [
    {
      name: 'Focus Index',
      value: Math.round((data.panels.attentionHub?.focusedAttentionIndex?.value || 0) * 100),
      fill: '#8884D8'
    },
    {
      name: 'Peripheral Awareness',
      value: Math.round((data.panels.situationalAwarenessOrb?.peripheralAwareness?.value || 0) * 100),
      fill: '#00C49F'
    },
    {
      name: 'Monitor Engagement',
      value: Math.round((data.panels.situationalAwarenessOrb?.monitorEngagement?.value || 0) * 100),
      fill: '#FFBB28'
    },
    {
      name: 'Steady Fixation',
      value: Math.round((data.panels.precisionAndStabilityStrip?.steadyFixationIndex?.value || 0) * 100),
      fill: '#FF8042'
    }
  ];

  const getPerformanceLevel = (value, thresholds) => {
    if (value >= thresholds.high) return { level: 'Excellent', color: '#10b981' };
    if (value >= thresholds.medium) return { level: 'Good', color: '#f59e0b' };
    return { level: 'Needs Improvement', color: '#ef4444' };
  };

  return (
    <Box sx={{ 
      maxHeight: '70vh',
      overflowY: 'scroll',
      bgcolor: '#f8fafc'
    }}>
      <Box sx={{ p: 3, pb: 6 }}>
      {/* Header */}
      <Box sx={{ mb: 4 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <Icon icon="mdi:eye-outline" style={{ fontSize: '2rem', color: '#3b82f6', marginRight: '1rem' }} />
          <Typography variant="h4" sx={{ fontWeight: 'bold', color: '#1e293b' }}>
            Eye Tracking Analytics
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mb: 2 }}>
          <Chip label={`Session: ${data.sessionId}`} variant="outlined" />
          <Chip label={`Surgeon: ${data.surgeon.name}`} variant="outlined" />
          <Chip label={`Procedure: ${data.metadata.procedureType}`} variant="outlined" />
          <Chip label={`Duration: ${Math.round(data.metadata.durationSeconds / 60)} min`} variant="outlined" />
        </Box>
      </Box>

      <Grid container spacing={3}>
        {/* Performance Overview Cards */}
        <Grid item xs={12}>
          <Typography variant="h5" sx={{ mb: 2, fontWeight: 'bold' }}>Performance Overview</Typography>
          <Grid container spacing={2}>
            {[
              {
                title: 'Focused Attention Index',
                value: data.panels.attentionHub.focusedAttentionIndex.value,
                thresholds: data.panels.attentionHub.focusedAttentionIndex.thresholds,
                icon: 'mdi:target',
                format: 'percentage'
              },
              {
                title: 'Cognitive Load',
                value: 1 - data.panels.cognitiveLoadBar.pupilDilation.normalizedLoadIndex,
                thresholds: { low: 0.4, medium: 0.6, high: 0.8 },
                icon: 'mdi:brain',
                format: 'percentage'
              },
              {
                title: 'Hesitation Score',
                value: 1 - (data.panels.cognitiveLoadBar.hesitationScore.value / 100),
                thresholds: { low: 0.4, medium: 0.6, high: 0.8 },
                icon: 'mdi:timer-sand',
                format: 'percentage'
              },
              {
                title: 'Scanpath Efficiency',
                value: 1 - data.panels.workflowEfficiencyPanel.scanpathComplexity.normalized,
                thresholds: { low: 0.4, medium: 0.6, high: 0.8 },
                icon: 'mdi:chart-line',
                format: 'percentage'
              }
            ].map((metric, index) => {
              const performance = getPerformanceLevel(metric.value, metric.thresholds);
              return (
                <Grid item xs={12} sm={6} md={2.4} key={index}>
                  <Card sx={{ height: '100%' }}>
                    <CardContent>
                      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                        <Icon icon={metric.icon} style={{ fontSize: '1.5rem', color: performance.color, marginRight: '0.5rem' }} />
                        <Typography variant="h6" sx={{ fontSize: '0.9rem', fontWeight: 'bold' }}>
                          {metric.title}
                        </Typography>
                      </Box>
                      <Typography variant="h4" sx={{ color: performance.color, fontWeight: 'bold', mb: 1 }}>
                        {Math.round(metric.value * 100)}%
                      </Typography>
                      <Chip label={performance.level} size="small" sx={{ bgcolor: performance.color, color: 'white' }} />
                    </CardContent>
                  </Card>
                </Grid>
              );
            })}
            
            {/* Overall Score Card */}
            <Grid item xs={12} sm={6} md={2.4}>
              <Card sx={{ 
                height: '100%', 
                background: 'linear-gradient(135deg, #2196f3 0%, #64b5f6 100%)',
                color: 'white'
              }}>
                <CardContent sx={{ textAlign: 'center', py: 3 }}>
                  <Typography variant="h6" sx={{ mb: 2, fontWeight: 'bold', opacity: 0.9 }}>
                    Overall Score
                  </Typography>
                  <Typography variant="h2" sx={{ fontWeight: 'bold', mb: 1 }}>
                    84%
                  </Typography>
                  <Chip 
                    label="Excellent" 
                    size="small" 
                    sx={{ 
                      bgcolor: 'rgba(255,255,255,0.2)', 
                      color: 'white',
                      fontWeight: 'bold'
                    }} 
                  />
               
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </Grid>

        {/* Fixation Duration Timeline */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center' }}>
                <Icon icon="mdi:timeline" style={{ marginRight: '0.5rem' }} />
                Fixation Duration by Procedure Phase
              </Typography>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={fixationTimelineData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="phase" angle={-45} textAnchor="end" height={100} />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="fixationMs" stroke="#3b82f6" strokeWidth={3} name="Fixation Duration (ms)" />
                  <Line type="monotone" dataKey="hesitationScore" stroke="#ef4444" strokeWidth={2} name="Hesitation Score" />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </Grid>

        {/* ROI Attention Distribution */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center' }}>
                <Icon icon="mdi:pie-chart" style={{ marginRight: '0.5rem' }} />
                Attention Distribution by Region
              </Typography>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={roiDwellData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, value }) => `${name}: ${value}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {roiDwellData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => [`${value}%`, 'Time Spent']} />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </Grid>

        {/* Performance Metrics Radial Chart */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center' }}>
                <Icon icon="mdi:gauge" style={{ marginRight: '0.5rem' }} />
                Performance Metrics Overview
              </Typography>
              <ResponsiveContainer width="100%" height={300}>
                <RadialBarChart cx="50%" cy="50%" innerRadius="20%" outerRadius="80%" data={performanceMetrics}>
                  <RadialBar dataKey="value" cornerRadius={10} fill="#8884d8" />
                  <Tooltip formatter={(value) => [`${value}%`, 'Score']} />
                  <Legend />
                </RadialBarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </Grid>

        {/* Transition Matrix Heatmap */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center' }}>
                <Icon icon="mdi:matrix" style={{ marginRight: '0.5rem' }} />
                Gaze Transition Patterns
              </Typography>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={transitionData} layout="horizontal">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis dataKey="source" type="category" width={100} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="primary_field" stackId="a" fill="#0088FE" name="Surgical Field" />
                  <Bar dataKey="monitor_main" stackId="a" fill="#00C49F" name="Primary Monitor" />
                  <Bar dataKey="instrument_tray" stackId="a" fill="#FFBB28" name="Instrument Tray" />
                  <Bar dataKey="assistant" stackId="a" fill="#FF8042" name="Assistant" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </Grid>

        {/* Detailed Metrics */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center' }}>
                <Icon icon="mdi:chart-box" style={{ marginRight: '0.5rem' }} />
                Detailed Metrics
              </Typography>
              <Grid container spacing={3}>
                <Grid item xs={12} md={4}>
                  <Paper sx={{ p: 2, bgcolor: '#f8fafc' }}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 1 }}>
                      Fixation Analysis
                    </Typography>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                      <Typography variant="body2">Mean Duration:</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                        {data.panels.attentionHub.fixationDuration.meanMs}ms
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                      <Typography variant="body2">Median Duration:</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                        {data.panels.attentionHub.fixationDuration.medianMs}ms
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2">Expert Range:</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                        {data.panels.attentionHub.fixationDuration.expertRangeMs.min}-{data.panels.attentionHub.fixationDuration.expertRangeMs.max}ms
                      </Typography>
                    </Box>
                  </Paper>
                </Grid>
                <Grid item xs={12} md={4}>
                  <Paper sx={{ p: 2, bgcolor: '#f8fafc' }}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 1 }}>
                      Cognitive Load Indicators
                    </Typography>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                      <Typography variant="body2">Pupil Dilation:</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                        {data.panels.cognitiveLoadBar.pupilDilation.meanTaskMm}mm
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                      <Typography variant="body2">Load Index:</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                        {Math.round(data.panels.cognitiveLoadBar.pupilDilation.normalizedLoadIndex * 100)}%
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2">Hesitation Events:</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                        {data.panels.cognitiveLoadBar.hesitationScore.components.microPausesCount}
                      </Typography>
                    </Box>
                  </Paper>
                </Grid>
                <Grid item xs={12} md={4}>
                  <Paper sx={{ p: 2, bgcolor: '#f8fafc' }}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 1 }}>
                      Precision & Stability
                    </Typography>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                      <Typography variant="body2">Gaze Entropy:</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                        {data.panels.precisionAndStabilityStrip.gazeEntropy?.value?.toFixed?.(2) || 'N/A'}
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                      <Typography variant="body2">Steady Fixation:</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                        {data.panels.precisionAndStabilityStrip.steadyFixationIndex?.value ? Math.round(data.panels.precisionAndStabilityStrip.steadyFixationIndex.value * 100) + '%' : 'N/A'}
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2">Micro Jitter:</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                        {data.panels.precisionAndStabilityStrip.microJitterArcMinMean?.toFixed?.(1) || 'N/A'} arcmin
                      </Typography>
                    </Box>
                  </Paper>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
      </Box>
    </Box>
  );
};

export default EyeTrackingDashboard;