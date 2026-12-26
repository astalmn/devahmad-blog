CREATE TABLE IF NOT EXISTS comments(
 id INTEGER PRIMARY KEY AUTOINCREMENT, page_id TEXT NOT NULL, article_title TEXT NOT NULL,
 name TEXT NOT NULL, email TEXT, content TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending',
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS comments_by_page ON comments(page_id,status,created_at);
CREATE TABLE IF NOT EXISTS comment_rate_limits(
 client_key TEXT NOT NULL, window_start INTEGER NOT NULL, count INTEGER NOT NULL,
 PRIMARY KEY(client_key,window_start)
);
-- Additive migration. Run after the original comments schema.
CREATE TABLE IF NOT EXISTS comment_replies (
 comment_id INTEGER PRIMARY KEY REFERENCES comments(id) ON DELETE CASCADE,
 parent_id INTEGER NOT NULL REFERENCES comments(id) ON DELETE CASCADE,
 CHECK (comment_id <> parent_id)
);
CREATE INDEX IF NOT EXISTS comment_thread ON comment_replies(parent_id);
CREATE TABLE IF NOT EXISTS comment_likes (
 comment_id INTEGER NOT NULL REFERENCES comments(id) ON DELETE CASCADE,
 visitor TEXT NOT NULL,
 PRIMARY KEY(comment_id,visitor)
);
CREATE TABLE IF NOT EXISTS author_hearts (
 comment_id INTEGER PRIMARY KEY REFERENCES comments(id) ON DELETE CASCADE,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TRIGGER IF NOT EXISTS remove_discussion_tree BEFORE DELETE ON comments
BEGIN
 DELETE FROM comments WHERE id IN (
  WITH RECURSIVE children(id) AS (
   SELECT comment_id FROM comment_replies WHERE parent_id=OLD.id
   UNION SELECT r.comment_id FROM comment_replies r JOIN children c ON c.id=r.parent_id
  ) SELECT id FROM children
 );
END;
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
