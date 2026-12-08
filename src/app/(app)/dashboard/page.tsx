"use client";

import AITutor from "@/components/dashboard/ai-tutor";
import { useAuth } from "@/lib/supabase/auth-provider";
import { ErrorBoundary } from "@/components/error-boundary";
import { useAppState } from "@/components/app-state-provider";
import AdPlaceholder from "@/components/ad-placeholder";
import { Suspense } from "react";

import { TeacherDashboard } from "@/components/dashboard/teacher-dashboard";

function getRoleGreeting(displayName: string, role: string, careerField?: string | null): { title: string; subtitle: string } {
  if (role === 'teacher') {
    return {
      title: `Welcome back, ${displayName}!`,
      subtitle: 'Monitor your students and manage your class instructions below.',
    };
  }
  if (role === 'college' && careerField) {
    return {
      title: `Welcome back, ${displayName}!`,
      subtitle: `AI optimized for your ${careerField} studies. Ask the AI Tutor anything.`,
    };
  }
  return {
    title: `Welcome back, ${displayName}!`,
    subtitle: 'Ready to learn something new? Ask the AI Tutor anything.',
  };
}

export default function DashboardPage() {
  const { user } = useAuth();
  const { tier, role, careerField, displayName: profileName } = useAppState();
  
  const displayName = profileName || user?.user_metadata?.display_name || user?.email?.split('@')[0] || 'there';
  const currentRole = role || 'student';
  const { title, subtitle } = getRoleGreeting(displayName, currentRole, careerField);

  return (
    <div className="flex flex-col gap-8 h-full">
      <header>
        <h1 className="text-3xl sm:text-[2.5rem] sm:leading-[1.1] font-semibold font-headline tracking-[-0.025em]">
          {title}
        </h1>
        <p className="text-muted-foreground mt-1">
          {subtitle}
        </p>
      </header>

      {tier === 'free' && <AdPlaceholder />}

      {currentRole === 'teacher' ? (
        <Suspense fallback={null}><TeacherDashboard user={user} tier={tier} /></Suspense>
      ) : (
        <ErrorBoundary fallbackTitle="AI Tutor encountered an error">
          <AITutor careerField={careerField || undefined} />
        </ErrorBoundary>
      )}
    </div>
  );
}
