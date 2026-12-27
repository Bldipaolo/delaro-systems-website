# Website legal review

Drafted December 26, 2026 for the Delaro Systems public business inquiry site. This is a review checklist, not a legal opinion. The operator’s jurisdiction, customer markets and specific legal obligations have not been established.

## Before collecting information

1. Have counsel check the operator’s registered name, address, markets, required contact channels, rights and response deadlines. The draft uses the public brand and does not choose a jurisdiction, arbitration provision or liability cap. Check the website use license and warranty wording. Keep signed consulting and data processing agreements separate.
2. Confirm actual practices with everyone who can access email. The draft assumes inquiries are used to respond and follow up, with no marketing enrollment, sale, cross-site advertising or additional third-party tracking. Check any forwarding, mailbox integrations, provider settings and automated tools. Revise the notice before changing those practices.
3. Document retention and deletion rules for inquiries, agreement records, privacy requests, backups, security logs and provider copies. Assign a mailbox owner. Confirm the stated criteria reflect practice and add fixed periods if known or required. The 15-minute rate limit is a counting window, not a deletion deadline. Inactive IP entries can remain in a warm function instance until cleanup or shutdown.
4. Configure delivery per the README. Test both form modes with authorized test data, check the actual inbox, and publish a monitored fallback contact if required. The privacy form requires JavaScript and uses the same recipient as inquiries. Verify identity proportionately before disclosing, changing or deleting anything. A message alone is not proof of identity. Route client-controlled records to the appropriate organization.
5. Review provider data locations, contracts and protections for any international transfers. Reassess before adding analytics, mailing lists, AI processing or other collection. Adapt notices and choices to applicable law.

## Versioning

Keep the dated terms and privacy text in Git. For each terms revision, update the terms page date, the checkbox value and the server's TERMS_VERSION together. Run `npm run check`. The business email records the submitted version and the server receipt time. This is a form submission record, not a verified signature. No new tracking identifier, subscriber list or contact database is created. Keep the policy date and change notices current.

## Research behind the design

- [FTC business guidance](https://www.ftc.gov/business-guidance/resources/protecting-personal-information-guide-business) supports limiting collection, retention and access. The [FTC privacy guidance](https://consumer.ftc.gov/business-guidance/privacy-security) explains why actual practices need to match public assurances.
- [California Attorney General guidance](https://oag.ca.gov/privacy/facts/online-privacy/privacy-policy) and [California privacy regulations, section 7012](https://cppa.ca.gov/regulations/pdf/ccpa_updates_cyber_risk_admt_appr_text.pdf) informed the visible footer links, notice before the fields and descriptions of data, purposes, tracking, recipients and retention. [Applicability depends on the business](https://cppa.ca.gov/pdf/business_comply). These are design references, not a determination of coverage.
- [Berman v. Freedom Financial Network, pp. 12–17](https://cdn.ca9.uscourts.gov/datastore/opinions/2022/04/05/20-16900.pdf) discusses conspicuous links and affirmative assent under the law considered by that court. This site asks for an explicit choice on business inquiries. It does not treat browsing, reading a privacy notice or exercising rights as assent.
- [Canadian privacy commissioner guidance](https://www.priv.gc.ca/en/privacy-topics/privacy-laws-in-canada/the-personal-information-protection-and-electronic-documents-act-pipeda/p_principle/principles/p_consent/) informed the separation of inquiry handling from other purposes.
- [Vercel firewall data](https://vercel.com/docs/cli/firewall) and [Resend data handling](https://resend.com/security/gdpr) inform provider disclosures. Confirm the actual plan and configuration at launch.
