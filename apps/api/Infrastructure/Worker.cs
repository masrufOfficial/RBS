using Microsoft.Data.Sqlite;
using System.Text.Json;

class Worker(Store store, Catalog catalog, ILogger<Worker> log) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken token)
    {
        while (!token.IsCancellationRequested)
        {
            try
            {
                if (store.HasQueued()) store.Use(d =>
                {
                    foreach (var r in d.Runs.Where(r => r.Status == "Queued"))
                    {
                        try { Pilot.Process(r, catalog); }
                        catch (Exception ex) when (ex is IOException or JsonException or InvalidOperationException or ArithmeticException)
                        {
                            r.Status = "Failed"; r.Reason = "The synthetic source could not be processed."; r.Hash = null; r.Csv = null;
                            log.LogError("Pilot failed for template {Template} in {Period}", r.Id, r.Period);
                        }
                        r.Version++; d.Audit.Add(new(DateTimeOffset.UtcNow, r.Period, r.Id, "Demo worker", r.Status));
                    }
                    return true;
                }, true);
            }
            catch (SqliteException ex) when (ex.SqliteErrorCode is 5 or 6) { log.LogWarning("Database busy; worker will retry."); }
            await Task.Delay(700, token);
        }
    }
}
