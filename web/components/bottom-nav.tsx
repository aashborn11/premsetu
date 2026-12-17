import { currentViewer } from "@/lib/session";
import { pendingReceivedCount } from "@/lib/data";
import { getT } from "@/lib/i18n";
import { BottomTabs } from "./bottom-tabs";

/** Phones only, signed in only: an app-style tab bar at the bottom of the screen. */
export async function BottomNav() {
  const v = await currentViewer();
  if (!v) return null;
  const t = await getT();
  const waiting = v.hasProfile ? await pendingReceivedCount(v.id) : 0;
  return (
    <BottomTabs
      label={t("tab.label")}
      waiting={waiting}
      waitingText={waiting === 1 ? t("nav.waiting1") : t("nav.waitingN")}
      tabs={[
        { href: "/me", label: t("tab.forYou"), icon: "home" },
        { href: "/browse", label: t("tab.browse"), icon: "search" },
        { href: "/me/saved", label: t("tab.saved"), icon: "heart" },
        { href: "/me/edit", label: t("tab.profile"), icon: "user" },
      ]}
    />
  );
}
