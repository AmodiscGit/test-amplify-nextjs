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
  RadialBar,
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis
} from 'recharts';
import { Icon } from '@iconify/react';
import handTrackingData from '../data/handTrackingScores.json';

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

const HandTrackingDashboard = () => {
  const data = handTrackingData;

  // Safety check for data structure
  if (!data || !data.panels) {
    return (
      <Box sx={{ p: 3, textAlign: 'center' }}>
        <Typography variant="h5" color="error">
          Error: Hand tracking data not available
        </Typography>
      </Box>
    );
  }

  // Prepare data for timeline segments chart with null safety
  const movementTimelineData = data.panels.attentionHub?.activeMovementRatio?.timelineSegments?.map(segment => ({
    phase: segment.segment.replace(/and/g, '&'),
    activeRatio: Math.round((segment.value || 0) * 100),
    hesitationScore: data.panels.cognitiveLoadBar?.hesitationScore?.timelineSegments?.find(h => h.segment === segment.segment)?.score || 0,
    motionSmoothness: Math.round((data.panels.precisionAndStabilityStrip?.motionSmoothnessIndex?.timelineSegments?.find(m => m.segment === segment.segment)?.value || 0) * 100)
  })) || [];

  // Prepare instrument usage data for pie chart
  const instrumentData = data.panels.attentionHub?.dwellTimePerInstrument?.instruments?.map(instrument => ({
    name: instrument.label,
    value: instrument.percentOfActive || 0,
    activeMs: instrument.activeMs || 0
  })) || [];

  // Prepare spider/radar chart data for performance metrics
  const performanceRadarData = [
    { axis: 'Active Movement', value: 86 },
    { axis: 'Purposeful Movement', value: 92 },
    { axis: 'Bimanual Coordination', value: 74 },
    { axis: 'Positional Accuracy', value: 91 },
    { axis: 'Motion Smoothness', value: 67 },
    { axis: 'Assistant Interaction', value: 86 },
    { axis: 'Tremor Control', value: 88 },
    { axis: 'Workflow Efficiency', value: 79 }
  ];

  // Performance metrics for radial chart
  const performanceMetrics = [
    {
      name: 'Active Movement',
      value: Math.round((data.panels.attentionHub?.activeMovementRatio?.value || 0) * 100),
      fill: '#10b981'
    },
    {
      name: 'Purposeful Movement',
      value: Math.round((data.panels.attentionHub?.purposefulMovementIndex?.value || 0) * 100),
      fill: '#3b82f6'
    },
    {
      name: 'Bimanual Coordination',
      value: Math.round((data.panels.situationalAwarenessOrb?.bimanualCoordination?.value || 0) * 100),
      fill: '#f59e0b'
    },
    {
      name: 'Motion Smoothness',
      value: Math.round((data.panels.precisionAndStabilityStrip?.motionSmoothnessIndex?.value || 0) * 100),
      fill: '#ef4444'
    }
  ];

  // Tremor analysis data for line chart
  const tremorTimelineData = data.panels.cognitiveLoadBar?.handTremorIndex?.timelineSegments?.map(segment => ({
    phase: segment.segment.replace(/and/g, '&'),
    tremorIndex: Math.round((segment.value || 0) * 100),
    assistantEfficiency: Math.round((data.panels.situationalAwarenessOrb?.assistantInteractionEfficiency?.timelineSegments?.find(a => a.segment === segment.segment)?.value || 0) * 100)
  })) || [];

  const getPerformanceLevel = (value, thresholds) => {
    if (value >= (thresholds?.high || 0.85) * 100) return { level: 'Excellent', color: '#10b981' };
    if (value >= (thresholds?.medium || 0.75) * 100) return { level: 'Good', color: '#f59e0b' };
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
            <Icon icon="mdi:hand-back-right-outline" style={{ fontSize: '2rem', color: '#10b981', marginRight: '1rem' }} />
            <Typography variant="h4" sx={{ fontWeight: 'bold', color: '#1e293b' }}>
              Hand Tracking Analytics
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
            {/* Overall Score Card - First on mobile */}
            <Grid item xs={12} sm={6} md={2.4} sx={{ order: { xs: -1, md: 5 } }}>
              <Card sx={{ 
                height: '100%', 
                background: 'linear-gradient(135deg, #10b981 0%, #34d399 100%)',
                color: 'white'
              }}>
                <CardContent sx={{ textAlign: 'center', py: 3 }}>
                  <Typography variant="h6" sx={{ mb: 2, fontWeight: 'bold', opacity: 0.9 }}>
                    Overall Score
                  </Typography>
                  <Typography variant="h2" sx={{ fontWeight: 'bold', mb: 1 }}>
                    92%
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
            
            {[
              {
                title: 'Active Movement Ratio',
                value: data.panels.attentionHub?.activeMovementRatio?.value || 0,
                thresholds: data.panels.attentionHub?.activeMovementRatio?.thresholds,
                icon: 'mdi:gesture-tap',
                format: 'percentage'
              },
              {
                title: 'Purposeful Movement',
                value: data.panels.attentionHub?.purposefulMovementIndex?.value || 0,
                thresholds: data.panels.attentionHub?.purposefulMovementIndex?.thresholds,
                icon: 'mdi:target',
                format: 'percentage'
              },
              {
                title: 'Hand Tremor Control',
                value: 1 - (data.panels.cognitiveLoadBar?.handTremorIndex?.value || 0),
                thresholds: { low: 0.4, medium: 0.6, high: 0.8 },
                icon: 'mdi:wave',
                format: 'percentage'
              },
              {
                title: 'Motion Smoothness',
                value: data.panels.precisionAndStabilityStrip?.motionSmoothnessIndex?.value || 0,
                thresholds: { low: 0.6, medium: 0.8, high: 0.9 },
                icon: 'mdi:chart-line-variant',
                format: 'percentage'
              }
            ].map((metric, index) => {
              const performance = getPerformanceLevel(metric.value * 100, metric.thresholds);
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
          </Grid>
        </Grid>          {/* Movement Activity Timeline */}
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center' }}>
                  <Icon icon="mdi:timeline" style={{ marginRight: '0.5rem' }} />
                  Movement Activity by Procedure Phase
                </Typography>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={movementTimelineData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="phase" angle={-45} textAnchor="end" height={120} tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="activeRatio" stroke="#10b981" strokeWidth={3} name="Active Movement (%)" />
                    <Line type="monotone" dataKey="motionSmoothness" stroke="#3b82f6" strokeWidth={2} name="Motion Smoothness (%)" />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </Grid>

          {/* Instrument Usage Distribution */}
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center' }}>
                  <Icon icon="mdi:tools" style={{ marginRight: '0.5rem' }} />
                  Instrument Usage Distribution
                </Typography>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={instrumentData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, value }) => `${name}: ${value}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {instrumentData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => [`${value}%`, 'Active Time']} />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </Grid>

          {/* Performance Radar Chart */}
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center' }}>
                  <Icon icon="mdi:radar" style={{ marginRight: '0.5rem' }} />
                  Performance Metrics Spider Chart
                </Typography>
                <ResponsiveContainer width="100%" height={300}>
                  <RadarChart cx="50%" cy="50%" outerRadius="80%" data={performanceRadarData}>
                    <PolarGrid />
                    <PolarAngleAxis dataKey="axis" tick={{ fontSize: 11 }} />
                    <PolarRadiusAxis angle={90} domain={[0, 100]} tick={false} />
                    <Radar
                      name="Hand Performance"
                      dataKey="value"
                      stroke="#10b981"
                      fill="#10b981"
                      fillOpacity={0.3}
                      strokeWidth={3}
                    />
                    <Legend />
                    <Tooltip formatter={(value) => [`${value}%`, 'Score']} />
                  </RadarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </Grid>

          {/* Tremor and Efficiency Analysis */}
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center' }}>
                  <Icon icon="mdi:pulse" style={{ marginRight: '0.5rem' }} />
                  Tremor Control & Assistant Efficiency
                </Typography>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={tremorTimelineData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="phase" angle={-45} textAnchor="end" height={120} tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="tremorIndex" stroke="#ef4444" strokeWidth={3} name="Tremor Index (%)" />
                    <Line type="monotone" dataKey="assistantEfficiency" stroke="#8b5cf6" strokeWidth={2} name="Assistant Efficiency (%)" />
                  </LineChart>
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
                  Key Performance Indicators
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

          {/* Movement Composition Bar Chart */}
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center' }}>
                  <Icon icon="mdi:chart-bar" style={{ marginRight: '0.5rem' }} />
                  Movement Type Breakdown
                </Typography>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart
                    data={[{
                      name: 'Movement Types',
                      straightToTarget: data.panels.attentionHub?.purposefulMovementIndex?.components?.straightToTargetMovementsPct || 0,
                      microCorrection: data.panels.attentionHub?.purposefulMovementIndex?.components?.microCorrectionMovementsPct || 0,
                      wastedMovement: data.panels.attentionHub?.purposefulMovementIndex?.components?.wastedMovementsPct || 0
                    }]}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="straightToTarget" stackId="a" fill="#10b981" name="Straight to Target (%)" />
                    <Bar dataKey="microCorrection" stackId="a" fill="#f59e0b" name="Micro Corrections (%)" />
                    <Bar dataKey="wastedMovement" stackId="a" fill="#ef4444" name="Wasted Movement (%)" />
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
                        Movement Analysis
                      </Typography>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                        <Typography variant="body2">Active Time:</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                          {Math.round((data.panels.attentionHub?.activeMovementRatio?.value || 0) * 100)}%
                        </Typography>
                      </Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                        <Typography variant="body2">Purposeful Index:</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                          {Math.round((data.panels.attentionHub?.purposefulMovementIndex?.value || 0) * 100)}%
                        </Typography>
                      </Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="body2">Path Length:</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                          {((data.panels.workflowEfficiencyPanel?.trajectoryComplexity?.totalPathLengthMm || 0) / 1000).toFixed(1)}m
                        </Typography>
                      </Box>
                    </Paper>
                  </Grid>
                  <Grid item xs={12} md={4}>
                    <Paper sx={{ p: 2, bgcolor: '#f8fafc' }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 1 }}>
                        Precision & Control
                      </Typography>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                        <Typography variant="body2">Positional Accuracy:</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                          {Math.round((data.panels.precisionAndStabilityStrip?.positionalAccuracy?.value || 0) * 100)}%
                        </Typography>
                      </Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                        <Typography variant="body2">Tremor Index:</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                          {Math.round((data.panels.cognitiveLoadBar?.handTremorIndex?.value || 0) * 100)}%
                        </Typography>
                      </Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="body2">Mean Deviation:</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                          {data.panels.precisionAndStabilityStrip?.positionalAccuracy?.meanDeviationMm || 'N/A'}mm
                        </Typography>
                      </Box>
                    </Paper>
                  </Grid>
                  <Grid item xs={12} md={4}>
                    <Paper sx={{ p: 2, bgcolor: '#f8fafc' }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 1 }}>
                        Coordination & Teamwork
                      </Typography>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                        <Typography variant="body2">Bimanual Coordination:</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                          {Math.round((data.panels.situationalAwarenessOrb?.bimanualCoordination?.value || 0) * 100)}%
                        </Typography>
                      </Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                        <Typography variant="body2">Assistant Interaction:</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                          {Math.round((data.panels.situationalAwarenessOrb?.assistantInteractionEfficiency?.value || 0) * 100)}%
                        </Typography>
                      </Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="body2">Hand-off Events:</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                          {data.panels.situationalAwarenessOrb?.assistantInteractionEfficiency?.handOffEvents || 'N/A'}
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

export default HandTrackingDashboard;