import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ChevronDown,
  ChevronRight,
  ClipboardList,
  ExternalLink,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  UserCircle,
  UsersRound,
  type LucideIcon
} from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { formatFullName, getInitials, resolveApiAssetUrl } from "@/lib/formatters";
import { useAuthStore } from "@/stores/auth.store";
import { BrandMark } from "@/components/domain/brand-mark";
import { RoleBadge } from "@/components/domain/role-badge";
import { ThemeToggle } from "@/components/domain/theme-toggle";
import { UserAvatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

interface NavItemConfig {
  label: string;
  to: string;
  icon: LucideIcon;
  adminOnly?: boolean;
}

interface NavGroupConfig {
  heading: string;
  items: readonly NavItemConfig[];
  adminOnly?: boolean;
}

const BACKOFFICE_NAV_GROUPS: readonly NavGroupConfig[] = [
  {
    heading: "Workspace",
    items: [
      { label: "Dashboard", to: "/admin/dashboard", icon: LayoutDashboard },
      { label: "Records", to: "/admin/ordinances", icon: FileText },
      { label: "Sponsors", to: "/admin/sponsors", icon: UsersRound },
      { label: "Audit Trail", to: "/admin/audit-logs", icon: ClipboardList }
    ]
  },
  {
    heading: "Administration",
    adminOnly: true,
    items: [
      {
        label: "User Management",
        to: "/admin/users",
        icon: ShieldCheck,
        adminOnly: true
      }
    ]
  },
  {
    heading: "Account",
    items: [{ label: "My Profile", to: "/admin/profile", icon: UserCircle }]
  }
];

interface BreadcrumbSegment {
  label: string;
  to?: string;
}

function resolveBreadcrumbs(pathname: string): BreadcrumbSegment[] {
  const segments: BreadcrumbSegment[] = [{ label: "Console", to: "/admin/dashboard" }];

  if (pathname === "/admin" || pathname === "/admin/dashboard") {
    segments.push({ label: "Dashboard" });
    return segments;
  }

  if (pathname.startsWith("/admin/ordinances")) {
    if (pathname === "/admin/ordinances") {
      segments.push({ label: "Records" });
      return segments;
    }
    segments.push({ label: "Records", to: "/admin/ordinances" });
    if (pathname === "/admin/ordinances/new") {
      segments.push({ label: "New Record" });
      return segments;
    }
    const parts = pathname.split("/").filter(Boolean);
    const idSegment = parts[2];
    if (idSegment) {
      segments.push({ label: `Record #${idSegment}` });
    }
    return segments;
  }

  if (pathname.startsWith("/admin/sponsors")) {
    segments.push({ label: "Sponsors" });
    return segments;
  }

  if (pathname.startsWith("/admin/audit-logs")) {
    segments.push({ label: "Audit Trail" });
    return segments;
  }

  if (pathname.startsWith("/admin/users")) {
    segments.push({ label: "User Management" });
    return segments;
  }

  if (pathname.startsWith("/admin/profile")) {
    segments.push({ label: "My Profile" });
    return segments;
  }

  segments.push({ label: "Not Found" });
  return segments;
}

interface SidebarNavContentProps {
  collapsed: boolean;
  isAdmin: boolean;
  onNavigate?: () => void;
}

function SidebarNavContent({
  collapsed,
  isAdmin,
  onNavigate
}: SidebarNavContentProps) {
  const visibleGroups = BACKOFFICE_NAV_GROUPS.filter(
    (group) => !group.adminOnly || isAdmin
  );

  return (
    <nav
      aria-label="Backoffice navigation"
      className="flex flex-1 flex-col gap-5 overflow-y-auto px-3 py-4"
    >
      {visibleGroups.map((group) => {
        const items = group.items.filter((item) => !item.adminOnly || isAdmin);
        if (items.length === 0) {
          return null;
        }

        return (
          <div key={group.heading} className="space-y-1">
            {!collapsed ? (
              <p className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {group.heading}
              </p>
            ) : (
              <div className="mx-auto my-1 h-px w-6 bg-border-subtle" aria-hidden="true" />
            )}

            <ul className="space-y-1">
              {items.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      onClick={onNavigate}
                      title={collapsed ? item.label : undefined}
                      className={({ isActive }) =>
                        cn(
                          "group relative flex min-h-[42px] items-center rounded-md text-sm transition-colors duration-150",
                          collapsed ? "justify-center px-2" : "gap-2.5 px-3",
                          isActive
                            ? "bg-primary-subtle font-semibold text-primary before:absolute before:left-0 before:top-1.5 before:bottom-1.5 before:w-[3px] before:rounded-r-sm before:bg-primary"
                            : "font-medium text-subtle-foreground hover:bg-accent hover:text-foreground"
                        )
                      }
                    >
                      <Icon
                        className="h-4 w-4 shrink-0"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                      {!collapsed ? (
                        <span className="truncate">{item.label}</span>
                      ) : (
                        <span className="sr-only">{item.label}</span>
                      )}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}

export function BackofficeLayout() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const user = useAuthStore((state) => state.user);
  const clearUser = useAuthStore((state) => state.clearUser);
  const sidebarCollapsed = useAuthStore((state) => state.sidebarCollapsed);
  const toggleSidebar = useAuthStore((state) => state.toggleSidebar);

  const isAdmin = user?.role === "admin";
  const breadcrumbs = resolveBreadcrumbs(location.pathname);
  const displayName = user ? formatFullName(user) : "Staff User";
  const avatarInitials = user ? getInitials(user) : "U";
  const avatarSrc = resolveApiAssetUrl(user?.avatarUrl);

  useEffect(() => {
    setMobileNavOpen(false);
  }, [location.pathname]);

  async function handleSignOut(): Promise<void> {
    if (isLoggingOut) {
      return;
    }
    setIsLoggingOut(true);
    try {
      await apiClient.post("/auth/logout");
    } catch {
      // Clear local session regardless of transport error.
    } finally {
      clearUser();
      queryClient.clear();
      setIsLoggingOut(false);
      toast.success("Signed out successfully.");
      navigate("/login", { replace: true });
    }
  }

  return (
    <div className="flex min-h-dvh bg-transparent text-foreground">
      <a
        href="#backoffice-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3.5 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground focus:shadow-md"
      >
        Skip to workspace content
      </a>

      {/* Persistent Desktop Sidebar (>= 1024px) */}
      <aside
        aria-label="Sidebar navigation"
        className={cn(
          "hidden shrink-0 flex-col border-r border-sidebar-border bg-sidebar transition-[width] duration-200 lg:flex",
          sidebarCollapsed ? "w-[68px]" : "w-[248px]"
        )}
      >
        <div
          className={cn(
            "flex h-14 items-center border-b border-border-subtle",
            sidebarCollapsed ? "justify-center px-2" : "justify-between px-4"
          )}
        >
          <Link
            to="/admin/dashboard"
            className="rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            aria-label="CARES Records Console Dashboard"
          >
            <BrandMark
              compact={sidebarCollapsed}
              subtitle={sidebarCollapsed ? undefined : "Console"}
            />
          </Link>
        </div>

        <SidebarNavContent collapsed={sidebarCollapsed} isAdmin={isAdmin} />

        <div className="border-t border-border-subtle p-3 space-y-1.5">
          <Link
            to="/"
            title={sidebarCollapsed ? "View Public Portal" : undefined}
            className={cn(
              "flex min-h-[40px] items-center rounded-md text-xs font-medium text-subtle-foreground transition-colors hover:bg-accent hover:text-foreground",
              sidebarCollapsed ? "justify-center px-2" : "gap-2.5 px-3"
            )}
          >
            <ExternalLink className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            {!sidebarCollapsed ? <span>View Public Portal</span> : null}
          </Link>

          <button
            type="button"
            onClick={toggleSidebar}
            aria-expanded={!sidebarCollapsed}
            aria-label={sidebarCollapsed ? "Expand sidebar navigation" : "Collapse sidebar navigation"}
            className={cn(
              "flex min-h-[40px] w-full cursor-pointer items-center rounded-md text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
              sidebarCollapsed ? "justify-center px-2" : "gap-2.5 px-3"
            )}
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <>
                <PanelLeftClose className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>Collapse Sidebar</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Mobile / Tablet Off-Canvas Navigation Sheet (< 1024px) */}
      <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <SheetContent side="left" className="w-[280px] max-w-[85vw] p-0">
          <SheetHeader className="border-b border-border-subtle px-4 py-3.5">
            <SheetTitle>
              <BrandMark subtitle="Console" />
            </SheetTitle>
            <SheetDescription className="sr-only">
              Backoffice navigation menu
            </SheetDescription>
          </SheetHeader>

          <SidebarNavContent
            collapsed={false}
            isAdmin={isAdmin}
            onNavigate={() => setMobileNavOpen(false)}
          />

          <div className="border-t border-border-subtle p-3">
            <Link
              to="/"
              onClick={() => setMobileNavOpen(false)}
              className="flex min-h-[44px] items-center gap-2.5 rounded-md px-3 text-sm font-medium text-subtle-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <ExternalLink className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>View Public Portal</span>
            </Link>
          </div>
        </SheetContent>
      </Sheet>

      {/* Workspace Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-border bg-card px-4 shadow-xs sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open backoffice menu"
              aria-expanded={mobileNavOpen}
              className="min-h-[40px] px-2.5 lg:hidden"
            >
              <Menu className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Menu</span>
            </Button>

            <nav aria-label="Breadcrumb" className="min-w-0">
              <ol className="flex items-center gap-1.5 text-xs sm:text-sm">
                {breadcrumbs.map((segment, index) => {
                  const isLast = index === breadcrumbs.length - 1;
                  return (
                    <li key={`${segment.label}-${index}`} className="flex min-w-0 items-center gap-1.5">
                      {index > 0 ? (
                        <ChevronRight
                          className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                      ) : null}
                      {segment.to && !isLast ? (
                        <Link
                          to={segment.to}
                          className="truncate text-muted-foreground transition-colors hover:text-foreground"
                        >
                          {segment.label}
                        </Link>
                      ) : (
                        <span
                          aria-current={isLast ? "page" : undefined}
                          className="truncate font-semibold text-foreground"
                        >
                          {segment.label}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ol>
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Link
              to="/"
              className="hidden items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-subtle-foreground transition-colors hover:bg-accent hover:text-accent-foreground sm:inline-flex"
            >
              <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              <span>Public Portal</span>
            </Link>

            <ThemeToggle />

            <DropdownMenu>
              <DropdownMenuTrigger
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-md px-2 py-1 text-left transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                aria-label="Open account menu"
              >
                <UserAvatar
                  src={avatarSrc}
                  alt={displayName}
                  initials={avatarInitials}
                  size="sm"
                />
                <span className="hidden max-w-[140px] truncate text-sm font-medium text-foreground md:block">
                  {displayName}
                </span>
                <RoleBadge role={user?.role} className="hidden sm:inline-flex" />
                <ChevronDown
                  className="h-4 w-4 text-muted-foreground"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </DropdownMenuTrigger>

              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="space-y-1">
                  <p className="truncate text-sm font-semibold text-foreground">{displayName}</p>
                  {user ? (
                    <p className="truncate font-mono text-xs font-normal text-muted-foreground">
                      @{user.username}
                    </p>
                  ) : null}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />

                <DropdownMenuItem onClick={() => navigate("/admin/profile")}>
                  <UserCircle className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
                  <span>My Profile</span>
                </DropdownMenuItem>

                <DropdownMenuSeparator />

                <DropdownMenuItem
                  destructive
                  disabled={isLoggingOut}
                  onClick={() => void handleSignOut()}
                >
                  <LogOut className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  <span>{isLoggingOut ? "Signing out..." : "Sign Out"}</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main
          id="backoffice-main"
          tabIndex={-1}
          className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 outline-none sm:px-6 lg:px-8"
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
}
