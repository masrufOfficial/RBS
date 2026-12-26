// Deterministic local provider. Every tool consumes the authorized synthetic cycle only.
record ToolContext(string Period, List<Run> Runs, Catalog Catalog, int? Selected);
record ToolResult(string Name, string Evidence, string Result);
record ReadTool(string Name, string Permission, Func<ToolContext, string> Query, string Evidence);
static class ReadTools
{
    private static readonly Dictionary<string, ReadTool> Tools = new ReadTool[]{
        new("get_report_status","workspace.read",c=>string.Join(" · ",c.Runs.GroupBy(r=>r.Status).Select(g=>$"{g.Count()} {g.Key.ToLowerInvariant()}"))+".","Cycle register"),
        new("get_validation_issues","workspace.read",c=>{
            var issues=c.Runs.Where(r=>r.Status is "Blocked" or "Failed" or "Validation failed").Select(r=>$"{c.Catalog.CatalogItems.FindById(r.Id).Name} · {r.Reason}");
            return issues.Any()?string.Join("\n",issues):"No blocking issues in this cycle.";
        },"Run issues"),
        new("get_reporting_calendar","workspace.read",c=>string.Join("\n",c.Runs.Select(r=>c.Catalog.CatalogItems.FindById(r.Id)).GroupBy(t=>t.Day).OrderBy(g=>g.Key).Select(g=>$"Day {g.Key} · {string.Join(", ",g.Select(t=>t.Name))}"))+"\nProvisional schedule after period end.","Workbook B4 on return sheets"),
        new("inspect_return","workspace.read",c=>{
            var r=c.Runs.Find(r=>r.Id==c.Selected)??throw new DomainError(404,"Return unavailable for this cycle.");
            return $"{c.Catalog.CatalogItems.FindById(r.Id).Name} ({r.Id}) is {r.Status.ToLowerInvariant()}. {r.Reason} Revision {r.Version}.";
        },"Return revision"),
        new("get_missing_data_items","workspace.read",c=>{
            var template=c.Catalog.CatalogItems.FindById(c.Selected??1264);
            var missing=template.Fields.Where(f=>f.GetProperty("status").GetString()=="Don't have").ToList();
            return $"{missing.Count} assessed as unavailable in {template.Name}.\n"+string.Join("\n",missing.Take(8).Select(f=>$"{f.GetProperty(template.Kind=="COA"?"meaning":"field")} · {template.Sheet}, row {f.GetProperty("row")}"));
        },"Mapping workbook"),
        new("get_report_dependencies","workspace.read",c=>{
            int[] upstream=c.Selected switch{1261=>[1260],1270=>[1242,1252],_=>[]};
            var names=upstream.Select(id=>$"{c.Catalog.CatalogItems.FindById(id).Name} · {c.Runs.FirstOrDefault(r=>r.Id==id)?.Status??"outside period"}");
            return c.Selected is 1264 or 1260?"Approved Basel rules and approved departmental inputs are required.":upstream.Length>0?string.Join("\n",names):"No upstream return is listed for this template in the local dependency registry.";
        },"Blueprint sections 3–4")
    }.ToDictionary(t => t.Name);
    public static Chat Answer(Question q, Data d, string actor, Catalog catalog)
    {
        if (string.IsNullOrWhiteSpace(q.Text) || q.Text.Length > 500) throw new DomainError(422, "Ask a question of up to 500 characters.");
        var runs = d.Runs.Where(r => r.Period == q.Period).ToList();
        if (runs.Count == 0) throw new DomainError(404, "Unknown reporting period.");
        var text = q.Text.ToLowerInvariant();
        var selected = catalog.CatalogItems.FirstOrDefault(t => text.Contains(t.Id.ToString()) || text.Contains(t.Name.ToLowerInvariant()))?.Id ?? q.Id;
        if (selected == null && text.Contains("ecai")) selected = 1261;
        var context = new ToolContext(q.Period, runs, catalog, selected);
        string[] plan = text switch
        {
            _ when new[] { "approve ", "submit ", "delete ", "activate ", "execute " }.Any(prefix => text.StartsWith(prefix, StringComparison.Ordinal)) => [],
            _ when text.Contains("assess") || text.Contains("readiness") => ["get_report_status", "get_validation_issues"],
            _ when text.Contains("depend") || text.Contains("prerequisite") || text.Contains("before") => ["get_report_dependencies"],
            _ when text.Contains("unavailable") || text.Contains("mapping") => ["get_missing_data_items"],
            _ when text.Contains("deadline") || text.Contains("calendar") => ["get_reporting_calendar"],
            _ when selected.HasValue => ["inspect_return"],
            _ when text.Contains("block") || text.Contains("attention") => ["get_validation_issues"],
            _ when text.Contains("cycle") || text.Contains("summary") => ["get_report_status"],
            _ => []
        };
        var results = new List<ToolResult>();
        foreach (var name in plan.Take(3))
        {
            var tool = Tools[name];
            if (tool.Permission != "workspace.read" || string.IsNullOrEmpty(actor)) throw new DomainError(403, "Read permission required.");
            results.Add(new(tool.Name, tool.Evidence + " · " + q.Period, tool.Query(context)));
        }
        string answer = results.Count == 0 ? "Available tools can inspect cycle readiness, blocked returns, deadlines, dependencies, and missing mappings. No action was taken." : string.Join("\n\n", results.Select(r => r.Result));
        return new(q.Period, actor, q.Text, answer, string.Join(", ", results.Select(t => t.Name)), DateTimeOffset.UtcNow, results);
    }
}
