using System.Text.Json;

record Template(int Id, string Name, string Frequency, int Day, string Kind, string Grain, string Sheet, string[] Files, JsonElement[] Fields);
