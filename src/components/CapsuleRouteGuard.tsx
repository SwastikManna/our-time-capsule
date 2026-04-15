import { useEffect } from "react";
import { Navigate, Outlet, useParams } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";

export default function CapsuleRouteGuard() {
  const { capsuleId } = useParams<{ capsuleId: string }>();
  const { memberships, setActiveCapsuleId, isLoading } = useAuth();

  const hasMembership = !!capsuleId && memberships.some((membership) => membership.capsule_id === capsuleId);

  useEffect(() => {
    if (capsuleId && hasMembership) {
      setActiveCapsuleId(capsuleId);
    }
  }, [capsuleId, hasMembership, setActiveCapsuleId]);

  if (isLoading) return null;
  if (!capsuleId || !hasMembership) return <Navigate to="/app/capsules" replace />;

  return <Outlet />;
}

