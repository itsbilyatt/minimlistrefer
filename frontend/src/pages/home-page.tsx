import { Banknote, Search, Send, ShieldCheck, Target, Zap, CircleCheck, type LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { useAppStore } from "@/lib/app-store";
import { actionClass, panelClass, sectionLabelClass } from "@/lib/public-ui";
import { cn } from "@/lib/utils";

const STEPS: { title: string; body: string; icon: LucideIcon }[] = [
  {
    title: "Browse",
    body: "Find verified employees at your target company who are open to referring candidates.",
    icon: Search,
  },
  {
    title: "Request",
    body: "Send a short note and your resume. They listed themselves, so they expect to hear from candidates.",
    icon: Send,
  },
  {
    title: "Get referred",
    body: "If they agree, the employee submits your referral through their company's internal portal.",
    icon: CircleCheck,
  },
];

const FEATURES: { icon: LucideIcon; title: string; body: string }[] = [
  {
    icon: Target,
    title: "Opt-in insiders only",
    body: "Only employees who chose to list themselves appear here, so you are not messaging people who never agreed to hear from candidates.",
  },
  {
    icon: Banknote,
    title: "A bonus for the referrer",
    body: "Many companies pay employees a referral bonus when a referred candidate is hired. Amounts and rules vary by company and are set by the employer, not by us.",
  },
  {
    icon: Zap,
    title: "Free, supported by native ads",
    body: "We do not charge job seekers or employees, and we take no cut of any bonus. Native ads cover server and email costs.",
  },
];

const FREE_FACTS: { label: string; value: string }[] = [
  { label: "Job seekers", value: "Free" },
  { label: "Employees", value: "Free" },
  { label: "Server and email costs", value: "Covered by native ads" },
  { label: "Referral bonus", value: "Paid by the employer under its own policy" },
];

const VERIFY_POINTS: string[] = [
  "Employees confirm a one-time code sent to their work email.",
  "Your email stays private until a referrer accepts your request.",
  "Referrers choose who to refer. A referral is never guaranteed.",
];

const container = "mx-auto w-full max-w-6xl px-4 sm:px-6";

function SectionIntro({ label, title, id }: { label: string; title: string; id?: string }) {
  return (
    <div className="max-w-2xl">
      <p className={sectionLabelClass}>{label}</p>
      <h2 id={id} className="mt-3 scroll-mt-24 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
        {title}
      </h2>
    </div>
  );
}

export function HomePage() {
  // Counts come from the data, never hardcoded.
  const { directoryTotal: total, directoryCompanyCount: companies, directoryStatus } = useAppStore();

  return (
    <>
      <title>minimalistrefer | Employee referrals. Free for everyone.</title>
      <meta
        name="description"
        content="Find verified company employees who are open to referring candidates. Free for job seekers and employees."
      />

      {/* 1. Hero: flat canvas, compact */}
      <section className="border-b border-edge">
        <div className={cn(container, "py-14 sm:py-20")}>
          <p className="inline-flex items-center gap-2 rounded-md border border-edge px-2 py-1 font-mono text-xs text-dim">
            Free for job seekers and employees
          </p>
          <h1 className="mt-5 max-w-3xl text-3xl font-semibold tracking-tight text-white sm:text-5xl">
            Ask a verified employee for a referral.
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-ink/70">
            {directoryStatus === "ready" ? total : "..."} verified {total === 1 ? "referrer" : "referrers"} at {directoryStatus === "ready" ? companies : "..."}{" "}
            {companies === 1 ? "company" : "companies"} are open to internal referrals. Employees may earn their
            company&apos;s referral bonus. You get a referral to a role you want.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link to="/directory" className={actionClass("primary", "px-6")}>
              Browse the directory
            </Link>
            <Link to="/signup" className={actionClass("outline", "px-6")}>
              Offer referrals
            </Link>
          </div>
        </div>
      </section>

      {/* 2. How it works */}
      <section className={cn(container, "py-16")}>
        <SectionIntro id="how-it-works" label="How it works" title="Three steps. No fees." />
        <ol className="mt-8 grid gap-4 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step.title} className={cn(panelClass, "p-5")}>
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-dim">Step {index + 1}</span>
                <step.icon className="size-4 text-dim" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-base font-semibold tracking-tight text-white">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink/70">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* 3. Why it works */}
      <section className={cn(container, "pb-16")}>
        <SectionIntro label="Why it works" title="Why employees say yes" />
        <ul className="mt-8 grid gap-4 md:grid-cols-3">
          {FEATURES.map((feature) => (
            <li key={feature.title} className={cn(panelClass, "p-5")}>
              <feature.icon className="size-5 text-dim" aria-hidden="true" />
              <h3 className="mt-4 text-base font-semibold tracking-tight text-white">{feature.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink/70">{feature.body}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* 4. Verification and the free model */}
      <section className="border-y border-edge">
        <div className={cn(container, "grid gap-10 py-16 md:grid-cols-2")}>
          <div>
            <p className={sectionLabelClass}>Trust</p>
            <h2 className="mt-3 text-xl font-semibold tracking-tight text-white sm:text-2xl">How verification works</h2>
            <ul className="mt-6 space-y-3">
              {VERIFY_POINTS.map((point) => (
                <li key={point} className="flex gap-3 text-sm leading-relaxed text-ink/80">
                  <ShieldCheck className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden="true" />
                  {point}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className={sectionLabelClass}>Pricing</p>
            <h2 id="how-its-free" className="mt-3 scroll-mt-24 text-xl font-semibold tracking-tight text-white sm:text-2xl">
              How it&apos;s free
            </h2>
            <dl className={cn(panelClass, "mt-6 divide-y divide-edge")}>
              {FREE_FACTS.map((fact) => (
                <div key={fact.label} className="flex items-baseline justify-between gap-4 px-4 py-3">
                  <dt className="text-sm text-dim">{fact.label}</dt>
                  <dd className="break-words text-right font-mono text-sm text-white">{fact.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* 5. For employees: flat panel, 1px zinc border only */}
      <section className={cn(container, "py-16")}>
        <div className={cn(panelClass, "flex flex-col gap-6 p-6 sm:p-8 md:flex-row md:items-center md:justify-between")}>
          <div className="max-w-2xl">
            <p className={sectionLabelClass}>Are you an employee?</p>
            <h2 className="mt-3 text-xl font-semibold tracking-tight text-white sm:text-2xl">Refer people you would vouch for.</h2>
            <p className="mt-3 text-sm leading-relaxed text-ink/70">
              List yourself as open to referring. Review requests, accept the ones you want, and submit referrals through
              your internal portal. If your company pays a referral bonus, it is yours.
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-stretch gap-2 md:items-center">
            <Link to="/signup" className={actionClass("primary", "px-6")}>
              Join as a referrer
            </Link>
            <p className="text-center text-xs text-dim">No fees and no cut of any bonus.</p>
          </div>
        </div>
      </section>

      {/* 6. Final CTA */}
      <section className="border-t border-edge">
        <div className={cn(container, "flex flex-col items-center py-16 text-center")}>
          <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">Ready to ask for a referral?</h2>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-ink/70">
            Browse verified employees without an account. Sign up when you want to send a request.
          </p>
          <div className="mt-6 flex flex-col items-center gap-2">
            <Link to="/directory" className={actionClass("primary", "px-8")}>
              Browse the directory
            </Link>
            <Link
              to="/signup"
              className="inline-flex min-h-11 items-center text-sm text-dim underline underline-offset-4 transition-colors duration-150 hover:text-white"
            >
              Or create a free account
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
