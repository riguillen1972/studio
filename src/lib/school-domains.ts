// Server-only: web addresses of open US public school districts and charter schools, which are usually
// their email addresses too. From the Department of Education's 2024-25 district directory
// (nces.ed.gov/ccd/files.asp, ccd_lea_029_2425), leaving out .edu and .gov, shared website hosts,
// state and service agencies, and addresses that didn't clearly belong to a school.

import listed from "./school-domains.json";

const LISTED: ReadonlySet<string> = new Set(listed);

export const isListedSchoolDomain = (domain: string): boolean => LISTED.has(domain);
