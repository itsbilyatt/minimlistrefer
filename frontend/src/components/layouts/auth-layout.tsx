import { Outlet } from "react-router-dom";

/** Centers the auth card inside the public layout. Nest under PublicLayout. */
export function AuthLayout() {
  return (
    <div className="flex flex-1 items-center justify-center px-4 py-12 sm:py-16">
      <Outlet />
    </div>
  );
}
