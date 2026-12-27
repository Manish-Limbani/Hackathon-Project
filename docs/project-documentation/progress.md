# Development checklist

- [x] Initialize local Git repository and preserve requested folders. Ignore SQLite, keys, environments and generated builds.
- [x] Implement ORM, SQL snapshot, synthetic issuance and encrypted storage.
- [x] Build authentication, simulated channels, confirmation, revocation, verification, in-app logging, alerts and helper restrictions.
- [x] Build bilingual React screens, accessibility controls, speech options, two hand signs and local LangGraph suggestions.
- [x] Build with Vite and serve on loopback with SQLite. Verify HTTP 200. Save desktop screenshot.
- [x] Run pip check, npm audit and Bandit. No broken requirements, npm vulnerabilities or Bandit findings reported in these runs.
- [x] Run Pytest. Five cases passed including unauthorized access, injection-shaped alias rejection, CSRF checks, session expiry and replay after logout, object ownership, minimal disclosure, revocation, expiry, rate limits, assistant input restrictions, QR decoding, simulated landmarks and a blank camera frame.
- [x] Run Chromium on an in-memory server. Check Tamil mobile width, registration, simulated verification, age-only sharing and redemption, revocation and logout.
- [ ] Resolve outstanding pip-audit report when a patched version exists. Pillow 13.0.0 was flagged for [CVE-2026-137940](https://github.com/advisories/GHSA-rr9w-vmjp-9cg9). No fix version was listed. No ImageMath arithmetic or TIFF input is used. Pillow generates QR output and is required by Matplotlib in the vision dependency tree. Re-audit before reuse.
- [ ] OWASP ZAP was unavailable on PATH. Arrange an authorized local assessment before deployment.
- [ ] Validate live hand poses, microphone permissions, speech quality, Tamil wording, keyboard sequence, screen readers, zoom, contrast and usability with intended users. No WCAG certification or guarantee of security.
- [ ] Before any broader use, replace mock verification, add robust recovery and recipient authentication, separate key custody, deploy TLS, centralize rate limits, address alias enumeration and account lockout abuse, audit retention, concurrent consent changes and stale browser displays. The single-process limiter resets on restart. Revocation stops subsequent redemption but cannot erase cached copies. The verifier should clear displayed results by leaving the page.
- [ ] Team review, customization, license checks and AI assistance disclosure.
