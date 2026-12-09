/**
 * antigravity-codex-theme · User Custom Runtime Hook (Hot-Reloaded)
 *
 * Executed inside the workbench window with `(ctx, themeCtx)` whenever
 * `user/custom.js` changes or Antigravity reloads.
 *
 * Available on `ctx`:
 *   - ctx.version           Current bundle build version
 *   - ctx.preset            Active light/dark preset ('codex-pure-white' | 'codex-dark')
 *   - ctx.telemetryLayout   'compact' | 'detailed'
 *   - ctx.dict              Mutable WeakMap i18n dictionary
 *   - ctx.metrics           Latest parsed session telemetry payload
 *   - ctx.onCleanup(fn)     Register teardown callback before hot-reload
 */

// Choose the native workbench palette using the local clock.
if (window === window.top) {
  function applyScheduledAppearance() {
    if (!document.body?.classList.contains('theme-standalone')) return;
    const hour = new Date().getHours();
    const lightMode = 2;
    const darkMode = 3;
    const mode = hour >= 7 && hour < 19 ? lightMode : darkMode;

    // Antigravity 2.35 exposes its appearance setting through its React provider.
    const control = document.querySelector('[data-testid="settings-button"]') || document.querySelector('button');
    if (!control) return;
    const fiberKey = Object.keys(control).find(key => key.startsWith('__reactFiber$'));
    for (let fiber = control[fiberKey]; fiber; fiber = fiber.return) {
      const provider = fiber.memoizedProps?.value?.themeModeProvider;
      if (!provider?.getState || !provider.pushUpdate) continue;
      if (provider.getState() !== mode) provider.pushUpdate(mode);
      return;
    }
  }

  applyScheduledAppearance();
  const timer = setInterval(applyScheduledAppearance, 30000);
  window.addEventListener('focus', applyScheduledAppearance);
  document.addEventListener('visibilitychange', applyScheduledAppearance);
  ctx.onCleanup(() => {
    clearInterval(timer);
    window.removeEventListener('focus', applyScheduledAppearance);
    document.removeEventListener('visibilitychange', applyScheduledAppearance);
  });
}
