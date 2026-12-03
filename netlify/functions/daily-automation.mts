// Netlify scheduled function: runs the daily automation every morning.
// 05:00 UTC = 07:00 South African time.
// Needs CRON_SECRET set in Netlify environment variables (same value the site uses).

export default async () => {
  const base = process.env.URL; // Netlify sets this to the site's main URL
  const secret = process.env.CRON_SECRET;
  if (!base || !secret) {
    console.error("daily-automation: URL or CRON_SECRET missing");
    return new Response("Not configured", { status: 500 });
  }

  const res = await fetch(`${base}/api/cron/daily`, {
    method: "POST",
    headers: { Authorization: `Bearer ${secret}` },
  });
  const body = await res.text();
  console.log(`daily-automation: ${res.status} ${body.slice(0, 2000)}`);
  return new Response(body, { status: res.status });
};

export const config = {
  schedule: "0 5 * * *",
};
