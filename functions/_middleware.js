// Sends old addresses (dcf.shreyas.uk, www.) to the main domain, keeping the path.
const MAIN = "northstarfinance.uk";
const OLD = new Set(["dcf.shreyas.uk", "www.northstarfinance.uk"]);

const SECURITY = {
  "Strict-Transport-Security": "max-age=31536000",       // always use https
  "X-Frame-Options": "DENY",                             // other sites can't put ours in a hidden frame
  "Content-Security-Policy": "frame-ancestors 'none'; base-uri 'self'; object-src 'none'",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(self), geolocation=()",
};

export async function onRequest({ request, next }) {
  const url = new URL(request.url);
  if (OLD.has(url.hostname)) {
    url.hostname = MAIN;
    url.protocol = "https:";
    url.port = "";
    return Response.redirect(url.toString(), 301);
  }
  // Security headers on every page and API response.
  const res = await next();
  const out = new Response(res.body, res);
  for (const [k, v] of Object.entries(SECURITY)) out.headers.set(k, v);
  return out;
}
