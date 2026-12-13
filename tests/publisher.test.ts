import assert from "node:assert/strict";
import test from "node:test";
import { publisherConfiguration } from "../src/lib/publisher-config";
import { publicAnalyticsEvent } from "../src/lib/analytics-privacy";
import { articleReadingMinutes } from "../src/lib/article-reading-time";
import { articles } from "../src/lib/articles";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PublicAdSense } from "../src/components/public-adsense";

test("AdSense verification requires a real-shaped ID and analytics can be disabled", () => {
  assert.equal(publisherConfiguration({}).adsensePublisherId, undefined);
  assert.equal(publisherConfiguration({ ADSENSE_PUBLISHER_ID: "pub-invalid" }).adsensePublisherId, undefined);
  assert.equal(publisherConfiguration({ ADSENSE_PUBLISHER_ID: "ca-pub-1234567890123456" }).adsensePublisherId, "pub-1234567890123456");
  assert.equal(publisherConfiguration({ VERCEL: "1" }).analyticsEnabled, true);
  assert.equal(publisherConfiguration({ VERCEL: "1", WEB_ANALYTICS_ENABLED: "false" }).analyticsEnabled, false);
});
test("the AdSense loader and ad requests require separate explicit activation", () => {
  const account = { ADSENSE_PUBLISHER_ID: "pub-1970746421579261" };
  assert.equal(publisherConfiguration(account).adsenseScriptEnabled, false);
  assert.equal(publisherConfiguration({ ...account, ADSENSE_ADS_ENABLED: "true" }).adsenseAdsEnabled, false);
  const loader = publisherConfiguration({ ...account, ADSENSE_SCRIPT_ENABLED: "true" });
  assert.equal(loader.adsenseScriptEnabled, true);
  assert.equal(loader.adsenseAdsEnabled, false);
  assert.equal(publisherConfiguration({ ...account, ADSENSE_SCRIPT_ENABLED: "true", ADSENSE_ADS_ENABLED: "true" }).adsenseAdsEnabled, true);
  assert.equal(publisherConfiguration({ ADSENSE_PUBLISHER_ID: "invalid", ADSENSE_SCRIPT_ENABLED: "true", ADSENSE_ADS_ENABLED: "true" }).adsenseScriptEnabled, false);
});
test("AdSense initializes its pause on the server and defers the SDK to the browser", () => {
  const html = renderToStaticMarkup(createElement("html", null, createElement("head", null, createElement(PublicAdSense, { publisherId: "pub-1970746421579261", adsEnabled: false }))));
  assert.match(html, /pauseAdRequests=1/);
  assert.doesNotMatch(html, /src="https:\/\/pagead2\.googlesyndication\.com/);
  const enabled = renderToStaticMarkup(createElement(PublicAdSense, { publisherId: "pub-1970746421579261", adsEnabled: true }));
  assert.match(enabled, /pauseAdRequests=0/);
  assert.equal(renderToStaticMarkup(createElement(PublicAdSense, { publisherId: "invalid", adsEnabled: true })), "");
});
test("analytics strips page query/fragment data and drops private routes", () => {
  assert.deepEqual(publicAnalyticsEvent({ type: "pageview", url: "https://example.com/contact?email=reader@example.com#private" }), { type: "pageview", url: "https://example.com/contact" });
  for (const path of ["/admin", "/admin/support", "/api/support"]) assert.equal(publicAnalyticsEvent({ type: "pageview", url: `https://example.com${path}` }), null);
});
test("legacy editor settings stay out of the public publisher configuration", () => {
  const settings = { EDITOR_NAME: "Example Editor", EDITOR_BIO: "Private biography", EDITOR_PROFILE_URL: "https://example.com/profile" };
  assert.deepEqual(publisherConfiguration(settings), publisherConfiguration({}));
});
test("reading estimates use rendered text, including rich bodies", () => {
  const article = { ...articles[0], description: "", summary: undefined, tables: [], sections: [{ heading: "", text: "placeholder" }], readTime: "99 min read" };
  assert.equal(articleReadingMinutes(article), 1);
  assert.equal(articleReadingMinutes({ ...article, sections: [{ heading: "", text: "word ".repeat(401) }] }), 3);
  assert.equal(articleReadingMinutes({ ...article, managed: true, sections: [], body: { type: "doc", content: [{ type: "text", text: "word ".repeat(201) }] } }), 2);
});
