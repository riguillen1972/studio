"use client";

import { LogoMark } from "@/components/logo";
import { TEXTBOOK_FOR_STUDENTS } from "@/lib/textbook";
import { ELA_OPEN_TO_STUDENTS } from "@/lib/ela/access";

import {
  BookOpen,
  BookText,
  Bot,
  Globe,
  Library,
  LineChart,
  NotebookText,
  PanelLeft,
  ScanLine,
  Settings,
  User,
  FileQuestion,
  BookMarked,
  Layers,
  Shapes,
  LogOut,
  LayoutDashboard,
  WandSparkles,
  Compass,
  Headphones,
  BookDashed,
  Users,
  Package,
  FileText,
  Radio,
  Plug, UserCheck,
} from "lucide-react";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

import { Button } from "@/components/ui/button";
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  useSidebar,
} from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";
import { ThemeSwitcher } from "./theme-switcher";
import { useAppState } from "./app-state-provider";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/lib/supabase/auth-provider";
import { useRouter } from "next/navigation";
import { questFetch } from "@/components/quest/quest-api";

export function AppSidebar() {
  const pathname = usePathname();
  const { tier, isPremium, role, gradeLevel } = useAppState();
  const { user, signOut } = useAuth();
  const router = useRouter();
  // On phones the sidebar slides over the page, so close it once a link is tapped
  const { isMobile, setOpenMobile } = useSidebar();
  const closeOnPhone = () => { if (isMobile) setOpenMobile(false); };
  const tab = useSearchParams().get("tab");
  // Teacher dashboard links look like /dashboard?tab=students; "My Class" is /dashboard with no tab
  const isActive = (href: string) => {
    const [path, query] = href.split("?");
    if (pathname !== path) return false;
    const wanted = new URLSearchParams(query ?? "").get("tab");
    return wanted ? tab === wanted : path !== "/dashboard" || !tab || tab === "classes";
  };

  const handleSignOut = async () => {
    await signOut();
    router.push('/login');
  };

  const userRole = role || 'student';
  const isTeacher = userRole === 'teacher';

  // The app's owner also gets a page for approving new teachers, with how many are waiting
  const [approvals, setApprovals] = useState<{ admin: boolean; waiting: number } | null>(null);
  useEffect(() => {
    if (!user) return;
    questFetch<{ admin: boolean; waiting: number }>("/api/teacher-approval").then(setApprovals).catch(() => {});
  }, [user]);

  const baseMenuItems = [
    {
      href: "/dashboard",
      icon: isTeacher ? LayoutDashboard : Bot,
      label: isTeacher ? "My Class" : "AI Tutor",
      visibleTo: ['all'],
    },
    // Teachers: the dashboard sections, each one a tab of /dashboard
    { href: "/dashboard?tab=students", icon: Users, label: "Students", visibleTo: ['teacher'] },
    { href: "/dashboard?tab=quest", icon: Compass, label: "Math Quest", visibleTo: ['teacher'] },
    { href: "/dashboard?tab=packs", icon: Package, label: "Context Packs", visibleTo: ['teacher'] },
    { href: "/dashboard?tab=worksheets", icon: FileText, label: "Worksheets", visibleTo: ['teacher'] },
    { href: "/dashboard?tab=avatar", icon: Bot, label: "My AI Teacher", visibleTo: ['teacher'] },
    { href: "/dashboard?tab=live", icon: Radio, label: "Live Session", visibleTo: ['teacher'] },
    {
      href: "/focus",
      icon: Headphones,
      label: "Focus Mode",
      tier: "pro",
      visibleTo: ['student'],
    },
    {
      href: "/quest",
      icon: Compass,
      label: "Math Quest",
      visibleTo: ['quest'],
    },
    // Students see the Math Textbook only once it's opened to them (TEXTBOOK_FOR_STUDENTS)
    ...(TEXTBOOK_FOR_STUDENTS ? [{
      href: "/textbook",
      icon: Library,
      label: "Math Textbook",
      tier: "max",
      visibleTo: ['quest'],
    }] : []),
    // Students see the ELA lessons only once they're opened to them (ELA_OPEN_TO_STUDENTS)
    ...(ELA_OPEN_TO_STUDENTS ? [{
      href: "/ela",
      icon: BookText,
      label: "ELA Lessons",
      tier: "max",
      visibleTo: ['quest'],
    }] : []),
    {
      href: "/assignments",
      icon: BookDashed,
      label: "My Assignments",
      visibleTo: ['student'],
    },
     {
      href: "/tools",
      icon: WandSparkles,
      label: "AI Tools",
      visibleTo: ['student'],
    },
    {
      href: "/mini-app-generator",
      icon: Shapes,
      label: "App Generator",
      tier: "max",
      visibleTo: ['student'],
    },
    {
      href: "/web-tutor",
      icon: Globe,
      label: "Web Tutor",
      tier: "max",
      visibleTo: ['student'],
    },
    {
      href: "/homework",
      icon: BookOpen,
      label: "Homework Help",
      visibleTo: ['student'],
    },
    {
      href: "/scan",
      icon: ScanLine,
      label: "Scan Homework",
      visibleTo: ['student'],
    },
    {
      href: "/summarizer",
      icon: NotebookText,
      label: "Summarizer",
      visibleTo: ['student'],
    },
    {
      href: "/quiz",
      icon: FileQuestion,
      label: "Quiz Generator",
      visibleTo: ['student'],
    },
    {
      href: "/flashcards",
      icon: Layers,
      label: "Flashcards",
      visibleTo: ['student'],
    },
    {
      href: "/progress",
      icon: LineChart,
      label: "Progress",
      visibleTo: ['student'],
    },
    {
      href: "/bible-verse",
      icon: BookMarked,
      label: "Bible Verse",
      visibleTo: ['student'],
    },
  ];

  // Teachers: the Math Textbook, where they assign lessons to their class
  const teacherItems: typeof baseMenuItems = [
    { href: "/textbook", icon: Library, label: "Math Textbook", tier: "max", visibleTo: ['teacher'] },
    { href: "/ela", icon: BookText, label: "ELA Lessons", tier: "max", visibleTo: ['teacher'] },
  ];

  const menuItems = baseMenuItems.filter(item => {
    // Math Quest is for grades 6–8 students
    const gradeNum = parseInt(gradeLevel ?? "", 10);
    if (item.visibleTo.includes('quest')) return userRole === 'k12' && gradeNum >= 6 && gradeNum <= 8;
    return item.visibleTo.includes('all') || item.visibleTo.includes(isTeacher ? 'teacher' : 'student');
  });

  const renderItem = (item: (typeof baseMenuItems)[number]) => (
              <SidebarMenuItem key={item.href}>
                <SidebarMenuButton
                  asChild
                  isActive={isActive(item.href)}
                  tooltip={{ children: item.label }}
                >
                  <Link href={item.href} onClick={closeOnPhone}>
                    <item.icon />
                    <span>{item.label}</span>
                     {item.tier === 'max' && (
                        <Badge variant="secondary" className="ml-auto text-xs font-bold tracking-wider border-transparent text-foreground bg-muted group-data-[collapsible=icon]:hidden">
                            MAX
                        </Badge>
                     )}
                     {item.tier === 'pro' && (
                        <Badge variant="secondary" className="ml-auto text-xs font-bold tracking-wider border-transparent text-primary bg-primary/10 group-data-[collapsible=icon]:hidden">
                            PRO
                        </Badge>
                     )}
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
  );

  return (
      <Sidebar
        variant="sidebar"
        collapsible="icon"
        className="group-data-[variant=sidebar]:border-r"
      >
        <SidebarHeader className="h-14">
          <div className="flex items-center gap-2">
            <Link href="/dashboard" aria-label="StudyChalk home" className="shrink-0 rounded-md transition-transform active:scale-95">
              <LogoMark className="size-8" />
            </Link>
            <h1 className="text-[15px] font-semibold tracking-tight font-headline group-data-[collapsible=icon]:hidden">
              StudyChalk
            </h1>
          </div>
        </SidebarHeader>
        <SidebarContent className="p-2">
          <SidebarMenu>
            {menuItems.map(renderItem)}
            {isTeacher && teacherItems.map(renderItem)}
            {approvals?.admin && (
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={isActive("/connect-claude")} tooltip={{ children: "Connect Claude" }}>
                  <Link href="/connect-claude" onClick={closeOnPhone}>
                    <Plug />
                    <span>Connect Claude</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            )}
            {approvals?.admin && (
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={isActive("/teacher-approvals")} tooltip={{ children: "Teacher Approvals" }}>
                  <Link href="/teacher-approvals" onClick={closeOnPhone}>
                    <UserCheck />
                    <span>Teacher Approvals</span>
                    {approvals.waiting > 0 && (
                      <Badge className="ml-auto text-xs group-data-[collapsible=icon]:hidden">{approvals.waiting}</Badge>
                    )}
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            )}
          </SidebarMenu>
        </SidebarContent>
        <SidebarFooter className="p-2">
           <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                isActive={isActive("/profile")}
                tooltip={{ children: "Profile" }}
              >
                <Link href="/profile" onClick={closeOnPhone}>
                  <User />
                  <span>Profile</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
               <ThemeSwitcher />
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton
                tooltip={{ children: "Sign Out" }}
                onClick={handleSignOut}
              >
                <LogOut />
                <span>Sign Out</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      </Sidebar>
  );
}
