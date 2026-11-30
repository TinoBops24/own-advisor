// Landing page: Glasshouse marketing layer; the app surfaces behind it stay on Astryx

import GlasshouseLanding from "@/components/landing/GlasshouseLanding";
import { getRates } from "@/lib/api-client";
import { longDate, rateFormat } from "@/lib/format";

export default async function LandingPage() {
  // Prime rate comes from the backend (config.py), the single source; the strip hides if it can't be reached
  const rates = await getRates();
  return (
    <GlasshouseLanding
      prime={rates ? rateFormat(rates.prime_rate) : null}
      checked={rates ? longDate(rates.prime_checked) : null}
    />
  );
}
