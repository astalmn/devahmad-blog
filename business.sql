-- DevAhmad v7. Additive D1 migration for an existing installation.
CREATE TABLE IF NOT EXISTS da_orders(
 id INTEGER PRIMARY KEY, code TEXT NOT NULL UNIQUE, design TEXT NOT NULL,
 customer TEXT NOT NULL, contact TEXT NOT NULL, details TEXT NOT NULL,
 state TEXT NOT NULL DEFAULT 'new', created INTEGER NOT NULL, updated INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS da_design ON da_orders(design,state);
CREATE TABLE IF NOT EXISTS da_reviews(
 id INTEGER PRIMARY KEY, subject TEXT NOT NULL, author TEXT NOT NULL,
 message TEXT NOT NULL, stars INTEGER NOT NULL, state TEXT NOT NULL DEFAULT 'pending', created INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS da_public ON da_reviews(state,subject,id);
CREATE TABLE IF NOT EXISTS da_metrics(
 event TEXT NOT NULL, asset TEXT NOT NULL, hits INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(event,asset)
);
CREATE TABLE IF NOT EXISTS comment_rate_limits(
 client_key TEXT NOT NULL, window_start INTEGER NOT NULL, count INTEGER NOT NULL, PRIMARY KEY(client_key,window_start)
);
