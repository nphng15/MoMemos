# FE design-system and senior voice-assistant screen

## What tokens exist in the FE design system?

### Takeaway
`FE/tailwind.config.js` already defines a semantic palette with light/dark roles, typography families and type scale, radius aliases, and spacing aliases. The home screen uses these tokens extensively but mixes them with one-off pixel sizes and literal radius values; preserve the system and make targeted token-level/component-level adjustments rather than replacing it.

### Cited Findings
- Tailwind color tokens are named by mode and role (`light-primary`, `light-on-primary`, `light-primary-container`, secondary/tertiary/error and corresponding `on-*` roles; background, surface, surface-container levels, outline, inverse roles; parallel `dark-*` set). Example light values include primary `#850051`, primary-container `#B0006D`, secondary `#006D35`, background/surface `#F4F5F7`, on-surface `#191C1E`, surface-variant `#FFECF1`; dark primary is `#FFB0CF` and dark background/surface `#111415`. Source: `FE/tailwind.config.js`, `theme.extend.colors`.
- Radius aliases are `sm=8px`, default `12px`, `md=16px`, `lg=20px`, `xl=24px`, `full=9999px`. Source: `FE/tailwind.config.js`, `theme.extend.borderRadius`.
- Named spacing tokens: `gutter-xs=4px`, `gutter-sm=8px`, `gutter-md=16px`, `gutter-lg=24px`, `gutter-xl=32px`, `section=24px`, `page-margin=16px`. Source: `FE/tailwind.config.js`, `theme.extend.spacing`.
- Font roles map display/headline to Plus Jakarta Sans; title/body/label to Be Vietnam Pro; mono to Source Code Pro. Type sizes range from `label-md` 14/20 to `display-lg` 36/44, with mobile display 30/36; intermediate definitions include body-md 16/24, title-lg 20/28, headline-md 22/28. Source: `FE/tailwind.config.js`, `theme.extend.fontFamily` and `fontSize`.
- `FE/index.html` loads those Google Fonts, Material Symbols Outlined, and sets Vietnamese language; body uses `bg-light-surface text-light-on-surface font-body antialiased`. `FE/src/styles/global.css` only adds Tailwind directives and Material Symbols sizing/fill helpers; it contains no CSS custom-property token layer or global component styles.
- Home screen uses semantic colors/fonts in `PhoneFrame`, `MicButton`, `ConfirmationCard`, `QuickSuggestions`, and `QuickTextInput`. It also uses many arbitrary values (`text-[13px]`, `rounded-[28px]`, `min-h-[54px]`, etc.), and spacing is mostly standard Tailwind numeric utilities rather than named `gutter-*` / `section` / `page-margin` aliases. `PhoneFrame` has a custom 405px frame and 720px desktop height, while mobile takes full viewport height.

### Inferences
- The token surface is sufficient for a MoMo-inspired senior assistant without introducing a second design system: favor role tokens in components, and add or adjust a small number of semantic aliases only if a repeated need is demonstrated.
- The dark palette is defined but the inspected home screen hardcodes `light-*`; dark mode is therefore configured in Tailwind but is not currently expressed by these components.

### Gaps
- Tailwind config values establish the repository's intended system, not that these are official MoMo design-system values. No design-system source-of-truth or token provenance was found in inspected FE files.

## Which tokens align or diverge from publicly visible MoMo UI?

### Takeaway
The strongest alignment is the pink/magenta brand accent and a simplified, task-focused interface. The clearest divergence is the app's green secondary/action system and its pink-tinted surface-variant role, plus the fact that official public pages describe a broader financial-services app rather than this intentionally minimal voice-first home screen. Public evidence reviewed here does not establish MoMo's exact app hex values, fonts, radii, or spacing, so avoid claiming pixel-level fidelity.

### Cited Findings
- Official MoMo public site describes MoMo as a financial assistant/app and lists money transfer/receipt, bill payment, spending management, credit, investment, and business operations. Source: [MoMo official site](https://www.momo.vn/).
- Official MoMo instructions describe transfer methods including MoMo-to-MoMo, bank transfer, transfer requests, group requests, QR, and links; the official guide emphasizes saved transaction/account details and immediate transfers. Source: [Official bank-transfer guide](https://www.momo.vn/huong-dan/huong-dan-chuyen-tien-den-ngan-hang-noi-dia-bang-vi-momo).
- Official public MoMo help pages refer to entry points from the app's home screen, including “Nhận tiền” and “Điểm Nạp/Rút”; this supports home-screen service discovery as a real product pattern, but does not expose the app's full UI specification. Sources: [QR nhận tiền](https://www.momo.vn/qr-da-nang), [Nạp tiền](https://www.momo.vn/hoi-dap/cach-nap-tien-vao-momo).
- In the repo, primary `#850051` / primary-container `#B0006D` provide a magenta-pink brand accent; this broadly aligns with MoMo's highly recognizable pink identity, but exact match to current production app color is unverified. Sources: `FE/tailwind.config.js`, `theme.extend.colors`; [MoMo official site](https://www.momo.vn/).
- `light-secondary=#006D35`, `light-tertiary=#024F00`, and their green containers are used for confirmation/success and electric-bill quick suggestions (`ConfirmationCard`, `QuickSuggestions`). Green as a success state is conventional, but using green as the dominant primary confirmation action means the key action is less MoMo-branded than the pink microphone/brand treatment. Sources: `FE/tailwind.config.js`; `FE/src/components/ConfirmationCard.tsx`; `FE/src/components/QuickSuggestions.tsx`.
- `light-surface-variant=#FFECF1` is a pale pink surface used for header, chips, and detail blocks; the palette also defines neutral gray surfaces. This provides brand warmth, though the current screen may read as a pink-tinted custom material system rather than a documented production MoMo surface palette. Sources: `FE/tailwind.config.js`; `FE/src/components/PhoneFrame.tsx`; `FE/src/components/MicButton.tsx`.
- Public pages do not supply reliable evidence for the app's current font family, card radius, spacing scale, or exact in-app component treatment. The repo's Plus Jakarta Sans/Be Vietnam Pro, 8–24px radius scale, and spacing aliases should be treated as project choices, not confirmed production MoMo specifications. Sources: `FE/tailwind.config.js`; [MoMo official site](https://www.momo.vn/).

### Inferences
- Keep pink/magenta as the signature identity and use green primarily for positive state/success, rather than the main confirm CTA; this would make the screen feel more MoMo-consistent without changing its semantics or rebuilding tokens.
- The broader official app's home-service discovery pattern is compatible with the screen's quick suggestions for transfer, electricity, and phone top-up. Do not reproduce a crowded multi-service dashboard: the senior/voice-assistant goal justifies prioritizing a few frequent tasks.
- Exact visual matching requires an authoritative current MoMo app screenshot/design reference; public product copy cannot verify production UI design details.

### Gaps
- No publicly accessible official design-system documentation or authenticated current-app UI was inspected, so exact brand color, typeface, component radius, spacing, and contrast requirements remain unconfirmed.

## How should the senior voice-assistant screen adapt while retaining the FE design system?

### Takeaway
Retain the existing tokens and component structure. Improve consistency and senior usability by replacing repeated arbitrary measurements with the existing type/radius/spacing roles, keeping the primary voice affordance pink, and using clear semantic state colors with accessible labels and larger touch targets; do not make the broader MoMo app's service breadth the screen's information architecture.

### Cited Findings
- `PhoneFrame` provides a compact header, spoken-assistance toggle, wallet balance, and scrolling content area; its mobile frame is 405px max width and full dynamic viewport height. Source: `FE/src/components/PhoneFrame.tsx`, `PhoneFrame`.
- `MicButton` makes the central control 128×128px and gives explicit active/processing labels; its status chip reports speech error/status. It uses `light-primary` for idle and `light-error` while listening. Source: `FE/src/components/MicButton.tsx`, `MicButton`.
- `ConfirmationCard` exposes transaction identity, amount in numerals and Vietnamese words, insufficient-balance alert, completion status, and both voice and touch controls. The confirm action is green (`light-secondary`), while repeat/revise controls are secondary. Source: `FE/src/components/ConfirmationCard.tsx`, `ConfirmationCard`.
- `QuickSuggestions` presents a short, one-tap list; `QuickTextInput` supports users who cannot use speech and offers quick amounts/contact choices. Sources: `FE/src/components/QuickSuggestions.tsx`, `QuickSuggestions`; `FE/src/components/QuickTextInput.tsx`, `QuickTextInput`.
- Several dimensions are inconsistent with named tokens: header/body text uses arbitrary 12–20px sizes, cards commonly use `rounded-xl` but some detail blocks use `rounded-lg`, and header/avatar use `rounded-md`; the phone frame uses literal `rounded-[28px]`. Source: `FE/src/components/{PhoneFrame,MicButton,ConfirmationCard,QuickSuggestions,QuickTextInput}.tsx`.

### Inferences
- Maintain the screen's focused flow: voice input → interpreted request → transaction confirmation. A few familiar one-tap tasks complement rather than compete with speech.
- Prefer the established `headline-*`, `title-*`, `body-*`, and `label-*` sizes for repeated text instead of numerous arbitrary sizes. This makes visual hierarchy adjustable centrally while allowing exceptions for very large currency values.
- Use named spacing aliases and radius tokens for recurring layout/card surfaces where Tailwind class composition permits, but avoid a large mechanical rewrite that changes the current compact mobile layout.
- Keep the mic at its already-large 128px, preserve explicit state text and text-input fallback, and ensure every consequential transaction still requires explicit confirmation. Consider accenting the confirm CTA with primary pink and keeping green for completed/success state, after checking contrast and the app's intended semantics.
- The success/active/error meanings should remain distinct; do not repurpose green success styling for brand decoration or pink for errors. Use existing `light-error` for errors and primary only for brand/action emphasis.
- In components, `light-*` is hardcoded despite the configured dark palette. If dark mode is in scope, make component classes mode-aware rather than introducing replacement tokens; otherwise defer it to avoid scope creep.

### Gaps
- No rendered screenshot or usability test with senior participants was inspected, so recommendations about reading comfort and information density are design inferences, not validated outcomes.
- Existing local modifications were present in `FE/src/App.tsx`, `FE/src/components/MicButton.tsx`, and `FE/src/components/PhoneFrame.tsx`, plus untracked tests for the latter two. Those working-tree changes were not altered; findings reflect the current files as read.
