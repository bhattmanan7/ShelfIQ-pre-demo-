import { ReactNode } from "react";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";

export function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full relative z-10 overflow-hidden">
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute -top-28 left-1/4 h-[30rem] w-[30rem] rounded-full bg-primary/35 blur-3xl animate-blob" />
          <div className="absolute -bottom-28 right-1/4 h-[28rem] w-[28rem] rounded-full bg-secondary/35 blur-3xl animate-blob animate-blob-delay" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(59,130,246,0.18),transparent_28%),radial-gradient(circle_at_bottom_right,rgba(16,185,129,0.18),transparent_22%)]" />
        </div>
        <AppSidebar />
        <div className="flex-1 flex flex-col min-w-0 bg-white/15 border border-white/10 backdrop-blur-2xl shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]">
          <header className="h-14 flex items-center border-b border-white/10 px-4 bg-white/10 backdrop-blur-2xl sticky top-0 z-10">
            <SidebarTrigger className="mr-4" />
          </header>
          <main className="flex-1 p-4 md:p-6 lg:p-8 overflow-auto relative z-10">
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
