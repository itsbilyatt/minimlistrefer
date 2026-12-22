import { SaveStatus, SettingsLayout } from "@/components/app/settings-layout";
import { ToggleRow } from "@/components/app/toggle-row";
import { UnsavedDialog } from "@/components/app/unsaved-dialog";
import { SubmitButton } from "@/components/ui/submit-button";
import { useAuth } from "@/lib/auth-context";
import { panelClass } from "@/lib/public-ui";
import { useAppStore } from "@/lib/app-store";
import { savePreferences } from "@/lib/workspace-api";
import { useSettingsForm } from "@/lib/use-settings-form";
import { useUnsavedWarning } from "@/lib/use-unsaved-warning";
import { cn } from "@/lib/utils";

export function SettingsNotificationsPage() {
  const { role } = useAuth();
  const { preferences, reload } = useAppStore();
  const form = useSettingsForm({
    emailNewRequest: preferences?.emailNewRequest ?? false,
    emailReplies: preferences?.emailReplies ?? false,
    emailDigest: preferences?.emailDigest ?? false,
    appNewRequest: preferences?.appNewRequest ?? false,
    appReplies: preferences?.appReplies ?? false,
  }, undefined, async (values) => { await savePreferences(values); await reload(); });
  const blocker = useUnsavedWarning(form.dirty);
  const { values, set, bindForm } = form;
  const isEmployee = role === "employee";

  return (
    <SettingsLayout title="Notifications" description="Choose how you hear about requests and replies.">
      <title>Notification settings | minimalistrefer</title>
      {form.formError && <p role="alert" className="mb-4 text-sm text-danger">{form.formError}</p>}
      <form ref={bindForm} noValidate onSubmit={form.submit} className="space-y-6">
        <section className={cn(panelClass, "p-6")}>
          <h2 className="text-base font-semibold tracking-tight text-white">Email</h2>
          <div className="mt-2 divide-y divide-edge">
            {/* Only employees can receive referral requests. */}
            {isEmployee && (
              <ToggleRow
                id="email-new-request"
                name="email-new-request"
                label="New referral requests"
                description="Email me when a candidate asks me for a referral."
                checked={values.emailNewRequest}
                onCheckedChange={(checked) => set("emailNewRequest", checked)}
              />
            )}
            <ToggleRow
              id="email-replies"
              name="email-replies"
              label="Replies to my requests"
              description="Email me when a referrer accepts, declines, or submits my referral."
              checked={values.emailReplies}
              onCheckedChange={(checked) => set("emailReplies", checked)}
            />
            <ToggleRow
              id="email-digest"
              name="email-digest"
              label="Weekly summary"
              description="A short recap of open requests and new referrers at your target companies."
              checked={values.emailDigest}
              onCheckedChange={(checked) => set("emailDigest", checked)}
            />
          </div>
        </section>

        <section className={cn(panelClass, "p-6")}>
          <h2 className="text-base font-semibold tracking-tight text-white">In the app</h2>
          <div className="mt-2 divide-y divide-edge">
            {isEmployee && (
              <ToggleRow
                id="app-new-request"
                name="app-new-request"
                label="New referral requests"
                description="Show a notification in the bell menu."
                checked={values.appNewRequest}
                onCheckedChange={(checked) => set("appNewRequest", checked)}
              />
            )}
            <ToggleRow
              id="app-replies"
              name="app-replies"
              label="Replies to my requests"
              description="Show a notification when a request changes status."
              checked={values.appReplies}
              onCheckedChange={(checked) => set("appReplies", checked)}
            />
          </div>
        </section>

        <div className="flex flex-wrap items-center gap-4">
          <SubmitButton busy={form.saving} busyLabel="Saving" disabled={!form.dirty} className="w-full sm:w-auto">
            Save preferences
          </SubmitButton>
          <SaveStatus saving={form.saving} justSaved={form.justSaved} dirty={form.dirty} />
        </div>
      </form>
      <UnsavedDialog blocker={blocker} />
    </SettingsLayout>
  );
}
