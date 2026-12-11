export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Keep one canonical host so crawlers and visitors see a single URL set.
    if (url.hostname.toLowerCase() === 'www.browserqr.online') {
      url.hostname = 'browserqr.online';
      url.protocol = 'https:';
      return Response.redirect(url.toString(), 301);
    }

    return env.ASSETS.fetch(request);
  },
};
