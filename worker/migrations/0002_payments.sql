-- One row for each time someone went to pay. Only a signed answer from PayU turns it into `paid`.
CREATE TABLE payments (txnid TEXT PRIMARY KEY, uid TEXT NOT NULL, item TEXT NOT NULL, rupees INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'started', payu_id TEXT, created INTEGER NOT NULL, paid INTEGER);
