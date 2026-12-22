import { SettingsLayout } from "@/components/app/settings-layout";
import { VerificationCard } from "@/components/app/verification-card";
import { useAuth } from "@/lib/auth-context";
import { panelClass } from "@/lib/public-ui";
import { cn } from "@/lib/utils";

export function SettingsAccountPage() {
  const { user, role } = useAuth();
  return <SettingsLayout title="Account" description="Your sign-in details and account security.">
    <title>Account | minimalistrefer</title>
    <div className="space-y-6">
      <section className={cn(panelClass, "space-y-3 p-6")}>
        <h2 className="font-semibold text-white">Sign-in details</h2>
        <dl className="space-y-2 text-sm text-ink/80">
          <dt>Email</dt><dd className="break-all">{user?.email}</dd>
          <dt>Username</dt><dd>{user?.username}</dd>
        </dl>
        <p className="text-sm text-dim">Email changes, password changes, and account archiving are not available yet.</p>
      </section>
      {role === "employee" && <VerificationCard />}
    </div>
  </SettingsLayout>;
}
