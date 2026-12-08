"use client";

import React, { useState } from "react";
import { useAppState } from "./app-state-provider";
import { GraduationCap, User, Users } from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Card } from "./ui/card";
import { requiresSchoolConsent } from "@/lib/plans";

export function RolePicker() {
  const { updateProfile, joinClass } = useAppState();
  const [selectedRole, setSelectedRole] = useState<string | null>(null);
  const [gradeLevel, setGradeLevel] = useState<string>("");
  const [careerField, setCareerField] = useState<string>("");
  const [classCode, setClassCode] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const needsClassCode = selectedRole === "k12" && requiresSchoolConsent("k12", gradeLevel);

  const handleContinue = async () => {
    if (!selectedRole) return;
    setError(null);

    if (selectedRole === "k12" && !gradeLevel) {
      setError("Please select your grade.");
      return;
    }
    if (needsClassCode && !classCode.trim()) {
      setError("Students in 7th grade and below need a class code from their teacher.");
      return;
    }

    setIsLoading(true);
    // Join the class first: under-13 students can only be saved once they're in a class
    if (classCode.trim() && selectedRole !== "teacher") {
      const { error } = await joinClass(classCode);
      if (error) {
        setError(error);
        setIsLoading(false);
        return;
      }
    }

    const { error } = await updateProfile({
      role: selectedRole,
      gradeLevel: selectedRole === "k12" ? gradeLevel : undefined,
      careerField: selectedRole === "college" ? careerField : undefined,
    });
    if (error) setError("Could not save your role. Please try again.");
    setIsLoading(false);
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col items-center py-12 px-4">
      <div className="w-full max-w-lg flex flex-col items-center space-y-8">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-[0.7rem] bg-foreground text-background"><GraduationCap size={20} /></span>
          <h1 className="text-xl font-semibold">Study Buddy AI</h1>
        </div>

        <div className="text-center">
          <h2 className="text-4xl font-semibold tracking-[-0.025em] mb-2">Choose your role.</h2>
          <p className="text-lg text-muted-foreground">Select how you'll be using Study Buddy AI</p>
        </div>

        <div className="w-full space-y-4">
          <RoleCard
            id="teacher"
            icon={<User size={32} />}
            title="Teacher"
            subtitle="Manage & Monitor"
            description="Set class codes, monitor student progress, and customize AI limits"
            isSelected={selectedRole === "teacher"}
            onClick={() => setSelectedRole("teacher")}
          />

          <RoleCard
            id="college"
            icon={<GraduationCap size={32} />}
            title="College Student"
            subtitle="Career-Focused"
            description="AI optimized for your career path and field of study"
            isSelected={selectedRole === "college"}
            onClick={() => setSelectedRole("college")}
          />

          {selectedRole === "college" && (
            <div className="space-y-4 p-4">
              <div className="space-y-2">
                <Label>Career Field / Major</Label>
                <Input
                  placeholder="e.g. Computer Science"
                  value={careerField}
                  onChange={(e) => setCareerField(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Class Code (Optional)</Label>
                <Input
                  placeholder="e.g. A7X9WQ"
                  value={classCode}
                  onChange={(e) => setClassCode(e.target.value.toUpperCase())}
                  className="uppercase"
                />
                <p className="text-xs text-muted-foreground">Your teacher can see work you turn in. Your AI chats and apps stay private.</p>
              </div>
            </div>
          )}

          <RoleCard
            id="k12"
            icon={<Users size={32} />}
            title="Elementary to High School"
            subtitle="Study Buddy AI"
            description="Your personal AI-powered study companion"
            isSelected={selectedRole === "k12"}
            onClick={() => setSelectedRole("k12")}
          />

          {selectedRole === "k12" && (
            <div className="space-y-4 p-4">
              <div className="space-y-2">
                <Label>Grade Level</Label>
                <Select value={gradeLevel} onValueChange={setGradeLevel}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select Grade" />
                  </SelectTrigger>
                  <SelectContent>
                    {[...Array(12)].map((_, i) => (
                      <SelectItem key={i + 1} value={(i + 1).toString()}>
                        Grade {i + 1}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Class Code {needsClassCode ? "(Required)" : "(Optional)"}</Label>
                <Input
                  placeholder="e.g. A7X9WQ"
                  value={classCode}
                  onChange={(e) => setClassCode(e.target.value.toUpperCase())}
                  className="uppercase"
                />
                {needsClassCode && (
                  <p className="text-xs text-muted-foreground">
                    Students in 7th grade and below can only join through their teacher&apos;s class, so your school can give permission.
                  </p>
                )}
                <p className="text-xs text-muted-foreground">Your teacher can see what you ask the AI and the work you turn in.</p>
              </div>
            </div>
          )}
        </div>

        {error && (
          <p className="w-full text-sm text-destructive bg-destructive/10 p-3 rounded-xl">{error}</p>
        )}

        <Button
          className="w-full h-12 text-[17px]"
          disabled={!selectedRole || isLoading}
          onClick={handleContinue}
        >
          {isLoading ? "Saving..." : "Continue"}
        </Button>
      </div>
    </div>
  );
}

function RoleCard({
  id,
  icon,
  title,
  subtitle,
  description,
  isSelected,
  onClick,
}: {
  id: string;
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  description: string;
  isSelected: boolean;
  onClick: () => void;
}) {
  return (
    <Card
      className={`cursor-pointer transition-[box-shadow,transform] duration-300 hover:scale-[1.01] ${
        isSelected ? "ring-2 ring-primary" : ""
      }`}
      onClick={onClick}
    >
      <div className="p-6 flex flex-col items-center text-center space-y-4">
        <div
          className={`w-16 h-16 rounded-full flex items-center justify-center ${
            isSelected ? "text-primary bg-primary/10" : "text-muted-foreground bg-muted"
          }`}
        >
          {icon}
        </div>
        <div>
          <h3 className="text-xl font-semibold">{title}</h3>
          <p className={`text-sm ${isSelected ? "text-primary" : "text-muted-foreground"}`}>
            {subtitle}
          </p>
        </div>
        <p className="text-[15px] text-muted-foreground max-w-[260px]">{description}</p>
      </div>
    </Card>
  );
}
