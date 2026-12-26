

class Run
{
    public required string Period { get; set; }
    public int Id { get; set; }
    public required string Status { get; set; }
    public int Version { get; set; } = 1;
    public string Reason { get; set; } = "";
    public string? Score { get; set; }
    public string? Maker { get; set; }
    public string? Checker { get; set; }
    public string? Csv { get; set; }
    public string? Hash { get; set; }
    public string? Config { get; set; }
    public string? ApprovalBinding { get; set; }
    public string? Receipt { get; set; }
    public decimal? ControlTotal { get; set; }
    public decimal? ReportedTotal { get; set; }
    public string? Snapshot { get; set; }
    public string Scenario { get; set; } = "Standard";
    public bool InputApproved { get; set; }
    public string[] Headers { get; set; } = [];
    public string[][] Rows { get; set; } = [];
}
