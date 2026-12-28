import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { PageTransition } from "@/components/page-transition";

export default function PrivacyPage() {
  return (
    <PageTransition className="min-h-screen flex items-center justify-center p-4 bg-background relative">
      <ThemeToggle />
      <div className="w-full max-w-3xl space-y-6">
        <Link href="/login" className="text-sm text-muted-foreground hover:text-primary inline-flex items-center gap-1">
          <ArrowLeft className="h-3 w-3" />
          Back
        </Link>
        <Card>
          <CardHeader>
            <CardTitle className="font-headline text-2xl">Privacy Policy</CardTitle>
          </CardHeader>
          <CardContent className="prose dark:prose-invert max-w-none space-y-4 text-sm">
            <p><strong>Last updated:</strong> December 28, 2026</p>

            <h3 className="text-lg font-semibold">1. Information We Collect</h3>
            <p>We collect information you provide directly: email address, display name, and grade level. We also collect usage data such as questions asked, quizzes taken, and token consumption for service improvement and billing.</p>

            <h3 className="text-lg font-semibold">2. How We Use Your Information</h3>
            <p>Your information is used to: provide and improve the service, track subscription usage, personalize your learning experience, and communicate important service updates.</p>

            <h3 className="text-lg font-semibold">3. AI Processing & No Training Guarantee</h3>
            <p>Your questions and inputs are sent to third-party AI providers (Google Gemini, Anthropic Claude) for processing. <strong>We do not use student data to train AI models.</strong> Our agreements with these providers ensure your data is used only for inference and is not retained for model training. We do not share your personal identity with AI providers.</p>

            <p><strong>What teachers can see:</strong> when a student joins a teacher&apos;s class, that teacher can see the questions the student asks the AI tools and the AI&apos;s answers while they are in the class, the apps the student saves in the App Generator, and the work the student turns in, including grades and feedback (which may be produced by AI and can be changed by the teacher). For college students, teachers only see work the student turns in; their AI questions and apps stay private and aren&apos;t recorded for teachers.</p>

            <h3 className="text-lg font-semibold">4. Data Storage & FERPA Compliance</h3>
            <p>Your data is stored securely using Supabase (powered by PostgreSQL) with Row Level Security policies. <strong>We are compliant with FERPA (Family Educational Rights and Privacy Act).</strong> Schools and parents retain full ownership and control over student educational records. Data can be exported or permanently deleted at any time.</p>

            <h3 className="text-lg font-semibold">5. Data Retention</h3>
            <p>We retain your data for as long as your account is active. You can request deletion of your data at any time by deleting your account from the Profile page. When a school or user requests deletion, all data is permanently purged.</p>

            <h3 className="text-lg font-semibold">6. Third-Party Services</h3>
            <p>We use the following secure, SOC2-compliant third-party services: Supabase (authentication & database), Google Cloud (Gemini AI), Anthropic, and Vercel (hosting).</p>
            <p>We also use these services for specific features:</p>
            <ul className="list-disc space-y-1 pl-6">
              <li><strong>Google sign-in:</strong> if you choose to sign in with Google, Google shares your name, email address, and profile picture with us. We never see your Google password.</li>
              <li><strong>Stripe:</strong> handles payments for paid plans. We send Stripe your email address and an account ID. You enter your card details on Stripe&apos;s own page, and we don&apos;t store your card number.</li>
              <li><strong>ElevenLabs:</strong> creates the AI Teacher&apos;s voice in live lessons. We send it the text of the AI Teacher&apos;s replies to turn into speech.</li>
            </ul>

            <h3 className="text-lg font-semibold">7. Children&apos;s Privacy (COPPA)</h3>
            <p>StudyChalk is designed for students. For users under 13, parental or school consent is required in accordance with COPPA (Children's Online Privacy Protection Act). Schools acting as the agent of the parent may provide consent on behalf of the parent.</p>

            <h3 className="text-lg font-semibold">8. Contact</h3>
            <p>For privacy-related questions or data deletion requests, please contact us at <a href="mailto:studychalk@icloud.com" className="text-primary underline underline-offset-4">studychalk@icloud.com</a>.</p>
          </CardContent>
        </Card>
      </div>
    </PageTransition>
  );
}
