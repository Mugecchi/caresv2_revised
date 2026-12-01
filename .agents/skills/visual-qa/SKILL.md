---
name: visual-qa
description: >-
  Performs live browser visual inspection, responsive viewport testing, interactive state
  verification, accessibility checks, and screenshot capture on the running application. Use this
  skill after UI or feature implementation to visually verify the rendered interface before sign-off.
---

# Visual QA Skill (`visual-qa`)

## 1. Purpose
Verify that the **live rendered application** in a real browser matches the design system specifications (`docs/design-system.md`), renders all interactive and data states (`loading`, `empty`, `error`, `success`) without layout breakage, satisfies WCAG AA+ accessibility and keyboard navigation, and produces host-verified browser screenshots and an actionable **Visual QA Report**.

## 2. When It Should Be Activated
- After `frontend-engineer` or `feature-development` completes UI changes.
- When `ui-ux-designer` or `qa-engineer` needs to inspect and approve a rendered interface.
- Before final release sign-off in `production-audit`.

## 3. Required Inputs
- **Running Application URL** (or command to start the local dev/preview server, e.g., `npm run dev` or `npm run preview`).
- **Design & Feature Specs**: `docs/design-system.md` and `docs/requirements.md`.
- **Browser Subagent**: Access to the `browser` subagent via `invoke_subagent` (with `Model: "flash"`).

## 4. Step-by-Step Execution Instructions

### Step 1: Ensure the Application Server is Running
1. Start the local application server (`npm run dev` or `npm run build && npm run preview`) using `run_command` with `IsDaemon: true` if it is not already running.
2. Note the exact local URL (e.g., `http://localhost:5173` or `http://localhost:4173`). Do **not** use `curl` or shell commands to scrape the UI; always delegate visual inspection to the `browser` subagent.

### Step 2: Launch the `browser` Subagent for Live Inspection & Screenshots
1. Call `invoke_subagent` with `TypeName: "browser"` and `Model: "flash"` (unless the user requested a different model) with a clear prompt instructing it to:
   - Navigate to the local application URL.
   - Inspect layout alignment, typography hierarchy, spacing, overflow, and color contrast at **Desktop** (`1280×800`+), **Tablet** (`768×1024`), and **Mobile** (`375×812`) viewports.
   - Exercise interactive controls (buttons, forms, navigation tabs, modals, keyboard focus navigation).
   - Trigger and inspect the `loading`, `empty`, `error`, and `success` UI states.
   - Capture screenshots of key views and check the browser console for runtime errors or failed network requests.
2. Stop calling tools after `invoke_subagent` and wait for the `browser` subagent to complete and return its report along with `BROWSER_HOST_FACTS`.

### Step 3: Cross-Check Browser Evidence Against Host Facts
1. Verify the `browser` subagent's findings and screenshot paths against the system `BROWSER_HOST_FACTS` message (never cite unverified claims or screenshots not confirmed by `BROWSER_HOST_FACTS`).
2. Compare the rendered UI against `.agents/rules/design-system.md`:
   - Commercial SaaS visual quality and hierarchy
   - No text overflow, overlapping elements, broken images, or horizontal scrollbars on mobile
   - Visible keyboard focus states and accessible contrast

### Step 4: Document Visual QA Report & Defects
1. Write the visual inspection results, verified screenshot references, console error log summary, and pass/fail checklist to `docs/visual-qa-report.md` (or present as a structured report).
2. If any visual or functional defect is found, list exact reproduction steps and the responsible component file/line range for remediation before re-running Visual QA.

## 5. Required Outputs
- **Live Browser Screenshots**: Host-verified screenshots captured by the `browser` subagent across desktop and responsive viewports.
- **Visual QA Report** (`docs/visual-qa-report.md` or artifact):
  1. Viewport Inspection Results (Desktop, Tablet, Mobile)
  2. 4-State Verification (`loading`, `empty`, `error`, `success`)
  3. Accessibility & Keyboard Focus Check
  4. Browser Console & Network Error Check
  5. Categorized Visual Defects (if any) & Final Sign-off Status (`PASSED` / `NEEDS_FIXES`)

## 6. Verification Criteria
- [ ] The `browser` subagent was actually invoked on the live running application and `BROWSER_HOST_FACTS` confirmed the visited origin and screenshots.
- [ ] Desktop and mobile responsive layouts were inspected with zero horizontal overflow or text clipping.
- [ ] Interactive states and keyboard navigation were tested in the live DOM.
- [ ] Browser console is verified free of unhandled runtime exceptions.

## 7. Common Failure Scenarios
- **Approving UI by Reading TSX Code Only**: Signing off on a design just by reading React source files without rendering it in the browser. *Fix*: Always launch the `browser` subagent to inspect the live rendered DOM.
- **Probing Localhost with `curl` Instead of `browser`**: Running `curl http://localhost:5173` which only returns the empty `<div id="root"></div>` HTML shell. *Fix*: Delegate immediately to the `browser` subagent.
- **Ignoring Mobile Overflow**: Only checking a wide desktop viewport while fixed-width elements overflow on `375px` mobile screens. *Fix*: Explicitly test both desktop and mobile viewports.
