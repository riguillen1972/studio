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
            <p><strong>Last updated:</strong> December 30, 2026</p>

            <h3 className="text-lg font-semibold">1. Information We Collect</h3>
            <p>We collect information you provide directly: email address, display name, and grade level. If you sign up as a teacher, we also ask for your school&apos;s name, and you can add your school email and what you teach, so we can check your account. We also collect usage data such as questions asked, quizzes taken, and token consumption for service improvement and billing.</p>

            <h3 className="text-lg font-semibold">2. How We Use Your Information</h3>
            <p>Your information is used to: provide and improve the service, track subscription usage, personalize your learning experience, and communicate important service updates.</p>

            <h3 className="text-lg font-semibold">3. How AI Is Used</h3>
            <p>The tutor and the other AI tools are computer programs, not people, and they can make mistakes. What you type or upload is sent to Anthropic, the company that makes Claude, to create the answer. <strong>We do not use student data to train AI models,</strong> and Anthropic&apos;s terms for businesses say it may not train its models on it either. Anthropic normally deletes it within 30 days, but may keep it longer to look into misuse or when the law requires it.</p>
            <p>We don&apos;t add your name or email address to what we send. If you type personal details into a question, or they appear in a photo or in work you turn in, they are sent along with it, so please leave them out. In live lessons, a teacher may type a student&apos;s first name.</p>

            <p><strong>What teachers can see:</strong> when a student joins a teacher&apos;s class, that teacher can see the questions the student asks the AI tools and the AI&apos;s answers while they are in the class, the apps the student saves in the App Generator, and the work the student turns in, including grades and feedback (which may be produced by AI and can be changed by the teacher). For college students, teachers only see work the student turns in; their AI questions and apps stay private and aren&apos;t recorded for teachers.</p>

            <h3 className="text-lg font-semibold">4. Data Storage & School Records</h3>
            <p>Your data is stored securely using Supabase (powered by PostgreSQL) with Row Level Security policies. FERPA (the Family Educational Rights and Privacy Act) is the US law that protects student education records, and it applies to schools. When a school uses StudyChalk, the school stays in control of its students&apos; records. We use them only to provide the service to that school, and we don&apos;t sell them. Schools and parents can ask us to show, correct, copy, or delete a student&apos;s records by writing to the address below. Schools that need a signed student data privacy agreement can contact us before students start.</p>

            <h3 className="text-lg font-semibold">5. Data Retention</h3>
            <p>We retain your data for as long as your account is active. You can request deletion of your data at any time by deleting your account from the Profile page. When an account is deleted, its data is permanently removed from our database. Stripe may keep payment records, and our service providers may keep backups or logs for a limited time under their own terms.</p>

            <h3 className="text-lg font-semibold">6. Third-Party Services</h3>
            <p>We use these outside services to run StudyChalk: Supabase (sign-in and database), Vercel (hosting and visit statistics), and Anthropic (Claude AI).</p>
            <p>We also use these services for specific features:</p>
            <ul className="list-disc space-y-1 pl-6">
              <li><strong>Google sign-in:</strong> if you choose to sign in with Google, Google shares your name, email address, and profile picture with us. We never see your Google password.</li>
              <li><strong>Stripe:</strong> handles payments for paid plans. We send Stripe your email address and an account ID. You enter your card details on Stripe&apos;s own page, and we don&apos;t store your card number.</li>
              <li><strong>ElevenLabs:</strong> creates the AI Teacher&apos;s voice in live lessons. We send it the text of the AI Teacher&apos;s replies to turn into speech.</li>
            </ul>

            <h3 className="text-lg font-semibold">7. Children&apos;s Privacy (COPPA)</h3>
            <p>StudyChalk is designed for students. Under COPPA (the Children&apos;s Online Privacy Protection Act), children under 13 need permission from a parent or their school. Students in grade 7 and below can only sign up with a class code from their teacher, and a code only works once its teacher is confirmed: by showing they have a school email address, by an invitation from a teacher who is already confirmed, or after we review their account. By giving students a class code, the teacher confirms that the school allows them to use StudyChalk for schoolwork. Parents can write to us at any time to see their child&apos;s information, have it deleted, or stop us from collecting more.</p>

            <h3 className="text-lg font-semibold">8. Contact</h3>
            <p>For privacy-related questions or data deletion requests, please contact us at <a href="mailto:studychalk@icloud.com" className="text-primary underline underline-offset-4">studychalk@icloud.com</a>.</p>
          </CardContent>
        </Card>
      </div>
    </PageTransition>
  );
}
