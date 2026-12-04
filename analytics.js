// PostHog. The visitor id lives in a cookie on .tracepress.ai, shared with the docs
// (docs.tracepress.ai, set up in Mintlify with the same key), so one visitor is one person
// across the landing page and the docs.
// Only runs on tracepress.ai, so local previews don't send anything.
const POSTHOG_KEY = "phc_BUjKjPdSTDzmDqtvi3Ztk2uTDGJSoWgXPVF2dXpXH4in"; // public project key
// Our PostHog managed reverse proxy, so blockers that drop posthog.com requests don't drop events.
const POSTHOG_HOST = "https://t.tracepress.ai";
const LIVE = /(^|\.)tracepress\.ai$/.test(location.hostname);

// Send a custom event. A no-op off the live site. Used by site.js too.
window.tpTrack = (event, props = {}) => {
  if (LIVE && window.posthog) window.posthog.capture(event, props);
};

if (LIVE) {
  // PostHog's standard loader snippet.
  !function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="init capture register register_once register_for_session unregister unregister_for_session getFeatureFlag getFeatureFlagPayload isFeatureEnabled reloadFeatureFlags updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures on onFeatureFlags onSessionId getSurveys getActiveMatchingSurveys renderSurvey canRenderSurvey getNextSurveyStep identify setPersonProperties group resetGroups setPersonPropertiesForFlags resetPersonPropertiesForFlags setGroupPropertiesForFlags resetGroupPropertiesForFlags reset get_distinct_id getGroups get_session_id get_session_replay_url alias set_config startSessionRecording stopSessionRecording sessionRecordingStarted captureException loadToolbar get_property getSessionProperty createPersonProfile opt_in_capturing opt_out_capturing has_opted_in_capturing has_opted_out_capturing clear_opt_in_out_capturing debug".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);

  window.posthog.init(POSTHOG_KEY, {
    api_host: POSTHOG_HOST,
    ui_host: "https://us.posthog.com", // links from the toolbar and replays still open PostHog itself
    defaults: "2026-08-30",
    persistence: "localStorage+cookie",
    cross_subdomain_cookie: true, // cookie on .tracepress.ai, so the docs see the same visitor
    person_profiles: "identified_only",
  });

  // Clicks on links that leave the site (docs, GitHub, case studies), with where on the page they were.
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href]");
    if (!a || a.host === location.host) return;
    const where = a.closest("section[id], header, footer");
    window.tpTrack("outbound_link_clicked", {
      href: a.href,
      text: a.textContent.trim().replace(/\s+/g, " ").slice(0, 80),
      location: where ? where.id || where.tagName.toLowerCase() : "page",
    });
  });
}
