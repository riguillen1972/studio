import { AppSidebar } from "@/components/app-sidebar";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppStateProvider } from "@/components/app-state-provider";
import { RolePickerWrapper } from "@/components/role-picker-wrapper";
import { FocusProvider } from "@/components/focus-provider";
import { FocusMiniPlayer } from "@/components/focus-mini-player";
import { Separator } from "@/components/ui/separator";
import { LogoMark } from "@/components/logo";
import { Suspense } from "react";

export const maxDuration = 60; // Extend Vercel function timeout to 60 seconds for AI tasks

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AppStateProvider>
      <RolePickerWrapper>
        <FocusProvider>
        <SidebarProvider>
          {/* The sidebar reads the ?tab= of the teacher dashboard */}
          <Suspense fallback={null}><AppSidebar /></Suspense>
          <SidebarInset>
            {/* Mobile header with sidebar trigger */}
            <header className="sticky top-0 z-40 flex h-14 items-center gap-2 glass border-b border-border/60 px-4 md:hidden">
              <SidebarTrigger className="-ml-1" />
              <Separator orientation="vertical" className="h-4" />
              <div className="flex items-center gap-2">
                <LogoMark className="h-6 w-6" />
                <span className="font-semibold font-headline text-sm">StudyChalk</span>
              </div>
            </header>
            <main className="min-h-svh p-4 sm:p-6 lg:p-10">{children}</main>
          </SidebarInset>
        </SidebarProvider>
        <FocusMiniPlayer />
        </FocusProvider>
      </RolePickerWrapper>
    </AppStateProvider>
  );
}
