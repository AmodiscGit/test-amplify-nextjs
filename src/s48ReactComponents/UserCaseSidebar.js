import { useRouter } from 'next/router';
import { useDispatch, useSelector } from 'react-redux';
import { setCaseInfo } from 'src/s48/Store/slices/caseInfo';
import { useParentList } from 'src/s48/Hooks/useLists';
import { Box, Drawer, Typography, List, ListItem, ListItemButton, ListItemText, Divider, CircularProgress } from '@mui/material';
import { Icon } from '@iconify/react';
import { useEffect, useState, useRef, useMemo } from 'react';

/**
 * UserCaseSidebar Component
 * Displays cases created by the current user (where creator prop = userId)
 * Opens from the left side of the screen
 */
export default function UserCaseSidebar({ userId, open, onClose, onCaseSelected, refreshKey }) {
  const router = useRouter();
  const dispatch = useDispatch();
  const authState = useSelector(state => state.auth);
  const currentUserId = userId || authState?.user?.id;
  const loggedOnceRef = useRef(false);

  // Use useParentList and filter by namespace instead of useListByNameSpace
  // This ensures we get the latest data from Redux when objects change
  // When refreshKey changes, force a refetch from the backend to pick up newly created cases
  const allUserCasesData = useParentList({ 
    parentId: currentUserId,
    forceLoad: refreshKey > 0  // Force load on every refresh trigger (but not on initial mount)
  });
  
  // Filter to only active cases (not archived)
  const casesData = {
    objects: (allUserCasesData?.items || []).filter(
      item => item?.nameSpace === 'AMO.USER.VFP.CASE'
    )
  };

  // Log the hook return value
  useEffect(() => {
    // Hook is working - processes casesData and extracts objects
  }, [casesData]);

  // Extract objects from casesData - handle multiple possible return formats
  const getObjectsArray = (data) => {
    if (!data) {
      return [];
    }
    
    // Format 1: Direct .objects property (from useListByNameSpace)
    if (data.objects && Array.isArray(data.objects)) {
      return data.objects;
    }
    
    // Format 2: Direct array property (unlikely but fallback)
    if (Array.isArray(data)) {
      return data;
    }
    
    return [];
  };

  // Simple loading state
  const isLoading = !casesData || casesData.loaded === false;
  const allCases = getObjectsArray(casesData);

  // Filter cases to only show those created by current user
  const [filteredCases, setFilteredCases] = useState([]);
  const [filterLoading, setFilterLoading] = useState(false);

  // Log when sidebar opens/closes or key data changes
  useEffect(() => {
    console.log('🔴 RED SIDEBAR: Status change');
    console.log('   open:', open);
    console.log('   currentUserId:', currentUserId?.slice(0, 8));
    console.log('   allCases.length:', allCases.length);
    console.log('   filteredCases.length:', filteredCases.length);
    if (open && filteredCases.length > 0) {
      console.log('   Displayed cases:');
      filteredCases.forEach((c, idx) => {
        const caseName = c?.props?.find(p => p.key === 'case')?.value || c?.objName || 'Untitled';
        console.log(`     [${idx}] ${caseName} (obId: ${c?.obId?.slice(0, 8)})`);
      });
    }
  }, [open, allCases.length, filteredCases.length]);

  // Stabilize allCases array with useMemo to prevent infinite loops
  // Include refreshKey so memo updates when parent signals a refresh
  // Include allCases.length to detect when NEW cases are created
  const allCasesCached = useMemo(() => {
    console.log('🔴 RED SIDEBAR: allCasesCached memo triggered');
    console.log('   refreshKey:', refreshKey);
    console.log('   allCases.length:', allCases.length);
    console.log('   Calling with forceLoad:', refreshKey > 0);
    console.log('   allCases:', allCases.map(c => ({
      obId: c?.obId?.slice(0, 8),
      objName: c?.objName,
      creator: c?.parentId?.slice(0, 8),
      case_prop: c?.props?.find(p => p.key === 'case')?.value,
      nameSpace: c?.nameSpace
    })));
    return allCases;
  }, [refreshKey, allCases.length]);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      if (isLoading || !allCasesCached.length || !currentUserId) {
        console.log('🔴 RED SIDEBAR: Filter effect early return');
        console.log('   isLoading:', isLoading, 'allCasesCached.length:', allCasesCached.length, 'currentUserId:', currentUserId?.slice(0, 8));
        setFilteredCases([]);
        return;
      }
      
      console.log('🔴 RED SIDEBAR: Filter effect running');
      console.log('   currentUserId:', currentUserId?.slice(0, 8));
      console.log('   allCasesCached.length:', allCasesCached.length);
      
      setFilterLoading(true);
      try {
        const results = allCasesCached.filter(c => {
          const isMatch = c?.parentId === currentUserId;
          if (!isMatch) {
            console.log(`   Filtering OUT case: obId=${c?.obId?.slice(0, 8)}, parentId=${c?.parentId?.slice(0, 8)}, name=${c?.objName}`);
          }
          return isMatch;
        });
        
        console.log('🔴 RED SIDEBAR: After filtering');
        console.log('   Matched cases:', results.length);
        console.log('   Cases:', results.map(c => ({
          obId: c?.obId?.slice(0, 8),
          objName: c?.objName,
          case_prop: c?.props?.find(p => p.key === 'case')?.value,
          parentId: c?.parentId?.slice(0, 8)
        })));
        
        if (!cancelled) {
          setFilteredCases(results);
        }
      } finally {
        if (!cancelled) setFilterLoading(false);
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [isLoading, allCasesCached.length, currentUserId, refreshKey]);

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
      
      // If onCaseSelected callback is provided, use it (for editor)
      if (onCaseSelected) {
        onCaseSelected(caseItem, caseInfoPayload);
      }
      
      onClose();
    } catch (err) {
      console.error('Error selecting case:', err);
    }
  };

  // Memoize the case display data to ensure it updates when filteredCases changes
  const caseDisplayData = useMemo(() => {
    console.log('🔴 RED SIDEBAR: caseDisplayData memo triggered, filteredCases.length:', filteredCases.length);
    const data = filteredCases.map((caseItem, index) => {
      const caseName = caseItem?.props?.find(p => p.key === 'case')?.value || caseItem?.objName || 'Untitled Case';
      console.log(`   [${index}] obId=${caseItem.obId?.slice(0, 8)}, case_name="${caseName}"`);
      return {
        caseItem,
        caseName,
        index,
        key: `${caseItem.obId}-${caseName}`
      };
    });
    console.log('🔴 RED SIDEBAR: Final caseDisplayData count:', data.length);
    return data;
  }, [filteredCases]);

  return (
    <Drawer
      anchor="left"
      open={open}
      onClose={onClose}
      sx={{
        '& .MuiDrawer-paper': {
          width: 380,
          boxSizing: 'border-box',
          backgroundColor: '#f8fafc',
          borderRight: '1px solid #e2e8f0',
        }
      }}
    >
      <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', height: '100%' }}>
        {/* Header */}
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
          <Typography variant="h6" sx={{ fontWeight: 'bold', color: '#1e293b', display: 'flex', alignItems: 'center', gap: 1 }}>
            <Icon icon="mdi:folder-account" style={{ fontSize: '1.5rem', color: '#ef4444' }} />
            My Cases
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
            <CircularProgress size={40} sx={{ color: '#2563eb' }} />
            <Typography variant="body2" sx={{ color: '#64748b', mt: 2 }}>
              {isLoading ? 'Loading cases...' : 'Filtering cases...'}
            </Typography>
          </Box>
        ) : filteredCases.length === 0 ? (
          <Box sx={{ py: 4, textAlign: 'center' }}>
            <Icon icon="mdi:folder-open" style={{ fontSize: '3rem', color: '#cbd5e1', marginBottom: '1rem', display: 'block' }} />
            <Typography variant="body2" sx={{ color: '#94a3b8' }}>
              No cases created by you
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
                      borderRadius: '0.5rem',
                      border: '1px solid #e2e8f0',
                      transition: 'all 0.3s ease',
                      '&:hover': {
                        backgroundColor: '#eff6ff',
                        borderColor: '#2563eb',
                      }
                    }}
                  >
                    <Icon icon="mdi:file-document" style={{ fontSize: '1.2rem', color: '#ef4444', marginRight: '0.75rem' }} />
                    
                    <ListItemText
                      primary={
                        <Typography variant="subtitle2" sx={{ fontWeight: '600', color: '#1e293b' }} noWrap>
                          {item.caseName}
                        </Typography>
                        }
                      secondary={
                        <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.75rem' }}>
                          ID: {item.caseItem.obId?.substring(0, 8)}...
                        </Typography>
                      }
                    />
                  </ListItemButton>
                </ListItem>
                {item.index < caseDisplayData.length - 1 && <Divider sx={{ my: 1 }} />}
              </div>
            ))}
          </List>
        )}

        {/* Footer info */}
        {filteredCases.length > 0 && (
          <Box sx={{ mt: 'auto', p: 1.5, backgroundColor: '#eff6ff', borderRadius: '0.5rem', borderLeft: '3px solid #2563eb' }}>
            <Typography variant="caption" sx={{ color: '#1e40af', display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <Icon icon="mdi:information" style={{ fontSize: '0.9rem' }} />
              Click a case to edit it
            </Typography>
          </Box>
        )}
      </Box>
    </Drawer>
  );
}
