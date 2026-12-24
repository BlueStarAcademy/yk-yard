const LEFT_PLAY_KEY = "yk-left-play";

let mountedPlays = 0;
let leaveTimer = 0;

export function markPlayRouteEntered() {
  mountedPlays += 1;
  window.clearTimeout(leaveTimer);
}

export function markPlayRouteLeft() {
  mountedPlays = Math.max(0, mountedPlays - 1);
  window.clearTimeout(leaveTimer);
  leaveTimer = window.setTimeout(() => {
    if (mountedPlays === 0) sessionStorage.setItem(LEFT_PLAY_KEY, "1");
  }, 0);
}

export function clearPlayHistoryBlock() {
  if (typeof window === "undefined") return;
  window.clearTimeout(leaveTimer);
  sessionStorage.removeItem(LEFT_PLAY_KEY);
}

export function playRouteBlockedByHistory() {
  if (typeof window === "undefined") return false;
  return sessionStorage.getItem(LEFT_PLAY_KEY) === "1";
}

export function watchPlayHistoryReturn(onReturn: () => void) {
  const onShow = (event: PageTransitionEvent) => {
    if (event.persisted) onReturn();
  };
  window.addEventListener("pageshow", onShow);
  return () => window.removeEventListener("pageshow", onShow);
}
