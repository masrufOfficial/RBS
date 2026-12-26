

class DomainError(int code, string message) : Exception(message) { public int Code => code; }
