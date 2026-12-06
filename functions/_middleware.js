// Sends old addresses (dcf.shreyas.uk, www.) to the main domain, keeping the path.
const MAIN = "northstarfinance.uk";
const OLD = new Set(["dcf.shreyas.uk", "www.northstarfinance.uk"]);

export async function onRequest({ request, next }) {
  const url = new URL(request.url);
  if (OLD.has(url.hostname)) {
    url.hostname = MAIN;
    url.protocol = "https:";
    url.port = "";
    return Response.redirect(url.toString(), 301);
  }
  return next();
}
