import { useEffect, useState } from "react";

const currentUrl = () => window.location.pathname + window.location.search + window.location.hash;

export function useNavigation() {
  const [url, setUrl] = useState(currentUrl);
  useEffect(() => {
    const sync = () => setUrl(currentUrl());
    window.addEventListener("popstate", sync);
    window.addEventListener("hashchange", sync);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("hashchange", sync);
    };
  }, []);

  function navigate(to: string | URL, replace = false) {
    const next = new URL(to, window.location.href);
    const relative = next.pathname + next.search + next.hash;
    if (relative === currentUrl()) return;
    if (replace) history.replaceState(null, "", relative);
    else history.pushState(null, "", relative);
    setUrl(relative);
  }

  return { location: new URL(url, window.location.origin), navigate };
}
