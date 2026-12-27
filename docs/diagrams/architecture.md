# Architecture

```mermaid
flowchart LR
  U[Owner or guardian] --> R[React wallet]
  V[Code holder] --> P[Verifier portal]
  R -->|same origin JSON| F[Flask request checks]
  P -->|bearer code| F
  F --> A[Account and consent routes]
  A --> C[Identity claim projection]
  C --> K[Fernet]
  A --> D[(SQLite via SQLAlchemy)]
  C --> D
  F --> G[Local LangGraph planner]
  F --> H[OpenCV and MediaPipe]
  G -->|proposal only| R
```

```mermaid
erDiagram
    USER ||--o| IDENTITY : owns
    USER ||--o{ SESSION : authenticates
    USER ||--o{ VERIFICATION_CODE : receives
    USER ||--o{ AUDIT_LOG : generates
    USER ||--o{ GUARDIAN : appoints
    USER ||--o{ GUARDIAN : assists
    USER ||--o{ CONSENT : grants
    CONSENT ||--o{ SHARING_TOKEN : permits
```

## Persistence

SQLAlchemy definitions in backend/models are authoritative. Run `python -m database.schema.generate` from the root to refresh database/schema/schema.sql. create_all initializes absent tables only. Plan migrations before changing existing installations.

|Table|Stored data and scope|
|---|---|
|user|Unique alias, salted scrypt hash, combined verification state|
|identity|Owner uid and authenticated ciphertext of issued fictional profile, birth date and generated DEMO identifier|
|session|Owner, token digest, CSRF secret, Unix expiry|
|verification_code|Owner, simulated channel, session-bound digest and Unix expiry|
|consent|Owner, comma-separated allowlisted fields, Unix expiry, revocation flag|
|sharing_token|Unique digest and reference to consent, which controls validity|
|guardian|Owner uid and authorized helper user ID|
|audit_log|Owner, event code, Unix timestamp and alert flag|

Timestamps are seconds since Unix epoch. The browser displays local time. The server checks expiry independently. The intended one-profile-per-user rule is enforced by the registration flow. The database is local to the host. No automatic pruning, backup, migrations or tamper-evident audit service are included.
