# Operation Junk • Preopening site

Informational only. No booking, quote form, lead endpoint or third-party CRM integration. The phone on the contact page is for general questions. Do not restore a callback script from an earlier branch.

## Build and verification
Use Node 22 and run `node build.cjs`. The build verifies all five pages, internal links, gallery cycling, unique metadata, and absence of booking forms and phone actions. Serve only `dist` with `python3 -m http.server 4173 -d dist`. All page paths use a trailing slash.

Vercel builds use VERCEL_PROJECT_PRODUCTION_URL for the canonical origin. Set SITE_HOST to the preferred bare hostname without a scheme if a different primary domain is required. Only production is indexable. Verify the domain's DNS, redirects, canonical and robots directives after deployment. Submit /sitemap.xml in the verified Google Search Console property. Inspect the homepage and pricing guide for indexing and monitor local search impressions. No opening date, review scores, physical address or rates are asserted.

Before taking work, confirm the service radius, loading help, rental terms, payload, vehicle availability, disposal routes and insurance. Update website status and tests as a separate release. Never store private job data here.
