import { createBrowserRouter, RouterProvider } from "react-router";
import { DashboardPage } from "../../features/dashboard/pages/dashboard-page";

const router = createBrowserRouter([
  {
    path: "/",
    element: <DashboardPage />
  }
]);

export function AppRouter() {
  return <RouterProvider router={router} />;
}
