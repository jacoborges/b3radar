import { useEffect, useState } from "react";

// A phone remains a single-chart screen after rotating to landscape.
export const CHART_MOBILE_QUERY = "(max-width: 767px), (pointer: coarse) and (max-height: 767px) and (max-width: 1023px)";

export function useChartMobile() {
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const media = window.matchMedia(CHART_MOBILE_QUERY);
    const update = () => setMobile(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return mobile;
}