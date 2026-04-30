import { useState, useMemo, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Box, Drawer, Typography, List, ListItem, ListItemButton, Divider, CircularProgress } from '@mui/material';
import { Icon } from '@iconify/react';
import { setCaseInfo } from 'src/s48/Store/slices/caseInfo';
import { useListByNameSpace } from 'src/s48/Hooks/useListByNameSpace';
import { gqlAPIListByParentNameSpaceAndName } from 'src/s48/Core/s48GQL/gqlAPI';

/**
 * FeedbackCaseSelector Component
 * Displays cases that have AMO.USER.VFP.CASE.AIOUTPUTS children (feedback outputs)
 * Does NOT navigate away - stays on feedback page
 * Icons are colored with --success-color
 */
export default function FeedbackCaseSelector({ open, onClose, onCaseSelected }) {
  // Use useListByNameSpace to get all cases
  const casesData = useListByNameSpace({ 
    nameSpace: 'AMO.USER.VFP.CASE',
    forceLoad: open // Force load when drawer opens
  });

  // Extract objects from casesData
  const getObjectsArray = (data) => {
    if (!data) return [];
    if (data.objects && Array.isArray(data.objects)) {
      return data.objects;
    }
    if (Array.isArray(data)) {
      return data;
    }
    return [];
  };

  const isLoading = !casesData || casesData.loaded === false;
  const allCases = getObjectsArray(casesData);
  const dispatch = useDispatch();

  // Filter cases to only show those with AI outputs
  const [filteredCases, setFilteredCases] = useState([]);
  const [filterLoading, setFilterLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const filterCasesWithOutputs = async () => {
      if (isLoading || !allCases.length) {
        setFilteredCases([]);
        return;
      }

      setFilterLoading(true);
      try {
        const results = await Promise.all(
          allCases.map(async (c) => {
            const parentId = c?.obId;
            if (!parentId) return null;
            try {
              const resp = await gqlAPIListByParentNameSpaceAndName('AMO.USER.VFP.CASE.AIOUTPUTS', parentId, true);
              const objs = Array.isArray(resp?.objects) ? resp.objects : Array.isArray(resp) ? resp : [];
              const hasOutputs = objs && objs.length > 0;
              return hasOutputs ? c : null;
            } catch (err) {
              console.warn('Failed child check for case', parentId, err);
              return null;
            }
          })
        );
        if (!cancelled) {
          setFilteredCases(results.filter(Boolean));
        }
      } finally {
        if (!cancelled) setFilterLoading(false);
      }
    };

    filterCasesWithOutputs();
    return () => {
      cancelled = true;
    };
  }, [isLoading, allCases.length]);

  const handleCaseClick = (caseItem) => {
    try {
      // Extract props from case item
      const propsMap = {};
      if (caseItem?.props && Array.isArray(caseItem.props)) {
        caseItem.props.forEach(prop => {
          propsMap[prop.key] = prop.value;
        });
      }

      console.log('📋 Extracted props:', propsMap);

      // Create case info payload
      const caseInfoPayload = {
        case: propsMap.case || caseItem.objName || 'Untitled Case',
        surgeon: propsMap.surgeon || '',
        hospital: propsMap.hospital || '',
        procedureDate: propsMap.procedureDate || '',
        participant: propsMap.participant || '',
        creator: caseItem.creatorSub || null,
        caseObjectId: caseItem.obId
      };

      console.log('✅ Setting case info for feedback:', caseInfoPayload);
      dispatch(setCaseInfo(caseInfoPayload));

      // Call callback if provided
      if (onCaseSelected) {
        onCaseSelected(caseItem, caseInfoPayload);
      }

      onClose();
    } catch (err) {
      console.error('Error selecting case:', err);
    }
  };

  // Memoize case display data
  const caseDisplayData = useMemo(() => {
    return filteredCases.map((caseItem, index) => {
      const caseName = caseItem?.props?.find(p => p.key === 'case')?.value || caseItem?.objName || 'Untitled Case';
      return {
        caseItem,
        caseName,
        index,
        key: `${caseItem.obId}-${caseName}`
      };
    });
  }, [filteredCases]);

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      sx={{
        '& .MuiDrawer-paper': {
          width: 380,
          boxSizing: 'border-box',
          backgroundColor: '#f8fafc',
          borderLeft: '1px solid #e2e8f0',
        }
      }}
    >
      <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', height: '100%' }}>
        {/* Header */}
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
          <Typography variant="h6" sx={{ fontWeight: 'bold', color: '#1e293b', display: 'flex', alignItems: 'center', gap: 1 }}>
            <Icon icon="mdi:folder-multiple" style={{ fontSize: '1.5rem', color: 'var(--success-color)' }} />
            Select Case
          </Typography>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              fontSize: '1.5rem',
              color: '#64748b',
              padding: 0,
            }}
          >
            ✕
          </button>
        </Box>

        <Divider sx={{ mb: 2 }} />

        {/* Cases List */}
        {isLoading || filterLoading ? (
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', py: 4 }}>
            <CircularProgress size={40} sx={{ color: 'var(--success-color)' }} />
            <Typography variant="body2" sx={{ color: '#64748b', mt: 2 }}>
              {isLoading ? 'Loading cases...' : 'Filtering cases...'}
            </Typography>
          </Box>
        ) : filteredCases.length === 0 ? (
          <Box sx={{ py: 4, textAlign: 'center' }}>
            <Icon icon="mdi:folder-open" style={{ fontSize: '3rem', color: '#cbd5e1', marginBottom: '1rem', display: 'block' }} />
            <Typography variant="body2" sx={{ color: '#94a3b8' }}>
              No cases with feedback available
            </Typography>
          </Box>
        ) : (
          <List sx={{ flex: 1, overflow: 'auto', pr: 1 }}>
            {caseDisplayData.map((item) => (
              <div key={item.key}>
                <ListItem disablePadding sx={{ mb: 1 }}>
                  <ListItemButton
                    onClick={() => handleCaseClick(item.caseItem)}
                    sx={{
                      backgroundColor: 'transparent',
                      border: '1px solid #e2e8f0',
                      borderRadius: '0.75rem',
                      padding: '1rem',
                      transition: 'all 0.2s ease',
                      '&:hover': {
                        backgroundColor: '#f1f5f9',
                        borderColor: 'var(--success-color)',
                        boxShadow: '0 2px 4px rgba(16, 185, 129, 0.1)',
                      },
                      cursor: 'pointer',
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'flex-start', width: '100%', gap: 1.5 }}>
                      {/* Icon */}
                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          minWidth: '36px',
                          width: '36px',
                          height: '36px',
                          borderRadius: '0.5rem',
                          backgroundColor: 'rgba(16, 185, 129, 0.1)',
                          color: 'var(--success-color)',
                          fontSize: '1.2rem',
                          flexShrink: 0,
                        }}
                      >
                        <Icon icon="mdi:folder" />
                      </Box>

                      {/* Case Info */}
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography
                          variant="subtitle2"
                          sx={{
                            fontWeight: '600',
                            color: '#1e293b',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {item.caseName}
                        </Typography>
                        <Typography
                          variant="caption"
                          sx={{
                            color: '#64748b',
                            display: 'block',
                            marginTop: '0.25rem',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          ID: {item.caseItem.obId.substring(0, 8)}...
                        </Typography>
                      </Box>
                    </Box>
                  </ListItemButton>
                </ListItem>
              </div>
            ))}
          </List>
        )}
      </Box>
    </Drawer>
  );
}
