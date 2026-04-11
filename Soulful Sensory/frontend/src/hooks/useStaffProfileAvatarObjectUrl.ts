import { useEffect, useState } from 'react';
import { fetchStaffProfileImageBlob } from '../api/client';
import type { User } from './useAuth';

/**
 * Loads the staff user's profile image via GET + Bearer (plain /api/uploads cannot send auth).
 * Returns a blob: object URL; the hook revokes it on dependency change or unmount.
 */
export function useStaffProfileAvatarObjectUrl(user: User | null): string | null {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    const isStaff =
      user && (user.role === 'ADMIN' || user.role === 'THERAPIST') && user.profileImageUrl;
    if (!isStaff) {
      setUrl(null);
      return;
    }

    const ac = new AbortController();

    (async () => {
      try {
        const blob = await fetchStaffProfileImageBlob(ac.signal);
        if (ac.signal.aborted) return;
        if (!blob || blob.size === 0) {
          setUrl(null);
          return;
        }
        const u = URL.createObjectURL(blob);
        setUrl((old) => {
          if (old) URL.revokeObjectURL(old);
          if (ac.signal.aborted) {
            URL.revokeObjectURL(u);
            return null;
          }
          return u;
        });
      } catch {
        if (!ac.signal.aborted) setUrl(null);
      }
    })();

    return () => {
      ac.abort();
      setUrl((old) => {
        if (old) URL.revokeObjectURL(old);
        return null;
      });
    };
  }, [user?.id, user?.role, user?.profileImageUrl, user?.updatedAt]);

  return url;
}
