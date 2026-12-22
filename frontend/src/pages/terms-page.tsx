import { LegalPage, type LegalSection } from "@/components/public/legal-page";

const SECTIONS: LegalSection[] = [
  {
    heading: "Acceptance of Terms",
    paragraphs: [
      "By accessing or using minimalistrefer, you agree to these Terms of Service. If you do not agree, please do not use the service.",
      "You must be at least 18 years old, or the age of majority where you live, to use minimalistrefer.",
    ],
  },
  {
    heading: "User Accounts",
    paragraphs: [
      "You are responsible for the information you provide and for keeping your password secure. Please give accurate details and tell us promptly if you believe your account has been compromised.",
      "Employees who list themselves as open to referring must use a real work email address for verification. We may suspend accounts that provide false information or impersonate others.",
    ],
  },
  {
    heading: "Acceptable Use",
    paragraphs: [
      "Use minimalistrefer only to connect job seekers with employees for genuine referral requests. Do not send spam, harass other members, misrepresent your experience or employer, or attempt to scrape or disrupt the service.",
      "We may remove content or restrict accounts that break these rules.",
    ],
  },
  {
    heading: "Privacy & Data",
    paragraphs: [
      "Our Privacy Policy explains what information we collect and how we use it. By using minimalistrefer, you agree to the practices described there.",
      "Your email address stays private until you accept a referral connection with another member.",
    ],
  },
  {
    heading: "Advertising",
    paragraphs: [
      "minimalistrefer is free to use and is supported by advertising. Ads may be shown on public and signed-in pages to cover server and operating costs.",
      "We do not endorse advertisers or the products they promote, and we are not responsible for third-party sites you reach through an ad.",
    ],
  },
  {
    heading: "Referral Disclaimer",
    paragraphs: [
      "minimalistrefer only helps members find each other. We are not a party to any referral, and we do not guarantee that a referral will be submitted, that an interview will follow, or that anyone will be hired.",
      "We are not responsible for referral outcomes or for bonus payments between employees and their employers. Any referral bonus is governed solely by the employer's own policies.",
    ],
  },
  {
    heading: "Limitation of Liability",
    paragraphs: [
      "minimalistrefer is provided as is, without warranties of any kind. To the fullest extent allowed by law, we are not liable for indirect, incidental, or consequential damages arising from your use of the service.",
      "Nothing in these terms limits liability that cannot be limited by law.",
    ],
  },
  {
    heading: "Changes to Terms",
    paragraphs: [
      "We may update these terms from time to time. When we do, we will change the date at the top of this page.",
      "Continuing to use minimalistrefer after an update means you accept the revised terms.",
    ],
  },
  {
    heading: "Contact Us",
    paragraphs: ["Questions about these terms? Email us at contact@minimalistrefer.com."],
  },
];

export function TermsPage() {
  return (
    <>
      <title>Terms of Service | minimalistrefer</title>
      <LegalPage title="Terms of Service" updated="November 2026" sections={SECTIONS} />
    </>
  );
}
