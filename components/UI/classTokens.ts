export const movmashGradientStopsClass =
  "from-rose-600 via-pink-600 to-fuchsia-600 hover:from-rose-500 hover:via-pink-500 hover:to-fuchsia-500";

export const movmashThemeGradientClass =
  "bg-[linear-gradient(135deg,rgba(190,24,93,0.96)_0%,rgba(190,24,93,0.9)_38%,rgba(168,85,247,0.8)_100%)]";

export const movmashElevatedShadowClass =
  "shadow-lg shadow-pink-500/25 hover:shadow-pink-500/40";

// Flat primary action button — the dashboard-wide default for any "prominent CTA" outside
// the Watch Together pages (which have their own scoped tokens). Deliberately no
// hover:scale bounce and no heavy shadow-xl glow (that combo read as "too shiny/AI-vibe"
// per owner feedback on both the Games "Start game" and Profile "Save changes" buttons) —
// flat rounded-dashSm + gradient fill.
export const dashPrimaryButtonClass = `inline-flex h-10 items-center justify-center gap-2 rounded-dashSm bg-gradient-to-r ${movmashGradientStopsClass} px-5 text-sm font-semibold text-white transition-[filter,opacity] duration-200 disabled:cursor-not-allowed disabled:opacity-50`;

export const zincGlassSurfaceClass =
  "bg-gradient-to-br from-zinc-800/15 via-zinc-700/15 to-zinc-800/15";

export const zincGlassMutedSurfaceClass =
  "bg-gradient-to-br from-zinc-800/10 via-zinc-700/10 to-zinc-800/10";

export const zincGlassFaintSurfaceClass =
  "bg-gradient-to-br from-zinc-800/5 via-zinc-700/5 to-zinc-800/5";

export const zincGlassBlurredSurfaceClass = `${zincGlassSurfaceClass} backdrop-blur-xl`;

export const zincGlassMutedBlurredSurfaceClass = `${zincGlassMutedSurfaceClass} backdrop-blur-xl`;

export const zincGlassFaintBlurredSurfaceClass = `${zincGlassFaintSurfaceClass} backdrop-blur-xl`;

export const zincGlassBorderedSurfaceClass = `${zincGlassBlurredSurfaceClass} border border-zinc-600/15`;

export const zincGlassLgPanelSurfaceClass =
  "bg-gradient-to-br from-zinc-800/15 via-zinc-700/15 to-zinc-800/15 backdrop-blur-lg border border-zinc-600/15 rounded-lg md:rounded-xl lg:rounded-2xl";

export const zincGlassInteractiveHoverSurfaceClass =
  "bg-gradient-to-br from-zinc-800/15 via-zinc-700/15 to-zinc-800/15 backdrop-blur-xl border border-zinc-600/15 hover:border-purple-500/30 hover:bg-gradient-to-br hover:from-purple-600/10 hover:via-pink-600/10 hover:to-fuchsia-600/10";

export const zincGlassStrongBorderedSurfaceClass =
  "bg-gradient-to-br from-zinc-800/15 via-zinc-700/15 to-zinc-800/15 backdrop-blur-2xl border border-zinc-600/15";

export const zincGlassSoftInsetSurfaceClass =
  "bg-gradient-to-br from-zinc-800/15 to-zinc-700/15 backdrop-blur-sm border border-zinc-600/20";

export const purplePinkAccentIconSurfaceClass =
  "bg-gradient-to-br from-purple-500/20 via-pink-500/20 to-fuchsia-500/20 backdrop-blur-sm border border-purple-500/30 flex items-center justify-center";

export const appWhiteBorderClass = "border border-white/10";

export const appFrostedBackdropClass = "backdrop-blur-xl";

export const appBorderedFrostedSurfaceClass = `${appWhiteBorderClass} ${appFrostedBackdropClass}`;

export const appHoverRevealClass = "hover:bg-white/5 hover:text-white";

export const appWhiteEmphasisSurfaceClass = "bg-white/8 text-white";

export const appMutedHoverSurfaceClass =
  "bg-white/5 hover:bg-white/10 hover:text-white";

export const appMutedGroupHoverSurfaceClass =
  "bg-white/5 group-hover:bg-white/10";

export const appIconTextHoverClass =
  "text-gray-400 hover:text-white transition-colors";

export const appPulseSurfaceClass = "bg-white/10 rounded animate-pulse";

export const appInputRadiusClass = "rounded-xl";

export const appInputVerticalPaddingClass = "py-3";

export const appDropdownSurfaceClass =
  "absolute right-0 top-full mt-2 w-56 overflow-hidden rounded-2xl bg-[linear-gradient(180deg,rgba(26,26,32,0.98),rgba(18,18,24,0.98))] backdrop-blur-2xl md:w-60";

export const appDropdownContentClass = "flex flex-col gap-0.5 p-2";

export const appDropdownRowClass =
  "flex items-center gap-2.5 rounded-xl px-2.5 py-2";

// Compact row/chip/label variants — opt-in via DropdownActionRow's `compact` prop, used
// by the sidebar's LoginDropdown instances only. Kept as fully separate class strings
// (never appended alongside the default ones) so there's no same-property Tailwind
// cascade conflict — see feedback_portaled_modal_dismiss_bug for why that matters.
export const appDropdownRowCompactClass =
  "flex items-center gap-2 rounded-lg px-2 py-1.5";

export const appDropdownDividerClass = "h-px w-full bg-white/8";

export const appSeparatorLineClass = "h-px flex-1 bg-white/10";

export const appScrollbarHideClass = "scrollbar-hide";

export const appDropdownMetaTextClass =
  "text-[9px] md:text-[10px] text-white/42";

export const appDropdownLabelClass = "min-w-0 text-[11px] md:text-xs";

export const appDropdownActionLabelClass = `${appDropdownLabelClass} font-medium`;

export const appDropdownActionLabelCompactClass = "min-w-0 text-[12px] font-medium";

export const appDropdownQuietActionButtonClass = `${appDropdownRowClass} w-full text-left text-white/80 transition-all duration-200 ${appHoverRevealClass}`;

export const appDropdownQuietActionButtonCompactClass = `${appDropdownRowCompactClass} w-full text-left text-white/80 transition-all duration-200 ${appHoverRevealClass}`;

export const appDropdownDangerActionButtonClass = `${appDropdownRowClass} w-full text-left text-white/80 transition-all duration-200 hover:bg-rose-500/10 hover:text-white`;

export const appDropdownIconChipBaseClass =
  "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg leading-none";

export const appDropdownIconChipCompactBaseClass =
  "flex h-6 w-6 shrink-0 items-center justify-center rounded-md leading-none";

export const appDropdownGoogleIconChipClass = appWhiteEmphasisSurfaceClass;

export const appDropdownGuestIconChipClass =
  "bg-gradient-to-br from-purple-500/20 via-pink-500/20 to-fuchsia-500/20 text-pink-100";

export const appDropdownLogoutIconChipClass =
  "bg-gradient-to-br from-[#571b24] via-[#7a1f34] to-[#5d1b34] text-rose-200";

export const appDropdownDisabledRowClass =
  "disabled:cursor-not-allowed disabled:opacity-50";

export const appHomeInputSurfaceClass = `${zincGlassMutedBlurredSurfaceClass} transition-[background-color] duration-200 focus-within:from-zinc-700/15 focus-within:via-zinc-600/15 focus-within:to-zinc-700/15`;

export const appLayoutContentLayerClass = "relative z-10 min-h-screen";

export const appFixedViewportPageClass =
  "relative min-h-[100dvh] text-white md:overflow-hidden";

export const appFlexibleViewportPageClass =
  "relative min-h-[100dvh] text-white md:overflow-hidden";

export const appEntryPageShellClass =
  "relative z-20 mx-auto flex min-h-[100dvh] w-full max-w-6xl flex-col md:h-screen md:overflow-hidden";

export const appEntryPageInsetClass = "w-full px-4 sm:px-6";

export const appEntryPageContentWrapClass =
  "w-full pt-3 pb-4 sm:pt-4 sm:pb-6 md:pt-5 md:pb-8";

export const appEntryPageFixedHeaderOffsetClass = "pt-14";

export const appEntryPageHeaderFixedShellClass =
  "absolute left-4 right-4 top-4 z-50 h-10 sm:left-5 sm:right-5";

export const appEntryPageHeaderFlowShellClass =
  "relative z-40 mx-4 mt-4 h-10 sm:mx-5";

export const appEntryPageHeaderRowClass =
  "relative flex h-full items-center justify-between";

export const appEntryPageHeaderLeftSectionClass =
  "flex h-full min-w-0 items-center";

export const appEntryPageHeaderTitleOverlayClass =
  "pointer-events-none absolute inset-0 flex h-full items-center justify-center px-12 text-center sm:px-20 md:px-24";

export const appEntryPageHeaderRightSectionClass =
  "flex h-full min-w-0 items-center justify-end";

export const appEntryPageHeaderNavClusterClass =
  "flex h-full min-w-0 items-center gap-2.5 sm:gap-3.5 md:gap-4";

export const appEntryPageHeaderControlsClass =
  "flex h-full flex-row items-center gap-2.5 sm:gap-3";

export const appEntryPageBrandClass =
  "flex h-full items-center gap-2.5 text-white/90";

export const appEntryPageBrandTextClass =
  "font-parkinsans text-xl font-semibold leading-none tracking-tight text-white/90";

export const appPageHeaderBackButtonClass =
  "-ml-2 flex h-10 w-10 shrink-0 items-center justify-start rounded-full pl-2 text-white/68 leading-none transition-colors duration-200 hover:text-white sm:-ml-2.5 sm:pl-2.5";

export const appPageHeaderBackIconClass = "block shrink-0 text-lg rtl:rotate-180";

export const appPageHeaderTitleClass =
  "truncate font-parkinsans text-sm font-semibold leading-none tracking-tight text-white/90 sm:text-base md:text-lg";

// Confirmed via grep this token's only consumer is SectionTitle.tsx below, whose only 2
// callers are UrlInputSection.tsx/SupportedPlatformsGrid.tsx — safe to shrink directly.
// Matches dashPageTitleWrapClass's tighter scale used everywhere else in the redesign.
export const appSectionTitleWrapClass = "mb-2 flex items-center sm:mb-2.5 md:mb-3";

export const appSectionTitleTextClass =
  "font-parkinsans text-sm font-semibold leading-none tracking-tight text-white/88 sm:text-base md:text-lg";

export const appNotFoundContentClass =
  "mx-auto flex h-full w-full max-w-2xl flex-col items-center justify-center gap-5 text-center sm:gap-6 md:gap-7";

export const appNotFoundCodeClass =
  "bg-gradient-to-r from-cyan-300 via-fuchsia-300 to-rose-300 bg-clip-text font-parkinsans text-[84px] font-semibold leading-none tracking-tight text-transparent sm:text-[112px] md:text-[132px]";

export const appNotFoundLeadClass =
  "max-w-xl text-[15px] font-medium leading-7 text-white/82 sm:text-lg sm:leading-8";

export const appNotFoundBodyClass =
  "max-w-lg text-sm leading-6 text-white/56 sm:text-[15px]";

export const appNotFoundActionRowClass =
  "mt-1 flex w-full max-w-md flex-col gap-2.5 sm:flex-row";

// app/error.tsx: full-height and centred on its own, since it deliberately renders without
// DashboardShell (the shell may be what crashed).
export const appErrorPageWrapClass =
  "flex min-h-[100dvh] w-full items-center justify-center px-4 py-10";

export const appNotFoundFootnoteClass =
  "max-w-xl text-xs leading-6 text-white/40 sm:text-sm";

export const appEntryPageLoginTriggerClass =
  "inline-flex h-10 items-center gap-2 px-1 text-sm font-medium leading-none text-white/76 transition-colors duration-200 hover:text-white";

export const appEntrySubtleSurfaceClass =
  "rounded-2xl bg-white/[0.04] transition-colors duration-200";

export const appEntryInteractiveSurfaceClass =
  "rounded-2xl bg-white/[0.04] transition-colors duration-200 hover:bg-white/[0.06]";

export const appEntryFieldShellClass =
  "flex min-h-12 items-center rounded-2xl bg-white/[0.045] px-4 transition-colors duration-200 focus-within:bg-white/[0.07]";

export const appEntryFieldInputClass =
  "w-full min-w-0 bg-transparent py-3.5 text-[15px] text-white placeholder:text-white/38";

export const appEntryActionButtonBaseClass =
  "inline-flex items-center justify-center gap-2";

export const appEntrySecondaryButtonClass =
  "h-12 justify-center rounded-2xl bg-white/[0.05] px-5 text-sm font-medium text-white/82 transition-colors duration-200 hover:bg-white/[0.085] hover:text-white disabled:cursor-not-allowed disabled:opacity-50";

export const appEntryPrimaryButtonClass =
  "h-12 justify-center rounded-2xl bg-gradient-to-r from-rose-600 via-pink-600 to-fuchsia-600 px-5 text-sm font-semibold text-white transition-all duration-200 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50";

export const pricingPaidCardSurfaceClass =
  "bg-[linear-gradient(180deg,rgba(244,63,94,0.07)_0%,rgba(255,255,255,0.03)_24%,rgba(255,255,255,0.022)_100%)] ring-1 ring-rose-400/20 shadow-[0_26px_64px_rgba(0,0,0,0.24)]";

export const pricingPaidIconSurfaceClass =
  "bg-gradient-to-br from-rose-500 via-pink-500 to-fuchsia-500 text-white shadow-[0_18px_36px_rgba(244,63,94,0.2)]";

// The plan we recommend (`is_popular` from guardian): a stronger ring and a pink glow so it
// is the obvious choice, lifted on desktop where the three cards sit side by side.
export const pricingFeaturedCardSurfaceClass =
  "bg-[linear-gradient(180deg,rgba(236,72,153,0.16)_0%,rgba(244,63,94,0.06)_32%,rgba(255,255,255,0.025)_100%)] ring-2 ring-pink-500/60 shadow-[0_30px_80px_rgba(236,72,153,0.22)] lg:-translate-y-2";

export const pricingPaidBadgeSurfaceClass = "bg-rose-500/10 text-rose-100";

export const pricingSavingsBadgeClass =
  "inline-flex items-center rounded-full bg-emerald-400/15 px-2 py-0.5 text-[11px] font-semibold leading-4 text-emerald-300";

// One answer in the cancel flow's "why are you leaving?" list, and the chosen one.
export const cancelReasonOptionClass =
  "flex w-full items-center gap-3 rounded-xl bg-white/[0.04] px-3.5 py-2.5 text-left text-[13px] text-white/80 ring-1 ring-white/[0.06] transition-colors hover:bg-white/[0.07]";
export const cancelReasonOptionActiveClass =
  "flex w-full items-center gap-3 rounded-xl bg-pink-500/10 px-3.5 py-2.5 text-left text-[13px] font-medium text-white ring-1 ring-pink-400/50";

export const appStreamScreenShareButtonClass =
  "flex flex-1 cursor-pointer flex-col items-center justify-center rounded-2xl bg-[radial-gradient(circle_at_top,rgba(96,165,250,0.12),transparent_46%),radial-gradient(circle_at_bottom_left,rgba(168,85,247,0.10),transparent_42%),radial-gradient(circle_at_bottom_right,rgba(244,63,94,0.10),transparent_40%),linear-gradient(180deg,rgba(255,255,255,0.036),rgba(255,255,255,0.026))] p-4 transition-[filter,background] duration-200 hover:brightness-105 sm:p-6";

export const appStreamScreenShareIconClass =
  "mb-3 flex h-16 w-16 items-center justify-center text-violet-200 sm:mb-4 sm:h-20 sm:w-20";

export const appStreamScreenTitleClass =
  "text-2xl font-bold leading-tight tracking-tight text-dashText sm:text-3xl lg:text-[34px]";

export const appStreamScreenNumberClass =
  "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold transition-colors duration-300";

// Plum backdrop behind the drawn browser controls, so their light surfaces stand out.
export const appStreamScreenArtSurfaceClass = "bg-[linear-gradient(160deg,#4a1f45,#241528)]";

// "Picture ✓" / "Sound ✓" over the preview: dark enough to read on any frame of any film.
export const appStreamScreenCheckClass =
  "inline-flex h-9 items-center gap-2 rounded-full bg-[rgba(12,10,15,0.8)] px-3.5 text-sm font-semibold text-dashText";

export const appStreamScreenQuietButtonClass =
  "inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-dashSm bg-white/[0.08] px-4 text-sm font-semibold text-dashText transition-colors duration-200 hover:bg-white/[0.12] disabled:cursor-not-allowed disabled:opacity-50";

export const appStreamScreenSupportCopyClass =
  "text-xs leading-6 text-dashTextDim sm:text-[13px] md:text-sm";

export const appStreamScreenPreviewFrameClass = "overflow-hidden rounded-dashMd bg-black";

export const appStreamScreenAudioOnlyStateClass = "bg-dashSurface";

export const appStreamScreenToggleSurfaceClass = "rounded-dashSm bg-dashSurfaceAlt";

/**
 * The screen-share action bar — the same idea as the YouTube queue bar (ytQueueBarClass):
 * sticky to the foot of the page's own scroll area, never fixed to the window, so it sits
 * inside this column and never covers the sidebar.
 *
 * It exists because the video preview is tall. Everything you do after picking a tab —
 * the audio toggle, the capture quality, and the button that actually starts the share —
 * used to sit in a panel below that preview, which on a laptop is below the fold. The
 * page looked like it ended at a picture of your own screen, with no way to continue.
 */
export const appStreamScreenActionBarClass =
  "sticky bottom-0 z-30 mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-3 rounded-t-dashMd border-t border-white/[0.06] bg-[rgba(16,14,19,0.96)] px-4 py-3 backdrop-blur-xl sm:justify-between sm:px-5";

// The controls cluster and the commit button, so the two wrap as units rather than the
// quality pills breaking away from their icon on a narrow window.
export const appStreamScreenActionBarControlsClass =
  "flex min-w-0 flex-wrap items-center justify-center gap-x-4 gap-y-2";

// The audio-only switch, stripped of the bordered panel it had in the old stacked layout —
// in a bar the surface would be a box inside a box.
export const appStreamScreenAudioToggleClass =
  "group flex shrink-0 cursor-pointer items-center gap-2";

export const appStreamScreenAudioToggleTrackClass =
  "relative h-6 w-11 rounded-full transition-all duration-300 ease-in-out";

export const appStreamScreenAudioToggleKnobClass =
  "absolute start-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow-lg transition-transform duration-300 ease-in-out";

// Capture-quality picker, shared by /stream/screen and the in-room playlist panel. On the
// former it takes appStreamScreenToggleSurfaceClass so it pairs with the audio-only control
// above it; only the inner segmented control lives here, which is what lets one set of tokens
// serve a full-width settings row and a 272px side panel.
//
// Segmented buttons rather than a select: there are two or three options, and the whole
// point is that the way down is visible at a glance to a host whose stream is struggling.
export const appScreenShareQualityRowClass =
  "flex items-center gap-1 rounded-dashSm bg-black/20 p-1";

export const appScreenShareQualityOptionClass =
  "shrink-0 whitespace-nowrap rounded-dashSm px-2.5 py-1 text-[11px] font-medium tabular-nums transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50 sm:px-3 sm:text-xs";

export const appScreenShareQualityOptionActiveClass = "bg-white text-black";

export const appScreenShareQualityOptionIdleClass =
  "text-dashTextDim hover:bg-white/[0.08] hover:text-dashText";

// Locked options stay clickable — the click is the upgrade path, not a dead end — so this
// reads as "not yours yet" rather than "disabled": dimmed, but it still lights up on hover.
// Amber matches dashGameCardPremiumBadgeClass, which is how a locked game already announces
// itself; a second colour for the same idea would just be a second thing to learn.
export const appScreenShareQualityOptionLockedClass =
  "text-amber-200/60 hover:bg-amber-400/[0.10] hover:text-amber-200";

// Fixed, content-sized pill — deliberately does NOT scale padding/text up across
// breakpoints like the old version did (px-4→8, py-3.5→5, text-sm→lg). That escalation
// made this the one CTA in the whole app that ballooned into a huge landing-page-style
// slab on desktop, out of scale with every other primary button (Games' Start,
// dashUpgradeButtonClass — all a
// fixed h-11/text-sm regardless of viewport).
export const appStreamScreenPrimaryButtonClass = `inline-flex h-11 items-center justify-center gap-2 rounded-dashSm bg-gradient-to-r ${movmashGradientStopsClass} px-6 text-sm font-semibold text-white transition-[filter,opacity] duration-200 disabled:cursor-not-allowed disabled:opacity-50`;

export const appTransactionRowClass =
  "flex items-center justify-between gap-3 rounded-2xl bg-white/[0.03] px-4 py-3 text-[13px] text-white/74";

// ---------------------------------------------------------------------------
// Subscription page — the current plan banner and the purchase history table.
// A wide two-column banner rather than the tall narrow card it replaces: the plan and
// what it costs belong side by side with what it gets you, and the page below is a
// table that needs the full width anyway.
// ---------------------------------------------------------------------------

// No top padding of its own — main's own min-[761px]:pt-3 (DashboardShell.tsx) already
// lines every dashboard page's content up with the sidebar logo's top edge, same as
// dashPageContentWrapClass on Screen Share/File Share/Add URL/Games. Adding padding here
// on top of that pushed this page's title well below theirs.
export const subPageWrapClass = "mx-auto w-full max-w-2xl space-y-6 pb-10";

export const subPlanBannerClass =
  "relative overflow-hidden rounded-[1.75rem] ring-1 ring-white/[0.06] shadow-[0_24px_80px_rgba(0,0,0,0.28)]";

/**
 * A soft bloom behind the tier mark. Without it a paid card is the same flat panel as
 * everything else on the page, and the one thing this card should convey is that the
 * account is on something.
 */
export const subPlanGlowClass =
  "pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(225,29,72,0.16),transparent_68%)]";

// Everything on one column-free stack. The two-column version left the right-hand
// side almost empty above three short perks, and the full-height rule between them
// drew a line down the middle of that emptiness.
export const subPlanBodyClass = "p-5 sm:p-6";

export const subPlanHeaderClass = "flex items-start justify-between gap-4";

export const subPlanBadgeClass =
  "inline-flex items-center rounded-full bg-white/[0.05] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-white/68";

export const subPlanNameClass =
  "mt-2.5 font-parkinsans text-[1.7rem] font-semibold leading-none tracking-[-0.05em] text-white md:text-[1.95rem]";

export const subPlanPriceRowClass = "mt-2.5 flex items-end gap-2";

export const subPlanPriceClass =
  "font-parkinsans text-[1.6rem] font-semibold leading-none text-white/92 md:text-[1.8rem]";

export const subPlanCadenceClass = "pb-0.5 text-[13px] lowercase text-white/42";

export const subPlanIconClass =
  "flex h-9 w-9 shrink-0 items-center justify-center rounded-[1rem] bg-white/[0.05] text-white/90";

// Perks read across rather than down: they are three or four words each, and a row of
// them fills the width the price leaves empty instead of stacking into a second column.
export const subPlanPerksRowClass = "mt-4 flex flex-wrap gap-x-7 gap-y-3";

export const subPlanPerkClass = "flex items-center gap-2.5 text-[13px] leading-5 text-white/74";

// Shape only — color comes per-feature from the caller, so each perk (people/time/quality)
// can get its own tint instead of one flat neutral circle for all three.
export const subPlanPerkIconClass =
  "flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full";

// What happens next on the left, what you can do about it on the right — one baseline,
// so the card ends on a line of intent rather than a stray banner.
export const subPlanFooterClass =
  "flex flex-col gap-3 border-t border-white/[0.045] bg-white/[0.012] px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6";

export const subPlanFooterTextClass = "text-[13px] leading-relaxed text-white/56";

export const subPlanFooterLinkClass =
  "shrink-0 font-semibold text-rose-300 transition-colors duration-200 hover:text-rose-200 disabled:cursor-not-allowed disabled:opacity-50";

export const subPlanActionsClass = "flex shrink-0 flex-wrap items-center gap-2.5";

export const subPlanPrimaryActionClass =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-rose-600 via-pink-600 to-fuchsia-600 px-4 text-[12.5px] font-semibold text-white transition-all duration-200 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50";

export const subPlanGhostActionClass =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-white/10 px-4 text-[12.5px] font-semibold text-white/58 transition-colors duration-200 hover:border-red-400/30 hover:bg-red-500/10 hover:text-red-200 disabled:cursor-not-allowed disabled:opacity-50";

// Same shape as the ghost action without its red hover. That hover says "this ends
// something", which is right for Cancel and wrong for a neutral secondary action.
export const subPlanNeutralActionClass =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-white/10 px-4 text-[12.5px] font-semibold text-white/58 transition-colors duration-200 hover:border-white/20 hover:bg-white/[0.05] hover:text-white/86 disabled:cursor-not-allowed disabled:opacity-50";

// --- purchase history -------------------------------------------------------

export const subHistoryCardClass = "overflow-hidden rounded-dashMd bg-dashSurface";

export const subHistoryToolbarClass =
  "flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:p-3.5";

export const subHistorySearchWrapClass =
  "flex h-9 flex-1 items-center gap-2 rounded-dashSm bg-dashSurfaceAlt px-3 transition-colors duration-150 focus-within:bg-white/[0.07]";

export const subHistorySearchInputClass =
  "w-full bg-transparent text-[12.5px] text-white/88 placeholder:text-white/34 focus:outline-none";

export const subHistorySelectWrapClass = "relative shrink-0";

// appearance-none: the native dropdown arrow ignores the padding and renders flush
// against the box edge in every browser — replaced by subHistorySelectChevronClass, a
// separately-positioned icon that can actually be given breathing room from the border.
export const subHistorySelectClass =
  "h-9 w-full cursor-pointer appearance-none rounded-dashSm bg-dashSurfaceAlt py-0 ps-3 pe-7 text-[12.5px] text-white/72 transition-colors duration-150 hover:bg-white/[0.07] focus:bg-white/[0.07] focus:outline-none";

export const subHistorySelectChevronClass =
  "pointer-events-none absolute end-2.5 top-1/2 -translate-y-1/2 text-[12px] text-white/42";

export const subHistoryHeadRowClass = "bg-white/[0.022]";

export const subHistoryHeadCellClass =
  "px-3 py-2 text-left text-[10px] font-medium uppercase tracking-[0.11em] text-white/38";

/** Header cells that sort. The arrow only appears on the column actually sorting. */
export const subHistorySortButtonClass =
  "inline-flex items-center gap-1 transition-colors duration-150 hover:text-white/70";

export const subHistoryRowClass =
  "border-t border-white/[0.035] text-[12.5px] text-white/74 transition-colors duration-150 hover:bg-white/[0.018]";

export const subHistoryCellClass = "px-3 py-2.5 align-middle";

export const subHistoryIconClass =
  "flex h-7 w-7 shrink-0 items-center justify-center rounded-dashSm bg-rose-500/[0.11] text-rose-200/80";

export const subHistoryInvoiceLinkClass =
  "inline-flex items-center gap-1.5 text-[12px] font-semibold text-rose-300 transition-colors duration-150 hover:text-rose-200";

export const subHistoryPagerClass =
  "flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.035] px-3 py-2.5 text-[12px] text-white/48";

export const subHistoryPagerButtonClass =
  "flex h-7 w-7 items-center justify-center rounded-lg bg-white/[0.05] text-white/78 transition-colors duration-150 hover:bg-white/[0.09] disabled:cursor-not-allowed disabled:opacity-35";

export const subHistoryEmptyClass = "px-4 py-10 text-center text-[12.5px] text-white/42";

/** The reason under a failed row's description. Wraps rather than truncates — it is the point. */
export const subHistoryFailureReasonClass =
  "mt-0.5 max-w-[360px] whitespace-normal text-[11.5px] leading-snug text-rose-200/70";

/** The decline reason on /pricing/failure, once guardian has recorded the charge. */
export const pricingFailureReasonClass =
  "mt-4 rounded-xl border border-rose-400/20 bg-rose-500/[0.08] px-4 py-3 text-left text-[14px] leading-relaxed text-rose-100/90";

export const appTransactionStatusBadgeClass =
  "inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em]";

export const appTransactionStatusProcessingClass = "bg-amber-500/12 text-amber-200";
export const appTransactionStatusCompletedClass = "bg-emerald-500/12 text-emerald-200";
export const appTransactionStatusFailedClass = "bg-rose-500/14 text-rose-200";
export const appTransactionStatusNeutralClass = "bg-white/[0.06] text-white/60";

export const appWatchLimitCardClass =
  "flex min-h-9 items-center gap-2 rounded-[12px] bg-[rgba(230,195,117,0.1)] py-1 pe-[5px] ps-[11px]";
export const appWatchLimitCardUrgentClass =
  "flex min-h-9 items-center gap-2 rounded-[12px] bg-rose-500/[0.16] py-1 pe-[5px] ps-[11px]";
export const appWatchLimitButtonClass =
  "h-[26px] shrink-0 rounded-[9px] bg-[#e6c375] px-2.5 text-[12.5px] font-semibold text-[#241b08] transition-colors duration-150 hover:bg-[#f0d28c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-300/70";

// Reconnect banner — shown over the player while the socket is recovering (deploy restart or
// network drop). Deliberately a non-blocking floating pill rather than a modal: the room is
// still the user's, playback state is preserved, and recovery is usually a few seconds.
export const appReconnectBannerWrapClass =
  "pointer-events-none absolute inset-x-0 top-3 z-50 flex justify-center px-3";

export const appReconnectBannerClass =
  "pointer-events-auto flex items-center gap-2.5 rounded-full bg-[linear-gradient(180deg,rgba(22,22,30,0.94),rgba(14,14,20,0.94))] px-4 py-2 text-[12px] font-medium text-white/80 shadow-lg shadow-black/30 backdrop-blur-xl ring-1 ring-white/[0.08] sm:text-[13px]";

export const appReconnectBannerSpinnerClass =
  "h-3.5 w-3.5 shrink-0 animate-spin rounded-full border-2 border-white/25 border-t-white/80";

// ---------------------------------------------------------------------------
// Dashboard redesign (movmash_mockup_local.html) — flat, opaque surfaces, no
// backdrop-blur. Kept separate from the zincGlass* family above: screens migrate
// to these one at a time, and the two systems intentionally look different until
// the old one is retired.
// ---------------------------------------------------------------------------

export const dashSurfaceCardClass = "bg-dashSurface rounded-dashMd";

export const dashSurfaceCardAltClass = "bg-dashSurfaceAlt rounded-dashMd";

export const dashSurfaceBorderedCardClass = `${dashSurfaceCardClass} border border-dashBorder`;

export const dashSurfacePanelClass = "bg-dashSurface rounded-dashLg";

export const dashTextDimClass = "text-dashTextDim";

export const dashTextMuteClass = "text-dashTextMute";

export const dashNavItemActiveClass =
  "text-dashText bg-[linear-gradient(100deg,rgba(225,29,72,0.28),rgba(219,39,119,0.24),rgba(192,38,211,0.22))]";

export const dashNavItemHoverClass = "text-dashTextDim hover:bg-white/[0.045] hover:text-dashText";

export const dashJoinFieldWrapClass =
  "flex flex-1 items-center rounded-dashSm bg-dashSurfaceAlt transition-colors duration-200 focus-within:outline focus-within:outline-2 focus-within:outline-pink-600/55";

export const dashJoinInputFieldClass =
  "h-[50px] w-full appearance-none bg-transparent text-base text-dashText outline-none placeholder:text-dashTextMute";

// ---------------------------------------------------------------------------
// Sidebar dashboard shell (movmash_mockup_local.html left rail + account zone).
// ---------------------------------------------------------------------------

// No right padding here — it lives on <main> itself (DashboardShell.tsx) instead, so a
// scrolling page's scrollbar renders flush against the real window edge rather than
// short of it by this gutter's width. Every other edge (top/bottom/left, and the sidebar's
// own right edge) is unaffected; only the one edge that a scrollbar can actually sit on
// moved from ancestor padding to the scrolling element's own box.
export const dashShellGridClass =
  "grid grid-cols-[clamp(226px,14vw,320px)_minmax(0,1fr)] gap-[clamp(24px,1.6vw,34px)] items-stretch py-4 pl-4 max-[1080px]:grid-cols-[200px_minmax(0,1fr)] max-[760px]:grid-cols-1 max-[760px]:gap-5 max-[760px]:pl-4 max-[760px]:pt-[72px] max-[760px]:pb-[88px]";

// One plain hairline on the right edge. It replaces a pair of absolutely positioned
// overlays — a fading gradient plus a glow — that had to be inset from the top and
// bottom to hide their own ends, and so never reached the full height of the rail.
export const dashRailLeftClass =
  "relative flex flex-col overflow-hidden border-r border-dashBorder pt-2 pr-4 pl-1 max-[760px]:hidden";

export const dashLogoRowClass = "flex items-center gap-2.5 px-1.5 pt-1 pb-4 shrink-0";

// The rail is overflow-hidden and every section in it is shrink-0, so on a short window
// (a laptop with the browser chrome showing, or Watch Together expanded) the account zone at
// the foot was simply clipped off — no avatar, no Upgrade, no way to reach the profile menu.
// Nav + cozy card now sit in this region, which takes whatever height the logo and account
// zone leave, so the account zone is always on screen.
//
// The cozy card is decorative, so when it doesn't fit it is dropped rather than scrolled to.
// That is done in CSS with a wrapping flex column: the region has a fixed height, so a card
// that would overflow wraps into a second column, which sits at x=100% (content-start, and
// both children are w-full) and is clipped by overflow-x-hidden. A height media query can't
// do this — the nav is ~210px taller with Watch Together expanded, so any fixed breakpoint is
// wrong in one of the two states. On a tall window nothing changes: the card's mt-auto still
// pins it to the bottom. overflow-y-auto only matters on a window too short for the nav itself.
export const dashRailScrollClass =
  "flex min-h-0 flex-1 flex-col flex-wrap content-start overflow-x-hidden overflow-y-auto overscroll-contain scrollbar-hide";

export const dashLogoWordClass = "text-[17px] font-bold tracking-[-0.01em] text-dashText";

// w-full: required by dashRailScrollClass's wrap layout (see there).
export const dashNavClass = "flex w-full flex-col gap-0.5 shrink-0";

// py-2 rather than py-2.5: the active item is the only nav row that paints a background,
// so its padding is what the eye reads as the row's height, and at 10px the highlight sat
// noticeably taller than the label needed.
export const dashNavItemBaseClass =
  "flex w-full items-center gap-2.5 rounded-dashSm px-2.5 py-2 text-[13.5px] font-medium transition-colors duration-150";

export const dashNavItemBadgeClass =
  "ml-auto rounded-full bg-secondary px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wide text-white";

export const dashNavChevClass = "ml-auto shrink-0 text-dashTextMute transition-transform duration-200";

export const dashSubmenuOuterClass = "grid transition-[grid-template-rows] duration-200 ease-out";

export const dashSubmenuListClass = "flex flex-col gap-px overflow-hidden py-1 pr-1 pl-[30px]";

export const dashSubmenuItemClass =
  "flex w-full items-center gap-2.5 rounded-lg px-2 py-[7px] text-left text-[13px] transition-colors duration-150 hover:bg-white/[0.045] hover:text-dashText";

export const dashSubmenuItemDefaultClass = "text-dashTextMute";

export const dashSubmenuItemActiveClass =
  "text-dashText bg-[linear-gradient(100deg,rgba(225,29,72,0.28),rgba(219,39,119,0.24),rgba(192,38,211,0.22))]";

// No background/border at all — just the image and its caption, no card underneath them.
// w-full: required by dashRailScrollClass's wrap layout, which hides this card when it
// doesn't fit (see there).
export const dashCozyCardClass = "mt-auto flex w-full shrink-0 flex-col overflow-hidden rounded-2xl";

// Art on top, copy underneath, rather than copy laid over the art: the title runs to
// three lines in a narrow sidebar, and over an illustration with two faces in the
// middle of it there is no scrim dark enough to make that both legible and not a mess.
//
// The gradient stays as the backdrop the illustration loads over — a 1.7MB PNG on the
// far side of a CDN is not instant, and an empty box in the sidebar reads as broken.
export const dashCozyArtClass =
  "relative h-[132px] overflow-hidden bg-[radial-gradient(160px_120px_at_80%_8%,rgba(192,38,211,0.5),transparent_70%),radial-gradient(190px_130px_at_10%_55%,rgba(225,29,72,0.4),transparent_70%),linear-gradient(135deg,#2a1229_0%,#1a0d1e_45%,#120a14_100%)]";

// Anchored above centre. The artwork is portrait and its lower third is bare rooftop,
// so centring this band would push the two figures half out of frame.
export const dashCozyImgClass = "absolute inset-0 h-full w-full object-cover object-[center_38%]";

// A short fade at the foot of the art, tinted a touch rose rather than flat black/gray,
// so it settles into the copy below instead of ending on a hard line.
export const dashCozyScrimClass =
  "pointer-events-none absolute inset-x-0 bottom-0 h-[38%] bg-[linear-gradient(to_bottom,transparent_0%,rgba(35,12,22,0.92)_100%)]";

// Picks up right where dashCozyScrimClass leaves off (same tone) and fades it out over
// the copy block, so the caption reads as the image's own bottom edge continuing rather
// than as a separate box sitting under it.
export const dashCozyCopyClass =
  "bg-[linear-gradient(180deg,rgba(35,12,22,0.55)_0%,transparent_65%)] px-3.5 pb-3.5 pt-3";

export const dashCozyTitleClass = "m-0 text-[14px] font-bold leading-[1.35] text-white";

export const dashCozyDescriptionClass = "mt-1.5 text-[11.5px] leading-[1.5] text-white/70";

export const dashAccountZoneClass = "flex shrink-0 flex-col gap-2.5";

export const dashUpgradeButtonClass =
  "flex items-center justify-center gap-1.5 rounded-dashSm bg-[linear-gradient(100deg,rgba(225,29,72,0.28),rgba(219,39,119,0.24),rgba(192,38,211,0.22))] px-3 py-1.5 text-[12.5px] font-semibold text-white transition-colors duration-150 hover:bg-[linear-gradient(100deg,rgba(225,29,72,0.4),rgba(219,39,119,0.34),rgba(192,38,211,0.32))]";

// py-1.5 (not the more common py-2) keeps this row's height close to
// dashLoginTriggerClass's, so the account-zone slot doesn't visibly jump in height when
// swapping between the logged-out Login button and this logged-in row.
export const dashProfileTriggerClass =
  "flex w-full items-center gap-2 rounded-dashSm bg-white/[0.045] px-2 py-1.5 text-left transition-colors duration-150 hover:bg-white/[0.075]";

// Guest login trigger — deliberately sized to match dashUpgradeButtonClass (same
// px-3 py-1.5 / text-[12.5px] / gap-1.5 / justify-center) rather than reusing
// dashProfileTriggerClass, which is sized for the logged-in row (avatar chip + name +
// chevron) and looks oversized for a plain icon + "Login" label. The two sit stacked in
// the account zone, so this padding has to move whenever the upgrade button's does.
export const dashLoginTriggerClass =
  "flex w-full items-center justify-center gap-1.5 rounded-dashSm bg-white/[0.045] px-3 py-1.5 text-[12.5px] font-semibold text-dashText transition-colors duration-150 hover:bg-white/[0.075]";

export const dashAvatarChipClass =
  "flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[10px] bg-secondary text-[12.5px] font-bold text-white";

// Smaller chip used only by the sidebar's account-zone trigger row (see
// dashProfileTriggerClass above) so that row's height stays close to the logged-out
// Login button's — SidebarProfileMenu's popover header keeps the full-size chip.
export const dashAvatarChipCompactClass =
  "flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-[8px] bg-secondary text-[10px] font-bold text-white";

export const dashProfileMetaClass = "flex min-w-0 flex-col leading-tight";

export const dashProfileNameClass = "truncate text-[13.5px] font-semibold text-dashText";

export const dashProfileHandleClass = "truncate text-[11.5px] text-dashTextMute";

export const dashPopoverPanelClass =
  "absolute inset-x-0 bottom-[calc(100%+10px)] z-[60] flex flex-col gap-px rounded-dashSm border border-dashBorder bg-dashSurface p-1.5";

export const dashPopoverRowClass =
  "flex w-full items-center gap-3 rounded-xl px-2 py-[7px] text-left text-[13px] font-medium text-dashText transition-colors duration-150 hover:bg-white/[0.045]";

export const dashPopoverRowIconClass =
  "flex h-7 w-7 shrink-0 items-center justify-center rounded-[10px] bg-dashSurfaceAlt text-pink-600";

export const dashPopoverRowIconUpgradeClass =
  "flex h-7 w-7 shrink-0 items-center justify-center rounded-[10px] bg-secondary text-white";

export const dashPopoverDividerClass = "mx-1 my-1 h-px bg-dashBorder";

export const dashPopoverDangerRowClass = `${dashPopoverRowClass} text-rose-600`;

export const dashPopoverBackdropClass = "fixed inset-0 z-[55]";

// ---------------------------------------------------------------------------
// Mobile top bar / bottom tab bar / full-screen profile sheet.
// ---------------------------------------------------------------------------

export const dashMobileTopbarClass =
  "fixed inset-x-0 top-0 z-40 hidden h-[58px] items-center border-b border-dashBorder bg-primaryDark px-3.5 max-[760px]:flex";

// z above the profile sheet (z-[42]), so the Watch circle that rises over the bar isn't cut off by it.
export const dashMobileBottombarClass =
  "fixed inset-x-0 bottom-0 z-[43] hidden h-[70px] items-stretch border-t border-white/[0.08] bg-[#0d0c11] px-1 max-[760px]:flex";

// Widths follow the words ("Nuestro espacio"), so no label breaks on a 360 px phone.
export const dashMobileTabItemClass =
  "flex min-w-0 flex-auto flex-col items-center justify-center gap-1 whitespace-nowrap text-[11px] font-medium text-[#8f8994]";

export const dashMobileTabItemActiveClass = "!text-white [&_svg]:text-pink-400";

// Two equal halves keep the Watch button in the exact middle, whatever the labels' lengths.
export const dashMobileTabHalfClass = "flex min-w-0 flex-1 basis-0 items-stretch";

export const dashMobileWatchTabClass =
  "flex w-[62px] shrink-0 flex-col items-center justify-end gap-1.5 pb-[15px] text-[11px] font-bold text-white";

export const dashMobileWatchCircleClass =
  "flex h-[50px] w-[50px] shrink-0 items-center justify-center rounded-full text-white transition-transform active:scale-95";

export const dashMobileProfileSheetClass =
  "fixed inset-x-0 top-[58px] bottom-[70px] z-[42] overflow-y-auto bg-primaryDark px-4 py-6";

// Forces the shared LoginDropdown panel (normally a blurred dark-glass gradient, tuned for
// the top-bar header) onto the flat dash-surface language used everywhere else in the
// sidebar/mobile shell. `!` is required — the base panel sets its look via bg-[...]/rounded-2xl/
// backdrop-blur, which plain utility ordering can't reliably beat.
export const dashLoginPopoverOverrideClass =
  "!bg-none !bg-dashSurface !backdrop-blur-none !rounded-dashSm !border !border-dashBorder";

// ---------------------------------------------------------------------------
// Home hero banner (demo-video placeholder area, movmash_mockup_local.html .hero).
// No real demo video exists yet — this is deliberately the mockup's placeholder
// treatment, not a stand-in for a video player.
// ---------------------------------------------------------------------------


// ---------------------------------------------------------------------------
// Discover carousel — the home hero. The picture is the slide: art runs the full band
// and the words sit on it, rather than beside it in a column that costs the art a
// third of the space.
// ---------------------------------------------------------------------------

/** The literal colour behind the carousel. Gradient stops need a value, not a var. */
export const dashSurfaceHex = "#100e13";

export const dashDiscoverFrameClass =
  "group/hero relative overflow-hidden rounded-dashLg border border-dashBorder bg-dashSurface";

export const dashDiscoverSlideClass =
  "relative h-[clamp(340px,40vh,440px)] min-w-0 flex-[0_0_100%] overflow-hidden max-[760px]:h-[clamp(300px,72vw,380px)]";

/**
 * The same image, blown up and blurred behind itself.
 *
 * It is what lets one treatment hold a night-time film still and a product shot on a
 * white background: the band is always filled, always in the picture's own colours, and
 * never ends on a hard pale edge. `overflow-hidden` on the slide is load-bearing — the
 * scale spills past the frame otherwise, and the spill is outside every mask.
 */
export const dashDiscoverBackdropClass =
  "absolute inset-0 h-full w-full scale-125 object-cover blur-2xl brightness-[0.32] saturate-[1.7]";

/** Pulls each picture towards the room it hangs in, so none arrives lit differently. */
export const dashDiscoverArtClass =
  "absolute inset-0 h-full w-full brightness-[0.92] contrast-[1.06] transition-transform duration-[7000ms] ease-out";

/** Framed art sits upper-right; centred, the title lands across the middle of it. */
export const dashDiscoverArtFramedClass =
  "object-contain object-[72%_34%] p-8 max-[760px]:object-[50%_26%] max-[760px]:p-6";

export const dashDiscoverCopyClass =
  "absolute inset-x-0 bottom-0 flex flex-col items-start gap-3 p-7 pb-8 max-[760px]:p-5 max-[760px]:pb-7 min-[761px]:max-w-[62%]";

export const dashDiscoverEyebrowClass =
  "flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-white/75 drop-shadow-[0_1px_10px_rgba(0,0,0,0.85)]";

export const dashDiscoverTitleClass =
  "m-0 text-[clamp(26px,3.4vw,42px)] font-extrabold leading-[1.06] tracking-tight text-white drop-shadow-[0_2px_18px_rgba(0,0,0,0.55)]";

// Clamped: a description that wraps to three lines starts competing with the picture
// for the band, which is the thing this layout exists to stop.
export const dashDiscoverDescClass =
  "-mt-0.5 line-clamp-2 max-w-[44ch] text-[13px] leading-[1.5] text-white/70 drop-shadow-[0_1px_12px_rgba(0,0,0,0.8)]";

export const dashDiscoverCtaClass =
  "inline-flex items-center gap-2 rounded-full bg-secondary px-5 py-2.5 text-[13.5px] font-bold text-white transition-[filter] duration-200 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-70";

export const dashDiscoverMetaClass = "text-[12px] font-medium text-white/55";

// `end`, not `right`: the copy sits at the start of the slide, so in Arabic it is on the right
// and these have to be on the left, or the dots land on the button.
export const dashDiscoverDotsClass =
  "absolute bottom-8 end-7 flex items-center gap-1.5 max-[760px]:bottom-7 max-[760px]:end-5";

export const dashDiscoverArrowsClass =
  "absolute end-6 top-6 flex gap-2 opacity-0 transition-opacity duration-200 group-hover/hero:opacity-100 max-[760px]:hidden";

/** Turned round in Arabic, where "next" is to the left. */
export const dashDiscoverArrowClass =
  "flex h-8 w-8 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm transition-colors hover:bg-black/70 rtl:rotate-180";

// ---------------------------------------------------------------------------
// Home dashboard layout — the two-column split (main content + right rail)
// that sits inside DashboardShell's single main column. Kept local to the home
// page rather than built into DashboardShell, since only home needs a right
// rail — every other dashboard route stays single-column.
// ---------------------------------------------------------------------------

// pr-4: restores the right-side inset that used to come from the grid ancestor's own
// padding (see dashPageContentWrapClass) — home has no scrolling wrapper of its own, so
// main is the element that actually scrolls here, and it now carries no padding of its
// own so its scrollbar sits flush against the real window edge.
export const dashHomeGridClass =
  "grid flex-1 grid-cols-[minmax(0,1fr)_clamp(272px,16vw,380px)] items-stretch gap-[clamp(24px,1.6vw,34px)] pr-4 max-[1080px]:grid-cols-1";

export const dashHomeMainColClass = "flex min-w-0 flex-col gap-[18px]";

// Hidden below 1080px rather than stacked. Its only occupant is JoinRoomCard, and at that
// width joining moves into the Actions row as a tile (dashJoinTileClass) — stacking the
// column as well would show the same thing twice. The 1080px boundary is shared with
// dashJoinMobileCellClass, which hides the tile on the other side of it.
export const dashHomeRailColClass = "flex flex-col gap-4 max-[1080px]:hidden";

// Shared top-left-aligned content wrapper for dashboard subpages (/sync, /stream,
// /stream/screen, /games) — deliberately does NOT center content vertically/horizontally,
// so every route reached from the sidebar starts at the same top-left position instead of
// some being vertically centered and others not.
// pr-4: this is the element that actually scrolls (main's own height is fully consumed
// by this flex-1 child, so main's overflow-y never triggers). main and its grid ancestor
// carry no right padding of their own anymore, so this element's border reaches the real
// window edge — its scrollbar renders flush there, with this padding restoring the same
// visual content inset the old ancestor padding used to provide.
export const dashPageContentWrapClass =
  "flex-1 w-full min-h-0 overflow-y-auto overflow-x-hidden pr-4";

// Tighter title-to-subtitle gap for the same 4 dashboard subpages — a scoped copy of
// appSectionTitleWrapClass (not a shared-token edit) so the unrelated device-modal
// SectionTitle.tsx keeps its own larger spacing untouched.
export const dashPageTitleWrapClass = "mb-2 flex items-center sm:mb-2.5 md:mb-3";

// Shared section head ("Actions", "Popular Games", "Virtual Gifts", "For You Two").
export const dashSectionHeadClass = "mb-3 flex items-baseline justify-between";

export const dashSectionHeadTitleClass = "m-0 text-base font-bold text-dashText";

export const dashSectionHeadLinkClass =
  "bg-secondary bg-clip-text text-[12.5px] font-semibold text-transparent transition-[filter] duration-150 hover:brightness-125";

// Actions — a row of cards carrying a coloured icon and a title, nothing else.
//
// They used to carry a line of description too, and everything awkward about this row
// came from it: the tile had to stack the icon above the text in the middle of the width
// range, the title had to truncate so the description kept its second line, and the
// arrow had to hide below 1700px to buy the copy 22px. One line of content removes all
// three rules — the tile is a single row at every width now.
export const dashActionsGridClass =
  "grid grid-cols-1 gap-3 min-[560px]:grid-cols-2 min-[900px]:grid-cols-3 min-[1240px]:grid-cols-4";

/**
 * Each tile carries its action's colour in a `--tile-rgb` custom property, set inline from
 * ACTION_THEMES in SourceSelection. That is what lets one shared class string tint a
 * border, a glow, an icon shadow and an arrow per action without four hardcoded variants
 * of every rule.
 *
 * Roomier than it was (px-3.5/gap-2.5, was px-3/gap-2): the tight chrome existed to buy
 * headroom for "Join with a Code" at five across, and that tile has since moved to the
 * home rail. Four across, there is width to spare.
 *
 * At rest the tiles stay quiet — a hairline border and the flat surface, so the coloured
 * icons still do the scanning work. The colour only arrives on hover, on the one tile
 * being considered, rather than four tinted slabs competing at once.
 */
export const dashActionTileClass =
  "group relative isolate flex items-center gap-2.5 overflow-hidden rounded-dashMd border border-white/[0.055] bg-dashSurface px-3.5 py-3 text-left " +
  "transition-[transform,border-color,box-shadow,background-color] duration-200 " +
  "hover:-translate-y-px hover:border-[rgb(var(--tile-rgb)/0.42)] hover:bg-white/[0.035] " +
  "hover:shadow-[0_10px_26px_-10px_rgb(var(--tile-rgb)/0.5)] " +
  "active:translate-y-0 active:duration-75";

// The wash behind the icon, in the action's hue. Sized and placed to bloom out of the icon
// rather than to light the whole tile, which at this size reads as a colour fill and
// fights the label for contrast.
export const dashActionTileGlowClass =
  "pointer-events-none absolute inset-0 z-0 opacity-0 transition-opacity duration-300 " +
  "bg-[radial-gradient(130px_64px_at_14%_50%,rgb(var(--tile-rgb)/0.20),transparent_72%)] " +
  "group-hover:opacity-100";

/**
 * A solid colour, not a tint.
 *
 * Each action gets its own, so the row is scannable by colour before a word of it is
 * read — which is the whole reason this shape beats four identical grey tiles.
 *
 * The drop shadow is the icon's own colour rather than black, so the chip reads as lit
 * instead of cut out, and it deepens on hover along with everything else.
 */
export const dashActionIconClass =
  "relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] text-white " +
  "shadow-[0_4px_14px_-2px_rgb(var(--tile-rgb)/0.55)] transition-shadow duration-200 " +
  "group-hover:shadow-[0_6px_18px_-2px_rgb(var(--tile-rgb)/0.75)]";

// Two lines, not `truncate`: in Portuguese "share screen" and "share file" start with the same
// long word, so cut to one line both tiles read "Comparti…". Two lines at this size are no
// taller than the h-8 icon, so a wrapped title does not make its tile taller than the others.
export const dashActionLabelClass =
  "relative z-10 line-clamp-2 min-w-0 flex-1 text-[12.5px] font-bold leading-tight text-dashText";

// Fills the space to the right of the label — which four across is considerable — and says
// the tile goes somewhere, which all four of them do. Dim and still at rest so the row is
// not four arrows demanding attention; it colours and steps outward on hover. It steps aside
// where the row has just gone four across, the narrowest the tiles get, so long words fit.
export const dashActionArrowClass =
  "relative z-10 shrink-0 text-[14px] text-white/20 min-[1240px]:max-[1399px]:hidden rtl:-scale-x-100 " +
  "transition-[color,transform] duration-200 " +
  "group-hover:translate-x-px group-hover:-translate-y-px group-hover:text-[rgb(var(--tile-rgb))]";

/**
 * Join-by-code as a cell in the Actions row rather than a bar of its own.
 *
 * This is the narrow-screen shape. Above 1080px the home rail has room for the illustrated
 * JoinRoomCard, with its field always open; below that there is no rail, and a card with
 * artwork would be a banner sitting in the middle of a list of one-tap shortcuts. So the
 * tile comes back: idle it looks exactly like its neighbours, and it swaps to the field
 * when pressed — which is also the honest interaction, since nobody types a room code by
 * accident.
 *
 * Borrows dashActionTileClass wholesale so the two can never drift apart visually. That
 * brings the --tile-rgb hover treatment with it; SourceSelection sets the property on this
 * tile too, in the same green the icon uses.
 */
export const dashJoinTileClass = `${dashActionTileClass} w-full`;

// Matches the tile's px-3.5 py-3 and the h-8 icon inside it, so the cell does not change
// height when it swaps from the idle button to this form.
export const dashJoinOpenClass =
  "flex w-full items-center gap-2 rounded-dashMd border border-pink-600/40 bg-dashSurface px-3.5 py-3";

// The join cell only exists while there is no rail to hold JoinRoomCard. Same 1080px
// boundary as dashHomeGridClass — above it the card is the one and only join surface.
export const dashJoinMobileCellClass = "min-[1081px]:hidden";


export const dashJoinSubmitIconClass =
  "flex h-7 w-7 shrink-0 items-center justify-center rounded-[9px] bg-secondary text-white transition-opacity duration-150 disabled:cursor-not-allowed disabled:opacity-40";

// Fixed height shared by the input wrap and the submit button below, so the two are
// guaranteed the same height regardless of each element's own line-height/font
// (padding alone doesn't guarantee that — an <input>'s intrinsic line box and a
// <button>'s text don't necessarily render the same height at equal padding).
const dashJoinTileControlHeightClass = "h-7";

// The visible input surface: a wrapper div carries the background, because Input's
// variant="raw" always adds its own bg-transparent — putting a background straight on
// the <input> would fight that class for the same CSS property with no reliable winner
// (see feedback_portaled_modal_dismiss_bug for the same class of bug elsewhere).
export const dashJoinTileInputWrapClass =
  `flex min-w-0 flex-1 items-center ${dashJoinTileControlHeightClass} rounded-[9px] bg-dashSurfaceAlt px-2.5`;

export const dashJoinTileInputClass =
  "w-full text-[12px] tracking-[0.03em] text-dashText tabular-nums placeholder:text-dashTextMute placeholder:tracking-normal";

// Popular Games preview grid on the dashboard home — four across, two on a phone.
export const dashGamesGridClass =
  "grid grid-cols-2 gap-3.5 min-[901px]:grid-cols-4";

/**
 * The /games catalogue grid. auto-fit with a capped track grids a full catalogue evenly
 * without having to count items, and `justify-start` keeps the first card on the same
 * left edge every other dashboard route starts from.
 *
 * The cap is the size of the card itself. 320px (the original) made three games fill a
 * laptop's whole content column; 200px was legible but read as a thumbnail strip. 260px
 * on a laptop (13"–15", a ~1230px content column) fits four across at a size where the
 * cover art and the badges over it are both properly readable, and the 1700px step lets
 * a real desktop monitor take it to 300px.
 */
export const dashGamesCatalogGridClass =
  "grid justify-start gap-4 [grid-template-columns:repeat(auto-fit,minmax(160px,1fr))] min-[560px]:[grid-template-columns:repeat(auto-fit,minmax(215px,260px))] min-[1700px]:[grid-template-columns:repeat(auto-fit,minmax(240px,300px))]";

// A lighter hairline than the shared dashBorder (8%): these cards sit in an open grid
// with nothing between them, so the outline is only there to close the shape — at 8% it
// drew a box around every card and the page read as a table.
// flex h-full flex-col: the grid already stretches every card in a row to the tallest
// one, but a plain block card spends that extra height as dead space under the button.
// As a column the meta block can claim it instead, which is what puts every card's CTA
// on one line regardless of how long its description runs.
export const dashGameCardClass =
  "group flex h-full flex-col overflow-hidden rounded-dashMd border border-white/[0.045] bg-dashSurface text-left transition-[opacity,border-color] duration-200 hover:border-white/10 disabled:cursor-not-allowed disabled:opacity-60";

export const dashGameCardCoverClass =
  "relative flex w-full items-center justify-center overflow-hidden bg-dashSurfaceAlt";

// A ratio rather than a fixed height, so covers keep their shape as the grid tracks
// resize. Rows still line up: every track in a row is the same width, so a shared
// ratio makes every cover the same height too.
//
// One ratio for both surfaces on purpose: the catalogue used to run 4/3 because its
// cards were much wider than the home strip's, and now that they are the same width a
// second ratio would only make the same game look like two different objects.
export const dashGameCardCoverRatioClass = "aspect-[16/10]";

// Scaling on hover is the only motion here, and it is on the image rather than the
// card so a grid of them never shifts its neighbours.
export const dashGameCardCoverImgClass =
  "h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]";

export const dashGameCardMetaClass = "flex flex-1 flex-col px-4 pb-4 pt-3.5";

export const dashGameCardNameClass = "truncate text-[14px] font-bold text-dashText";

export const dashGameCardSubClass = "mt-1 text-[11.5px] text-dashTextMute";

/**
 * Two lines, always — the block is the card's only variable-height part.
 *
 * min-h reserves the second line even for a one-line description, so a short game and a
 * long one put their button at the same y. `leading-[1.5]` is a ratio, so 12px text is
 * exactly 18px a line in any rendering font and 36px is exactly two of them.
 *
 * flex-1 on top of that: when a row's tallest card sets the height, this is the box that
 * absorbs the surplus, keeping the button pinned to the bottom rather than floating with
 * dead space beneath it.
 */
export const dashGameCardDescClass =
  "mt-1.5 min-h-[36px] flex-1 line-clamp-2 text-[12px] leading-[1.5] text-dashTextMute";

/**
 * The card's facts, over the head of the cover rather than in a row under the copy.
 *
 * They were two full-width pills ("2 players", "Turn-based") stacked between the
 * description and the CTA, which is most of a card's height spent on two words each. As
 * an overlay they cost the card nothing, and the copy below is just title, line, button.
 *
 * One spanning row rather than a pill absolutely positioned in each corner: the info
 * group and the premium pill share the top of the cover, and two independent absolutes
 * would sit on top of each other on a card too narrow for the pair.
 *
 * inset-x-4 is the same 16px the meta block below uses, so the pills, the title and the
 * description all hang off one left margin down the whole card.
 */
export const dashGameCardOverlayRowClass =
  "absolute inset-x-4 top-3 flex items-start justify-between gap-2";

export const dashGameCardOverlayBadgeGroupClass =
  "flex min-w-0 flex-wrap items-center gap-1.5";

// No outline, and a light wash rather than a dark scrim — the blur is what carries
// legibility over bright artwork, so the tint itself can stay barely there.
export const dashGameCardBadgeClass =
  "inline-flex items-center gap-1.5 rounded-full bg-white/[0.07] px-2.5 py-1.5 text-[10px] font-medium leading-none text-white backdrop-blur-md";

// Same pill, pushed to the far end of the row above by its justify-between.
export const dashGameCardPremiumBadgeClass =
  "inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white/[0.07] px-2.5 py-1.5 text-[10px] font-medium leading-none text-amber-200 backdrop-blur-md";

// A span, not a button: the whole card is the button, and nesting one inside another
// is invalid HTML that browsers resolve by dropping the outer click target.
//
// dashSm (10px) rather than a pill: it sits inside a dashMd (14px) card, and a nested
// corner has to be tighter than the one containing it or the two fight each other.
export const dashGameCardCtaClass =
  "mt-3.5 inline-flex w-full items-center justify-center gap-1.5 rounded-dashSm bg-secondary px-3 py-2.5 text-[12px] font-bold text-white";

// Right rail panel (For You Two — the only rail panel; Virtual Gifts was removed, no
// real feature backs it).
// Home rail's join-by-code card, built like the sidebar's cozy card (dashCozyCardClass
// above): art bleeding to the card's edges, copy underneath it rather than over it, and no
// panel background — the artwork IS the surface. Its own tokens rather than reuse, because
// the two differ in the ways that matter: this art is landscape and fully in frame, the
// tint below follows its indigo/violet rather than the sidebar's rose, and this card ends
// in a form row instead of a caption.
export const dashJoinCardClass = "flex shrink-0 flex-col overflow-hidden rounded-2xl";

// aspect-[3/2] matches the source file exactly, so the whole illustration is shown and
// object-cover never actually crops — the couple and the code board stay centred at every
// rail width. The gradient is what the art loads over: the file sits behind a CDN, and an
// empty box at the top of the rail reads as broken.
export const dashJoinCardArtClass =
  "relative aspect-[3/2] overflow-hidden bg-[radial-gradient(170px_120px_at_50%_20%,rgba(139,92,246,0.45),transparent_70%),radial-gradient(190px_130px_at_15%_70%,rgba(219,39,119,0.3),transparent_70%),linear-gradient(135deg,#221443_0%,#180e2b_45%,#110a1c_100%)]";

export const dashJoinCardImgClass = "absolute inset-0 h-full w-full object-cover";

// Same trick as dashCozyScrimClass, tuned to this art's indigo instead of the sidebar's
// rose: a short fade at the foot of the picture so it settles into the copy rather than
// ending on a hard line.
export const dashJoinCardScrimClass =
  "pointer-events-none absolute inset-x-0 bottom-0 h-[38%] bg-[linear-gradient(to_bottom,transparent_0%,rgba(18,11,32,0.92)_100%)]";

// Picks up the scrim's tone and fades it out over the copy, so the block below reads as
// the image's own bottom edge continuing instead of a separate box under it.
export const dashJoinCardCopyClass =
  "bg-[linear-gradient(180deg,rgba(18,11,32,0.55)_0%,transparent_65%)] px-3.5 pb-3.5 pt-3";

export const dashJoinCardTitleClass = "m-0 text-[14px] font-bold leading-[1.35] text-white";

export const dashJoinCardDescriptionClass = "mt-1.5 text-[11.5px] leading-[1.5] text-white/70";

// The field and its submit button, sharing one row the full width of the card — the CTA
// slot, where the sidebar's version of this card has its Upgrade button.
export const dashJoinCardFormClass = "mt-3 flex items-center gap-2";

/**
 * The same content choices as the side panel's toolbar, sized for the room's empty state.
 *
 * The panel's toolbar is built for a 272px column — 10px labels, 14px icons — and dropped
 * into the middle of an empty player it reads as four afterthoughts in a large dark space.
 * These are the same buttons and the same handlers, given the room the surface has.
 *
 * Deliberately the home Actions row's language (dashActionTileClass): a coloured chip, a
 * bold label, a hairline border that warms on hover. Someone who just came from the
 * dashboard is choosing between the same four things, and they should look the same.
 */
/**
 * How many columns a grid of content choices uses, from how many choices there are.
 *
 * Driven by the count rather than the viewport alone, because the count is not constant:
 * Screen Share drops out on mobile (the capture API does not exist there), so the same
 * grid holds four on a desktop and three on a phone. Any fixed number leaves an orphan on
 * one of them — three in a two-column grid is 2+1, four in a three-column grid is 3+1.
 *
 * Three or fewer go on one row. Four go 2x2 rather than 4x1: at phone width four columns
 * gives each tile about 80px, which is narrower than the labels.
 *
 * The class strings are written out in full because Tailwind reads them from this source —
 * a built-up `grid-cols-${n}` would never be generated.
 */
export function choiceGridColumnsClass(count: number): string {
  if (count <= 1) return "grid-cols-1";
  if (count === 2) return "grid-cols-2";
  if (count === 3) return "grid-cols-3";
  return "grid-cols-2";
}

/**
 * The same grid once there is width for one row, whatever the count. Used by the player's
 * empty state, which has a whole surface; the side panel is narrow at every viewport and
 * stays on the count-driven layout above.
 *
 * 1280px, not the md breakpoint this started on, because the viewport is a poor proxy for
 * the space this grid actually gets: the player surface is the viewport minus the sidebar
 * minus the side panel. On a 1024px laptop with the panel open that leaves about 450px,
 * where four columns is 90px a tile — narrower than the labels. At 1280 the same
 * subtraction leaves roughly 710px, which is comfortable.
 */
export function choiceGridWideColumnsClass(count: number): string {
  if (count <= 1) return "min-[1280px]:grid-cols-1";
  if (count === 2) return "min-[1280px]:grid-cols-2";
  if (count === 3) return "min-[1280px]:grid-cols-3";
  return "min-[1280px]:grid-cols-4 md:[@container(min-width:560px)]:grid-cols-4";
}

// Column count comes from choiceGridColumnsClass / choiceGridWideColumnsClass — see above.
export const roomEmptyChoiceGridClass = "grid w-full gap-2.5 sm:gap-3";


export const roomEmptyChoiceClass =
  "group relative flex flex-col items-center justify-center gap-2 overflow-hidden rounded-dashMd border border-white/[0.06] bg-white/[0.02] px-2 py-4 text-center " +
  "md:gap-3 md:rounded-[22px] md:border-0 md:bg-white/[0.06] md:py-6 md:hover:bg-white/[0.1] " +
  "transition-[transform,border-color,background-color] duration-200 " +
  "hover:-translate-y-px hover:border-white/15 hover:bg-white/[0.05] " +
  "active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50";

export const roomEmptyChoiceIconClass =
  "flex h-10 w-10 items-center justify-center rounded-[12px] bg-white/[0.05] transition-colors duration-200 group-hover:bg-white/[0.08] " +
  "md:h-7 md:w-7 md:bg-transparent md:group-hover:bg-transparent md:[&_svg]:h-[26px] md:[&_svg]:w-[26px]";

// Deliberately NOT whitespace-nowrap. The labels were breaking in two because the grid
// was trapped in a 360px column (see .sp-content--wide), and nowrap turned that wrap into
// a clip — "hare Scree" — which is worse. With the column fixed there is room for one
// line at every real width; if some future layout is tighter than that, a second line is
// a better failure than losing the text.
export const roomEmptyChoiceLabelClass =
  "text-[12.5px] font-bold leading-tight text-white/90 md:text-[15px]";

// ---------------------------------------------------------------------------
// "Change content", the room's window for everything it can play.
//   computer: a list on the left, the section beside it
//   tablet:   the same window with the sections as tabs on top
//   phone:    a sheet that opens right under the 16:9 film and leaves it in sight.
//             On short screens there is no room under the film, so it covers most of it.
//   sideways: a phone on its side keeps only the tabs, the steps and the buttons.
// ---------------------------------------------------------------------------

export const roomContentOverlayClass =
  "!bg-[rgba(9,8,12,0.55)] !backdrop-blur-none max-md:!items-end max-md:!bg-black/20 max-md:!p-0";

export const roomContentPanelClass =
  "relative flex h-[min(780px,calc(100dvh-32px))] w-full max-w-[720px] flex-col overflow-hidden !rounded-[28px] !bg-[#141117] text-dashText !shadow-[0_30px_80px_rgba(0,0,0,0.5)] " +
  "lg:h-[min(640px,calc(100dvh-32px))] lg:max-w-[1120px] " +
  "max-md:h-[max(calc(100dvh-56.25vw),min(592px,calc(100dvh-48px)))] max-md:!max-w-none max-md:!rounded-b-none max-md:!rounded-t-[24px]";

export const roomContentNavClass =
  "flex shrink-0 flex-col gap-2.5 px-4 pb-3.5 pt-3 lg:w-[216px] lg:gap-0 lg:bg-white/[0.03] lg:px-3.5 lg:py-[22px] [@media(max-height:480px)]:max-lg:pe-[68px]";

export const roomContentNavButtonClass =
  "flex h-[60px] min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-[15px] px-1 text-[13px] font-semibold transition-colors duration-200 " +
  "lg:h-[50px] lg:flex-none lg:flex-row lg:justify-start lg:gap-3.5 lg:px-4 lg:text-[15px] [@media(max-height:480px)]:max-lg:h-10 [@media(max-height:480px)]:max-lg:flex-row [@media(max-height:480px)]:max-lg:gap-2";

export const roomContentCloseClass =
  "absolute end-4 top-3 z-30 flex h-10 w-10 items-center justify-center rounded-full bg-[#2a262e] text-lg text-dashText transition-colors duration-200 hover:bg-[#3a3540] lg:end-6 lg:top-6 lg:h-11 lg:w-11";

export const roomContentHeadingClass = "text-balance text-[22px] font-bold leading-tight text-dashText lg:text-[28px]";

export const roomContentStepClass =
  "flex w-full flex-col items-center gap-1.5 rounded-[15px] px-1 py-2.5 text-center text-[13px] font-semibold leading-tight transition-colors duration-200 " +
  "max-lg:h-full lg:min-h-[58px] lg:flex-row lg:gap-3.5 lg:px-4 lg:text-start lg:text-base";

export const roomContentStepNumberClass =
  "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors duration-200 lg:h-7 lg:w-7 lg:text-sm";

export const roomContentPictureClass =
  "relative min-h-[130px] w-full flex-1 overflow-hidden rounded-[20px] bg-dashSurfaceAlt max-lg:max-h-[420px] md:max-lg:mx-auto md:max-lg:max-w-[500px] [@media(max-height:480px)]:max-lg:hidden lg:min-h-0 lg:w-auto";

/** The buttons under a preview: half a phone each, their own width on a computer. */
export const roomContentFooterButtonClass = "!h-14 min-w-0 flex-1 !px-3 text-center leading-tight lg:!h-12 lg:flex-none lg:!px-5";

// YouTube's part of the window. VideoCard and the /youtube page keep their own yt* styles.
export const roomContentSearchClass =
  "flex h-12 items-center gap-3 rounded-[15px] bg-white/[0.075] px-4 text-dashTextDim transition-colors focus-within:bg-white/[0.1] lg:h-[46px] lg:me-[60px]";

export const roomContentChipClass =
  "h-9 shrink-0 whitespace-nowrap rounded-[11px] px-[15px] text-sm font-semibold transition-colors duration-150";

export const roomContentVideoGridClass = "grid grid-cols-2 gap-x-3 gap-y-4 md:grid-cols-3 lg:gap-x-4 lg:gap-y-5";

export const roomContentQueueBarClass =
  "flex shrink-0 items-center gap-3 bg-[#1d1921] px-4 pb-6 pt-3 lg:px-7 lg:py-3.5";

// ---------------------------------------------------------------------------
// Panel room-actions card — what you can do in this room, above the chat.
// ---------------------------------------------------------------------------

/**
 * One card holding the two things a room can do that are not chatting: change what is
 * playing, and start a call.
 *
 * One row, not two. Stacked with a rule between them they cost the panel a third of its
 * height before a single message — and the panel is mostly chat. Change takes the width
 * that is left and the call buttons keep their own size, so the row compresses by
 * shortening the button rather than wrapping.
 *
 * The call's title and hint are dropped for a host, who has the Change button in their
 * place and does not need two phone icons explained. A guest has no Change button, so the
 * copy stays for them and the row reads as it always did.
 */
/**
 * The same surface as the audio-call button sitting next to it — `bg-white/[0.08]` over a
 * `ring-1 ring-white/10` — so the row reads as one family of controls instead of three
 * unrelated things that happen to be adjacent.
 *
 * That leaves exactly one accent in the row: the green video button. Which is the point.
 * A brand gradient here fought that green for attention, and a rose-tinted tile just moved
 * the fight somewhere quieter; matching the neutral surface ends it, and the only colour
 * left is on the icon.
 */
// The one bit of colour it keeps, and the same trick every tile below uses: the meaning
// lives in the icon, not in the fill.
export const panelRoomActionsAddIconClass =
  "shrink-0 text-rose-300 transition-colors duration-200 group-hover:text-rose-200";

/** Mic and camera on a phone while nobody shows their face: one row, no card, so the chat keeps the space. */
export const panelRoomActionsMobileRowClass =
  "flex items-center gap-1.5 rounded-full bg-white/[0.04] p-1 ring-1 ring-inset ring-white/[0.07] max-room:landscape:justify-center";

/** "Change content" in the Playlist tab on a phone (on a computer it is in the top bar). */
export const panelPlaylistChangeClass =
  "group inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-white/[0.1] px-3.5 text-[13px] font-bold text-white/95 " +
  "transition-colors duration-200 hover:bg-white/[0.16] room:hidden";

// ---- Mic, camera and faces on a phone (PanelCallSection) ----
// Faces first, buttons under them, everywhere. Held sideways the
// bars stand at the side, because a sideways phone has width to spare and no height.
export const phoneTalkClass: Record<"panel" | "film" | "game", string> = {
  panel: "relative flex shrink-0 flex-col gap-2 px-1 pb-2",
  film: "relative flex shrink-0 flex-col gap-2 max-room:landscape:h-full max-room:landscape:justify-center",
  game: "relative flex shrink-0 flex-col gap-2 max-room:landscape:h-full max-room:landscape:items-center",
};
/** Two share the whole width. A group shares one lower line, and scrolls from five on. */
export const phoneFacesClass = (count: number, inPanel: boolean) =>
  `flex min-w-0 shrink-0 justify-center gap-1 ${count > 4 ? "!justify-start overflow-x-auto scrollbar-hide" : ""} ` +
  (inPanel ? "" : "max-room:landscape:w-[144px] max-room:landscape:min-h-0 max-room:landscape:flex-col max-room:landscape:!justify-start max-room:landscape:overflow-y-auto max-room:landscape:overflow-x-hidden");
export const phoneFaceClass = (count: number, inPanel: boolean) =>
  `${count === 1 ? "aspect-video h-[116px] max-room:landscape:h-[80px] md:h-[17dvh]" : count === 2 ? "h-[108px] min-w-0 flex-1 md:aspect-video md:h-[17dvh] md:flex-none" : count <= 4 ? "h-[84px] min-w-0 flex-1 md:h-[14dvh]" : "h-[84px] w-[84px] shrink-0 md:h-[14dvh] md:w-[14dvh]"} ` +
  (inPanel ? "" : "max-room:landscape:aspect-video max-room:landscape:!h-auto max-room:landscape:w-full max-room:landscape:flex-none");
/** Mic and camera under the faces: small, with a finger-sized reach around them. */
export const phoneFacesButtonsClass = "flex items-center justify-center gap-2.5";
export const phoneTalkButtonClass = "relative h-8 w-8 before:absolute before:-inset-[5px] before:content-['']";
export const phoneGameFieldClass =
  "flex h-12 min-w-0 flex-1 items-center rounded-full bg-white/[0.12] pe-2 ps-4 " +
  "max-room:landscape:w-12 max-room:landscape:flex-none max-room:landscape:p-0";

/** Everything of the panel that a hidden panel or the keyboard leaves away, still mounted. */
export const phonePanelBarClass: Record<"film" | "game", string> = {
  film: "w-full shrink-0 max-room:landscape:h-full max-room:landscape:w-[168px]",
  game: "w-full shrink-0 max-room:landscape:h-full max-room:landscape:w-auto max-room:landscape:max-w-[168px]",
};

/** Sideways, an open chat stands next to the film. */
export const phoneSidePanelClass = "max-room:landscape:!h-full max-room:landscape:!w-[310px] max-room:landscape:!flex-none";

// ---- The bar over a game on a phone (PhoneGameBar) ----
export const phoneGameBarClass = "relative z-10 flex h-[52px] shrink-0 items-center gap-2 px-2.5";
export const phoneGameBarButtonClass =
  "inline-flex h-10 w-9 shrink-0 items-center justify-center rounded-full text-white/85 transition-colors active:bg-white/[0.12] " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-300/70";

/**
 * The room panel as a bottom sheet over a game, on phones.
 *
 * A game fills its surface and is square-ish; the panel below it is a chat log that wants
 * height. Sharing one column gave the board about a quarter of the screen and made every
 * game unplayable on a phone. So on mobile, in an activity room, the panel stops being a
 * row of the layout and becomes a sheet: the game keeps the whole viewport, and the panel
 * slides up over it when asked and back down when not.
 *
 * Only below md. On a desktop the panel is a side column beside the game and none of this
 * applies — hence every class here being max-md:.
 */
export const roomPanelSheetClass =
  "max-room:absolute max-room:inset-x-0 max-room:bottom-0 max-room:z-50 max-room:h-[72vh] max-room:max-h-full " +
  "max-room:landscape:start-auto max-room:landscape:h-full max-room:landscape:w-[340px] max-room:landscape:rounded-none " +
  "max-room:rounded-t-2xl max-room:border-t max-room:border-white/10 " +
  "max-room:bg-[rgba(12,10,14,0.97)] max-room:backdrop-blur-xl max-room:shadow-[0_-18px_40px_rgba(0,0,0,0.5)]";

// The grab bar at the top of the sheet. A visible affordance rather than a bare edge,
// because the sheet covers the board and needs an obvious way back to it.
export const roomPanelSheetHandleClass =
  "flex w-full shrink-0 items-center justify-center pb-1 pt-3 room:hidden";

export const roomPanelSheetGripClass = "h-1 w-10 rounded-full bg-white/25";

// ---------------------------------------------------------------------------
// In-room game picker — the catalogue in a modal, for starting a game without
// leaving the room.
// ---------------------------------------------------------------------------

// Wider than the confirm-style modals: this holds real cards with cover art, and the
// grid below needs at least two columns to read as a catalogue rather than a list.
export const gamePickerPanelClass =
  "max-w-2xl overflow-hidden rounded-dashLg border border-white/[0.07] bg-dashSurface";

// The list scrolls, the header does not — a host part-way down the catalogue should not
// have to scroll back up to close it.
export const gamePickerScrollClass =
  "max-h-[min(58vh,420px)] overflow-y-auto px-4 pb-4 pt-1";

export const gamePickerGridClass = "grid grid-cols-2 gap-3 sm:grid-cols-3";

export const dashPanelClass = "rounded-dashLg bg-dashSurface p-3.5";

export const dashProductRowClass = "flex items-center gap-2.5 px-0.5 py-2";

export const dashProductThumbClass =
  "h-10 w-10 shrink-0 overflow-hidden rounded-[10px] bg-dashSurfaceAlt";

export const dashProductThumbImgClass = "h-full w-full object-cover";

// min-w-0 is required here: a flex item's default min-width is auto (content size), so
// without it a long product name pushes the row wider instead of truncating, and the
// link icon gets shoved out of its fixed position on the right.
export const dashProductTextColClass = "min-w-0 flex-1";

export const dashProductNameClass = "line-clamp-1 text-[12.5px] font-semibold leading-[1.3] text-dashText";

export const dashProductPriceClass = "text-[11px] tabular-nums text-dashTextMute";

export const dashProductLinkClass =
  "ml-auto flex shrink-0 items-center gap-[3px] whitespace-nowrap text-[11px] font-semibold text-pink-600 transition-colors duration-150 hover:text-fuchsia-500";

// ---------------------------------------------------------------------------
// Profile Settings page (movmash_mockup_local.html #pageProfile) — 2-column
// Profile / Language layout, restyled to the flat dash* system.
// ---------------------------------------------------------------------------

// Opt-in large variant for SidebarAvatarChip — the sidebar's own 34px/26px chips are too
// small for a page-level "Profile picture" row. Sized one notch down from the mockup's
// literal 56px per owner feedback ("bi tık küçült").
export const dashAvatarChipLargeClass =
  "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-secondary text-base font-bold text-white";

export const dashSettingsSectionLabelClass =
  "text-[11.5px] font-bold uppercase tracking-[0.05em] text-dashTextMute";

export const dashSettingsFieldLabelClass = "text-[12.5px] font-semibold text-dashTextDim";

// Background lives on this wrapper, not the <input> itself — same reasoning as
// dashJoinTileInputWrapClass (Input's variant="raw" always adds its
// own bg-transparent, which would fight a bg-* class on the input for the same property).
export const dashSettingsFieldWrapClass =
  "flex h-10 w-full items-center rounded-[9px] bg-dashSurfaceAlt px-3 focus-within:outline focus-within:outline-2 focus-within:outline-pink-600/55";

export const dashSettingsFieldInputClass =
  "w-full min-w-0 bg-transparent text-[13.5px] text-dashText placeholder:text-dashTextMute";

export const dashSettingsFieldStaticClass =
  "flex h-10 w-full items-center rounded-[9px] bg-dashSurfaceAlt px-3 text-[13.5px] text-dashTextMute";

export const dashSettingsSaveButtonClass = dashPrimaryButtonClass;

// Language row reuses the sidebar popover's own row shape for visual consistency; active
// state reuses the same brand-gradient wash as active nav items (dashNavItemActiveClass).
export const dashLanguageRowActiveClass =
  "text-dashText bg-[linear-gradient(100deg,rgba(225,29,72,0.28),rgba(219,39,119,0.24),rgba(192,38,211,0.22))]";

// ---------------------------------------------------------------------------
// YouTube browse page. The card follows YouTube's own arrangement — 16:9 thumbnail,
// duration in the corner, avatar beside a two-line title — because that is the layout
// people read without being taught.
// ---------------------------------------------------------------------------

export const ytPageWrapClass = "flex h-full min-h-0 flex-col";

/**
 * The page ground, as a literal.
 *
 * The dashboard shell has no background token of its own — it sits on the app body — but
 * a sticky toolbar and a ring offset both need an actual colour to sit on, or they show
 * whatever scrolls underneath.
 */
export const ytGroundClass = "bg-[#0b0a0d]";

// Sticky, because the search box and the category you are browsing are the two things
// you reach for *after* scrolling, and a toolbar that scrolls away makes you scroll back.
export const ytToolbarClass =
  "sticky top-0 z-20 -mx-1 flex flex-col gap-3 bg-[rgba(11,10,13,0.94)] px-1 pb-4 pt-1 backdrop-blur-xl";

export const ytToolbarTopRowClass =
  "flex flex-col gap-3 min-[900px]:flex-row min-[900px]:items-center min-[900px]:justify-between";

export const ytToolbarTitleWrapClass = "flex shrink-0 items-center";

export const ytSectionHeadClass =
  "mb-4 text-[15px] font-semibold tracking-tight text-white/88";

export const ytSearchWrapClass =
  "flex h-11 w-full max-w-xl items-center gap-2.5 rounded-full bg-white/[0.045] px-4 transition-colors duration-150 focus-within:bg-white/[0.075] min-[900px]:max-w-[560px]";

export const ytSearchInputClass =
  "w-full bg-transparent text-[14px] text-white/88 placeholder:text-white/34 focus:outline-none";

// A single scrolling row, like YouTube's. Wrapping them would push the grid below the
// fold on a laptop the moment a region has twenty categories.
export const ytChipRowClass =
  "flex gap-2 overflow-x-auto pb-1 scrollbar-hide [scrollbar-width:none]";

export const ytChipClass =
  "shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors duration-150";

export const ytChipActiveClass = "bg-white text-black";

export const ytChipIdleClass = "bg-white/[0.07] text-white/78 hover:bg-white/[0.12]";

export const ytGridClass =
  "grid gap-x-4 gap-y-7 [grid-template-columns:repeat(auto-fill,minmax(260px,1fr))]";

export const ytCardClass =
  "group relative flex w-full flex-col text-left transition-opacity duration-150";

export const ytCardThumbClass =
  "relative aspect-video w-full overflow-hidden rounded-xl bg-white/[0.05]";

export const ytCardThumbImgClass =
  "h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]";

export const ytCardDurationClass =
  "absolute bottom-1.5 right-1.5 rounded bg-black/80 px-1.5 py-0.5 text-[11.5px] font-medium tabular-nums text-white";

export const ytCardLiveClass =
  "absolute bottom-1.5 right-1.5 rounded bg-red-600 px-1.5 py-0.5 text-[10.5px] font-bold tracking-wide text-white";

export const ytCardAvatarClass = "h-9 w-9 shrink-0 overflow-hidden rounded-full object-cover";

// Two lines, then ellipsis — the same clamp YouTube uses, and the reason a grid of
// cards keeps its rows aligned however long the titles are.
export const ytCardTitleClass =
  "line-clamp-2 text-[14px] font-semibold leading-[1.35] text-white/92";

export const ytCardChannelClass = "mt-1 truncate text-[12.5px] text-white/48";

export const ytCardMetaClass = "text-[12.5px] text-white/48";

export const ytSkeletonThumbClass = "aspect-video w-full rounded-xl bg-white/[0.05]";

export const ytEmptyClass = "py-20 text-center text-[13.5px] text-white/42";

// --- selection ---------------------------------------------------------------

/**
 * A ring around the whole card rather than a tick in a corner. Picking videos is the
 * point of this page, so what is in the queue has to be readable across a grid of
 * twenty-four at a glance, not found by inspecting each one.
 */
export const ytCardSelectedClass = "ring-2 ring-pink-500 ring-offset-[3px] ring-offset-[#0b0a0d]";

/** The queue position, not a tick — order is what a playlist is. */
export const ytCardPositionClass =
  "absolute left-2 top-2 flex h-7 min-w-7 items-center justify-center rounded-full bg-pink-600 px-2 text-[12.5px] font-bold tabular-nums text-white shadow-lg";

export const ytCardAddClass =
  "absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-white opacity-0 backdrop-blur-sm transition-opacity duration-150 group-hover:opacity-100";

/**
 * The queue bar. Sticky to the foot of the scroll area rather than fixed to the window,
 * so it sits inside the page's own column and never covers the sidebar.
 */
export const ytQueueBarClass =
  "sticky bottom-0 z-30 -mx-1 mt-6 flex flex-wrap items-center gap-3 border-t border-white/[0.06] bg-[rgba(16,14,19,0.96)] px-4 py-3 backdrop-blur-xl";

export const ytQueueStripClass = "flex flex-1 items-center gap-1.5 overflow-x-auto scrollbar-hide";

export const ytQueueThumbClass =
  "group/thumb relative h-9 w-16 shrink-0 overflow-hidden rounded-md bg-white/[0.06]";

export const ytQueueThumbRemoveClass =
  "absolute inset-0 flex items-center justify-center bg-black/65 text-white opacity-0 transition-opacity duration-150 group-hover/thumb:opacity-100";

export const ytQueueCountClass = "shrink-0 text-[13px] font-medium text-white/70 tabular-nums";

export const ytQueueClearClass =
  "shrink-0 rounded-full px-3 py-2 text-[13px] font-medium text-white/55 transition-colors duration-150 hover:bg-white/[0.06] hover:text-white/85";

// ---------------------------------------------------------------------------
// Game guides — the reading strip under the catalogue on /games
// ---------------------------------------------------------------------------

// The guides reuse dashGamesCatalogGridClass rather than defining their own grid: a
// wider grid was tried first and it left the two rows with different right edges, so a
// guide no longer looked like it belonged to the game above it.

// Mirrors dashGameCardClass so a guide and a game read as the same kind of object, minus
// the disabled states — a link is never busy.
export const dashGuideCardClass =
  "group flex h-full flex-col overflow-hidden rounded-dashMd border border-white/[0.045] bg-dashSurface text-left transition-[border-color] duration-200 hover:border-white/10";

export const dashGuideCardCoverClass =
  "relative w-full overflow-hidden bg-dashSurfaceAlt aspect-[16/9]";

// Same hover as the game covers: the image scales, the card does not, so a row of them
// never shifts its neighbours.
export const dashGuideCardCoverImgClass =
  "h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]";

export const dashGuideCardMetaClass = "flex flex-1 flex-col px-4 pb-4 pt-3.5";

/**
 * Two lines, then ellipsis. Titles here are real article headlines and run much longer
 * than a game name, so truncating to one line lost the half of the title that said what
 * the guide was about.
 */
export const dashGuideCardTitleClass =
  "line-clamp-2 text-[14px] font-bold leading-[1.35] text-dashText";

/**
 * Reserves both lines even for a short excerpt, so a two-line card and a one-line card
 * are the same height and the grid rows stay level. `leading-[1.5]` is a ratio, so
 * 11.5px text is exactly two lines of it.
 */
export const dashGuideCardExcerptClass =
  "mt-1.5 line-clamp-2 min-h-[2lh] text-[11.5px] leading-[1.5] text-dashTextMute";

/**
 * The /games page column: the catalogue, then the guides.
 *
 * A gap rather than a margin on the second block, per the layout rules — and wider than
 * the home column's 18px because these are two different kinds of thing (press this to
 * play vs. read this about playing), not two rows of the same list.
 */
export const dashGamesPageColClass = "flex flex-col gap-8";

/* ── Promo banner (components/Promo/PromoBanner.tsx) ─────────────────────────────────────
 * One live discount, three surfaces. None of them can be dismissed (owner's call): the
 * campaign itself ends on its date. The full-strength brand gradient is reserved for the
 * home strip; the modal line and the room pill are tinted so they sit inside their surface
 * without competing with its own primary action. */

/** Home top: a full-width strip in the brand gradient (no hover — it is not a button). */
export const promoBarClass =
  "flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl bg-gradient-to-r from-rose-600 via-pink-600 to-fuchsia-600 px-4 py-3.5 text-white sm:px-5";

/** White button on the gradient strip. */
export const promoBarCtaClass =
  "inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full bg-white px-4 text-[13px] font-bold text-pink-700 transition-opacity hover:opacity-90 max-sm:w-full";

/** The code, set apart like a coupon. */
export const promoCodeChipClass =
  "rounded-md bg-white/15 px-1.5 py-0.5 font-mono text-[12px] font-bold tracking-wide";

/** Guest sign-in modal: one tinted line above the Google button. */
export const promoInlineClass =
  "flex items-start gap-2.5 rounded-2xl bg-pink-500/10 p-3 text-xs leading-5 text-pink-100 ring-1 ring-pink-400/20";

/** Room panel: a ~30px pill under the tabs, same footprint as PanelMobilePlanBar. */
export const promoPillClass =
  "flex w-full items-center gap-2 rounded-full bg-pink-500/10 px-3 py-1.5 ring-1 ring-pink-400/25 transition-colors md:ring-0 hover:bg-pink-500/15";

export const promoPillCtaClass =
  "shrink-0 rounded-full bg-gradient-to-r from-rose-600 via-pink-600 to-fuchsia-600 px-2 py-0.5 text-[10px] font-semibold text-white";

// ---------------------------------------------------------------------------
// The room on a computer (the `room:` variant, tailwind.config.ts; an upright tablet is a phone here): the film's colours behind the page, a top bar over a
// rounded film, and one rounded panel. Phones keep the plain column, so every class here is
// room-only. In full screen (the room container is the full-screen element) the film gets the
// whole screen back.
// ---------------------------------------------------------------------------
// --room-* are the sizes of the side column: one or two faces stacked over a shorter panel. The faces are
// drawn from inside the film's column (a face may not move in the page tree: its <video> plays the voice), so
// both sides need the same numbers. --room-bar = the top bar and its gap. A face is as wide as the panel,
// but the panel keeps at least 340px of height; in a low window the two sit side by side instead.
// The panel is thin on laptops, where the film needs the width (280px up to a 1728px window), and
// grows to 420px on big monitors (from about 2008px). 280px is the thinnest: below it the emoji row and the message box are cut off.
export const roomFrameClass =
  "room:gap-4 room:p-4 room:[@media(max-height:520px)]:gap-3 room:[@media(max-height:520px)]:p-3 " +
  "[&:fullscreen]:gap-0 [&:fullscreen]:bg-black [&:fullscreen]:p-0 " +
  "[--room-pad:16px] [--room-gap:16px] [--room-bar:58px] [--room-inset:0px] " +
  "[@media(max-height:520px)]:[--room-pad:12px] [@media(max-height:520px)]:[--room-gap:12px] " +
  "[&:fullscreen]:![--room-pad:0px] [&:fullscreen]:![--room-gap:0px] [&:fullscreen]:![--room-bar:0px] [&:fullscreen]:![--room-inset:12px] " +
  "[--room-panel:clamp(280px,50vw_-_584px,420px)] [--room-face-w:calc(var(--room-panel)_-_2_*_var(--room-inset))] " +
  "[--room-face-h:min(var(--room-face-w)_*_9_/_16,(100dvh_-_2_*_var(--room-pad)_-_372px)_/_2)] " +
  "[@media(max-height:640px)]:[--room-face-h:calc((var(--room-face-w)_-_10px)_/_2_*_9_/_16)]";

export const roomColumnClass = "room:flex room:min-w-0 room:flex-col room:gap-3.5 [:fullscreen_&]:gap-0";

/** The slot the film (or the game, or the empty state) lives in. It measures itself for roomFilmCardClass. */
export const roomStageClass =
  "relative h-full w-full room:flex room:min-h-0 room:min-w-0 room:items-center room:justify-center room:[container-type:size] room:[grid-area:film]";

/** The biggest 16:9 card that fits the slot. */
export const roomFilmCardClass =
  "room:aspect-video room:h-auto room:w-[min(100%,calc(100cqh_*_16_/_9))] room:overflow-hidden room:rounded-[14px] room:bg-black room:shadow-[0_26px_70px_rgba(0,0,0,0.5)] " +
  "[:fullscreen_&]:aspect-auto [:fullscreen_&]:h-full [:fullscreen_&]:w-full [:fullscreen_&]:rounded-none [:fullscreen_&]:shadow-none";

export const roomPanelCardClass =
  // Dark glass over the film's colours. The page behind is blurred already (RoomBackdrop), so this
  // needs no backdrop-filter. The light falls in from the top; no edge line. Solid version: 0.96.
  "room:rounded-[14px] room:bg-[linear-gradient(165deg,rgba(255,255,255,0.07),rgba(255,255,255,0.02)_38%,rgba(255,255,255,0.01)),linear-gradient(rgba(10,9,13,0.78),rgba(10,9,13,0.78))] " +
  "[:fullscreen_&]:rounded-none";

export const roomBarPillClass =
  "inline-flex h-11 min-w-0 items-center gap-2 rounded-full bg-[rgba(16,14,19,0.72)] text-white ring-1 ring-inset ring-white/[0.08]";
export const roomBarPillButtonClass =
  `${roomBarPillClass} transition-colors duration-150 hover:bg-[rgba(26,23,29,0.95)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-300/70`;
/** A small window under a button of the top bar, over the film. */
export const roomBarPopoverClass =
  "absolute end-0 top-full z-20 mt-2.5 w-[230px] rounded-[20px] bg-dashSurfaceAlt p-4 text-start shadow-[0_24px_60px_rgba(0,0,0,0.6)]";
export const roomBarIconButtonClass =
  "relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[rgba(16,14,19,0.72)] text-white/85 ring-1 ring-inset ring-white/[0.08] transition-colors duration-150 " +
  "hover:bg-[rgba(26,23,29,0.95)] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-300/70 [@container(min-width:820px)]:h-11 [@container(min-width:820px)]:w-11";

/** Chat messages on the film while the chat is hidden: the panel's dark, readable over any picture. */
export const roomFilmMessageClass = "bg-[rgba(16,14,19,0.88)] shadow-[0_6px_20px_rgba(0,0,0,0.3)]";

/** Where the faces are: off = no camera on, stack = one or two over the panel, row = three or more under the film, side = the chat is hidden (sideFilm: next to a film), swap = faces big and film small. */
export type RoomCameraLayout = "off" | "stack" | "row" | "side" | "sideFilm" | "swap" | "swapSide";

// One grid for all of them, so film and faces only change place and never remount (a remount would
// restart the film, and a face's <video> is also what plays that person's voice).
// The frame around it is only there to be measured (cqw, cqh), so a film can say how wide it is at this height.
export const roomBodyFrameClass = "relative h-full w-full room:min-h-0 room:flex-1 room:[container-type:size]";
export const roomBodyFramePadClass = "[:fullscreen_&]:p-3";
export const roomBodyClass = "relative h-full w-full room:grid";
export const roomBodyLayoutClass: Record<RoomCameraLayout, string> = {
  off: "room:[grid-template-areas:'film']",
  stack: "room:[grid-template-areas:'film']",
  row:
    "room:grid-cols-[minmax(0,1fr)] room:grid-rows-[minmax(0,1fr)_120px] room:gap-4 room:[grid-template-areas:'film'_'faces'] " +
    "room:[@media(max-height:520px)]:grid-rows-[minmax(0,1fr)_84px] room:[@media(max-height:520px)]:gap-2",
  side: "room:grid-cols-[minmax(0,1fr)_clamp(180px,16cqw,280px)] room:gap-6 room:[grid-template-areas:'film_faces'] [:fullscreen_&]:gap-3",
  // The film is as big as it can be at the start edge, and the faces take all the width it leaves, at its height.
  sideFilm:
    "room:[--faces:clamp(180px,16cqw,280px)] room:[--film:min(100cqw_-_24px_-_var(--faces),100cqh_*_16_/_9)] room:gap-x-6 room:content-center " +
    "room:grid-cols-[var(--film)_minmax(0,1fr)] room:grid-rows-[calc(var(--film)_*_9_/_16)] room:[grid-template-areas:'film_faces']",
  swap:
    "room:grid-cols-[1fr_356px_auto_1fr] room:grid-rows-[minmax(0,1fr)_200px] room:gap-4 room:[grid-template-areas:'faces_faces_faces_faces'_'._film_ctrl_.']",
  swapSide:
    "room:grid-cols-[minmax(0,1fr)_356px] room:grid-rows-[200px_auto_minmax(0,1fr)] room:gap-x-6 room:gap-y-4 room:[grid-template-areas:'faces_film'_'faces_ctrl'_'faces_.']",
};

/** One or two faces over the panel, the other person first. */
export const roomStackFacesClass =
  "absolute start-[calc(100%_+_var(--room-gap)_+_var(--room-inset))] top-[calc(var(--room-inset)_-_var(--room-bar))] flex w-[var(--room-face-w)] flex-col gap-4 " +
  "[@media(max-height:640px)]:flex-row [@media(max-height:640px)]:justify-center [@media(max-height:640px)]:gap-2.5";
export const roomStackFaceClass =
  "h-[var(--room-face-h)] w-full shrink-0 [@media(max-height:640px)]:w-[calc((100%_-_10px)_/_2)]";
/** The panel stands on the bottom of the page and leaves the faces their height. */
export const roomPanelHeightClass = "room:h-full";
export const roomPanelUnderFacesClass: Record<1 | 2, string> = {
  1: "room:h-[calc(100%_-_var(--room-inset)_-_var(--room-face-h)_-_16px)] room:self-end",
  2:
    "room:h-[calc(100%_-_var(--room-inset)_-_2_*_(var(--room-face-h)_+_16px))] room:self-end " +
    "room:[@media(max-height:640px)]:!h-[calc(100%_-_var(--room-inset)_-_var(--room-face-h)_-_16px)]",
};

/** "+3 See all" next to the faces of a group. */
export const roomMoreFacesClass =
  "rounded-[12px] bg-[rgba(16,14,19,0.72)] ring-1 ring-inset ring-white/[0.08] shadow-[0_14px_40px_rgba(0,0,0,0.2)] hover:bg-[rgba(26,23,29,0.95)]";
export const roomRoundButtonClass =
  "inline-flex shrink-0 items-center justify-center rounded-full transition-colors duration-150 disabled:cursor-wait disabled:opacity-60 " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-300/70";
// Off is always a crossed-out icon as well as another colour.
export const roomRoundButtonOnClass = "bg-white/[0.16] text-white hover:bg-white/[0.24]";
export const roomRoundButtonOffClass = "bg-white/[0.08] text-rose-300 hover:bg-white/[0.14] hover:text-rose-200";
/** Muted in a call on a phone. */
export const roomRoundButtonMutedClass = "bg-red-500 text-white hover:bg-red-400";
/** A camera that is off, free plan too: green, to invite people to turn it on. */
export const roomRoundButtonInviteClass = "!bg-emerald-500 !text-white hover:!bg-emerald-400";
/** The same buttons on your own picture: dark, so they read over any video. */
export const roomTileButtonClass =
  "h-[clamp(24px,min(19cqw,34cqh),52px)] w-[clamp(24px,min(19cqw,34cqh),52px)] bg-[rgba(9,9,12,0.72)] hover:bg-[rgba(9,9,12,0.92)]";
/** They fade in over it: on hover, with the keyboard, or while `data-show` is on. */
export const roomTileControlsClass =
  "absolute inset-0 z-20 flex items-center justify-center gap-[clamp(6px,4cqw,14px)] transition-opacity duration-200 " +
  "data-[show=false]:pointer-events-none data-[show=false]:opacity-0 " +
  "group-hover/tile:!pointer-events-auto group-hover/tile:!opacity-100 group-focus-within/tile:!pointer-events-auto group-focus-within/tile:!opacity-100";

// The room with nothing to show: one small cinema picture (computers only: a phone has no room for it), a
// title, a line and the buttons, straight on the page. Sizes follow the slot (cqh), so nothing is cut on a short screen.
export const roomEmptyClass =
  "flex h-full w-full animate-fade-in flex-col items-center justify-center overflow-y-auto px-4 text-center scrollbar-hide";
export const roomEmptyArtClass =
  "pointer-events-none aspect-[6/5] h-[min(290px,40cqh)] w-auto shrink-0 select-none object-contain [@container(max-height:340px)]:hidden";
export const roomEmptyTitleClass =
  "mt-1 text-[clamp(24px,5.4cqh,38px)] font-bold leading-[1.15] tracking-[-0.02em] text-white [text-wrap:balance] max-md:mt-0 max-md:text-[23px]";
export const roomEmptyAccentClass = "bg-gradient-to-r from-rose-400 via-pink-400 to-fuchsia-400 bg-clip-text text-transparent max-md:from-violet-300 max-md:via-pink-300 max-md:to-cyan-200";
export const roomEmptyBodyClass =
  "mt-2.5 max-w-[520px] text-[clamp(15px,2.4cqh,17px)] leading-normal text-dashTextDim [text-wrap:balance] max-md:mt-1.5 max-md:max-w-[320px] max-md:text-[13.5px]";
export const roomEmptyButtonClass =
  "inline-flex h-[52px] items-center justify-center gap-2.5 whitespace-nowrap rounded-full px-7 text-base font-bold text-white transition-[filter,background-color] duration-150 " +
  "max-md:h-11 max-md:gap-2 max-md:px-5 max-md:text-sm disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-300/70";
export const roomEmptyPrimaryButtonClass = `${roomEmptyButtonClass} bg-secondary hover:brightness-110`;
export const roomEmptySecondaryButtonClass = `${roomEmptyButtonClass} bg-white/[0.08] hover:bg-white/[0.14]`;
export const roomEmptyButtonRowClass = "mt-6 flex flex-wrap items-center justify-center gap-3 max-md:mt-4 max-md:gap-2";
/** The same screen laid over a stopped film, which stays visible as a dim blur. */
export const roomEmptyOverFilmClass = "absolute inset-0 bg-[rgba(9,9,12,0.84)] backdrop-blur-2xl";

// ---- Short notes at the top of the film: "Theo is back", "Now: … Back to …" ----
/** On a phone: over the film's name, and clear of the button that hides the chat. */
export const filmNoteWrapClass =
  "pointer-events-none absolute inset-x-4 top-4 z-30 flex animate-fade-in justify-center max-room:inset-x-auto max-room:end-14 max-room:start-2 max-room:top-2 max-room:justify-start";
export const filmNoteClass =
  "pointer-events-auto flex min-h-[52px] min-w-0 max-w-[560px] items-center gap-3 rounded-full bg-[rgba(16,14,19,0.92)] p-1.5 text-[14.5px] leading-tight text-white shadow-[0_10px_30px_rgba(0,0,0,0.4)] max-md:min-h-[48px] max-md:text-[13.5px]";
export const filmNoteAvatarClass =
  "flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-pink-500 to-violet-600 object-cover text-sm font-bold max-md:h-9 max-md:w-9";
export const filmNoteButtonClass =
  "inline-flex h-10 min-w-0 items-center gap-2 rounded-full bg-white/[0.12] px-4 font-bold transition-colors duration-150 hover:bg-white/[0.2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-300/70 max-md:h-9 max-md:px-3.5";

// ---- The room's small windows (PictureModal): invite, leave, plans, sign in, feedback ----
export const pictureModalOverlayClass =
  "!z-[99999] !bg-[rgba(9,8,12,0.62)] !backdrop-blur-none max-md:!items-end max-md:!p-0";

const pictureModalPanelBaseClass =
  "max-h-[calc(100dvh-32px)] overflow-y-auto overscroll-contain !rounded-[28px] bg-[#141117] text-dashText shadow-[0_30px_80px_rgba(0,0,0,0.5)] [scrollbar-width:none] " +
  "max-md:max-h-[calc(100dvh-24px)] max-md:!max-w-none max-md:!rounded-b-none max-md:!rounded-t-[26px]";

export const pictureModalPanelClass = {
  top: `${pictureModalPanelBaseClass} max-w-[440px] text-center`,
  side: `${pictureModalPanelBaseClass} max-w-[820px] md:flex md:min-h-[min(480px,calc(100dvh-32px))]`,
  plain: `${pictureModalPanelBaseClass} max-w-[420px]`,
};

// The picture gives way first: text and buttons should fit on a small phone without scrolling.
export const pictureModalPictureClass = {
  top: "relative h-[230px] max-md:h-[clamp(96px,calc(100dvh-470px),196px)] [@media(max-height:480px)]:hidden",
  side: "relative max-md:h-[clamp(88px,calc(100dvh-536px),176px)] md:w-[45%] md:shrink-0 [@media(max-height:480px)]:max-md:hidden",
};

export const pictureModalFadeClass =
  "pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(20,17,23,0)_56%,#141117)]";

const pictureModalBodyPhoneClass = "max-md:px-5 max-md:pb-[max(24px,env(safe-area-inset-bottom))]";
export const pictureModalBodyClass = {
  top: `px-[30px] pb-7 pt-1.5 max-md:pt-2 [@media(max-height:480px)]:pt-7 ${pictureModalBodyPhoneClass}`,
  side: `flex min-w-0 flex-1 flex-col justify-center pt-2 md:px-9 md:pb-9 md:pt-14 [@media(max-height:480px)]:md:py-5 ${pictureModalBodyPhoneClass}`,
  plain: `p-7 ${pictureModalBodyPhoneClass}`,
};

export const pictureModalTitleClass = "text-balance text-2xl font-bold leading-tight text-dashText md:text-[26px]";

export const pictureModalCloseClass =
  "absolute end-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-[#2a262e]/90 text-lg text-dashText transition-colors duration-200 hover:bg-[#3a3540] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 disabled:opacity-50";

const pictureModalButtonBaseClass =
  "flex min-h-[54px] w-full items-center justify-center gap-2 rounded-[15px] px-4 py-2 text-center text-base font-semibold leading-tight transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 disabled:cursor-not-allowed disabled:opacity-50 md:min-h-12 md:text-[15px]";
export const pictureModalPrimaryButtonClass = `${pictureModalButtonBaseClass} bg-gradient-to-r from-rose-600 via-pink-600 to-fuchsia-600 text-white hover:brightness-110`;
export const pictureModalSecondaryButtonClass = `${pictureModalButtonBaseClass} bg-white/[0.09] text-dashText hover:bg-white/[0.14]`;
export const pictureModalTextButtonClass =
  "min-h-11 w-full rounded-[15px] px-4 text-[15px] font-semibold text-dashText/80 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 disabled:opacity-50";

export const pictureModalFieldClass =
  "w-full rounded-[15px] border-0 bg-white/[0.075] px-4 py-3.5 text-base text-dashText outline-none transition-colors placeholder:text-dashTextDim focus:bg-white/[0.1] focus:outline-none focus:ring-2 focus:ring-pink-500/60 md:text-[15px]";

export const planOptionClass =
  "flex cursor-pointer items-center gap-3 rounded-2xl bg-white/[0.055] px-4 py-3 text-start transition-colors hover:bg-white/[0.08] has-[:checked]:bg-pink-500/[0.16] has-[:checked]:shadow-[inset_0_0_0_2px_#ec4899] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-white/60";
