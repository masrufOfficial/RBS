using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using System.Security.Claims;
using System.Globalization;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;
using System.Text;
CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
if (args.Contains("--worker"))
{
    var background = Host.CreateApplicationBuilder();
    background.Services.AddSingleton(Catalog.Load());
    background.Services.AddSingleton<Store>();
    background.Services.AddHostedService<Worker>();
    await background.Build().RunAsync();
    return;
}
var builder = WebApplication.CreateBuilder(args);
var port = int.TryParse(Environment.GetEnvironmentVariable("RBS_DEMO_PORT"), out var value) ? value : 5138;
builder.WebHost.UseUrls($"http://127.0.0.1:{port}");
builder.Services.AddAuthentication("demo").AddCookie("demo", o =>
{
    o.Cookie.Name = "rbs.demo"; o.Cookie.SameSite = SameSiteMode.Strict; o.ExpireTimeSpan = TimeSpan.FromHours(4);
    o.Events.OnRedirectToLogin = c => { c.Response.StatusCode = 401; return Task.CompletedTask; };
});
builder.Services.AddAuthorization();
builder.Services.AddOpenApi();
builder.WebHost.ConfigureKestrel(o => o.Limits.MaxRequestBodySize = 16384);
builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = 429;
    o.AddFixedWindowLimiter("demo-tools", l => { l.PermitLimit = 60; l.Window = TimeSpan.FromMinutes(1); l.QueueLimit = 0; });
});
builder.Services.AddSingleton<Knowledge>(); builder.Services.AddSingleton(Catalog.Load()); builder.Services.AddSingleton<Store>();
var app = builder.Build();
app.Use(async (ctx, next) =>
{
    ctx.Response.Headers.CacheControl = "no-store";
    ctx.Response.Headers["X-Correlation-ID"] = ctx.TraceIdentifier;
    ctx.Response.Headers["X-Content-Type-Options"] = "nosniff";
    if (ctx.Request.Method == "POST" && (!ctx.Request.HasJsonContentType() || ctx.Request.Headers["X-Rbs-Workspace"] != "demo"))
    { ctx.Response.StatusCode = 400; return; }
    try { await next(); } catch (DomainError e) { await Results.Problem(e.Message, statusCode: e.Code).ExecuteAsync(ctx); }
});
app.UseRateLimiter(); app.UseAuthentication(); app.UseAuthorization();
app.MapOpenApi("/api/v1/openapi/{documentName}.json").RequireAuthorization();
app.MapGet("/health", () => Results.Ok(new { status = "ok", environment = "synthetic" }));
var api = app.MapGroup("/api/v1");
api.MapPost("/demo/session", async (Persona p, HttpContext ctx) =>
{
    if (!new[] { "RBS Maker", "RBS Checker", "Credit Risk Maker", "Credit Risk Checker", "Compliance" }.Contains(p.Role)) return Results.BadRequest();
    await ctx.SignInAsync("demo", new(new ClaimsIdentity([new Claim(ClaimTypes.Name, p.Role)], "demo")));
    return Results.Ok(new { role = p.Role });
});
var auth = api.MapGroup("").RequireAuthorization();
auth.MapGet("/workspace", (string period, Store db, Catalog catalog, HttpContext ctx) => db.Use(d =>
{
    var runs = d.Runs.Where(r => r.Period == period).ToList();
    if (runs.Count == 0) throw new DomainError(404, "Unknown reporting period.");
    return new
    {
        role = ctx.User.Identity!.Name,
        periods = d.Runs.Select(r => r.Period).Distinct(),
        reports = runs.Select(r =>
        {
            var t = catalog.CatalogItems.Single(t => t.Id == r.Id);
            return new { r.Id, t.Name, t.Day, t.Frequency, t.Grain, t.Sheet, t.Kind, t.Files, r.Status, r.Version, r.Reason, r.Hash, r.Receipt, fields = t.Fields.Length, available = t.Fields.Count(f => f.GetProperty("status").GetString() is string s && (s.StartsWith("Have") || s.StartsWith("Parameter"))) };
        }),
        audit = d.Audit.Where(e => e.Period == period).Reverse().ToList(),
        chats = d.Chats.Where(e => e.Period == period && e.Actor == ctx.User.Identity.Name).TakeLast(30).ToList()
    };
}));
auth.MapGet("/ai/knowledge/documents", (Knowledge kb) => kb.Documents());
auth.MapGet("/ai/knowledge/search", (string? q, string? document, Knowledge kb) => kb.Search(q, document));
auth.MapGet("/templates", (Catalog c) => c.CatalogItems.Select(t => new { t.Id, t.Name, t.Frequency, t.Day, t.Files, t.Kind, t.Sheet, Version = c.Version, Specification = "Pending approval" }));
auth.MapPost("/cycles", (CreateCycle c, Store db, Catalog catalog, HttpContext ctx) => db.Use(d =>
{
    if (ctx.User.Identity!.Name != "RBS Maker") throw new DomainError(403, "RBS Maker access required.");
    if (!DateOnly.TryParseExact(c.Period, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var date) || date.Day != DateTime.DaysInMonth(date.Year, date.Month))
        throw new DomainError(422, "Select the last calendar day of the reporting month.");
    if (d.Runs.Any(r => r.Period == c.Period)) throw new DomainError(409, "This cycle already exists.");
    foreach (var t in catalog.CatalogItems.Where(t => date.Month % 3 == 0 || t.Frequency == "Monthly"))
    {
        d.Runs.Add(new Run
        {
            Id = t.Id,
            Period = c.Period,
            Status = t.Id == 1264 ? "Blocked" : "In preparation",
            Reason = t.Id == 1264 ? "Credit Risk input required for LAST ICRRS SCORE." : ""
        });
    }
    d.Audit.Add(new(DateTimeOffset.UtcNow, c.Period, 0, ctx.User.Identity.Name, "Created synthetic cycle"));
    return new { c.Period };
}, true));
auth.MapGet("/cycles", (Store db) => db.Use(d => d.Runs.GroupBy(r => r.Period).Select(g => new { period = g.Key, returns = g.Count() }).ToList()));
auth.MapGet("/mappings", (string? search, int? id, string? status, int? offset, Catalog c) =>
{
    var all = c.CatalogItems.Where(t => id == null || id == t.Id).SelectMany(t => t.Fields.Select(f => new { t.Id, t.Name, t.Kind, Item = f }));
    if (!string.IsNullOrWhiteSpace(search)) all = all.Where(r => r.Item.GetRawText().Contains(search, StringComparison.OrdinalIgnoreCase) || r.Name.Contains(search, StringComparison.OrdinalIgnoreCase));
    if (!string.IsNullOrWhiteSpace(status)) all = all.Where(r => r.Item.GetProperty("status").GetString() == status);
    var found = all.ToList(); return new { total = found.Count, items = found.Skip(Math.Max(0, offset ?? 0)).Take(25), version = c.Version };
});
auth.MapGet("/jobs", (string period, Store db) => db.Use(d => d.Audit.Where(e => e.Period == period && (e.Actor == "Demo worker" || e.Event.StartsWith("run "))).Reverse().Take(100).ToList()));
auth.MapGet("/runs/1264/manifest", (string period, Store db) => db.Use(d =>
{
    var r = Store.Find(d, period, 1264);
    return new
    {
        r.Period,
        r.Version,
        r.Config,
        r.Hash,
        r.Maker,
        r.Checker,
        r.Receipt,
        r.Scenario,
        r.Score,
        r.InputApproved,
        r.Snapshot,
        rule = "SYNTHETIC-PD-1",
        rowCount = r.Rows.Length,
        r.ControlTotal,
        r.ReportedTotal
    };
}));
auth.MapGet("/templates/{id:int}", (int id, Catalog c) => c.CatalogItems.FindById(id));
auth.MapGet("/runs/1264/rows", (string period, Store s) => s.Use(d => { var r = Store.Find(d, period, 1264); return new { r.Headers, r.Rows, r.Config, r.Hash }; }));
auth.MapPost("/runs/1264/actions", (Command c, HttpContext ctx, Store s) => s.Use(d =>
{
    var r = Store.Find(d, c.Period, 1264); var actor = ctx.User.Identity!.Name!; Pilot.Apply(r, c, actor);
    d.Audit.Add(new(DateTimeOffset.UtcNow, c.Period, 1264, actor, c.Action + " • " + r.Status)); return new { r.Status, r.Version };
}, true));
auth.MapGet("/exports/1264", (string period, HttpContext ctx, Store s) => s.Use(d =>
{
    if (ctx.User.Identity!.Name != "Compliance") throw new DomainError(403, "Compliance access required.");
    var r = Store.Find(d, period, 1264); if (r.Status is not ("Exported" or "Archived") || r.Csv == null) throw new DomainError(409, "No sealed export.");
    return Results.File(Encoding.UTF8.GetBytes(r.Csv), "text/csv", "DEMO-1264-" + period + ".csv");
}));
auth.MapPost("/ai/messages", (Question q, Store db, HttpContext ctx, Catalog catalog) => db.Use(d =>
{
    var chat = ReadTools.Answer(q, d, ctx.User.Identity!.Name!, catalog); d.Chats.Add(chat);
    d.Audit.Add(new(DateTimeOffset.UtcNow, q.Period, q.Id ?? 0, chat.Actor, "Copilot · " + (chat.Steps.Count > 0 ? chat.Tool : "Unsupported request")));
    return chat;
}, true)).RequireRateLimiting("demo-tools");
app.Run();
static class Registry { public static Template FindById(this Template[] templates, int id) => templates.FirstOrDefault(t => t.Id == id) ?? throw new DomainError(404, "Unknown template."); }

