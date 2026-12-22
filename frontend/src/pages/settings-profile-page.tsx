import { SaveStatus, SettingsLayout } from "@/components/app/settings-layout";
import { ToggleRow } from "@/components/app/toggle-row";
import { UnsavedDialog } from "@/components/app/unsaved-dialog";
import { Avatar } from "@/components/public/avatar";
import { SelectField, TextAreaField, TextField, UsernameField } from "@/components/public/form-fields";
import { SubmitButton } from "@/components/ui/submit-button";
import { panelClass } from "@/lib/public-ui";
import { useAppStore } from "@/lib/app-store";
import { useAuth } from "@/lib/auth-context";
import { saveProfile } from "@/lib/workspace-api";
import { useSettingsForm } from "@/lib/use-settings-form";
import { useUnsavedWarning } from "@/lib/use-unsaved-warning";
import { isHttpsUrl, normalizeUsername, usernameError, type FieldErrors } from "@/lib/validation";
import { cn } from "@/lib/utils";

const MAX_TAGS = 10;
const MAX_TAG_LENGTH = 30;

function parseTags(value: string) {
  return value
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
}

export function SettingsProfilePage() {
  const { profile, reload, reloadDirectory } = useAppStore();
  const { refreshSession, role } = useAuth();
  const form = useSettingsForm(
    {
      name: profile?.name ?? "",
      username: profile?.username ?? "",
      headline: profile?.headline ?? "",
      roleFamily: profile?.roleFamily ?? "",
      company: profile?.company ?? "",
      bio: profile?.bio ?? "",
      linkedin: profile?.linkedin ?? "",
      referringFor: profile?.referringFor ?? "",
      openToRefer: profile?.openToRefer ?? false,
    },
    (values) => {
      const errors: FieldErrors = {};
      if (!values.name.trim()) errors["full-name"] = "Enter your name.";
      errors.username = usernameError(values.username);
      if (values.linkedin.trim() && !isHttpsUrl(values.linkedin)) errors.linkedin = "Use a full https:// link.";
      const tags = parseTags(values.referringFor);
      if (tags.length > MAX_TAGS) errors["referring-for"] = `Use at most ${MAX_TAGS} tags.`;
      else if (tags.some((tag) => tag.length > MAX_TAG_LENGTH)) {
        errors["referring-for"] = `Each tag can be at most ${MAX_TAG_LENGTH} characters.`;
      }
      return errors;
    },
    async (values) => { await saveProfile(values); await Promise.all([reload(), reloadDirectory(), refreshSession()]); },
  );
  const blocker = useUnsavedWarning(form.dirty);
  const { values, errors, set, bindForm } = form;

  return (
    <SettingsLayout title="Edit Profile" description="This is what people see in the directory and on your public profile.">
      <title>Edit Profile | minimalistrefer</title>
      {form.formError && <p role="alert" className="mb-4 text-sm text-danger">{form.formError}</p>}
      <form ref={bindForm} noValidate onSubmit={form.submit} className={cn(panelClass, "space-y-5 p-6")}>
        <div className="flex items-center gap-4">
          <Avatar name={values.name || profile?.name || "Account"} size="lg" ring />
          <p className="text-sm leading-relaxed text-dim">Your avatar uses your initials.</p>
        </div>

        <TextField
          id="full-name"
          label="Full Name"
          type="text"
          autoComplete="name"
          value={values.name}
          onChange={(event) => set("name", event.target.value)}
          error={errors["full-name"]}
        />
        <UsernameField
          id="username"
          label="Username"
          autoComplete="username"
          value={values.username}
          onChange={(event) => set("username", normalizeUsername(event.target.value))}
          error={errors.username}
        />
        <TextField
          id="headline"
          label="Job title"
          type="text"
          value={values.headline}
          onChange={(event) => set("headline", event.target.value)}
        />
        <SelectField id="role-family" label="Role family" value={values.roleFamily}
          onChange={(event) => set("roleFamily", event.target.value)}>
          <option value="">Not specified</option>
          {["Engineering", "Product", "Data", "Management"].map((family) => <option key={family} value={family}>{family}</option>)}
        </SelectField>
        <TextField
          id="company"
          label="Company"
          type="text"
          value={values.company}
          onChange={(event) => set("company", event.target.value)}
        />
        <TextAreaField
          id="bio"
          label="About"
          maxLength={500}
          value={values.bio}
          onChange={(event) => set("bio", event.target.value)}
        />
        <TextField
          id="linkedin"
          label="LinkedIn URL"
          type="url"
          inputMode="url"
          autoComplete="url"
          value={values.linkedin}
          onChange={(event) => set("linkedin", event.target.value)}
          hint="Must start with https://"
          error={errors.linkedin}
        />
        <TextField
          id="referring-for"
          label="Referring for"
          type="text"
          value={values.referringFor}
          onChange={(event) => set("referringFor", event.target.value)}
          placeholder="Backend, Data, Platform"
          hint={`Comma separated. Up to ${MAX_TAGS} tags of ${MAX_TAG_LENGTH} characters. Now: ${parseTags(values.referringFor).length}.`}
          error={errors["referring-for"]}
        />

        <div className="divide-y divide-edge border-t border-edge">
          <ToggleRow
            id="open-to-refer"
            name="open-to-refer"
            label="Open to referring"
            description="Show an “Open to Referring” status and let candidates send you requests."
            disabled={role !== "employee"}
            checked={values.openToRefer}
            onCheckedChange={(checked) => set("openToRefer", checked)}
          />
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <SubmitButton busy={form.saving} busyLabel="Saving" disabled={!form.dirty} className="w-full sm:w-auto">
            Save changes
          </SubmitButton>
          <SaveStatus saving={form.saving} justSaved={form.justSaved} dirty={form.dirty} />
        </div>
      </form>
      <UnsavedDialog blocker={blocker} />
    </SettingsLayout>
  );
}
