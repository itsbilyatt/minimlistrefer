import { SaveStatus, SettingsLayout } from "@/components/app/settings-layout";
import { PrivacyNote } from "@/components/app/response-time";
import { ToggleRow } from "@/components/app/toggle-row";
import { UnsavedDialog } from "@/components/app/unsaved-dialog";
import { SelectField } from "@/components/public/form-fields";
import { SubmitButton } from "@/components/ui/submit-button";
import { panelClass } from "@/lib/public-ui";
import { useAppStore } from "@/lib/app-store";
import { savePrivacy } from "@/lib/workspace-api";
import { useSettingsForm } from "@/lib/use-settings-form";
import { useUnsavedWarning } from "@/lib/use-unsaved-warning";
import { cn } from "@/lib/utils";

export function SettingsPrivacyPage() {
  const { privacy, reload, reloadDirectory } = useAppStore();
  const form = useSettingsForm({
    listed: privacy?.listed ?? false,
    showCompany: privacy?.showCompany ?? false,
    showResponse: privacy?.showResponse ?? false,
    showLinkedin: privacy?.showLinkedin ?? false,
    whoCanRequest: privacy?.whoCanRequest ?? "members",
  }, undefined, async (values) => { await savePrivacy(values); await Promise.all([reload(), reloadDirectory()]); });
  const blocker = useUnsavedWarning(form.dirty);
  const { values, set, bindForm } = form;

  return (
    <SettingsLayout title="Privacy" description="Control what other members can see and who can contact you.">
      <title>Privacy | minimalistrefer</title>
      {form.formError && <p role="alert" className="mb-4 text-sm text-danger">{form.formError}</p>}
      <form ref={bindForm} noValidate onSubmit={form.submit} className={cn(panelClass, "space-y-5 p-6")}>
        <div className="divide-y divide-edge">
          <ToggleRow
            id="listed"
            name="listed"
            label="List me in the directory"
            description="When off, you're hidden from search and can't receive new requests."
            checked={values.listed}
            onCheckedChange={(checked) => set("listed", checked)}
          />
          <ToggleRow
            id="show-company"
            name="show-company"
            label="Show my company"
            description="Display your employer on your profile and directory row."
            checked={values.showCompany}
            onCheckedChange={(checked) => set("showCompany", checked)}
          />
          <ToggleRow
            id="show-response"
            name="show-response"
            label="Show my response time"
            description="Display how quickly you usually reply to requests."
            checked={values.showResponse}
            onCheckedChange={(checked) => set("showResponse", checked)}
          />
          <ToggleRow
            id="show-linkedin"
            name="show-linkedin"
            label="Show my LinkedIn link"
            description="Add a link to your LinkedIn profile on your public page."
            checked={values.showLinkedin}
            onCheckedChange={(checked) => set("showLinkedin", checked)}
          />
        </div>

        <SelectField
          id="who-can-request"
          label="Who can send you requests"
          value={values.whoCanRequest}
          onChange={(event) => set("whoCanRequest", event.target.value)}
        >
          <option value="members">Signed-in members</option>
          <option value="seekers">Job seekers with a resume</option>
        </SelectField>

        <PrivacyNote>Your email stays private until you accept a request.</PrivacyNote>

        <div className="flex flex-wrap items-center gap-4">
          <SubmitButton busy={form.saving} busyLabel="Saving" disabled={!form.dirty} className="w-full sm:w-auto">
            Save privacy settings
          </SubmitButton>
          <SaveStatus saving={form.saving} justSaved={form.justSaved} dirty={form.dirty} />
        </div>
      </form>
      <UnsavedDialog blocker={blocker} />
    </SettingsLayout>
  );
}
