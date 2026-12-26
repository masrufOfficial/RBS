using System.Text.Json;
using System.Text;
using System.Security.Cryptography;
using System.Globalization;

static class Pilot
{
    public static void Apply(Run r, Command c, string actor)
    {
        if (r.Version != c.Version) throw new DomainError(409, "The revision changed. Refresh before continuing.");
        var required = c.Action switch { "input" => "Credit Risk Maker", "verify" => "Credit Risk Checker", "run" or "review" => "RBS Maker", "approve" or "reject" => "RBS Checker", "export" or "archive" => "Compliance", _ => throw new DomainError(400, "Unknown action.") };
        if (actor != required) throw new DomainError(403, "This action requires " + required + ".");
        switch (c.Action, r.Status)
        {
            case ("input", "Blocked"):
                if (!decimal.TryParse(c.Value, NumberStyles.AllowDecimalPoint, CultureInfo.InvariantCulture, out var score) || score < 0 || score > 100) throw new DomainError(422, "Enter a synthetic score between 0 and 100.");
                r.Score = score.ToString(CultureInfo.InvariantCulture); r.Status = "Input review"; r.Reason = "Credit Risk Checker must verify the score."; break;
            case ("verify", "Input review"): r.InputApproved = true; r.Status = "In preparation"; r.Reason = ""; break;
            case ("run", "In preparation" or "Rejected" or "Validation failed" or "Failed") when r.InputApproved:
                if (c.Value is not (null or "" or "Standard" or "Reconciliation variance" or "Missing source key" or "Unavailable source fixture" or "Negative exposure" or "Zero net exposure")) throw new DomainError(422, "Unknown synthetic scenario.");
                r.Scenario = string.IsNullOrEmpty(c.Value) ? "Standard" : c.Value; r.Hash = null; r.Csv = null; r.Reason = ""; r.Rows = []; r.Headers = []; r.Snapshot = null; r.Config = null; r.ReportedTotal = null; r.ControlTotal = null; r.Maker = actor; r.Status = "Queued"; break;
            case ("review", "Ready for review"): r.Status = "In review"; break;
            case ("approve", "In review") when actor != r.Maker && r.Hash != null: r.Checker = actor; r.ApprovalBinding = Binding(r); r.Status = "Approved"; break;
            case ("reject", "In review"): r.Status = "Rejected"; break;
            case ("export", "Approved") when r.Checker != null && r.ApprovalBinding == Binding(r): r.Status = "Exported"; break;
            case ("archive", "Exported"):
                if (string.IsNullOrWhiteSpace(c.Value) || c.Value.Length > 100) throw new DomainError(422, "A demo submission receipt is required.");
                r.Receipt = c.Value; r.Status = "Archived"; break;
            default: throw new DomainError(409, "This transition is unavailable for the current revision.");
        }
        r.Version++;
    }
    static string Binding(Run r) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(JsonSerializer.Serialize(new { r.Period, r.Id, r.Score, r.InputApproved, r.Config, r.Snapshot, r.Hash, r.Maker, r.Scenario, Rule = "SYNTHETIC-PD-1" }))));
    public static void Process(Run r, Catalog catalog)
    {
        // Non-regulatory fixture. Source values and rule percentages are synthetic.
        var t = catalog.CatalogItems.Single(t => t.Id == 1264);
        r.Headers = t.Fields.Select(f => f.GetProperty("field").GetString()!).ToArray();
        var file = r.Scenario == "Unavailable source fixture" ? "absent-demo-fixture.json" : "past-due.json";
        r.Snapshot = File.ReadAllText(Path.Combine(AppContext.BaseDirectory, file));
        var source = JsonSerializer.Deserialize<LoanFixture>(r.Snapshot, JsonSerializerOptions.Web)!;
        source = r.Scenario switch
        {
            "Missing source key" => source with { BorrowerId = "" },
            "Negative exposure" => source with { Outstanding = -100m },
            "Zero net exposure" => source with { Outstanding = source.MaintainedProvision },
            "Reconciliation variance" => source with { ControlTotal = source.ControlTotal + 1m },
            _ => source
        };
        r.Snapshot = JsonSerializer.Serialize(source, JsonSerializerOptions.Web);
        r.Config = catalog.Version;
        decimal outstanding = source.Outstanding, provision = source.MaintainedProvision, weight = source.RiskWeight, net = outstanding - provision;
        if (outstanding < 0 || net <= 0)
        {
            r.Status = "Validation failed";
            r.Reason = "Synthetic rule requires positive net exposure and a nonnegative balance.";
            return;
        }
        r.Rows = [[r.Period, "DEMO-FI", source.BorrowerId, source.Branch, source.Borrower, "Synthetic group", "Demo corporate", "Demo claim", "Demo sector", "Demo past due", source.DaysPastDue.ToString(), "Demo branch", "Demo grade", r.Score ?? "", "Demo external grade", "Demo agency", r.Period, "Demo BB grade", source.ExposureLimit.ToString(), outstanding.ToString(), source.InterestSuspense.ToString(), "Demo collateral", source.EligibleSecurity.ToString(), (outstanding - source.InterestSuspense - source.EligibleSecurity).ToString(), source.RequiredProvision.ToString(), provision.ToString(), net.ToString(), Math.Round(provision / net * 100, 4).ToString(), weight.ToString(), (net * weight / 100).ToString()]];
        r.ControlTotal = source.ControlTotal;
        r.ReportedTotal = r.Rows.Sum(row => decimal.Parse(row[19], CultureInfo.InvariantCulture));
        if (r.Headers.Length != 30 || r.Rows.Any(row => row.Length != 30 || row.Any(string.IsNullOrWhiteSpace)) || r.ControlTotal != r.ReportedTotal || !r.InputApproved)
        { r.Status = "Validation failed"; r.Reason = r.Scenario == "Missing source key" ? "Missing synthetic borrower key." : "Exposure differs from the synthetic control total."; return; }
        static string Line(string[] row) => string.Join(",", row.Select(v => "\"" + v.Replace("\"", "\"\"") + "\""));
        r.Config = catalog.Version;
        r.Csv = Line(r.Headers) + "\r\n" + string.Join("\r\n", r.Rows.Select(Line)) + "\r\n";
        r.Hash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(r.Csv)));
        r.Status = "Ready for review";
    }
}
