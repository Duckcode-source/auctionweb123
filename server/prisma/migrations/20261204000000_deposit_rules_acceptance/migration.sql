-- Legacy deposits keep NULL: do not fabricate historical user consent.
ALTER TABLE deposits ADD COLUMN rules_version VARCHAR(32);
ALTER TABLE deposits ADD COLUMN rules_accepted_at TIMESTAMPTZ;
ALTER TABLE deposits ADD CONSTRAINT deposits_rules_acceptance_pair
  CHECK ((rules_version IS NULL AND rules_accepted_at IS NULL)
      OR (rules_version IS NOT NULL AND rules_accepted_at IS NOT NULL));
