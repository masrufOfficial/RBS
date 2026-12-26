using Microsoft.Data.Sqlite;
using System.Text.Json;

class Store
{

    readonly string path;
    public Store(Catalog catalog)
    {
        path = Path.GetFullPath(Environment.GetEnvironmentVariable("RBS_DEMO_STORE") ?? Path.Combine(AppContext.BaseDirectory, "../../../../../.runtime/demo.db"));
        Directory.CreateDirectory(Path.GetDirectoryName(path)!);
        using var db = Open();
        using var tx = db.BeginTransaction();
        Execute(db, tx, File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "001_demo.sql")));
        if (Read<string>(db, tx, "SELECT period FROM run LIMIT 1", x => x.GetString(0)).Count != 0) { tx.Commit(); return; }
        var d = new Data();
        foreach (var period in new[] { "2026-12-31", "2026-11-30", "2026-09-30" })
            foreach (var t in catalog.CatalogItems.Where(t => !period.Contains("-11-") || t.Frequency == "Monthly"))
            {
                var status = t.Id switch { 1264 or 1261 or 1270 => "Blocked", 1258 or 1263 or 1266 or 1259 => "Approved", 1242 or 1262 => "In review", _ => "In preparation" };
                var reason = t.Id switch { 1264 => "Credit Risk input required for LAST ICRRS SCORE.", 1261 => "All Claims requires an approved revision.", 1270 => "Monthly and Quarterly Main require approved results.", _ => "" };
                d.Runs.Add(new() { Period = period, Id = t.Id, Status = status, Reason = reason });
                d.Audit.Add(new(DateTimeOffset.UtcNow, period, t.Id, "Demo fixture", "Initialized • " + status));
            }
        foreach (var r in d.Runs) SaveRun(db, tx, r);
        foreach (var e in d.Audit) Append(db, tx, "audit", e);
        tx.Commit();
    }
    SqliteConnection Open()
    {
        var db = new SqliteConnection(new SqliteConnectionStringBuilder { DataSource = path, ForeignKeys = true, DefaultTimeout = 10 }.ToString());
        db.Open(); return db;
    }
    static void Execute(SqliteConnection db, SqliteTransaction tx, string sql, params (string key, object value)[] args)
    {
        using var cmd = db.CreateCommand(); cmd.Transaction = tx; cmd.CommandText = sql;
        foreach (var (key, value) in args) cmd.Parameters.AddWithValue(key, value);
        cmd.ExecuteNonQuery();
    }
    static List<T> Read<T>(SqliteConnection db, SqliteTransaction tx, string sql, Func<SqliteDataReader, T> parse)
    {
        using var cmd = db.CreateCommand(); cmd.Transaction = tx; cmd.CommandText = sql;
        using var reader = cmd.ExecuteReader(); List<T> items = [];
        while (reader.Read()) items.Add(parse(reader)); return items;
    }
    static void SaveRun(SqliteConnection db, SqliteTransaction tx, Run r)
    {
        Execute(db, tx,
        "INSERT INTO run(period,id,payload) VALUES($p,$id,$v) ON CONFLICT(period,id) DO UPDATE SET payload=excluded.payload",
        ("$p", r.Period), ("$id", r.Id), ("$v", JsonSerializer.Serialize(r)));
        Execute(db, tx, "INSERT INTO revision(period,id,version,payload) VALUES($p,$id,$rev,$v)", ("$p", r.Period), ("$id", r.Id), ("$rev", r.Version), ("$v", JsonSerializer.Serialize(r)));
    }
    static void Append<T>(SqliteConnection db, SqliteTransaction tx, string table, T item) => Execute(db, tx,
        table == "audit" ? "INSERT INTO audit(payload) VALUES($v)" : "INSERT INTO chat(payload) VALUES($v)", ("$v", JsonSerializer.Serialize(item)));
    public T Use<T>(Func<Data, T> f, bool write = false)
    {
        using var db = Open(); using var tx = db.BeginTransaction(deferred: !write);
        var d = new Data
        {
            Runs = Read(db, tx, "SELECT payload FROM run ORDER BY rowid", x => JsonSerializer.Deserialize<Run>(x.GetString(0))!),
            Audit = Read(db, tx, "SELECT payload FROM audit ORDER BY seq", x => JsonSerializer.Deserialize<Audit>(x.GetString(0))!),
            Chats = Read(db, tx, "SELECT payload FROM chat ORDER BY seq", x => JsonSerializer.Deserialize<Chat>(x.GetString(0))!)
        };
        var versions = d.Runs.ToDictionary(r => (r.Period, r.Id), r => r.Version);
        var auditCount = d.Audit.Count; var chatCount = d.Chats.Count;
        var result = f(d);
        if (write)
        {
            foreach (var r in d.Runs.Where(r => !versions.TryGetValue((r.Period, r.Id), out var version) || version != r.Version)) SaveRun(db, tx, r);
            foreach (var e in d.Audit.Skip(auditCount)) Append(db, tx, "audit", e);
            foreach (var e in d.Chats.Skip(chatCount)) Append(db, tx, "chat", e);
        }
        tx.Commit(); return result;
    }
    public bool HasQueued() { using var db = Open(); using var cmd = db.CreateCommand(); cmd.CommandText = "SELECT 1 FROM run WHERE json_extract(payload,'$.Status')='Queued' LIMIT 1"; return cmd.ExecuteScalar() != null; }
    public static Run Find(Data d, string p, int id) => d.Runs.Find(r => r.Id == id && r.Period == p) ?? throw new DomainError(404, "Return unavailable for this period.");
}
