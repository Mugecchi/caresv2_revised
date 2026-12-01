import {
  Activity,
  Database,
  ShieldCheck,
  Users
} from "lucide-react";

const overviewItems = [
  {
    label: "Application Status",
    value: "Ready to configure",
    description: "Your application foundation",
    icon: Activity
  },
  {
    label: "Database",
    value: "Not connected",
    description: "PostgreSQL integration",
    icon: Database
  },
  {
    label: "Authentication",
    value: "Not configured",
    description: "Identity and access management",
    icon: ShieldCheck
  },
  {
    label: "User Management",
    value: "Not configured",
    description: "Roles and permissions",
    icon: Users
  }
];

export function DashboardPage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-950">
      <div className="mx-auto max-w-7xl px-6 py-12 lg:px-8">
        <header className="mb-10">
          <p className="mb-3 text-sm font-semibold uppercase tracking-wider text-blue-600">
            Application Starter
          </p>

          <h1 className="text-3xl font-bold tracking-tight">
            Welcome to your workspace
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Your full-stack application foundation is ready to be configured.
            Start building your features from here.
          </p>
        </header>

        <section>
          <h2 className="mb-4 text-lg font-semibold">
            System Overview
          </h2>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {overviewItems.map((item) => {
              const Icon = item.icon;

              return (
                <article
                  key={item.label}
                  className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="mb-5 flex size-10 items-center justify-center rounded-lg bg-slate-100">
                    <Icon className="size-5 text-slate-600" />
                  </div>

                  <p className="text-sm text-slate-500">
                    {item.label}
                  </p>

                  <p className="mt-1 font-semibold">
                    {item.value}
                  </p>

                  <p className="mt-2 text-xs text-slate-400">
                    {item.description}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        <footer className="mt-12 border-t border-slate-200 pt-6 text-xs text-slate-400">
          Full-stack Application Starter
        </footer>
      </div>
    </main>
  );
}
