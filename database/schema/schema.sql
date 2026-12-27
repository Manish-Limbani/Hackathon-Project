
CREATE TABLE user (
	id INTEGER NOT NULL, 
	alias VARCHAR NOT NULL, 
	password VARCHAR NOT NULL, 
	verified BOOLEAN, 
	PRIMARY KEY (id), 
	UNIQUE (alias)
)

;

CREATE TABLE audit_log (
	id INTEGER NOT NULL, 
	uid INTEGER NOT NULL, 
	event VARCHAR, 
	timestamp INTEGER, 
	alert BOOLEAN, 
	PRIMARY KEY (id), 
	FOREIGN KEY(uid) REFERENCES user (id)
)

;

CREATE TABLE consent (
	id INTEGER NOT NULL, 
	uid INTEGER NOT NULL, 
	fields VARCHAR, 
	expires INTEGER, 
	revoked BOOLEAN, 
	PRIMARY KEY (id), 
	FOREIGN KEY(uid) REFERENCES user (id)
)

;

CREATE TABLE guardian (
	id INTEGER NOT NULL, 
	uid INTEGER NOT NULL, 
	helper INTEGER, 
	PRIMARY KEY (id), 
	FOREIGN KEY(uid) REFERENCES user (id), 
	FOREIGN KEY(helper) REFERENCES user (id)
)

;

CREATE TABLE identity (
	id INTEGER NOT NULL, 
	uid INTEGER NOT NULL, 
	payload BLOB NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(uid) REFERENCES user (id)
)

;

CREATE TABLE session (
	id INTEGER NOT NULL, 
	uid INTEGER NOT NULL, 
	digest VARCHAR, 
	csrf VARCHAR, 
	expires INTEGER, 
	PRIMARY KEY (id), 
	FOREIGN KEY(uid) REFERENCES user (id), 
	UNIQUE (digest)
)

;

CREATE TABLE verification_code (
	id INTEGER NOT NULL, 
	uid INTEGER NOT NULL, 
	channel VARCHAR, 
	digest VARCHAR, 
	expires INTEGER, 
	PRIMARY KEY (id), 
	FOREIGN KEY(uid) REFERENCES user (id)
)

;

CREATE TABLE sharing_token (
	id INTEGER NOT NULL, 
	consent INTEGER, 
	digest VARCHAR, 
	PRIMARY KEY (id), 
	FOREIGN KEY(consent) REFERENCES consent (id), 
	UNIQUE (digest)
)

;
CREATE INDEX ix_audit_log_uid ON audit_log (uid);
CREATE INDEX ix_consent_uid ON consent (uid);
CREATE INDEX ix_guardian_uid ON guardian (uid);
CREATE INDEX ix_identity_uid ON identity (uid);
CREATE INDEX ix_session_uid ON session (uid);
CREATE INDEX ix_verification_code_uid ON verification_code (uid);
