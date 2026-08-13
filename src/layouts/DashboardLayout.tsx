import type { ReactNode } from 'react';
import { Outlet } from 'react-router-dom';

interface DashboardLayoutProps {
  sidebar: ReactNode;
  topbar: ReactNode;
}

export function DashboardLayout({ sidebar, topbar }: DashboardLayoutProps) {
  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      {sidebar}
      <div className="flex-1 flex flex-col overflow-hidden">
        {topbar}
        <main className="flex-1 overflow-y-auto">
          <div className="p-6 lg:p-8 max-w-[1400px] mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}