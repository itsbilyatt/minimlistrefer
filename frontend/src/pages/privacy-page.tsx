import { LegalPage, type LegalSection } from "@/components/public/legal-page";

const SECTIONS: LegalSection[] = [
  {
    heading: "Information We Collect",
    paragraphs: [
      "We collect the details you give us when you create an account or profile, such as your name, username, email address, job title, company, and role on the platform. We also collect messages you send through referral requests.",
      "We automatically collect basic technical data, such as device type, browser, and pages visited, to keep the service running and to improve it.",
    ],
  },
  {
    heading: "How We Use Your Information",
    paragraphs: [
      "We use your information to run your account, show your profile in the directory if you choose to list it, deliver referral requests, and send service emails such as password resets.",
      "We also use it to prevent abuse, fix problems, and understand how the service is used.",
    ],
  },
  {
    heading: "Work Email Verification",
    paragraphs: [
      "Employees verify their employment by confirming a one-time code sent to their work email address. We use the work email only to confirm that you work at the company you list.",
      "Your work email is not shown publicly, and your contact email stays private until you accept a referral connection.",
    ],
  },
  {
    heading: "Data Sharing",
    paragraphs: [
      "We do not sell your personal information. We share data only with service providers that help us operate minimalistrefer, when the law requires it, or when you ask us to, for example when you accept a referral request.",
      "Information you choose to put on your public profile is visible to anyone who visits it.",
    ],
  },
  {
    heading: "Advertising & Third Parties",
    paragraphs: [
      "minimalistrefer is supported by advertising and may use Google AdSense on the web and Google AdMob in mobile apps. Google and its partners may use cookies, device identifiers, and similar technologies to show ads based on your visits to this and other sites.",
      "You can manage personalized advertising through Google's ad settings. We do not control the data that ad partners collect under their own privacy policies.",
    ],
  },
  {
    heading: "Cookies",
    paragraphs: [
      "We use cookies and similar technologies to keep you signed in, remember basic preferences, measure usage, and deliver ads. Some cookies are set by third parties such as our advertising partners.",
      "You can block or delete cookies in your browser settings, though parts of the service may not work as expected without them.",
    ],
  },
  {
    heading: "Data Retention",
    paragraphs: [
      "We keep your information for as long as your account is active. If you delete your account, we remove or anonymize your personal information within a reasonable period, except where we must keep it to meet legal obligations or resolve disputes.",
    ],
  },
  {
    heading: "Your Rights",
    paragraphs: [
      "Depending on where you live, you may have the right to access, correct, export, or delete your personal information, and to object to certain uses of it. You can update most details from your account settings.",
      "To exercise a right that you cannot handle yourself, contact us and we will respond within a reasonable time.",
    ],
  },
  {
    heading: "Contact Us",
    paragraphs: ["Questions about this policy or your data? Email us at contact@minimalistrefer.com."],
  },
];

export function PrivacyPage() {
  return (
    <>
      <title>Privacy Policy | minimalistrefer</title>
      <LegalPage title="Privacy Policy" updated="November 2026" sections={SECTIONS} />
    </>
  );
}
