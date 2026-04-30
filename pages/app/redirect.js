/**
 * Smart redirect page after login
 * Routes users to their appropriate dashboard based on their role:
 * - Super users → /app/PromptMaker
 * - Standard users → /app/home-vfp
 */

import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from 'src/s48/Hooks/useAuth';

export default function RedirectPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [redirectDecided, setRedirectDecided] = useState(false);

  useEffect(() => {
    if (authLoading) {
      // Still loading auth
      return;
    }

    if (!user) {
      // Not authenticated - redirect to login
      console.log('Redirect page - No user, redirecting to login');
      router.replace('/login');
      return;
    }

    // User is authenticated - determine their destination
    const getRolesArray = (userObj) => {
      if (!userObj) return [];
      
      // Try to get roles from various possible locations
      let raw = null;
      
      // Try direct roles property
      if (userObj.roles) {
        raw = userObj.roles;
      }
      // Try attributes
      else if (userObj.attributes && userObj.attributes.roles) {
        raw = userObj.attributes.roles;
      }
      // Try props array
      else if (Array.isArray(userObj.props)) {
        const rolesProp = userObj.props.find(p => p && p.key === 'roles');
        raw = rolesProp?.value;
      }
      
      if (!raw) return [];
      
      // Parse the roles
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

    const roles = getRolesArray(user);
    console.log('Redirect page - Full user object:', user);
    console.log('Redirect page - User roles:', roles);
    console.log('Redirect page - User attributes:', user?.attributes);

    // Get allowed super roles from environment
    const superRoles = (process.env.NEXT_PUBLIC_SUPER_ROLES || process.env.NEXT_PUBLIC_SUPER_ROLE || '')
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);

    console.log('Redirect page - Super roles:', superRoles);

    const allowedSet = new Set(superRoles);
    const hasSuperAbility = roles.some(r => allowedSet.has(String(r)));

    console.log('Redirect page - Has super ability:', hasSuperAbility);

    // Decide redirect
    let destination = '/app/home-vfp'; // Default to standard user
    
    if (hasSuperAbility) {
      destination = '/app/PromptMaker';
      console.log('Redirecting to PromptMaker (super user)');
    } else {
      console.log('Redirecting to home-vfp (standard user)');
    }
    
    setRedirectDecided(true);
    router.replace(destination);
  }, [authLoading, user, router]);

  // Show loading state while determining destination
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '100vh',
        backgroundColor: '#f1f5f9',
      }}
    >
      <div
        style={{
          width: '60px',
          height: '60px',
          border: '4px solid rgba(0, 0, 0, 0.1)',
          borderTop: '4px solid #2563eb',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite',
        }}
      />
      <p style={{ marginTop: '1rem', color: '#64748b', fontSize: '1rem' }}>
        Redirecting...
      </p>
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

RedirectPage.authGuard = true;
