/**
 * Session de l'espace pro. Le compte mémorisé (sans secret) permet d'ouvrir l'espace tout de suite,
 * y compris hors ligne ; l'API confirme ensuite (ou ferme la session si elle a expiré).
 */
import type { Account } from "@fierelink/shared";
import { useCallback, useEffect, useState } from "react";
import { api, savedAccount } from "../api";
import { detachPushDevice } from "../features/push/device";

export function useSession() {
  const [account, setAccount] = useState<Account | null>(() => savedAccount.get());
  /** Le serveur n'a pas pu confirmer la session (hors ligne). */
  const [unverified, setUnverified] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const a = await api.me();
      if (a) savedAccount.set(a);
      else savedAccount.clear();
      setAccount(a);
      setUnverified(false);
    } catch {
      setUnverified(true);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const signIn = (a: Account) => { savedAccount.set(a); setAccount(a); setUnverified(false); };
  const signOut = async () => {
    const endpoint = account?.role === "admin" ? await detachPushDevice() : undefined;
    try { await api.logout(endpoint); } catch { /* hors ligne : on oublie quand même le compte sur cet appareil */ }
    savedAccount.clear();
    setAccount(null);
  };
  return { account, unverified, signIn, signOut, refresh };
}
