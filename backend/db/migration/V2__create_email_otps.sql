CREATE TABLE email_otps (
  email      VARCHAR(255) NOT NULL,
  purpose    VARCHAR(10)  NOT NULL CHECK (purpose IN ('REGISTER','RESET')),
  otp_hash   VARCHAR(64)  NOT NULL,
  expires_at TIMESTAMPTZ  NOT NULL,
  attempts   INT          NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ  NOT NULL DEFAULT now(),
  PRIMARY KEY (email, purpose)
);