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
