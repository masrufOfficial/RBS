using System.Text.Json;

record Catalog(string Version, Template[] CatalogItems)
{
    public static Catalog Load()
    {
        using var json = JsonDocument.Parse(File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "catalog.json")));
        var root = json.RootElement;
        return new(root.GetProperty("version").GetString()!, root.GetProperty("catalog").Deserialize<Template[]>(JsonSerializerOptions.Web)!);
    }
}
