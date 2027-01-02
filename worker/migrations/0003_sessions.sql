-- Lets a paid browser fetch the studios' code, which is asked for without the sign-in token. Only a hash is kept.
CREATE TABLE sessions (token TEXT PRIMARY KEY, uid TEXT NOT NULL, expires INTEGER NOT NULL);
