# UniCase Project Guidelines

## Look

UniCase must stay calm, clear, and easy to use for older adults on both desktop and small mobile screens (360px+):

1. **Typography & Contrast**:
   - Base text is `16px` (`1rem`, `font-weight: 400`) with `line-height: 1.6`. Scale typography and spacing in `rem` units so user text-size preferences scale proportionally.
   - Section and page headings sit at `21px–38px` (`1.3rem–2.35rem`) with clean `500–600` weight (avoid heavy all-bold blocks).
   - Primary body text is `#0B2E22` on `#FFFFFF` cards (7:1+ contrast).
   - Self-host fonts with `@fontsource`: **Plus Jakarta Sans** (`400`, `500`, `600`), **Atkinson Hyperlegible** (`400`), and **Noto Sans Tamil** (`400`, `500`, `600`). Never load remote font CDNs.
   - Maintain a visible `3px` focus ring (`outline: 3px solid var(--ring); outline-offset: 2px`) on all interactive controls and respect `prefers-reduced-motion`.

2. **Buttons & Screen Hierarchy**:
   - Primary buttons are accessible green (`#17724B`) with crisp white medium-weight `16px` (`1rem`) text, minimum `56px` height, and full width on phones (`w-full sm:w-auto`).
   - Use **ONE primary filled green button per screen** (or active form step). All secondary buttons on the same screen must be outlined (`variant="outline"`).
   - **No icon-only buttons**: every interactive button must contain both a clear icon and a visible word label.

3. **Header Accessibility Controls**:
   - Include a 3-step text-size control (`A-`, `A`, `A+`) saved in `localStorage` that scales root `font-size` (`15px`, `16px`, `19px`) and the English/Tamil language switch directly inside the main UniCase header bar.

4. **Forms & Multi-Step Flows**:
   - Always render visible `<label>` elements above every field (never rely on placeholders alone).
   - Keep forms strictly **one column** with `min-h-[56px]` inputs and selects.
   - Show plain-language validation errors directly beneath the field (`role="alert"`).
   - Render Date of Birth as **three selects (Day, Month, Year)** instead of a native date picker.
   - Multi-step forms end with big `56px` **Back** and **Next** buttons and a `"Step X of Y"` indicator.

5. **Feedback & Destructive Confirmations**:
   - Toasts remain visible for at least **8 seconds** (`>= 8000ms`) and provide a visible dismiss button (icon + word).
   - Destructive actions (Stop sharing, Disable, Reject, Remove) must open an in-app `"Are you sure?"` dialog with two big buttons (outlined Cancel and destructive Confirm). Never use `window.alert` or `window.confirm`.

6. **Mobile Layout & Tables (`360px` Baseline)**:
   - Tables convert into stacked cards below `768px` (`md`).
   - Zero horizontal scrolling on any page at `360px` width: enforce `min-w-0`, `flex-wrap`, `break-words`, `max-w-full` on media/SVGs, and no fixed widths exceeding the viewport. Never mask overflow with `overflow-x: hidden`.
   - Use `viewport-fit=cover` in `index.html` and respect `env(safe-area-inset-*)` padding.

7. **Shared Layout & UI Components**:
   - Build and reuse `PageContainer` (`max-w-7xl` on desktop with `16px` padding on phones), `BigButton`, `FormField`, `InfoCard`, and `EmptyState` across pages.
