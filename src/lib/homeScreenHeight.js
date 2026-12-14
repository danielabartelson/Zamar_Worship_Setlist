// iPhones and iPads sometimes report the app's height a little short (about
// the height of the status bar) when it's opened from the Home Screen,
// which leaves a stripe of empty screen under the tab bar. When that
// happens, this stretches the app to the real screen height. It does
// nothing in Safari, on Android, or on computers.
export function fixHomeScreenHeight() {
  const root = document.getElementById("root");
  if (!root) return;

  function apply() {
    const isIosHomeScreen = window.navigator.standalone === true;
    root.style.height = "";
    root.style.bottom = "";
    if (!isIosHomeScreen) return;

    const portrait = window.innerHeight >= window.innerWidth;
    const longSide = Math.max(window.screen.width, window.screen.height);
    const shortSide = Math.min(window.screen.width, window.screen.height);
    const target = portrait ? longSide : shortSide;
    const gap = target - window.innerHeight;
    if (gap > 0 && gap <= 80) {
      root.style.bottom = "auto";
      root.style.height = target + "px";
    }
  }

  apply();
  window.addEventListener("resize", apply);
  window.addEventListener("orientationchange", () => setTimeout(apply, 350));
}
