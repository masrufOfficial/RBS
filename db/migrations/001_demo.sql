CREATE TABLE IF NOT EXISTS run (
    period TEXT NOT NULL, id INTEGER NOT NULL, payload TEXT NOT NULL CHECK(json_valid(payload)),
    PRIMARY KEY(period,id)
);
CREATE TABLE IF NOT EXISTS audit (seq INTEGER PRIMARY KEY, payload TEXT NOT NULL CHECK(json_valid(payload)));
CREATE TABLE IF NOT EXISTS chat (seq INTEGER PRIMARY KEY, payload TEXT NOT NULL CHECK(json_valid(payload)));
CREATE TRIGGER IF NOT EXISTS no_audit_edit BEFORE UPDATE ON audit BEGIN SELECT RAISE(ABORT,'append-only audit'); END;
CREATE TRIGGER IF NOT EXISTS no_audit_delete BEFORE DELETE ON audit BEGIN SELECT RAISE(ABORT,'append-only audit'); END;
CREATE TRIGGER IF NOT EXISTS no_archive_edit BEFORE UPDATE ON run WHEN json_extract(OLD.payload,'$.Status')='Archived' BEGIN SELECT RAISE(ABORT,'sealed archive'); END;
CREATE TRIGGER IF NOT EXISTS no_archive_delete BEFORE DELETE ON run WHEN json_extract(OLD.payload,'$.Status')='Archived' BEGIN SELECT RAISE(ABORT,'sealed archive'); END;


CREATE TABLE IF NOT EXISTS revision (
    period TEXT NOT NULL, id INTEGER NOT NULL, version INTEGER NOT NULL,
    payload TEXT NOT NULL CHECK(json_valid(payload)),
    PRIMARY KEY(period,id,version), FOREIGN KEY(period,id) REFERENCES run(period,id)
);
CREATE TRIGGER IF NOT EXISTS no_revision_edit BEFORE UPDATE ON revision BEGIN SELECT RAISE(ABORT,'immutable revision'); END;
CREATE TRIGGER IF NOT EXISTS no_revision_delete BEFORE DELETE ON revision BEGIN SELECT RAISE(ABORT,'immutable revision'); END;
