'use client';

import { Suspense, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

function JoinHandler() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const refCode = searchParams.get('ref');
    if (refCode) {
      sessionStorage.setItem('mediscan_referral_code', refCode);
    }
    router.push('/login');
  }, [router, searchParams]);

  return null;
}

export default function JoinPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#080c16]">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-cyan-500 border-t-transparent" />
      <Suspense fallback={null}>
        <JoinHandler />
      </Suspense>
    </div>
  );
}
