// ** React Imports
import { useEffect } from "react";
// ** Next Import
import { useRouter } from "next/router";
// ** Hooks Import
import { useAuth } from "src/s48/Hooks/useAuth";

const GuestGuard = (props) => {
  const { children, fallback } = props;
  const auth = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!router.isReady) return;
    // If user is authenticated on a guest-only page, redirect them away
    if (!auth.loading && auth.user) {
      const returnUrl = router.query?.returnUrl;
      const target =
        typeof returnUrl === "string" && returnUrl ? returnUrl : "/app/PromptMaker";
      router.replace(target);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router.route, auth.loading, auth.user]);

  if (auth.loading || (!auth.loading && auth.user !== null)) {
    console.warn(
      "GUESTGUARD: Auth is loading or user is not null. Rendering fallback.",
      auth.loading,
      auth.user
    );
    return fallback;
  }

  return <>{children}</>;
};

export default GuestGuard;
