// Server-only: web addresses of open US public school districts, charter schools and regional education
// agencies, which are usually their email addresses too. From the Department of Education's 2024-25
// district directory (nces.ed.gov/ccd/files.asp, ccd_lea_029_2425), leaving out .edu and .gov, state
// agencies, shared website hosts, and addresses belonging to a company, charity or local government.

import listed from "./school-domains.json";

const LISTED: ReadonlySet<string> = new Set(listed);

export const isListedSchoolDomain = (domain: string): boolean => LISTED.has(domain);
