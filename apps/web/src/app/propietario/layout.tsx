import type { ReactNode } from 'react';
import { Sidebar } from '@/components/Sidebar';

export default function PropietarioLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen bg-surface-light">
      <Sidebar />
      <div className="flex-1 px-8 py-8">
        <div className="mx-auto max-w-3xl">{children}</div>
      </div>
    </div>
  );
}
