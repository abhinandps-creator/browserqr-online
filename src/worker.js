export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Provide the conventional sitemap.xml URL while Astro maintains its
    // generated sitemap index at /sitemap-index.xml.
    if (url.pathname === '/sitemap.xml') {
      url.pathname = '/sitemap-index.xml';
      url.hostname = 'browserqr.online';
      url.protocol = 'https:';
      return Response.redirect(url.toString(), 301);
    }

    // Keep one canonical host so crawlers and visitors see a single URL set.
    if (url.hostname.toLowerCase() === 'www.browserqr.online') {
      url.hostname = 'browserqr.online';
      url.protocol = 'https:';
      return Response.redirect(url.toString(), 301);
    }

    return env.ASSETS.fetch(request);
  },
};
