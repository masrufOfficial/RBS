using System.Text.Json;
record Passage(string Document, string Version, string Locator, string Text, string Approval);
class Knowledge
{
    readonly Passage[] items = JsonSerializer.Deserialize<Passage[]>(
        File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "knowledge.json")), JsonSerializerOptions.Web)!;
    public object Documents() => items.GroupBy(p => p.Document).Select(g => new { document = g.Key, version = g.First().Version, approval = g.First().Approval, passages = g.Count() });
    public IEnumerable<Passage> Search(string? q, string? document)
    {
        var terms = (q ?? "").Split(' ', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries).Take(10).ToList();
        if (terms.Count == 0) return [];
        return items.Where(p => document == null || p.Document == document)
            .Select(p => new { passage = p, score = terms.Count(t => p.Text.Contains(t, StringComparison.OrdinalIgnoreCase)) })
            .Where(p => p.score > 0).OrderByDescending(p => p.score).Take(12).Select(p => p.passage);
    }
}

