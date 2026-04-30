'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from 'src/s48/Hooks/useAuth';
import Spinner from 'src/@core/components/spinner';

export default function Home() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      if (user) {
        // User is authenticated, redirect to PromptMaker (role check happens there)
        router.replace('/app/PromptMaker');
      } else {
        // User is not authenticated, redirect to login
        router.replace('/login');
      }
    }
    // If still loading, show spinner and wait for auth state to resolve
  }, [user, loading, router]);

  return <Spinner />;
}