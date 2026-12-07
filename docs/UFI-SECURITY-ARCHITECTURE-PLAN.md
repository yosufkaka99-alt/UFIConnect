# UFIConnect security and architecture implementation plan

**Status:** Phase 0 architecture baseline committed for review. This document is not evidence that the controls below are implemented, tested, or deployed.

## Decisions to preserve

- Security remediation is the first implementation priority.
- Office and the public social product are separate security and product surfaces.
- Pip and Media Studio are Office-only. Do not add a public-facing AI assistant to `uficonnect.org`.
- Geofencing, geotracking, Focus Studio location controls, and work-presence signals are Office-only. They must not be available as public social-product features or public-user API capabilities.
- Route Pip through its original configured model identifier and the UFIConnect.ai gateway design. Do not replace the model string or invent a new one during migration; verify the deployed/configured value first.
- Use rented compute and rented object storage rather than purchasing or deploying owned GPU hardware. Pip orchestrates; Media Studio manages media jobs; rented compute performs generation/transcoding; rented object storage holds outputs.
- The developed UFI VPN client and control plane remain UFI-owned. Use WireGuard as the tunnel protocol/software on rented gateway servers. WireGuard is not a hosting provider and does not itself supply a fleet of VPN servers. Do not claim a proprietary VPN protocol or replace WireGuard cryptography without a separate protocol design and independent review.
- Keep the Home/UFI navigation correction separate from the security rollout: do not rename UFI to Feeds; move the UFI destination/content to Home and move the former Home feed to the former UFI position, preserving the two destinations.
- Do not deploy, change production DNS, purchase services, or alter paid infrastructure as part of a source commit.

## Phase 1 — server-enforced safety controls

Implement and verify controls in the backend, not only in the web/mobile clients.

### Identity, age, and interaction policy

- Establish a server-authoritative age/assurance state with explicit unknown/unverified handling.
- Enforce age-appropriate access in discovery, follow requests, direct messages, group membership, invitations, live sessions, and calls.
- Fail closed when required age or safety state is missing, stale, or contradictory.
- Keep the policy consistent across API, pipeline, web, mobile, and Office-facing integrations.
- Add regression tests for adult/minor boundary cases, account-state changes, and attempts to bypass restrictions through alternate endpoints.

### Content and communication safety

- Screen member-created posts, comments, messages, media, and live-session interactions at server-side admission points.
- Treat imported third-party content as untrusted input; apply source-aware screening before cache, search, recommendations, or display.
- Add abuse reporting, moderation queues, escalation ownership, response-time tracking, and auditable outcomes.
- Build detection and intervention workflows for grooming, sextortion, exploitation, and evasion; use human review and documented escalation for high-risk decisions.
- Keep evidence access restricted, audited, and retention-limited. Do not expose private evidence in public feeds, analytics, or general Office summaries.
- Add synthetic-account and adversarial workflow tests covering account switching, blocked users, re-registration, group invitations, and live-session edge cases.

### Location and Office isolation

- Office work-presence location is opt-in, visible, purpose-limited, and active only during an explicitly started work session.
- Stop collection when the work session ends; provide an immediate stop control and clear collection state.
- Keep precise location, geofence definitions, saved pins, radii, routes, and location history in Office-scoped storage and authorization.
- Do not copy Office location data into public profiles, social discovery, public feed ranking, third-party content, public analytics, or public APIs.
- Public social location features, if any are separately approved, must use a distinct purpose, consent, schema, and access policy; they must not reuse Office work-presence records.
- Add tests proving public-member credentials cannot read or mutate Office location records and Office commands cannot be invoked through public product routes.

### AI and Media Studio

- Keep Pip chat, task execution, terminal/repository tools, Office commands, and Media Studio controls behind Office authorization.
- Separate AI orchestration permissions from the permissions of the user who requested an action. Model output must never grant a capability.
- Require explicit review/confirmation for consequential commands, deployment, destructive operations, and external publication.
- Apply prompt and media safety checks before generation and before publication; quarantine uncertain outputs for review.
- Use bounded queues, concurrency limits, per-account quotas, cancellation, idempotency, and cost ceilings for generation jobs.
- Keep provider keys and gateway credentials server-side. Never put them in web/mobile bundles, logs, or generated artifacts.

## Phase 2 — Office/public service boundary

- Maintain separate authorization audiences/scopes for public member sessions and Office operator sessions.
- Office operator endpoints must fail closed when Office credentials or authorization state are missing.
- Do not rely on CORS, hidden UI controls, hostname checks alone, or client-side role flags as authorization.
- Require authorization at every server route and at downstream service-to-service calls; propagate only narrowly scoped service credentials.
- Keep Office command execution and location data out of the public API contract.
- Review all route registrations and middleware ordering in `backend/index.js`; Express middleware added after a route does not protect that earlier route.
- Add route-matrix tests for anonymous, ordinary member, Office operator, and service identities. Test both allowed and denied methods, not just page rendering.
- Review the four separately deployed API, pipeline, web, and Office services plus Cloudflare edge/routing rules. A code change in one service does not prove the other services enforce the same policy.

## Phase 3 — infrastructure target

Target flow:

```text
Office UI
  ├── Pip → UFIConnect.ai gateway → configured model/provider
  └── Media Studio → bounded job queue → rented generation/processing compute
                                      └── rented object storage

UFI VPN app → UFI VPN control plane → rented gateway servers running WireGuard
                                      └── UFI-managed enrollment, keys, policy,
                                          revocation, routing, and monitoring
```

- Keep public UFIConnect social APIs separate from Office AI and command APIs.
- Use rented compute for generation and media processing; select providers only after capacity, privacy, regionality, and total-cost review.
- Use rented object storage with encryption, lifecycle rules, access controls, integrity checks, and tested restore/export procedures.
- Wire the existing UFI VPN client/control plane to rented WireGuard gateways only after gateway provisioning, key lifecycle, DNS handling, kill-switch behavior, leak tests, abuse controls, and incident response are validated.
- Do not infer or hardcode the final five-company vendor roster from historical discussions. Confirm the roster against the user's current decision before replacing integrations or credentials.

## Phase 4 — release gates

A security phase is not complete until all applicable items have evidence:

1. Route inventory and authorization matrix reviewed.
2. Unit, integration, and regression tests pass.
3. Adult/minor and abuse-case synthetic tests pass.
4. Office location isolation tests pass.
5. Public API contract contains no Office-only commands or work-location data.
6. Media generation safety, queue, quota, and cost-limit tests pass.
7. VPN leak, DNS, routing, revocation, and reconnect tests pass.
8. Secrets scan and dependency/security checks complete.
9. Manual review of logs, retention, moderation access, and incident escalation complete.
10. Rollback plan and owner approval recorded.

A passing build or test suite is not a penetration test, independent security assessment, legal opinion, or compliance certification.

## Current repository observations

The current `main` branch has a shared Express backend in `backend/index.js`, an Office token gate, many individually gated `/office/*` management routes, an Office AI implementation in `backend/office-ai.js`, and a managed VPN implementation in `backend/managed-vpn.js`. The Office AI file currently defines `@cf/google/gemma-4-26b-a4b-it` as its default model. That is a code observation, not confirmation that this is the user's intended original Pip model or the live deployed configuration.

The existing `/office/feed` routes are member feed routes and must not be swept into a blanket Office-operator middleware rule merely because their URL begins with `/office`. Route protection must be applied by capability and route inventory, not by an unsafe broad prefix assumption.

The current Render Blueprint still contains Cloudinary upload settings and Cloudflare-based Office AI configuration. Those integrations must be migrated deliberately after the final vendor roster and Pip model string are verified. This plan does not remove or replace them.

## Scope of this commit

This commit records the agreed target boundaries and implementation gates on a private working branch. It does not modify runtime routes, moderation behavior, navigation, model routing, VPN gateway configuration, storage providers, DNS, or deployments. Those changes require code-level implementation and tests in subsequent commits.
