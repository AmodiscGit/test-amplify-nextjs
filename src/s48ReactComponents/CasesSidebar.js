import { useRouter } from 'next/router';
import { useDispatch, useSelector } from 'react-redux';
import { setCaseInfo } from 'src/s48/Store/slices/caseInfo';
import { useNamespaceList, useParentNamespaceList } from 'src/s48/Hooks/useLists';
import { useObject } from 'src/s48/Hooks/useObject';
import { Box, Drawer, Typography, List, ListItem, ListItemButton, ListItemText, Divider, CircularProgress } from '@mui/material';
import { Icon } from '@iconify/react';
import { useEffect, useMemo, useState } from 'react';
import { gqlAPIListByParentNameSpaceAndName } from 'src/s48/Core/s48GQL/gqlAPI';

/**
 * CasesSidebar Component
 * Two-level hierarchy: Authors (right sidebar) → Cases (middle/left sidebar)
 * 1. Gets all cases with AMO.USER.VFP.CASE namespace
 * 2. Extracts unique authors from parentIds
 * 3. When author is selected, shows their cases filtered by parentId
 */
export default function CasesSidebar({ userId, open, onClose, skipDispatch = false, refreshKey = 0 }) {
  const router = useRouter();
  const dispatch = useDispatch();
  const [selectedAuthorId, setSelectedAuthorId] = useState(null);
  const [authorDetailsCache, setAuthorDetailsCache] = useState({});
  
  // Get all cases with this namespace (across all parents)
  // When a case is deleted (namespace changed), it won't be in this list anymore
  // When refreshKey changes, force a backend refetch to pick up namespace changes
  console.log('🔵 BLUE SIDEBAR: About to call hook, refreshKey:', refreshKey);
  
  const casesData = useNamespaceList({ 
    namespace: 'AMO.USER.VFP.CASE',
    loadMode: refreshKey > 0 ? 'force' : 'auto'  // Force reload when refreshKey changes
  });

  // Get all objects from Redux and manually filter by namespace
  // This ensures we always get the latest cases, including newly created ones
  const allObjectsRedux = useSelector(state => state?.objects?.objectData || {});
  const manualCasesFromRedux = useMemo(() => {
    const cases = Object.values(allObjectsRedux).filter(
      obj => obj?.nameSpace === 'AMO.USER.VFP.CASE'
    );
    console.log('🔵 BLUE SIDEBAR: Manual Redux filter - refreshKey:', refreshKey, 'matched cases:', cases.length);
    return cases;
  }, [refreshKey, Object.keys(allObjectsRedux).length]);  // Trigger on refreshKey OR when objects change

  // Always use manual Redux fetch (most reliable for detecting new/deleted cases)
  const allCases = manualCasesFromRedux;
  
  // Simple loading state
  const isLoading = refreshKey === 0 && (!casesData || casesData.loaded === false);

  // Extract unique authors from case parentIds
  const authors = useMemo(() => {
    const uniqueParentIds = [...new Set(allCases.map(c => c?.parentId).filter(Boolean))];
    console.log('🔵 BLUE SIDEBAR: Unique authors count:', uniqueParentIds.length);
    return uniqueParentIds;
  }, [allCases.length, refreshKey]);

  // Use hook to get author details
  const AuthorDetail = ({ authorId }) => {
    const author = useObject(authorId);
    return author;
  };

  // Get cases for selected author
  const selectedAuthorCases = useMemo(() => {
    if (!selectedAuthorId) return [];
    return allCases.filter(c => c?.parentId === selectedAuthorId);
  }, [selectedAuthorId, allCases.length, refreshKey]);

  // Filter selected author's cases to only show those with AMO.USER.VFP.AIOUTPUTS children
  const [filteredCases, setFilteredCases] = useState([]);
  const [filterLoading, setFilterLoading] = useState(false);
  const [casesWithOutputs, setCasesWithOutputs] = useState(new Set()); // Cache which cases have outputs

  // Stabilize cases array with useMemo to prevent infinite loops
  const casesCached = useMemo(() => {
    console.log('🔵 BLUE SIDEBAR: casesCached memo triggered');
    console.log('   selectedAuthorId:', selectedAuthorId);
    console.log('   selectedAuthorCases.length:', selectedAuthorCases.length);
    return selectedAuthorCases;
  }, [selectedAuthorId, selectedAuthorCases.length]);

  // Pre-calculate which cases have outputs for all used authors (in background)
  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      if (allCases.length === 0) return;
      
      console.log('🔵 BLUE SIDEBAR: Pre-calculating outputs for all cases');
      try {
        const results = await Promise.all(
          allCases.map(async (c) => {
            const parentId = c?.obId;
            if (!parentId) return null;
            try {
              const resp = await gqlAPIListByParentNameSpaceAndName('AMO.USER.VFP.CASE.AIOUTPUTS', parentId, true);
              const objs = Array.isArray(resp?.objects) ? resp.objects : Array.isArray(resp) ? resp : [];
              const hasOutputs = objs && objs.length > 0;
              return { caseId: c.obId, hasOutputs };
            } catch (err) {
              console.warn('Failed child check for case', parentId, err);
              return null;
            }
          })
        );
        if (!cancelled) {
          const outputsMap = new Set();
          results.forEach(r => {
            if (r && r.hasOutputs) outputsMap.add(r.caseId);
          });
          console.log('🔵 BLUE SIDEBAR: Pre-calculation complete, cases with outputs:', outputsMap.size);
          setCasesWithOutputs(outputsMap);
        }
      } catch (err) {
        console.error('Error pre-calculating outputs:', err);
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [allCases.length]);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      if (!casesCached.length) {
        console.log('🔵 BLUE SIDEBAR: Filter effect early return - casesCached.length:', casesCached.length);
        setFilteredCases([]);
        return;
      }
      
      console.log('🔵 BLUE SIDEBAR: Filter effect running for selected author');
      console.log('   casesCached.length:', casesCached.length);
      console.log('   selectedAuthorId:', selectedAuthorId);
      
      setFilterLoading(true);
      try {
        // Use pre-calculated results from casesWithOutputs
        const results = casesCached.map(c => {
          const hasOutputs = casesWithOutputs.has(c.obId);
          return hasOutputs ? c : null;
        });
        
        if (!cancelled) {
          console.log('🔵 BLUE SIDEBAR: After filtering, matched:', results.filter(Boolean).length);
          setFilteredCases(results.filter(Boolean));
        }
      } finally {
        if (!cancelled) setFilterLoading(false);
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [selectedAuthorId, casesCached.length, casesWithOutputs]);

  const handleCaseClick = async (caseItem) => {
    try {

      // Extract props directly from caseItem
      const propsMap = {};
      if (caseItem?.props && Array.isArray(caseItem.props)) {
        caseItem.props.forEach(prop => {
          propsMap[prop.key] = prop.value;
        });
      }
      
      console.log('📋 Extracted props:', propsMap);
      
      // Only dispatch if not skipping (skipDispatch is false by default)
      if (!skipDispatch) {
        // Store case info in Redux with actual prop values
        const caseInfoPayload = {
          case: propsMap.case || caseItem.objName || 'Untitled Case',
          surgeon: propsMap.surgeon || '',
          hospital: propsMap.hospital || '',
          procedureDate: propsMap.procedureDate || '',
          participant: propsMap.participant || '',
          caseObjectId: caseItem.obId
        };
        
        console.log('✅ Dispatching setCaseInfo with:', caseInfoPayload);
        dispatch(setCaseInfo(caseInfoPayload));
      }
      
      // Navigate to home-vfp with case data
      router.push({
        pathname: '/app/home-vfp',
        query: { caseId: caseItem.obId }
      });
      
      onClose();
    } catch (err) {
      console.error('Error selecting case:', err);
    }
  };

  // Helper component to display author name
  const AuthorRow = ({ authorId }) => {
    const author = useObject(authorId);
    const authorName = author?.props?.find(p => p.key === 'fullname')?.value || author?.objName || 'Unknown Author';
    
    const isSelected = authorId === selectedAuthorId;
    const authorCases = allCases.filter(c => c?.parentId === authorId);
    const completedCases = authorCases.filter(c => casesWithOutputs.has(c.obId)).length;
    const incompleteCases = authorCases.length - completedCases;
    
    return (
      <ListItem disablePadding sx={{ mb: 1 }}>
        <ListItemButton
          onClick={() => setSelectedAuthorId(authorId)}
          sx={{
            backgroundColor: isSelected ? '#dbeafe' : 'transparent',
            borderRadius: '0.5rem',
            border: isSelected ? '2px solid #2563eb' : '1px solid #e2e8f0',
            transition: 'all 0.3s ease',
            '&:hover': {
              backgroundColor: '#eff6ff',
              borderColor: '#2563eb',
            }
          }}
        >
          <Icon icon="mdi:account" style={{ fontSize: '1.2rem', color: '#2563eb', marginRight: '0.75rem' }} />
          
          <ListItemText
            primary={
              <Typography variant="subtitle2" sx={{ fontWeight: '600', color: '#1e293b' }} noWrap>
                {authorName}
              </Typography>
            }
            secondary={
              <Box sx={{ display: 'flex', gap: 0.5 }}>
                {completedCases > 0 && (
                  <Typography variant="caption" sx={{ color: '#16a34a', fontSize: '0.75rem', fontWeight: '500' }}>
                    {completedCases} completed
                  </Typography>
                )}
                {completedCases > 0 && incompleteCases > 0 && (
                  <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.75rem' }}>
                    •
                  </Typography>
                )}
                {incompleteCases > 0 && (
                  <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.75rem' }}>
                    {incompleteCases} incomplete
                  </Typography>
                )}
                {completedCases === 0 && incompleteCases === 0 && (
                  <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.75rem' }}>
                    0 cases
                  </Typography>
                )}
              </Box>
            }
          />
        </ListItemButton>
      </ListItem>
    );
  };

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      sx={{
        '& .MuiDrawer-paper': {
          width: 800,
          boxSizing: 'border-box',
          backgroundColor: '#f8fafc',
          borderLeft: '1px solid #e2e8f0',
          display: 'flex',
          flexDirection: 'row',
        }
      }}
    >
      {/* Left Column: Authors List */}
      <Box sx={{ 
        width: '50%', 
        borderRight: '1px solid #e2e8f0', 
        display: 'flex', 
        flexDirection: 'column',
        height: '100%',
        backgroundColor: '#ffffff'
      }}>
        <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', height: '100%' }}>
          {/* Authors Header */}
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
            <Typography variant="h6" sx={{ fontWeight: 'bold', color: '#1e293b', display: 'flex', alignItems: 'center', gap: 1 }}>
              <Icon icon="mdi:account-multiple" style={{ fontSize: '1.5rem', color: '#2563eb' }} />
              Authors
            </Typography>
          </Box>

          <Divider sx={{ mb: 2 }} />

          {/* Authors List */}
          {isLoading ? (
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', py: 4 }}>
              <CircularProgress size={40} sx={{ color: '#2563eb' }} />
              <Typography variant="body2" sx={{ color: '#64748b', mt: 2 }}>
                Loading authors...
              </Typography>
            </Box>
          ) : authors.length === 0 ? (
            <Box sx={{ py: 4, textAlign: 'center' }}>
              <Icon icon="mdi:folder-open" style={{ fontSize: '3rem', color: '#cbd5e1', marginBottom: '1rem', display: 'block' }} />
              <Typography variant="body2" sx={{ color: '#94a3b8' }}>
                No authors found
              </Typography>
            </Box>
          ) : (
            <List sx={{ flex: 1, overflow: 'auto', pr: 1 }}>
              {authors.map((authorId, index) => (
                <div key={authorId || index}>
                  <AuthorRow authorId={authorId} />
                  {index < authors.length - 1 && <Divider sx={{ my: 1 }} />}
                </div>
              ))}
            </List>
          )}
        </Box>
      </Box>

      {/* Right Column: Cases for Selected Author */}
      <Box sx={{ 
        width: '50%', 
        display: 'flex', 
        flexDirection: 'column',
        height: '100%',
        backgroundColor: '#f8fafc'
      }}>
        <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', height: '100%' }}>
          {/* Cases Header */}
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
            <Typography variant="h6" sx={{ fontWeight: 'bold', color: '#1e293b', display: 'flex', alignItems: 'center', gap: 1 }}>
              <Icon icon="mdi:history" style={{ fontSize: '1.5rem', color: '#2563eb' }} />
              {selectedAuthorId ? 'Cases' : 'Select Author'}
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
          {!selectedAuthorId ? (
            <Box sx={{ py: 4, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1 }}>
              <Icon icon="mdi:arrow-left" style={{ fontSize: '2.5rem', color: '#cbd5e1', marginBottom: '1rem' }} />
              <Typography variant="body2" sx={{ color: '#94a3b8' }}>
                Select an author to view their cases
              </Typography>
            </Box>
          ) : filterLoading ? (
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', py: 4 }}>
              <CircularProgress size={40} sx={{ color: '#2563eb' }} />
              <Typography variant="body2" sx={{ color: '#64748b', mt: 2 }}>
                Filtering cases...
              </Typography>
            </Box>
          ) : filteredCases.length === 0 ? (
            <Box sx={{ py: 4, textAlign: 'center' }}>
              <Icon icon="mdi:file-document" style={{ fontSize: '3rem', color: '#cbd5e1', marginBottom: '1rem', display: 'block' }} />
              <Typography variant="body2" sx={{ color: '#94a3b8', fontWeight: '600' }}>
                No cases completed yet
              </Typography>
              <Typography variant="caption" sx={{ color: '#cbd5e1', mt: 1, display: 'block' }}>
                {casesCached.length} case{casesCached.length !== 1 ? 's' : ''} pending analysis
              </Typography>
            </Box>
          ) : (
            <List sx={{ flex: 1, overflow: 'auto', pr: 1 }}>
              {filteredCases.map((caseItem, index) => (
                <div key={caseItem.obId || index}>
                  <ListItem disablePadding sx={{ mb: 1 }}>
                    <ListItemButton
                      onClick={() => handleCaseClick(caseItem)}
                      sx={{
                        backgroundColor: 'transparent',
                        borderRadius: '0.5rem',
                        border: '1px solid #e2e8f0',
                        transition: 'all 0.3s ease',
                        '&:hover': {
                          backgroundColor: '#eff6ff',
                          borderColor: '#2563eb',
                        }
                      }}
                    >
                      <Icon icon="mdi:file-document" style={{ fontSize: '1.2rem', color: '#2563eb', marginRight: '0.75rem' }} />
                      
                      <ListItemText
                        primary={
                          <Typography variant="subtitle2" sx={{ fontWeight: '600', color: '#1e293b' }} noWrap>
                            {caseItem.props?.find(p => p.key === 'case')?.value || caseItem.objName || 'Untitled Case'}
                          </Typography>
                        }
                        secondary={
                          <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.75rem' }}>
                            ID: {caseItem.obId?.substring(0, 8)}...
                          </Typography>
                        }
                      />
                    </ListItemButton>
                  </ListItem>
                  {index < filteredCases.length - 1 && <Divider sx={{ my: 1 }} />}
                </div>
              ))}
            </List>
          )}

          {/* Footer info */}
          {filteredCases.length > 0 && (
            <Box sx={{ mt: 'auto', p: 1.5, backgroundColor: '#eff6ff', borderRadius: '0.5rem', borderLeft: '3px solid #2563eb' }}>
              <Typography variant="caption" sx={{ color: '#1e40af', display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <Icon icon="mdi:information" style={{ fontSize: '0.9rem' }} />
                Click a case to continue analysis
              </Typography>
            </Box>
          )}
        </Box>
      </Box>
    </Drawer>
  );
}

