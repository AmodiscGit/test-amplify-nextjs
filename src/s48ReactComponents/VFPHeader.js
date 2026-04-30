import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { Icon } from '@iconify/react';
import Swal from 'sweetalert2';
import { Tooltip, Dialog, DialogTitle, DialogContent, DialogContentText, DialogActions, Button } from '@mui/material';
import LogoutButton from './LogoutButton';
import { useObject } from 'src/s48/Hooks/useObject';

export default function VFPHeader({ 
  user, 
  onProfileClick, 
  onLogout,
  onCasesClick,
  onUploadClick,
  headerVisible = true,
  variant = 'dashboard', // 'dashboard' or 'simple'
  headerTitle = 'AMODISC Virtual Fellowship Programme'
}) {
  const router = useRouter();
  const [unauthorizedModalOpen, setUnauthorizedModalOpen] = useState(false);

  // Fetch full user object with roles (like PromptMaker does)
  const userObj = useObject(user?.id || '__default__');

  // Check if user is admin (matches super user role)
  const getRolesArray = (obj) => {
    const raw = obj?.props?.find(p => p.key === 'roles')?.value ?? obj?.roles ?? null;
    if (!raw) return [];
    if (Array.isArray(raw)) {
      return raw
        .map(r => {
          if (typeof r === 'string') return r;
          if (r && typeof r === 'object') return r.name ?? r.role ?? r.value ?? r.id ?? '';
          return '';
        })
        .filter(Boolean);
    }
    if (typeof raw === 'string') {
      return raw
        .split(/[\s,;]+/)
        .map(s => s.trim())
        .filter(Boolean);
    }
    return [];
  };

  const isAdmin = (() => {
    // Check abilities first (legacy support)
    if (user && user.abilities && user.abilities.some(
      ability => ability.action === 'manage' && ability.subject === 'All'
    )) {
      return true;
    }
    
    // Check super user roles (consistent with PromptMaker) using full userObj with props
    const roles = getRolesArray(userObj);
    const superRoles = (process.env.NEXT_PUBLIC_SUPER_ROLES || process.env.NEXT_PUBLIC_SUPER_ROLE || '')
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
    return roles.some(r => superRoles.includes(String(r)));
  })();

  const handleLogoutClick = async () => {
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: 'You will be signed out from your account.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: 'var(--primary-color)',
      cancelButtonColor: 'var(--danger-color)',
      confirmButtonText: 'Yes, sign me out',
      cancelButtonText: 'Cancel'
    });

    if (result.isConfirmed) {
      onLogout();
    }
  };

  // Reusable button styling
  const buttonStyle = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '44px',
    height: '44px',
    borderRadius: '0.5rem',
    border: '1px solid #e2e8f0',
    background: '#f8fafc',
    color: '#64748b',
    cursor: 'pointer',
    transition: 'all 0.2s',
  };

  const renderActionButton = (icon, title, onClick, isLogout = false, skipTitle = false) => (
    <button 
      style={{
        ...buttonStyle,
        ...(isLogout && { border: '1px solid #fee2e2', background: '#f97316', color: 'white' })
      }}
      {...(!skipTitle && { title })}
      onClick={onClick}
    >
      <Icon icon={icon} style={{ fontSize: '1.25rem' }} />
    </button>
  );

  if (variant === 'simple') {
    // Simple header for home.js (login page)
    return (
      <header style={{
        backgroundColor: '#8b5cf6',
        padding: '1rem 2rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
        color: 'white',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <Icon icon="mdi:school" style={{ fontSize: '2.5rem', color: '#fff' }} />
          <h1 style={{ color: 'white', margin: 0, fontSize: '1.5rem' }}>{headerTitle}</h1>
        </div>
         <div className="s48-header-center">
          powered by&nbsp;&nbsp;&nbsp;
        <img 
          src="/amodisc_logo_white.png" 
          alt="VFP Logo" 
          className="s48-header-logo"
          style={{ height: '3em', width: 'auto' }}
          onError={(e) => {
            // Fallback to icon if logo file not found
            e.target.style.display = 'none';
            e.target.nextElementSibling.style.display = 'inline-flex';
          }}
        />
        <Icon 
          icon="mdi:school" 
          className="s48-header-logo-fallback"
          style={{ display: 'none', fontSize: '3em', color: 'var(--text-inverse)' }}
        />
      </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          {user && (
            <>
              <Tooltip title="Browse previous cases" placement="bottom">
                {renderActionButton('mdi:folder-multiple', 'Previous Cases', onCasesClick, false, true)}
              </Tooltip>
              <Tooltip title="Edit one of your cases" placement="bottom">
                {renderActionButton('mdi:pencil', 'Edit Case', () => router.push('/app/editor'), false, true)}
              </Tooltip>
              <Tooltip title="Provide feedback or corrections" placement="bottom">
                {renderActionButton('mdi:comment-text-outline', 'Feedback', () => router.push('/app/feedback'), false, true)}
              </Tooltip>
              <Tooltip title="View your profile" placement="bottom">
                {renderActionButton('mdi:account-circle', 'Profile', onProfileClick, false, true)}
              </Tooltip>
              <Tooltip title="Sign out from your account" placement="bottom">
                {renderActionButton('mdi:logout', 'Sign Out', handleLogoutClick, true, true)}
              </Tooltip>
            </>
          )}
        </div>
      </header>
    );
  }

  // Dashboard header for home-vfp.js
  return (
    <header className={`s48-header ${headerVisible ? 's48-header-visible' : 's48-header-hidden'}`}>
      <div className="s48-header-brand">
        <h1 className="s48-header-title s48-desktop-only">{headerTitle}</h1>
      </div>
      <div className="s48-header-center">
        <img 
          src="/amodisc_logo_white.png" 
          alt="VFP Logo" 
          className="s48-header-logo"
          style={{ height: '3em', width: 'auto' }}
          onError={(e) => {
            // Fallback to icon if logo file not found
            e.target.style.display = 'none';
            e.target.nextElementSibling.style.display = 'inline-flex';
          }}
        />
        <Icon 
          icon="mdi:school" 
          className="s48-header-logo-fallback"
          style={{ display: 'none', fontSize: '3em', color: '#2563eb' }}
        />
      </div>
      <div className="s48-header-actions">
         <Tooltip title="Upload a new case to analyse" placement="bottom">
          <button 
            className="s48-header-button" 
            onClick={async () => {
              // Check if user has admin role
              if (!isAdmin) {
                setUnauthorizedModalOpen(true);
                return;
              }
              
              try {
                // Await the onUploadClick to ensure state is cleared before navigation
                if (onUploadClick) {
                  await onUploadClick();
                }
                // Small delay to ensure state update propagates before navigation
                await new Promise(resolve => setTimeout(resolve, 100));
                // Navigate to PromptMaker
                await router.push('/app/PromptMaker');
              } catch (err) {
                // If something fails, still try to navigate
                try {
                  await router.push('/app/PromptMaker');
                } catch (navErr) {
                  // Continue even if navigation fails
                }
              }
            }}
            style={{
              opacity: 0.9,
              transition: 'opacity 0.2s ease',
            }}
            onMouseDown={(e) => { e.target.style.opacity = '0.6'; }}
            onMouseUp={(e) => { e.target.style.opacity = '0.9'; }}
            onMouseLeave={(e) => { e.target.style.opacity = '0.9'; }}
          >
            <Icon icon="mdi:cloud-upload" style={{ color: '#8b5cf6' }}/>
          </button>
        </Tooltip>
        <Tooltip title="Browse previous cases" placement="bottom">
          <button 
            className="s48-header-button" 
            onClick={onCasesClick}
            style={{
              opacity: 0.9,
              transition: 'opacity 0.2s ease',
            }}
            onMouseDown={(e) => { e.target.style.opacity = '0.6'; }}
            onMouseUp={(e) => { e.target.style.opacity = '0.9'; }}
            onMouseLeave={(e) => { e.target.style.opacity = '0.9'; }}
          >
            <Icon icon="mdi:folder-multiple" style={{ color: '#0953e6ff' }}/>
          </button>
        </Tooltip>
        <Tooltip title="Edit one of your cases" placement="bottom">
          <button 
            className="s48-header-button" 
            onClick={() => router.push('/app/editor')}
            style={{
              opacity: 0.9,
              transition: 'opacity 0.2s ease',
            }}
            onMouseDown={(e) => { e.target.style.opacity = '0.6'; }}
            onMouseUp={(e) => { e.target.style.opacity = '0.9'; }}
            onMouseLeave={(e) => { e.target.style.opacity = '0.9'; }}
          >
            <Icon icon="mdi:pencil" style={{ color: '#ff0000ff' }}/>
          </button>
        </Tooltip>
       
        <Tooltip title="Provide feedback or corrections" placement="bottom">
          <button 
            className="s48-header-button" 
            onClick={() => router.push('/app/feedback')}
            style={{
              opacity: 0.9,
              transition: 'opacity 0.2s ease',
            }}
            onMouseDown={(e) => { e.target.style.opacity = '0.6'; }}
            onMouseUp={(e) => { e.target.style.opacity = '0.9'; }}
            onMouseLeave={(e) => { e.target.style.opacity = '0.9'; }}
          >
            <Icon icon="mdi:comment-text-outline" style={{ color: '#03a71eff' }}/>
          </button>
        </Tooltip>
        {isAdmin && (
          <Tooltip title="Admin Dashboard - Reports & Moderation" placement="bottom">
            <button 
              className="s48-header-button" 
              onClick={() => router.push('/app/admin/reports')}
              style={{
                opacity: 0.9,
                transition: 'opacity 0.2s ease',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
              onMouseDown={(e) => { e.target.style.opacity = '0.6'; }}
              onMouseUp={(e) => { e.target.style.opacity = '0.9'; }}
              onMouseLeave={(e) => { e.target.style.opacity = '0.9'; }}
            >
              <Icon icon="mdi:shield-alert" style={{ fontSize: '1.25rem', color: '#ef4444' }}/>
            </button>
          </Tooltip>
        )}
        <Tooltip title="View your profile" placement="bottom">
          <button 
            className="s48-header-button" 
            onClick={onProfileClick}
            style={{
              opacity: 0.9,
              transition: 'opacity 0.2s ease',
            }}
            onMouseDown={(e) => { e.target.style.opacity = '0.6'; }}
            onMouseUp={(e) => { e.target.style.opacity = '0.9'; }}
            onMouseLeave={(e) => { e.target.style.opacity = '0.9'; }}
          >
            <Icon icon="mdi:account-circle" />
          </button>
        </Tooltip>
        <Tooltip title="Sign out from your account" placement="bottom">
          <LogoutButton 
            className="s48-header-button s48-logout-red"
            style={{
              opacity: 0.9,
            transition: 'opacity 0.2s ease',
          }}
          onMouseDown={(e) => { e.target.style.opacity = '0.6'; }}
          onMouseUp={(e) => { e.target.style.opacity = '0.9'; }}
          onMouseLeave={(e) => { e.target.style.opacity = '0.9'; }}
          onClick={handleLogoutClick}
        >
          <Icon icon="mdi:logout" />
        </LogoutButton>
        </Tooltip>
      </div>

      {/* Unauthorized Access Modal */}
      <Dialog
        open={unauthorizedModalOpen}
        onClose={() => setUnauthorizedModalOpen(false)}
        aria-labelledby="unauthorized-dialog-title"
        aria-describedby="unauthorized-dialog-description"
      >
        <DialogTitle id="unauthorized-dialog-title" sx={{ fontWeight: 'bold', color: 'error.main' }}>
          Access Restricted
        </DialogTitle>
        <DialogContent>
          <DialogContentText id="unauthorized-dialog-description" sx={{ color: 'text.primary', mt: 2 }}>
            You are not authorised to upload any media.
          </DialogContentText>
          <DialogContentText sx={{ color: 'text.secondary', mt: 1 }}>
            For access, please contact the Amodisc admin team.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button 
            onClick={() => setUnauthorizedModalOpen(false)} 
            variant="contained"
            color="primary"
          >
            OK
          </Button>
        </DialogActions>
      </Dialog>
    </header>
  );
}
