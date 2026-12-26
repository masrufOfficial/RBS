

record Audit(DateTimeOffset Time, string Period, int Id, string Actor, string Event);
record Chat(string Period, string Actor, string Question, string Answer, string Tool, DateTimeOffset Time, List<ToolResult> Steps);
record Command(string Period, int Version, string Action, string? Value);
record Question(string Period, string Text, int? Id);
record Persona(string Role);
record CreateCycle(string Period);
