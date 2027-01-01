-- Times are in milliseconds, sizes in bytes. Every row belongs to one user, and every query names that user.
CREATE TABLE users (uid TEXT PRIMARY KEY, email TEXT NOT NULL, plan TEXT NOT NULL DEFAULT 'free', paid_until INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL);
CREATE TABLE projects (uid TEXT NOT NULL, id TEXT NOT NULL, kind TEXT NOT NULL, name TEXT NOT NULL, version INTEGER NOT NULL, size INTEGER NOT NULL, files TEXT NOT NULL, object TEXT NOT NULL, updated INTEGER NOT NULL, PRIMARY KEY (uid, id));
CREATE TABLE files (uid TEXT NOT NULL, id TEXT NOT NULL, size INTEGER NOT NULL, ready INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, PRIMARY KEY (uid, id));
