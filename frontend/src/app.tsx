import { createBrowserRouter, Navigate } from "react-router-dom";
import { RequireAuth } from "@/components/app/require-auth";
import { AppLayout } from "@/components/layouts/app-layout";
import { AuthLayout } from "@/components/layouts/auth-layout";
import { PublicLayout } from "@/components/layouts/public-layout";
import { ShellLayout } from "@/components/layouts/shell-layout";
import { CompleteProfilePage } from "@/pages/complete-profile-page";
import { DashboardPage } from "@/pages/dashboard-page";
import { DirectoryPage } from "@/pages/directory-page";
import { ForgotPasswordPage } from "@/pages/forgot-password-page";
import { HomePage } from "@/pages/home-page";
import { IncomingReferralsPage } from "@/pages/incoming-referrals-page";
import { MyRequestsPage } from "@/pages/my-requests-page";
import { NotFoundPage } from "@/pages/not-found-page";
import { NotificationsPage } from "@/pages/notifications-page";
import { PrivacyPage } from "@/pages/privacy-page";
import { ProfilePage } from "@/pages/profile-page";
import { ReferralDetailPage } from "@/pages/referral-detail-page";
import { RequestDetailPage } from "@/pages/request-detail-page";
import { RequestReferralPage } from "@/pages/request-referral-page";
import { ResetPasswordPage } from "@/pages/reset-password-page";
import { ServerErrorPage } from "@/pages/server-error-page";
import { SettingsAccountPage } from "@/pages/settings-account-page";
import { SettingsNotificationsPage } from "@/pages/settings-notifications-page";
import { SettingsPrivacyPage } from "@/pages/settings-privacy-page";
import { SettingsProfilePage } from "@/pages/settings-profile-page";
import { SignInPage } from "@/pages/signin-page";
import { SignUpPage } from "@/pages/signup-page";
import { TermsPage } from "@/pages/terms-page";
import { Root } from "./root";

/**
 * Layout routes keep the navbar, footer and mobile nav mounted while pages change, so nothing flickers.
 * - PublicLayout: marketing, legal and auth pages
 * - ShellLayout: pages that exist in both versions (directory, profiles); chrome follows the session
 * - RequireAuth + AppLayout: signed-in pages
 */
export const router = createBrowserRouter([
  {
    element: <Root />,
    children: [
      {
        element: <PublicLayout />,
        children: [
          { path: "/", element: <HomePage /> },
          { path: "/terms", element: <TermsPage /> },
          { path: "/privacy", element: <PrivacyPage /> },
          { path: "/500", element: <ServerErrorPage /> },
          {
            element: <AuthLayout />,
            children: [
              { path: "/signup", element: <SignUpPage /> },
              { path: "/signin", element: <SignInPage /> },
              { path: "/forgot-password", element: <ForgotPasswordPage /> },
              { path: "/reset-password", element: <ResetPasswordPage /> },
              { path: "/complete-profile", element: <CompleteProfilePage /> },
            ],
          },
        ],
      },
      {
        element: <ShellLayout />,
        children: [
          { path: "/directory", element: <DirectoryPage /> },
          { path: "/u/:username", element: <ProfilePage /> },
          { path: "/404", element: <NotFoundPage /> },
          { path: "*", element: <NotFoundPage /> },
        ],
      },
      { path: "/browse", element: <Navigate to="/directory" replace /> },
      {
        // Signed-in pages. Signed-out visitors are sent to /signin.
        element: <RequireAuth />,
        children: [
          {
            element: <AppLayout />,
            children: [
              { path: "/dashboard", element: <DashboardPage /> },
              { path: "/u/:username/request", element: <RequestReferralPage /> },
              { path: "/requests", element: <MyRequestsPage /> },
              { path: "/requests/:id", element: <RequestDetailPage /> },
              { path: "/referrals", element: <IncomingReferralsPage /> },
              { path: "/referrals/:id", element: <ReferralDetailPage /> },
              { path: "/notifications", element: <NotificationsPage /> },
              { path: "/settings", element: <Navigate to="/settings/profile" replace /> },
              { path: "/settings/profile", element: <SettingsProfilePage /> },
              { path: "/settings/account", element: <SettingsAccountPage /> },
              { path: "/settings/privacy", element: <SettingsPrivacyPage /> },
              { path: "/settings/notifications", element: <SettingsNotificationsPage /> },
            ],
          },
        ],
      },
    ],
  },
]);
