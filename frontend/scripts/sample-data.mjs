// Generates the showcase data: 100 sample referrers and 30 sample job seekers.
//
// Every person and company here is generated. Sample profiles are stored with is_sample = true,
// are never marked verified, and the app labels them "Sample profile". No LinkedIn URLs are
// generated, so no profile points at a real person. The output is deterministic (fixed seed),
// so re-running produces the same people.

const REFERRERS = 100;
const SEEKERS = 30;

function mulberry32(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const random = mulberry32(20261222);
const pick = (list) => list[Math.floor(random() * list.length)];
const chance = (p) => random() < p;
function sample(list, count) {
  const pool = [...list];
  const out = [];
  while (out.length < count && pool.length) out.push(pool.splice(Math.floor(random() * pool.length), 1)[0]);
  return out;
}

const FIRST = [
  "Aarav", "Priya", "Rohan", "Ananya", "Vikram", "Meera", "Arjun", "Kavya", "Ishaan", "Diya",
  "Sofia", "Mateo", "Lucia", "Diego", "Valentina", "Camila", "Andres", "Isabela",
  "Chen", "Mei", "Wei", "Jun", "Hana", "Kenji", "Yuki", "Min-jun", "Seo-yeon", "Linh", "Quang",
  "Amara", "Kwame", "Zainab", "Tunde", "Nia", "Kofi", "Imani", "Chidi",
  "Olivia", "Liam", "Emma", "Noah", "Ava", "Ethan", "Grace", "Lucas", "Chloe", "Owen", "Maya",
  "Elena", "Mikhail", "Anya", "Tomasz", "Katarzyna", "Lars", "Ingrid", "Niko", "Freya",
  "Omar", "Layla", "Yusuf", "Fatima", "Karim", "Noor", "Samir", "Aisha",
];
const LAST = [
  "Sharma", "Iyer", "Patel", "Reddy", "Kulkarni", "Banerjee", "Menon", "Deshpande", "Nair", "Joshi",
  "Garcia", "Morales", "Fernandez", "Ortiz", "Romero", "Castillo", "Vargas",
  "Wang", "Liu", "Zhang", "Tanaka", "Sato", "Kim", "Park", "Nguyen", "Tran",
  "Okafor", "Mensah", "Adeyemi", "Boateng", "Mwangi", "Diallo",
  "Thompson", "Bennett", "Carter", "Hughes", "Foster", "Reyes", "Brooks", "Sullivan", "Hayes",
  "Novak", "Kowalski", "Petrov", "Lindqvist", "Hansen", "Virtanen", "Schneider",
  "Haddad", "Rahman", "Aziz", "Farouk", "Khalil", "Siddiqui",
];

// Fictional companies. The app states on every sample profile that it is sample data.
const COMPANIES = [
  "Quillstack", "Orbitwise", "Lumen Freight", "Cedarline Bank", "Ploughshare Robotics",
  "Tidewater Grid", "Brightpath Health", "Sablewood Games", "Copperleaf Retail", "Ironbark Security",
  "Meadowlark Learning", "Fernway Travel", "Stonebridge Logistics", "Harbor & Pine Insurance",
  "Vellum Analytics", "Marigold Foods", "Cobaltline Telecom", "Saltmarsh Biotech", "Tallgrass Media",
  "Driftwood Mobility",
];

const ROLES = {
  Engineering: {
    titles: [
      ["Software Engineer", "Software Engineer, Payments Platform"],
      ["Senior Software Engineer", "Senior Software Engineer, Core Infrastructure"],
      ["Frontend Engineer", "Frontend Engineer, Design Systems"],
      ["Backend Engineer", "Backend Engineer, Search and Ranking"],
      ["Staff Engineer", "Staff Engineer, Developer Productivity"],
      ["Site Reliability Engineer", "Site Reliability Engineer, Observability"],
      ["Mobile Engineer", "Mobile Engineer, iOS and Android"],
      ["Security Engineer", "Security Engineer, Application Security"],
      ["Platform Engineer", "Platform Engineer, Kubernetes"],
      ["Engineering Manager", "Engineering Manager, Growth"],
    ],
    skills: ["TypeScript", "React", "Node.js", "Go", "Java", "Python", "Kotlin", "Swift", "Rust",
      "AWS", "Kubernetes", "PostgreSQL", "System Design", "GraphQL", "Terraform", "CI/CD"],
  },
  Product: {
    titles: [
      ["Product Manager", "Product Manager, Checkout"],
      ["Senior Product Manager", "Senior Product Manager, Onboarding"],
      ["Product Designer", "Product Designer, Mobile"],
      ["UX Researcher", "UX Researcher, Customer Insights"],
      ["Technical Product Manager", "Technical Product Manager, APIs"],
      ["Group Product Manager", "Group Product Manager, Marketplace"],
    ],
    skills: ["Product Strategy", "Roadmapping", "User Research", "Figma", "A/B Testing",
      "Prototyping", "SQL", "Analytics", "Accessibility", "Pricing"],
  },
  Data: {
    titles: [
      ["Data Scientist", "Data Scientist, Forecasting"],
      ["Data Engineer", "Data Engineer, Streaming Pipelines"],
      ["Machine Learning Engineer", "Machine Learning Engineer, Recommendations"],
      ["Analytics Engineer", "Analytics Engineer, Finance Data"],
      ["Senior Data Analyst", "Senior Data Analyst, Marketing"],
      ["Applied Scientist", "Applied Scientist, NLP"],
    ],
    skills: ["Python", "SQL", "Spark", "dbt", "Airflow", "PyTorch", "Statistics", "Experimentation",
      "Tableau", "Snowflake", "LLMs", "Forecasting"],
  },
  Management: {
    titles: [
      ["Engineering Manager", "Engineering Manager, Platform"],
      ["Director of Engineering", "Director of Engineering, Payments"],
      ["Program Manager", "Technical Program Manager, Launches"],
      ["Head of Design", "Head of Design, Consumer Apps"],
      ["Operations Manager", "Operations Manager, Customer Support"],
    ],
    skills: ["People Management", "Hiring", "Program Management", "Agile", "Stakeholder Management",
      "OKRs", "Budgeting", "Mentoring"],
  },
};
const FAMILY_WEIGHTS = [["Engineering", 0.5], ["Product", 0.2], ["Data", 0.2], ["Management", 0.1]];
const RESPONSE_HOURS = [1, 2, 2, 3, 4, 4, 6, 8, 12, 24, 24, 36, 48];
const YEARS = [2, 3, 4, 5, 6, 7, 8, 10, 12];

function family() {
  let roll = random();
  for (const [name, weight] of FAMILY_WEIGHTS) { if ((roll -= weight) < 0) return name; }
  return "Engineering";
}

const BIOS = [
  (p) => `${p.years} years in ${p.area}. Happy to refer people who have shipped something real.`,
  (p) => `${p.shortTitle} at ${p.company}. I refer for ${p.family.toLowerCase()} roles when the fit is clear.`,
  (p) => `I review every request myself. Send the job link and two lines on why you fit.`,
  (p) => `Working on ${p.area} at ${p.company}. Open to referring candidates early in their careers too.`,
  (p) => `${p.years} years of ${p.area}. I reply to every request, yes or no.`,
];
const ABOUTS = [
  (p) => `I joined ${p.company} ${p.joined} and work on ${p.area}. Before that I spent a few years at smaller teams, so I know how hard it is to get a resume read without a referral.\n\nWhat helps me refer you: the exact job link, a resume that shows impact with numbers, and a short note on why this role. I usually reply within ${p.response}.`,
  (p) => `${p.fullTitle}. My team hires for ${p.skillsText}.\n\nI refer candidates whose experience lines up with the posting. If it does not, I will tell you and suggest a better-fitting team when I can.`,
  (p) => `I have been at ${p.company} for ${p.tenure}. I like referring people who are switching into ${p.family.toLowerCase()} from another field, as I did.\n\nPlease include the job link and your resume. Requests without a role in mind are hard for me to act on.`,
];
const AREAS = {
  Engineering: ["backend systems", "web platforms", "developer tooling", "distributed systems", "mobile apps", "cloud infrastructure"],
  Product: ["consumer products", "B2B SaaS", "marketplaces", "fintech products", "design systems"],
  Data: ["machine learning", "data platforms", "analytics", "experimentation", "search relevance"],
  Management: ["engineering leadership", "program delivery", "design leadership", "operations"],
};
const RESERVED = new Set(["admin", "api", "settings", "directory", "u", "dashboard", "requests", "referrals",
  "notifications", "signin", "signup", "terms", "privacy", "support", "help"]);

function person(used) {
  for (;;) {
    const first = pick(FIRST);
    const last = pick(LAST);
    const base = `${first}${last}`.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 26);
    let username = base;
    for (let n = 2; used.has(username) || RESERVED.has(username); n++) username = `${base}${n}`;
    if (username.length < 3) continue;
    used.add(username);
    return { name: `${first} ${last}`, username };
  }
}

export function generateSampleData() {
  const used = new Set();
  const referrers = [];
  for (let i = 1; i <= REFERRERS; i++) {
    const who = person(used);
    const fam = family();
    const [shortTitle, fullTitle] = pick(ROLES[fam].titles);
    const company = pick(COMPANIES);
    const tags = sample(ROLES[fam].skills, 3 + Math.floor(random() * 3));
    const responseHours = pick(RESPONSE_HOURS);
    const years = pick(YEARS);
    const p = {
      ...who, family: fam, shortTitle, fullTitle: `${fullTitle} at ${company}`, company, years,
      area: pick(AREAS[fam]), joined: pick(["in 2019", "in 2021", "two years ago", "last year", "in 2018"]),
      tenure: pick(["three years", "four years", "two years", "five years", "eighteen months"]),
      response: responseHours <= 24 ? `${responseHours} hours` : `${Math.round(responseHours / 24)} days`,
      skillsText: tags.slice(0, 3).join(", "),
    };
    referrers.push({
      email: `sample-referrer-${String(i).padStart(3, "0")}@example.com`,
      username: who.username,
      name: who.name,
      role: "employee",
      company,
      title: shortTitle,
      fullTitle: p.fullTitle,
      bio: pick(BIOS)(p),
      about: pick(ABOUTS)(p),
      tags,
      roleFamily: fam,
      responseHours,
      activeReferrer: chance(0.4),
      whoCanRequest: chance(0.7) ? "seekers" : "members",
    });
  }
  const seekers = [];
  for (let i = 1; i <= SEEKERS; i++) {
    const who = person(used);
    seekers.push({ email: `sample-seeker-${String(i).padStart(3, "0")}@example.com`, ...who, role: "seeker" });
  }
  return { referrers, seekers };
}

const sql = (value) => value === null || value === undefined ? "null" : `'${String(value).replaceAll("'", "''")}'`;
const sqlArray = (values) => `array[${values.map(sql).join(", ")}]::text[]`;

/** One idempotent statement per profile: re-running refreshes sample rows and never touches real ones. */
export function toSeedSql({ referrers, seekers }) {
  const lines = [
    "-- Generated by scripts/sample-data.mjs. Sample profiles for the showcase; every person and",
    "-- company is fictional. Users must exist first (scripts/seed-sample-data.mjs creates them).",
  ];
  for (const r of [...referrers, ...seekers]) {
    const employee = r.role === "employee";
    const columns = {
      username: sql(r.username), full_name: sql(r.name), role: sql(r.role),
      company: employee ? sql(r.company) : "null", email_domain: sql("example.com"), verified: "false",
      title: employee ? sql(r.title) : "null", full_title: employee ? sql(r.fullTitle) : "null",
      bio: employee ? sql(r.bio) : "null", about: employee ? sql(r.about) : "null",
      tags: employee ? sqlArray(r.tags) : "'{}'::text[]", role_family: employee ? sql(r.roleFamily) : "null",
      response_hours: employee ? String(r.responseHours) : "null", open_to_referring: String(employee),
      active_referrer: String(employee && r.activeReferrer), who_can_request: sql(employee ? r.whoCanRequest : "seekers"),
      linkedin: "null", is_sample: "true",
    };
    const names = Object.keys(columns);
    lines.push(
      `insert into public.profiles (id, ${names.join(", ")})`,
      `select u.id, ${names.map((n) => columns[n]).join(", ")}`,
      `from auth."user" u where u.email = ${sql(r.email)}`,
      `  and not exists (select 1 from public.profiles p where p.username = ${sql(r.username)} and p.id <> u.id)`,
      `on conflict (id) do update set ${names.filter((n) => n !== "username").map((n) => `${n} = excluded.${n}`).join(", ")}`,
      `  where public.profiles.is_sample;`,
    );
  }
  return `${lines.join("\n")}\n`;
}
