// When the app is opened from the iPhone/iPad Home Screen, the screen can
// report the app's height a bit short, which leaves a stripe of empty
// screen under the tab bar. This checks how tall the app really is drawn
// and, if it stops short of the bottom of the screen, stretches it down.
// It does nothing in Safari, on Android, or on computers.
export function fixHomeScreenHeight() {
  const root = document.getElementById("root");
  if (!root) return;
  const page = document.documentElement;

  // Reads how much room the phone says to leave for the home bar at the bottom.
  function bottomInset() {
    const probe = document.createElement("div");
    probe.style.cssText = "position:fixed;left:0;bottom:0;width:1px;height:0;padding-bottom:env(safe-area-inset-bottom,0px);visibility:hidden;pointer-events:none";
    document.body.appendChild(probe);
    const px = probe.getBoundingClientRect().height;
    probe.remove();
    return px;
  }

  function apply() {
    const standalone =
      window.navigator.standalone === true ||
      (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches);
    root.style.height = "";
    root.style.bottom = "";
    page.style.removeProperty("--nav-extra-bottom");
    if (!standalone) return;

    const portrait = window.innerHeight >= window.innerWidth;
    const longSide = Math.max(window.screen.width, window.screen.height);
    const shortSide = Math.min(window.screen.width, window.screen.height);
    const target = portrait ? longSide : shortSide;
    const drawn = root.getBoundingClientRect().height;
    const gap = target - drawn;
    if (gap > 1 && gap <= 160) {
      root.style.bottom = "auto";
      root.style.height = target + "px";
      // Now that the bar reaches the bottom edge, keep the icons clear of the
      // home bar even if the phone didn't report any room for it.
      if (portrait && target >= 800 && bottomInset() < 1) {
        page.style.setProperty("--nav-extra-bottom", "22px");
      }
    }
  }

  apply();
  // The phone often corrects its reported size a moment after the app opens,
  // so look again a few times and whenever the app comes back to the front.
  [120, 400, 900, 1800].forEach((ms) => setTimeout(apply, ms));
  window.addEventListener("resize", apply);
  window.addEventListener("pageshow", apply);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) apply();
  });
  window.addEventListener("orientationchange", () => setTimeout(apply, 350));
}
