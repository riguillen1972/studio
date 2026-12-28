"use client";

import { useState, useEffect, useRef } from "react";
import { useForm, SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Bot, Loader2, Sparkles, User, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";
import { getExplanationAction } from "@/lib/actions";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useAppState } from "@/components/app-state-provider";
import { AiNote } from "@/components/ai-note";
import AdPlaceholder from "@/components/ad-placeholder";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { SupportedModel } from "@/ai/genkit";
import { SlidingPill, TypingDots } from "@/components/apple-motion";
import { Markdown } from "@/components/markdown";
import { MODEL_LABELS, toUsageModel } from "@/lib/plans";

const formSchema = z.object({
  concept: z.string().min(10, { message: "Please enter a concept or question with at least 10 characters." }),
});

type FormValues = z.infer<typeof formSchema>;

interface ConversationTurn {
  role: "user" | "ai";
  content: string;
}

export default function AITutor({ careerField }: { careerField?: string }) {
  const [isClient, setIsClient] = useState(false);
  const { tier, hasTokens, consumeTokens, researchModeAllowed } = useAppState();
  const [conversation, setConversation] = useState<ConversationTurn[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedModel, setSelectedModel] = useState<SupportedModel>(
    tier === 'free' ? 'gemma3' : 'haiku'
  );
  const [mode, setMode] = useState<'help' | 'research'>('help');

  // A teacher can turn Research Mode off for their class
  useEffect(() => {
    if (!researchModeAllowed) setMode('help');
  }, [researchModeAllowed]);
  const scrollRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    setIsClient(true);
    // Reset to the correct default model when tier changes
    setSelectedModel(tier === 'free' ? 'gemma3' : 'haiku');
  }, [tier]);

  // Auto-scroll to bottom when conversation updates
  useEffect(() => {
    if (scrollRef.current) {
      const container = scrollRef.current.parentElement?.parentElement;
      if (container) {
        container.scrollTop = container.scrollHeight;
      }
    }
  }, [conversation, isLoading]);
  
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      concept: "",
    },
  });
  
  const modelToUse = selectedModel;

  const onSubmit: SubmitHandler<FormValues> = async (data) => {
    if (!hasTokens(modelToUse)) {
        const usageModel = toUsageModel(modelToUse);
        setConversation((prev) => [...prev, { role: "ai", content: "You've used this month's tokens. They reset on the 1st of next month." }]);
        return;
    }
    setIsLoading(true);
    setConversation((prev) => [...prev, { role: "user", content: data.concept }]);

    const result = await getExplanationAction({ concept: data.concept, model: modelToUse, careerField, conversationHistory: conversation, mode });

    if (result.success) {
      consumeTokens(result.data.totalTokens, modelToUse);
      setConversation((prev) => [
        ...prev,
        { role: "ai", content: result.data.explanation },
      ]);
      form.reset();
    } else {
      setConversation((prev) => [
        ...prev,
        { role: "ai", content: `Error: ${result.error}` },
      ]);
    }

    setIsLoading(false);
  };

  const isButtonDisabled = isLoading || (isClient && !hasTokens(modelToUse));

  if (!isClient) {
    return (
        <Card className="h-full flex flex-col max-h-[75vh]">
            <CardHeader>
                <CardTitle className="font-headline flex items-center gap-2">
                    <Sparkles className="text-primary"/>
                    AI Tutor
                    {careerField && <Badge variant="secondary" className="ml-2 font-sans font-normal">Optimized for {careerField}</Badge>}
                </CardTitle>
                <CardDescription>
                    Ask a question or describe a concept you want to understand better.
                </CardDescription>
            </CardHeader>
            <CardContent className="flex-grow flex flex-col gap-4 overflow-hidden">
                <Skeleton className="h-full w-full" />
            </CardContent>
            <CardFooter className="pt-4 border-t">
                <div className="flex w-full items-start gap-2">
                    <Skeleton className="h-10 flex-grow" />
                    <Skeleton className="h-10 w-16" />
                </div>
            </CardFooter>
        </Card>
    );
  }

  return (
    <Card className="h-full flex flex-col">
        <CardHeader>
            <CardTitle className="font-headline flex items-center gap-2">
                <Sparkles className="text-primary"/>
                AI Tutor
                {careerField && <Badge variant="secondary" className="ml-2 font-sans font-normal">Optimized for {careerField}</Badge>}
            </CardTitle>
            <div className="flex items-center justify-between">
              <CardDescription>
                  Ask a question or describe a concept you want to understand better.
              </CardDescription>
              {conversation.length > 0 && (
                <Button variant="ghost" size="sm" className="h-7 gap-1 shrink-0" onClick={() => setConversation([])}>
                  <Trash2 className="h-3 w-3" /> New Chat
                </Button>
              )}
            </div>
        </CardHeader>
      <CardContent className="flex-grow flex flex-col gap-4 overflow-hidden min-h-0">
        {tier === 'free' && <AdPlaceholder />}
        <div className="flex-grow min-h-0 overflow-y-auto pr-2" style={{ maxHeight: 'calc(100vh - 380px)' }}>
            <div className="space-y-6 pb-6">
            {conversation.length === 0 && (
                <div className="text-center text-muted-foreground p-8">
                    <Bot className="mx-auto h-12 w-12 mb-4"/>
                    <p>Your conversation will appear here.</p>
                </div>
            )}
            {conversation.map((turn, index) => (
              <div
                key={index}
                className={`flex items-start gap-3 ${
                  turn.role === "ai" ? "" : "justify-end"
                }`}
              >
                {turn.role === "ai" && (
                    <Avatar className="w-8 h-8">
                        <AvatarFallback className="bg-primary text-primary-foreground">
                            <Bot className="w-5 h-5"/>
                        </AvatarFallback>
                    </Avatar>
                )}
                 <div className={`bubble-in rounded-xl px-4 py-2.5 max-w-[80%] ${
                    turn.role === 'ai' ? 'origin-bottom-left bg-muted rounded-bl-sm' : 'origin-bottom-right bg-primary text-primary-foreground rounded-br-sm'
                }`}>
                    {turn.role === 'ai'
                      ? <Markdown className="text-[15px]">{turn.content}</Markdown>
                      : <p className="text-[15px] whitespace-pre-wrap break-words">{turn.content}</p>}
                 </div>
                 {turn.role === "user" && (
                     <Avatar className="w-8 h-8">
                        <AvatarFallback>
                            <User className="w-5 h-5"/>
                        </AvatarFallback>
                    </Avatar>
                )}
              </div>
            ))}
             {isLoading && (
                <div className="flex items-start gap-3">
                     <Avatar className="w-8 h-8">
                        <AvatarFallback className="bg-primary text-primary-foreground">
                            <Bot className="w-5 h-5"/>
                        </AvatarFallback>
                    </Avatar>
                    <div className="bubble-in origin-bottom-left rounded-xl rounded-bl-sm px-4 py-2.5 bg-muted">
                        <TypingDots />
                    </div>
                </div>
            )}
            <div ref={scrollRef} className="h-4 w-full" />
            </div>
        </div>
      </CardContent>
       <CardFooter className="pt-4 border-t border-border/60 flex-col items-start">
        <div className="mb-4 w-full flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
                <Label className="mb-2 block">Tutor Mode</Label>
                <div className="flex gap-1 rounded-full bg-muted p-1">
                    <Button
                        type="button"
                        variant="ghost"
                        aria-pressed={mode === 'help'}
                        onClick={() => setMode('help')}
                        size="sm"
                        className={`relative flex-1 rounded-full hover:bg-transparent ${mode === 'help' ? 'text-primary-foreground hover:text-primary-foreground' : ''}`}
                    >
                        {mode === 'help' && <SlidingPill id="tutor-mode" className="bg-primary" />}<span className="relative">Help Mode</span>
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        aria-pressed={mode === 'research'}
                        onClick={() => setMode('research')}
                        size="sm"
                        className={`relative flex-1 rounded-full hover:bg-transparent ${mode === 'research' ? 'text-primary-foreground hover:text-primary-foreground' : ''}`}
                        disabled={!researchModeAllowed}
                        title={researchModeAllowed ? undefined : "Research Mode is off for your class"}
                    >
                        {mode === 'research' && <SlidingPill id="tutor-mode" className="bg-primary" />}<span className="relative">Research Mode</span>
                    </Button>
                </div>
                {!researchModeAllowed && (
                    <p className="mt-1 text-xs text-muted-foreground">Research Mode is off for your class. Your teacher can turn it on.</p>
                )}
            </div>
            <div className="flex-1">
                <Label htmlFor="model-select" className="mb-2 block">AI Model</Label>
                <Select value={selectedModel} onValueChange={(value: SupportedModel) => setSelectedModel(value)}>
                    <SelectTrigger id="model-select">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        {(tier !== 'free') && <SelectItem value="haiku">{MODEL_LABELS.haiku}</SelectItem>}
                        {/* "gemma3" is the free plan's id for the same model (see src/ai/genkit.ts) */}
                        {(tier === 'free') && <SelectItem value="gemma3">{MODEL_LABELS.gemma3}</SelectItem>}
                    </SelectContent>
                </Select>
            </div>
        </div>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex w-full items-start gap-2"
          >
            <FormField
              control={form.control}
              name="concept"
              render={({ field }) => (
                <FormItem className="flex-grow">
                  <FormControl>
                    <Textarea
                      placeholder="e.g., Explain the theory of relativity"
                      {...field}
                      rows={1}
                      className="min-h-[40px]"
                      disabled={isButtonDisabled}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" disabled={isButtonDisabled}>
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Ask"
              )}
            </Button>
          </form>
        </Form>
        <AiNote className="mt-3" />
      </CardFooter>
    </Card>
  );
}
