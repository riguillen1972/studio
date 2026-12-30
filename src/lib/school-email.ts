// Which emails approve a teacher automatically. When in doubt the answer is no, and an owner decides.

import type { User } from "@supabase/supabase-js";
import { isListedSchoolDomain } from "@/lib/school-domains";

/**
 * The account's email, only if the person proved it's theirs (signed in with Google, or opened the
 * confirmation link). `email_confirmed_at` isn't proof: it's also set when confirmation emails are off.
 */
export function provenEmail(user: Pick<User, "email" | "identities"> | null | undefined): string | null {
  const email = user?.email?.toLowerCase();
  if (!email) return null;
  const proven = user?.identities?.some((i) =>
    i.identity_data?.email_verified === true && String(i.identity_data?.email ?? "").toLowerCase() === email);
  return proven ? email : null;
}

/** Every email this person proved is theirs: the one they sign in with, and any Google account they connected. */
export function provenEmails(user: Pick<User, "email" | "identities"> | null | undefined): string[] {
  const connected = (user?.identities ?? [])
    .filter((i) => i.provider === "google" && i.identity_data?.email_verified === true && typeof i.identity_data.email === "string")
    .map((i) => String(i.identity_data?.email).toLowerCase());
  const own = provenEmail(user);
  return [...new Set(own ? [own, ...connected] : connected)];
}

const domainOf = (email: string) => email.slice(email.lastIndexOf("@") + 1).toLowerCase();

/** Students have school emails too: students.oakisd.org, or a graduation year or ID number in the name. */
function looksLikeStudent(email: string): boolean {
  const name = email.slice(0, email.lastIndexOf("@"));
  return /\d{2}/.test(name) || /(^|[._-])(stu|student|students|pupil|pupils)([._-]|$)/.test(name)
    || domainOf(email).split(".").some((part) => /^(stu|stud|pupils?|learners?)$|student/.test(part));
}

/** The school domain that approves this email, or null. `trusted` are the domains an owner added. */
export function schoolDomainFor(email: string, trusted: readonly string[]): string | null {
  const domain = domainOf(email);
  if (looksLikeStudent(email)) return null;
  return /(^|\.)k12\.[a-z]{2}\.us$/.test(domain) || isListedSchoolDomain(domain) || trusted.includes(domain) ? domain : null;
}

const PUBLIC_MAIL = /^(gmail|googlemail|outlook|hotmail|live|msn|yahoo|ymail|aol|icloud|me|mac|proton|protonmail|gmx|mail|zoho|yandex|fastmail|hey|comcast|verizon|att|sbcglobal|bellsouth|cox|charter)\./;

/** The domain an owner may choose to trust from now on. Never public mail, or .edu, which college students have. */
export function domainToTrust(email: string | null): string | null {
  if (!email || looksLikeStudent(email)) return null;
  const domain = domainOf(email);
  return !domain.includes(".") || PUBLIC_MAIL.test(domain) || /\.edu$/.test(domain) ? null : domain;
}
