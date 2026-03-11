'use client';

import React, { Suspense } from 'react';
import { usePathname } from 'next/navigation';
import { AuthProvider } from '@/lib/auth-context';
import Sidebar from '@/components/sidebar';
import ChatbotWidget from '@/components/ChatbotWidget';

const publicPaths = ['/login', '/register', '/'];

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isPublic = publicPaths.includes(pathname);

  return (
    <AuthProvider>
      {isPublic ? (
        <main>{children}</main>
      ) : (
        <div className="layout-root">
          <Sidebar />
          <main className="main-content">
            {children}
          </main>
          <Suspense fallback={null}>
            <ChatbotWidget />
          </Suspense>
        </div>
      )}
    </AuthProvider>
  );
}
