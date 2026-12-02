import { fireEvent, render, screen } from "@testing-library/react";
import { FileText } from "lucide-react";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { RoleBadge } from "@/components/domain/role-badge";
import { StatusBadge } from "@/components/domain/status-badge";
import { ThemeToggle } from "@/components/domain/theme-toggle";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorAlert } from "@/components/feedback/error-alert";
import { RecordsOrbitCube } from "@/features/public-portal/components/records-orbit-cube";
import {
  formatFileSize,
  formatFullName,
  formatLegacyDate,
  isInlinePreviewableFile
} from "@/lib/formatters";
import { useAuthStore } from "@/stores/auth.store";

describe("CARES Frontend Unit & Component Tests", () => {
  it("renders StatusBadge and RoleBadge cleanly across legacy and canonical values", () => {
    const { rerender } = render(<StatusBadge status="Active" />);
    expect(screen.getByText("Active")).toBeInTheDocument();

    rerender(<StatusBadge status="Repealed" />);
    expect(screen.getByText("Repealed")).toBeInTheDocument();

    rerender(<RoleBadge role="admin" />);
    expect(screen.getByText("Admin")).toBeInTheDocument();

    rerender(<RoleBadge role="staff" />);
    expect(screen.getByText("Staff")).toBeInTheDocument();
  });

  it("renders EmptyState and ErrorAlert with accessible retry callback", () => {
    const onRetry = vi.fn();
    render(
      <div>
        <EmptyState icon={FileText} title="No records" description="Nothing found." />
        <ErrorAlert title="Load error" message="Database offline" onRetry={onRetry} />
      </div>
    );

    expect(screen.getByText("No records")).toBeInTheDocument();
    expect(screen.getByText("Database offline")).toBeInTheDocument();
    const retryBtn = screen.getByRole("button", { name: /try again|retry/i });
    retryBtn.click();
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("formats legacy dates, file sizes, full names, and preview detection accurately", () => {
    expect(formatLegacyDate("2025-03-15")).toContain("2025");
    expect(formatLegacyDate("May 12, 2023")).toBe("May 12, 2023");
    expect(formatLegacyDate(null)).toBe("Date not specified");

    expect(formatFullName({ firstName: "Maria", middleName: "", lastName: "Santos" })).toBe(
      "Maria Santos"
    );
    expect(formatFileSize(1536)).toBe("1.5 KB");
    expect(isInlinePreviewableFile("ordinance.pdf")).toBe(true);
    expect(isInlinePreviewableFile("ordinance.docx")).toBe(false);
  });

  it("manages auth store transitions cleanly", () => {
    const store = useAuthStore.getState();
    store.setUser({
      id: 1,
      username: "admin",
      role: "admin",
      firstName: "System",
      middleName: "",
      lastName: "Admin",
      office: "IT",
      email: "admin@cares.local",
      hasAvatar: false,
      avatarUrl: null
    });
    expect(useAuthStore.getState().status).toBe("authenticated");
    expect(useAuthStore.getState().user?.username).toBe("admin");

    useAuthStore.getState().clearUser();
    expect(useAuthStore.getState().status).toBe("unauthenticated");
    expect(useAuthStore.getState().user).toBeNull();
  });

  it("renders RecordsOrbitCube with clickable orbiting records and pause/resume toggle", () => {
    render(
      <MemoryRouter>
        <RecordsOrbitCube
          records={[
            {
              id: 42,
              number: "EO no. 2026-001",
              title: "City Disaster Council Reorganization",
              documentType: "Executive Order",
              status: "Approved",
              sponsor: "Office of the City Mayor",
              dateIssued: "2026-01-12",
              dateEffectivity: null,
              downloadCount: 5,
              hasFile: true,
              fileName: "eo-2026-001.pdf",
              reportsCount: 0
            }
          ]}
        />
      </MemoryRouter>
    );

    const recordLink = screen.getByRole("link", { name: /EO no\. 2026-001/i });
    expect(recordLink).toHaveAttribute("href", "/ordinances/42");

    const toggleBtn = screen.getByRole("button", { name: /pause record orbit/i });
    fireEvent.click(toggleBtn);
    expect(screen.getByRole("button", { name: /resume record orbit/i })).toBeInTheDocument();
  });

  it("toggles dark mode class on documentElement and persists preference", () => {
    document.documentElement.classList.remove("dark");
    window.localStorage.removeItem("cares_theme");

    render(<ThemeToggle />);

    const toDarkBtn = screen.getByRole("button", { name: /switch to dark mode/i });
    fireEvent.click(toDarkBtn);
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(window.localStorage.getItem("cares_theme")).toBe("dark");

    const toLightBtn = screen.getByRole("button", { name: /switch to light mode/i });
    fireEvent.click(toLightBtn);
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(window.localStorage.getItem("cares_theme")).toBe("light");
  });
});
