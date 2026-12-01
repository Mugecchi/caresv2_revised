import { createBrowserRouter, Navigate, RouterProvider } from "react-router";
import { GuestOnly, RequireAuth, RequireRole } from "@/app/router/guards";
import { AuthLayout } from "@/components/layout/auth-layout";
import { BackofficeLayout } from "@/components/layout/backoffice-layout";
import { PublicLayout } from "@/components/layout/public-layout";
import { AuditLogsPage } from "@/features/audit-logs/pages/audit-logs-page";
import { LoginPage } from "@/features/auth/pages/login-page";
import { DashboardPage } from "@/features/dashboard/pages/dashboard-page";
import { OrdinanceEditorPage } from "@/features/ordinances/pages/ordinance-editor-page";
import { OrdinancesListPage } from "@/features/ordinances/pages/ordinances-list-page";
import { ProfilePage } from "@/features/profile/pages/profile-page";
import { PublicOrdinanceDetailPage } from "@/features/public-portal/pages/public-ordinance-detail-page";
import { PublicOrdinancesPage } from "@/features/public-portal/pages/public-ordinances-page";
import { SponsorsPage } from "@/features/sponsors/pages/sponsors-page";
import { UsersPage } from "@/features/users/pages/users-page";
import { NotFoundPage } from "@/pages/not-found-page";

const router = createBrowserRouter([
  {
    element: <PublicLayout />,
    children: [
      {
        path: "/",
        element: <PublicOrdinancesPage />
      },
      {
        path: "/ordinances",
        element: <PublicOrdinancesPage />
      },
      {
        path: "/ordinances/:id",
        element: <PublicOrdinanceDetailPage />
      }
    ]
  },
  {
    element: <GuestOnly />,
    children: [
      {
        element: <AuthLayout />,
        children: [
          {
            path: "/login",
            element: <LoginPage />
          }
        ]
      }
    ]
  },
  {
    path: "/admin",
    element: <RequireAuth />,
    children: [
      {
        element: <BackofficeLayout />,
        children: [
          {
            index: true,
            element: <Navigate to="/admin/dashboard" replace />
          },
          {
            path: "dashboard",
            element: <DashboardPage />
          },
          {
            path: "ordinances",
            element: <OrdinancesListPage />
          },
          {
            path: "ordinances/new",
            element: <OrdinanceEditorPage />
          },
          {
            path: "ordinances/:id",
            element: <OrdinanceEditorPage />
          },
          {
            path: "ordinances/:id/edit",
            element: <OrdinanceEditorPage />
          },
          {
            path: "sponsors",
            element: <SponsorsPage />
          },
          {
            path: "audit-logs",
            element: <AuditLogsPage />
          },
          {
            path: "profile",
            element: <ProfilePage />
          },
          {
            element: <RequireRole allowedRoles={["admin"]} />,
            children: [
              {
                path: "users",
                element: <UsersPage />
              }
            ]
          },
          {
            path: "*",
            element: <NotFoundPage />
          }
        ]
      }
    ]
  },
  {
    path: "*",
    element: <NotFoundPage />
  }
]);

export function AppRouter() {
  return <RouterProvider router={router} />;
}
