import type { Lang } from "@fierelink/shared";
import { useEffect, useRef, useState } from "react";
import { api } from "../../api";
import { applicationKey, matchesKey, pushOwner, pushSupported, saveDevice, setPushOwner } from "./device";
import { PUSH } from "./i18n";

type Status = "loading" | "off" | "on" | "denied" | "unsupported" | "unavailable" | "error";
type Device = { registration: ServiceWorkerRegistration; key: Uint8Array<ArrayBuffer> | null; subscription: PushSubscription | null };

export function usePushSettings(accountId: string, lang: Lang, open: boolean) {
  const [device, setDevice] = useState<Device>();
  const [status, setStatus] = useState<Status>("loading");
  const [busy, setBusy] = useState(false);
  const changing = useRef(false);

  useEffect(() => {
    if (!open && pushOwner() !== accountId) return;
    if (!pushSupported()) { setStatus("unsupported"); return; }
    let active = true;
    let inspection = 0;
    async function inspect() {
      if (changing.current) return;
      const current = ++inspection;
      const valid = () => active && current === inspection && !changing.current;
      try {
        const registration = await navigator.serviceWorker.getRegistration();
        if (!valid()) return;
        if (!registration?.active) {
          setStatus("unavailable");
          return;
        }
        const subscription = await registration.pushManager.getSubscription();
        if (!valid()) return;
        setDevice({ registration, key: null, subscription });
        if (Notification.permission === "denied") {
          setStatus("denied");
          return;
        }
        const { publicKey } = await api.pushConfig();
        if (!valid()) return;
        const key = publicKey ? applicationKey(publicKey) : null;
        setDevice({ registration, key, subscription });
        if (!key) { setStatus("unavailable"); return; }
        if (subscription && matchesKey(subscription, key) && pushOwner() === accountId) {
          await saveDevice(subscription, lang);
          if (valid()) setStatus("on");
        } else {
          setStatus("off");
        }
      } catch {
        if (valid()) setStatus("error");
      }
    }

    const handleSubscriptionChange = (event: MessageEvent) => {
      if (event.data?.type === "push-subscription-changed") void inspect();
    };
    void inspect();
    navigator.serviceWorker.addEventListener("controllerchange", inspect);
    navigator.serviceWorker.addEventListener("message", handleSubscriptionChange);
    return () => {
      active = false;
      navigator.serviceWorker.removeEventListener("controllerchange", inspect);
      navigator.serviceWorker.removeEventListener("message", handleSubscriptionChange);
    };
  }, [open, accountId, lang]);

  async function enable() {
    if (!device?.key || changing.current) return;
    changing.current = true;
    setBusy(true);
    let subscription = device.subscription;
    let created = false;
    try {
      const permission = Notification.permission === "default" ? await Notification.requestPermission() : Notification.permission;
      if (permission !== "granted") {
        setStatus(permission === "denied" ? "denied" : "off");
        return;
      }
      if (subscription && !matchesKey(subscription, device.key)) {
        await api.removePushSubscription(subscription.endpoint);
        await subscription.unsubscribe();
        subscription = null;
        setDevice({ ...device, subscription });
      }
      if (!subscription) {
        subscription = await device.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: device.key });
        created = true;
      }
      await saveDevice(subscription, lang);
      setPushOwner(accountId);
      setDevice({ ...device, subscription });
      setStatus("on");
    } catch {
      if (created) await subscription?.unsubscribe().catch(() => undefined);
      setStatus("error");
    } finally {
      changing.current = false;
      setBusy(false);
    }
  }

  async function disable() {
    if (!device?.subscription || changing.current) return;
    changing.current = true;
    setBusy(true);
    try {
      await api.removePushSubscription(device.subscription.endpoint);
      setPushOwner(null);
      await device.subscription.unsubscribe();
      setDevice({ ...device, subscription: null });
      setStatus(device.key ? "off" : "unavailable");
    } catch {
      setStatus("error");
    } finally {
      changing.current = false;
      setBusy(false);
    }
  }

  const canDisable = Boolean(device?.subscription && pushOwner() === accountId);
  const canEnable = Boolean(device?.key && status !== "on" && status !== "denied");
  return { status, busy, canEnable, canDisable, enable, disable };
}

export function PushSettings({ lang, settings }: { lang: Lang; settings: ReturnType<typeof usePushSettings> }) {
  const t = PUSH[lang];
  return (
    <section className="push-settings" aria-labelledby="push-settings-title" aria-busy={settings.busy}>
      <h3 id="push-settings-title">{t.title}</h3>
      <p>{t.description}</p>
      <p className="muted small" role="status">{t[settings.status]}</p>
      <div className="actions">
        {settings.canEnable && <button type="button" className="big-btn" disabled={settings.busy}
          onClick={() => void settings.enable()}>{t.enable}</button>}
        {settings.canDisable && <button type="button" className="big-btn secondary" disabled={settings.busy}
          onClick={() => void settings.disable()}>{t.disable}</button>}
      </div>
    </section>
  );
}
