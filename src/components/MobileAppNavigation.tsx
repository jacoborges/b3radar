import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation, useMatches, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { TrendingUp, Search, Gauge, Wallet, Coins, LineChart, Trophy, Landmark, Settings } from "lucide-react";
import { MobileFunctionCarousel } from "@/components/MobileFunctionCarousel";
import { MOBILE_FUNCTIONS, mobileFunctionIndex } from "@/lib/mobile-navigation";
import { getMyAccess } from "@/lib/admin-users.functions";

const icons = [TrendingUp, Search, Gauge, Wallet, Coins, LineChart, Trophy, Landmark, Settings];

export function MobileAppNavigation() {
  const { pathname } = useLocation();
  const matches = useMatches();
  const navigate = useNavigate();
  const fetchAccess = useServerFn(getMyAccess);
  const protectedPage = matches.some(match => match.routeId === "/_authenticated");
  const { data } = useQuery({ queryKey: ["my-access"], queryFn: () => fetchAccess(), staleTime: 60_000, enabled: protectedPage });
  const [container, setContainer] = useState<HTMLElement | null>(null);
  const available = protectedPage && !!data && !data.suspended;

  useEffect(() => {
    if (!available) return;
    const update = () => {
      const dialogs = [...document.querySelectorAll<HTMLElement>('[role="dialog"][data-state="open"]')];
      setContainer(dialogs.at(-1) ?? document.body);
    };
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-state"] });
    return () => observer.disconnect();
  }, [available]);

  if (!available || !container) return null;
  const items = MOBILE_FUNCTIONS.map((item, index) => ({
    id: item.path,
    label: item.label,
    icon: icons[index] ?? TrendingUp,
    onSelect: () => {
      // Close page-local windows before switching, including a same-page selection.
      document.querySelectorAll<HTMLButtonElement>('[role="dialog"][data-state="open"] [data-app-overlay-close]').forEach(button => button.click());
      void navigate({ to: item.path });
    },
  }));
  return createPortal(
    <nav aria-label="Navegação principal no celular" className="mobile-function-dock">
      <MobileFunctionCarousel key={pathname} items={items} initialIndex={mobileFunctionIndex(pathname)} />
    </nav>,
    container,
  );
}