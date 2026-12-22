CREATE SCHEMA IF NOT EXISTS skillbound;
REVOKE ALL ON SCHEMA skillbound FROM PUBLIC;
CREATE TABLE IF NOT EXISTS skillbound.members (
    name text PRIMARY KEY,
    password bytea NOT NULL
);
CREATE TABLE IF NOT EXISTS skillbound.shortlists (
    username text PRIMARY KEY,
    skills text[] NOT NULL CHECK (cardinality(skills) <= 5)
);
CREATE TABLE IF NOT EXISTS skillbound.state (
    key text PRIMARY KEY CHECK (key IN ('directory', 'publication')),
    value jsonb NOT NULL
);
CREATE TABLE IF NOT EXISTS skillbound.invitation (
    singleton boolean PRIMARY KEY CHECK (singleton),
    digest text NOT NULL,
    expires bigint NOT NULL
);

CREATE TABLE IF NOT EXISTS skillbound.disabled_members (
    name text PRIMARY KEY REFERENCES skillbound.members(name) ON DELETE CASCADE
);
