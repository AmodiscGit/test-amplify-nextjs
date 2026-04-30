// DeepDiveComponent.jsx
// ✅ Story Mode stepper + progress + animated subtopics + “Completed” checkmarks + MULTIPLE open accordions// ✅ Text-to-Speech with Polly/Web Speech API toggle// Requires: npm i framer-motion

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Box,
  Typography,
  Paper,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Chip,
  IconButton
} from '@mui/material';
import { Icon } from '@iconify/react';
import { useSelector } from 'react-redux';
import { useParentNamespaceList } from 'src/s48/Hooks/useLists';
import { parseGeminiAnalysis } from 'src/utils/parseGeminiAnalysis';
import SelectableAIOutput from 'src/s48ReactComponents/SelectableAIOutput';
import { motion } from 'framer-motion';
import { startSpeech, stopSpeech } from 'src/services/ttsService';
import { isUsingPolly } from 'src/config/ttsConfig';

const MotionBox = motion(Box);

const slugify = (s) =>
  String(s || '')
    .toLowerCase()
    .trim()
    .replace(/['"]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'section';

const ensureSectionIds = (arr) =>
  (arr || []).map((s, idx) => ({
    ...s,
    id: s.id || `${slugify(s.title || s.heading || `section-${idx + 1}`)}-${idx + 1}`
  }));

function LoadingState() {
  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '60vh',
        flexDirection: 'column',
        gap: 2
      }}
    >
      <Icon icon="mdi:loading" className="animate-spin" style={{ fontSize: '3rem' }} />
      <Typography variant="h6">Loading deep dive analysis...</Typography>
    </Box>
  );
}

function ProgressLine({ runKey }) {
  return (
    <Box sx={{ position: 'absolute', left: 0, right: 0, top: 0, height: 3, overflow: 'hidden' }}>
      <motion.div
        key={runKey}
        initial={{ width: '0%', opacity: 0.9 }}
        animate={{ width: '100%', opacity: 1 }}
        transition={{ duration: 0.85, ease: 'easeInOut' }}
        style={{
          height: '100%',
          background:
            'linear-gradient(90deg, rgba(25,118,210,0.0), rgba(25,118,210,0.85), rgba(245,158,11,0.85), rgba(245,158,11,0.0))'
        }}
      />
    </Box>
  );
}

/** Tiny dot “droplets” that fly in on open */
function DataDroplets({ runKey }) {
  const dots = useMemo(() => Array.from({ length: 9 }), []);
  return (
    <Box sx={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}>
      {dots.map((_, i) => (
        <motion.div
          key={`${runKey}-dot-${i}`}
          initial={{ x: -24, y: 10 + i * 10, opacity: 0, scale: 0.7 }}
          animate={{ x: 220 + (i % 3) * 42, opacity: [0, 0.85, 0], scale: [0.7, 1, 0.9] }}
          transition={{ duration: 0.7, delay: i * 0.03, ease: 'easeOut' }}
          style={{
            position: 'absolute',
            width: 6,
            height: 6,
            borderRadius: 999,
            background: 'rgba(25,118,210,0.55)'
          }}
        />
      ))}
    </Box>
  );
}

/**
 * StoryStepper: curved path + nodes
 */
function StoryStepper({ sections, activeId, visitedIds, onPick, height = 260 }) {
  const activeIndex = Math.max(0, sections.findIndex((s) => s.id === activeId));

  const nodePoints = useMemo(
    () => [
      { x: 70, y: 165 },
      { x: 185, y: 95 },
      { x: 315, y: 145 },
      { x: 450, y: 75 },
      { x: 585, y: 125 },
      { x: 720, y: 85 }
    ],
    []
  );

  const pathD =
    'M 70 165 C 125 110, 155 105, 185 95 C 235 78, 280 175, 315 145 C 360 106, 400 60, 450 75 C 505 92, 545 150, 585 125 C 640 95, 680 70, 720 85';

  const viewBox = '0 0 800 220';

  return (
    <Box
      sx={{
        position: 'relative',
        height,
        borderRadius: 4,
        bgcolor: '#fff',
        border: '1px solid #e2e8f0',
        boxShadow: '0 10px 30px rgba(2,6,23,0.08)',
        overflow: 'hidden'
      }}
    >
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(circle at 20% 20%, rgba(25,118,210,0.10), transparent 55%), radial-gradient(circle at 80% 70%, rgba(245,158,11,0.08), transparent 55%)'
        }}
      />

      <Box sx={{ position: 'absolute', inset: 0, p: 2 }}>
        <svg viewBox={viewBox} width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
          <path
            d={pathD}
            fill="none"
            stroke="rgba(25,118,210,0.18)"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray="6 10"
          />

          <motion.path
            d={pathD}
            fill="none"
            stroke="rgba(25,118,210,0.65)"
            strokeWidth="5"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: sections.length > 1 ? activeIndex / (sections.length - 1) : 0 }}
            transition={{ type: 'spring', stiffness: 120, damping: 22 }}
          />
        </svg>
      </Box>

      {sections.map((s, i) => {
        const pt = nodePoints[i] || nodePoints[nodePoints.length - 1];
        const isActive = s.id === activeId;
        const isVisited = visitedIds.has(s.id);

        return (
          <motion.div
            key={s.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.04, duration: 0.18 }}
            style={{
              position: 'absolute',
              left: `calc(${(pt.x / 800) * 100}% - 18px)`,
              top: `calc(${(pt.y / 220) * 100}% - 18px)`
            }}
          >
            <motion.button
              onClick={() => onPick(s)}
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.98 }}
              style={{
                width: 36,
                height: 36,
                borderRadius: 999,
                border: isActive
                  ? '2px solid rgba(245,158,11,0.95)'
                  : '1px solid rgba(25,118,210,0.30)',
                background: '#fff',
                boxShadow: isActive
                  ? '0 16px 40px rgba(2,6,23,0.20)'
                  : isVisited
                  ? '0 12px 26px rgba(2,6,23,0.14)'
                  : '0 10px 22px rgba(2,6,23,0.10)',
                cursor: 'pointer',
                display: 'grid',
                placeItems: 'center',
                position: 'relative',
                padding: 0
              }}
              aria-label={`Go to ${s.title || s.heading || `Step ${i + 1}`}`}
            >
              <motion.div
                animate={
                  isActive
                    ? { scale: [1, 1.12, 1], opacity: [0.95, 1, 0.95] }
                    : { scale: 1, opacity: 1 }
                }
                transition={isActive ? { duration: 1.6, repeat: Infinity, ease: 'easeInOut' } : {}}
                style={{
                  width: 14,
                  height: 14,
                  borderRadius: 999,
                  background: isActive
                    ? 'rgba(245,158,11,0.95)'
                    : isVisited
                    ? 'rgba(25,118,210,0.85)'
                    : 'rgba(148,163,184,0.75)'
                }}
              />

              <div
                style={{
                  position: 'absolute',
                  right: -8,
                  top: -8,
                  width: 18,
                  height: 18,
                  borderRadius: 999,
                  background: 'rgba(15,23,42,0.88)',
                  color: '#fff',
                  fontSize: 11,
                  fontWeight: 800,
                  display: 'grid',
                  placeItems: 'center'
                }}
              >
                {i + 1}
              </div>
            </motion.button>

            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: isActive ? 1 : 0.88, y: 0 }}
              transition={{ duration: 0.18 }}
              style={{ marginTop: 8, width: 150, transform: 'translateX(-57px)' }}
            >
              <div
                style={{
                  background: 'rgba(255,255,255,0.92)',
                  border: '1px solid rgba(226,232,240,1)',
                  borderRadius: 12,
                  padding: '8px 10px',
                  boxShadow: isActive
                    ? '0 16px 40px rgba(2,6,23,0.16)'
                    : '0 10px 22px rgba(2,6,23,0.10)'
                }}
              >
                <div
                  style={{
                    fontSize: 12.5,
                    fontWeight: 900,
                    color: '#0f172a',
                    lineHeight: 1.15,
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden'
                  }}
                >
                  {s.title || s.heading || `Step ${i + 1}`}
                </div>
                <div style={{ marginTop: 4, fontSize: 11.5, color: '#64748b', fontWeight: 700 }}>
                  {s.subheadings?.length ? `${s.subheadings.length} subtopics` : 'Open'}
                </div>
              </div>
            </motion.div>
          </motion.div>
        );
      })}
    </Box>
  );
}

const DeepDiveComponent = ({ caseObjectId: propsId }) => {
  const reduxCaseId = useSelector((state) => state.caseInfo?.caseObjectId);
  const caseObjectId = propsId || reduxCaseId;

  const analysisList = useParentNamespaceList({
    parentId: caseObjectId,
    namespace: caseObjectId ? 'AMO.USER.VFP.CASE.AIOUTPUTS' : null,
    stateOnly: !caseObjectId
  });

  const isLoading = !analysisList || analysisList.loaded === false;

  const [sections, setSections] = useState([]);
  const [selectedSection, setSelectedSection] = useState(null);
  const [visitedChapters, setVisitedChapters] = useState(() => new Set());
  const [procedureSummary, setProcedureSummary] = useState('');

  // MULTI-OPEN accordions:
  const [expandedAccordions, setExpandedAccordions] = useState(new Set());
  // “Opened at least once”
  const [openedOnce, setOpenedOnce] = useState(() => new Set());
  // “Completed” = opened once AND currently closed
  const [completed, setCompleted] = useState(() => new Set());

  // animation keys
  const [progressKey, setProgressKey] = useState(0);
  const [subtopicAnimKey, setSubtopicAnimKey] = useState(0);

  // Text-to-speech state
  const [playingPanelId, setPlayingPanelId] = useState(null);
  const synthRef = useRef(null);
  const audioRef = useRef(null);

  // Initialize speech synthesis
  useEffect(() => {
    if (!isUsingPolly()) {
      const synth = window.speechSynthesis;
      synthRef.current = synth;
      return () => {
        if (synth) synth.cancel();
      };
    }
  }, []);

  // Handle text-to-speech
  const handleSpeak = useCallback((panelId, text) => {
    // If already playing this panel, stop it
    if (playingPanelId === panelId) {
      stopSpeech();
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      setPlayingPanelId(null);
      return;
    }

    // Stop any current speech
    stopSpeech();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }

    // Small delay to ensure the API is ready for new speech
    setTimeout(() => {
      setPlayingPanelId(panelId);

      startSpeech(
        text,
        () => {
          setPlayingPanelId(null);
          audioRef.current = null;
        },
        (err) => {
          console.error('Speech error:', err);
          setPlayingPanelId(null);
          audioRef.current = null;
        }
      );
    }, 50);
  }, [playingPanelId]);

  // Load deep dive sections
  useEffect(() => {
    if (isLoading || !analysisList?.objects) return;

    try {
      const objectsArray = analysisList.objects || [];
      const analysisObject = objectsArray.find((obj) => obj.props?.some((p) => p.key === 'analysisData'));
      if (!analysisObject) {
        setSections([]);
        return;
      }

      const dataProp = analysisObject.props?.find((p) => p.key === 'analysisData');
      if (!dataProp?.value) {
        setSections([]);
        return;
      }

      const analysis = parseGeminiAnalysis(dataProp.value);
      const deepDiveData = analysis.deepDive || [];
      
      // Extract procedure summary from analysis
      setProcedureSummary(analysis.procedureSummary || '');

      const transformed = deepDiveData.map((item) => ({
        title: item.category,
        subheadings: item.subheadings || []
      }));

      const withIds = ensureSectionIds(transformed);
      setSections(withIds);

      if (withIds.length && !selectedSection) {
        setSelectedSection(withIds[0]);
        setVisitedChapters(new Set([withIds[0].id]));
      }
    } catch (err) {
      console.error('❌ Error parsing deep dive data:', err);
      setSections([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [analysisList, isLoading]);

  useEffect(() => {
    if (selectedSection?.id) setProgressKey((k) => k + 1);
  }, [selectedSection?.id]);

  const handlePick = (section) => {
    setSelectedSection(section);

    // new chapter: reset accordion state (but keep chapter progress)
    setExpandedAccordions(new Set(['panel0']));
    setOpenedOnce(new Set(['panel0']));
    setCompleted(new Set()); // nothing completed yet in this chapter
    setSubtopicAnimKey((k) => k + 1);

    setVisitedChapters((prev) => {
      const next = new Set(prev);
      next.add(section.id);
      return next;
    });
  };

  const handleAccordionChange = (panelId) => (event, isExpanded) => {
    setExpandedAccordions((prev) => {
      const next = new Set(prev);
      if (isExpanded) next.add(panelId);
      else next.delete(panelId);
      return next;
    });

    if (isExpanded) {
      // mark opened once
      setOpenedOnce((prev) => {
        const next = new Set(prev);
        next.add(panelId);
        return next;
      });
      // if reopened, it’s not “completed” anymore (it’s active again)
      setCompleted((prev) => {
        const next = new Set(prev);
        next.delete(panelId);
        return next;
      });
      setSubtopicAnimKey((k) => k + 1); // restart “populate” effects on open
    } else {
      // closing: if it was opened once, mark completed
      setCompleted((prev) => {
        const next = new Set(prev);
        if (openedOnce.has(panelId)) next.add(panelId);
        return next;
      });
    }
  };

  const activeIndex = useMemo(
    () => Math.max(0, sections.findIndex((s) => s.id === selectedSection?.id)),
    [sections, selectedSection]
  );

  const categoryIndex = useMemo(() => {
    const idx = sections.findIndex((s) => s.id === selectedSection?.id);
    return idx < 0 ? 0 : idx;
  }, [sections, selectedSection]);

  const listVariants = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.05 } }
  };
  const rowVariants = {
    hidden: { opacity: 0, y: 10, filter: 'blur(2px)' },
    show: {
      opacity: 1,
      y: 0,
      filter: 'blur(0px)',
      transition: { type: 'spring', stiffness: 260, damping: 24 }
    }
  };

  if (isLoading || sections.length === 0) return <LoadingState />;

  const current = selectedSection || sections[0];

  return (
    <Box sx={{ maxHeight: '70vh', overflowY: 'auto', bgcolor: '#f8fafc' }}>
      <Box sx={{ p: 3, pb: 6 }}>
        {/* Header */}
        <Box sx={{ mb: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
            <Icon icon="mdi:map-marker-path" style={{ fontSize: '2rem', color: '#f59e0b', marginRight: '1rem' }} />
            <Typography variant="h4" sx={{ fontWeight: 900, color: '#1e293b' }}>
              Deep Dive Analysis
            </Typography>
          </Box>

          <Paper sx={{ p: 3, bgcolor: '#fff', border: '1px solid #e2e8f0' }}>
            <Typography variant="body1" sx={{ color: '#64748b', lineHeight: 1.7 }}>
              {/* Story mode: explore the procedure as chapters. Subtopics animate in and show a tiny “Completed” check once you’ve opened and closed them. */}
           {procedureSummary} 
            </Typography>
          </Paper>
        </Box>

        {/* Story stepper */}
        <Box sx={{ maxWidth: 1040, margin: '0 auto' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
            <Typography variant="h5" sx={{ fontWeight: 900, color: '#1e293b' }}>
              Learning Path
            </Typography>
            <Chip
              label={`Explored ${visitedChapters.size}/${sections.length}`}
              sx={{ fontWeight: 900, bgcolor: 'rgba(25,118,210,0.10)', color: '#1976d2' }}
            />
          </Box>

          <StoryStepper
            sections={sections}
            activeId={current.id}
            visitedIds={visitedChapters}
            onPick={handlePick}
            height={260}
          />
        </Box>

        {/* Detail panel */}
        <Box sx={{ maxWidth: 1040, margin: '18px auto 0' }}>
          <MotionBox
            key={current.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            sx={{
              position: 'relative',
              bgcolor: '#fff',
              borderRadius: 3,
              p: 3,
              boxShadow: '0 10px 30px rgba(2,6,23,0.10)',
              border: '1px solid rgba(25,118,210,0.16)',
              overflow: 'hidden'
            }}
          >
            <ProgressLine runKey={progressKey} />

            <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2, mb: 2 }}>
              <Box sx={{ flex: 1 }}>
                <SelectableAIOutput text={current.title} onCorrection={console.log}>
                  <Typography
                    variant="h4"
                    sx={{ fontWeight: 950, color: '#0f172a', lineHeight: 1.1, userSelect: 'text' }}
                    data-field-type="category"
                    data-category-index={categoryIndex}
                  >
                    {current.title}
                  </Typography>
                </SelectableAIOutput>

                <Typography variant="body2" sx={{ mt: 1, color: '#64748b', lineHeight: 1.6 }}>
                  Chapter {activeIndex + 1} of {sections.length}
                </Typography>
              </Box>

              <Chip
                label={`Subtopics ${completed.size}/${current.subheadings?.length || 0} completed`}
                sx={{ fontWeight: 900, bgcolor: 'rgba(245,158,11,0.12)', color: '#b45309' }}
              />
            </Box>

            {/* Subtopics with animations + multi-open + completed checks */}
            {current.subheadings ? (
              <MotionBox variants={listVariants} initial="hidden" animate="show">
                {current.subheadings.map((subheading, idx) => {
                  const panelId = `panel${idx}`;
                  const isOpen = expandedAccordions.has(panelId);
                  const isCompleted = completed.has(panelId);

                  return (
                    <MotionBox key={panelId} variants={rowVariants} sx={{ position: 'relative' }}>
                      <Accordion
                        sx={{ mb: 2, overflow: 'hidden' }}
                        expanded={isOpen}
                        onChange={handleAccordionChange(panelId)}
                        data-field-type="subheading"
                        data-subheading-index={idx}
                      >
                        <AccordionSummary
                          expandIcon={<Icon icon="mdi:chevron-down" />}
                          sx={{
                            position: 'relative',
                            bgcolor: '#fafafa',
                            '&:hover': { bgcolor: '#f5f5f5' }
                          }}
                        >
                          {/* animated left accent bar */}
                          <motion.div
                            initial={false}
                            animate={{ height: isOpen ? 44 : 12, opacity: isOpen ? 1 : 0.35 }}
                            transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                            style={{
                              width: 6,
                              borderRadius: 999,
                              marginRight: 12,
                              background: isOpen ? 'rgba(245,158,11,0.95)' : 'rgba(25,118,210,0.55)'
                            }}
                          />

                          <Box sx={{ width: '100%' }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              {/* pulse dot when open */}
                              <motion.div
                                animate={
                                  isOpen
                                    ? { scale: [1, 1.25, 1], opacity: [0.7, 1, 0.7] }
                                    : { scale: 1, opacity: 0.55 }
                                }
                                transition={isOpen ? { duration: 1.4, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.2 }}
                                style={{
                                  width: 10,
                                  height: 10,
                                  borderRadius: 999,
                                  background: isOpen ? 'rgba(245,158,11,0.95)' : 'rgba(148,163,184,0.9)'
                                }}
                              />

                              <SelectableAIOutput text={subheading.title} onCorrection={console.log}>
                                <Typography
                                  variant="h6"
                                  sx={{ fontWeight: 900, color: '#1976d2', userSelect: 'text' }}
                                  data-field-type="subheading-title"
                                  data-subheading-index={idx}
                                  data-category-index={categoryIndex}
                                >
                                  {subheading.title}
                                </Typography>
                              </SelectableAIOutput>

                              {/* Speaker button - styled as button but using div to avoid nesting */}
                              <motion.div
                                whileHover={{ scale: 1.08 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  // Open accordion if not already open
                                  if (!expandedAccordions.has(panelId)) {
                                    setExpandedAccordions((prev) => {
                                      const next = new Set(prev);
                                      next.add(panelId);
                                      return next;
                                    });
                                    setOpenedOnce((prev) => {
                                      const next = new Set(prev);
                                      next.add(panelId);
                                      return next;
                                    });
                                    setSubtopicAnimKey((k) => k + 1);
                                  }
                                  handleSpeak(panelId, subheading.details || '');
                                }}
                                style={{
                                  marginLeft: 8,
                                  width: 36,
                                  height: 36,
                                  borderRadius: '50%',
                                  backgroundColor: playingPanelId === panelId ? '#16a34a' : '#cbd5e1',
                                  color: '#fff',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  cursor: 'pointer',
                                  transition: 'all 0.2s ease',
                                  flex: '0 0 auto'
                                }}
                                onMouseEnter={(e) => {
                                  e.currentTarget.style.backgroundColor = playingPanelId === panelId ? '#15803d' : '#94a3b8';
                                }}
                                onMouseLeave={(e) => {
                                  e.currentTarget.style.backgroundColor = playingPanelId === panelId ? '#16a34a' : '#cbd5e1';
                                }}
                                title={playingPanelId === panelId ? 'Stop narration' : 'Play narration'}
                              >
                                <Icon
                                  icon={playingPanelId === panelId ? 'mdi:stop' : 'mdi:play'}
                                  width="20"
                                  height="20"
                                />
                              </motion.div>

                              <Box sx={{ flex: 1 }} />

                              {/* Completed check appears ONLY when closed and opened at least once */}
                              <motion.div
                                initial={false}
                                animate={{ opacity: isCompleted ? 1 : 0, scale: isCompleted ? 1 : 0.9 }}
                                transition={{ duration: 0.18 }}
                                style={{ display: 'flex', alignItems: 'center', gap: 6 }}
                              >
                                <Icon icon="mdi:check-circle" style={{ fontSize: '1.1rem', color: '#16a34a' }} />
                                <span style={{ fontSize: 12, fontWeight: 900, color: '#16a34a' }}>
                                  Completed
                                </span>
                              </motion.div>
                            </Box>

                            {/* shimmer line on open */}
                            <Box sx={{ position: 'relative', mt: 1, height: 2, overflow: 'hidden', borderRadius: 999 }}>
                              <Box sx={{ position: 'absolute', inset: 0, bgcolor: 'rgba(226,232,240,1)' }} />
                              <motion.div
                                key={`${subtopicAnimKey}-shimmer-${panelId}`}
                                initial={{ x: '-40%', opacity: 0 }}
                                animate={isOpen ? { x: '120%', opacity: [0, 1, 0] } : { x: '-40%', opacity: 0 }}
                                transition={{ duration: 0.8, ease: 'easeInOut' }}
                                style={{
                                  position: 'absolute',
                                  top: 0,
                                  bottom: 0,
                                  width: '40%',
                                  background:
                                    'linear-gradient(90deg, rgba(245,158,11,0), rgba(245,158,11,0.55), rgba(245,158,11,0))'
                                }}
                              />
                            </Box>
                          </Box>
                        </AccordionSummary>

                        <AccordionDetails sx={{ position: 'relative' }}>
                          {/* droplets fire on open (keyed to subtopicAnimKey) */}
                          {isOpen && <DataDroplets runKey={`${subtopicAnimKey}-${panelId}`} />}

                          <motion.div
                            key={`${subtopicAnimKey}-body-${panelId}`}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ type: 'spring', stiffness: 260, damping: 24 }}
                          >
                            <Typography
                              sx={{ lineHeight: 1.7, color: '#424242', userSelect: 'text' }}
                              data-field-type="details"
                              data-subheading-index={idx}
                            >
                              {subheading.details}
                            </Typography>
                          </motion.div>
                        </AccordionDetails>
                      </Accordion>
                    </MotionBox>
                  );
                })}
              </MotionBox>
            ) : (
              <Typography variant="body2" sx={{ color: '#64748b' }}>
                No subheadings found for this chapter.
              </Typography>
            )}
          </MotionBox>
        </Box>
      </Box>
    </Box>
  );
};

export default DeepDiveComponent;
