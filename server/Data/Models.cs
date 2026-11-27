namespace ApresRideau.Api.Data;

/// <summary>Un musée = un compte privé.</summary>
public class Museum
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string City { get; set; } = "Bruxelles";
    public string Email { get; set; } = "";
    public string PasswordHash { get; set; } = "";
    public bool NotifOn { get; set; } = true;
    public bool ErpEnabled { get; set; }
    public int Points { get; set; } = 100;
}

/// <summary>Jeton de connexion (Bearer) d'un musée.</summary>
public class Session
{
    public string Token { get; set; } = "";
    public int MuseumId { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class Exhibition
{
    public int Id { get; set; }
    public int MuseumId { get; set; }
    public Museum? Museum { get; set; }
    public string Title { get; set; } = "";
    public string Dates { get; set; } = "";
    /// <summary>"active" ou "closed".</summary>
    public string Status { get; set; } = "active";
    public int Delay { get; set; } = 14;
    public DateTime? ClosedAt { get; set; }
    public string? CloseMessage { get; set; }
    public bool FromErp { get; set; }
    public List<Material> Materials { get; set; } = new();
}

public class Material
{
    public int Id { get; set; }
    public int ExhibitionId { get; set; }
    public Exhibition? Exhibition { get; set; }
    public string Name { get; set; } = "";
    /// <summary>Clé du type de matériau (mdf, plexi, textile, carton, led, alu, pvc, pu, wood, glass).</summary>
    public string Kind { get; set; } = "mdf";
    public double Kg { get; set; }
    /// <summary>Traitements séparés par des virgules (Peinture, Colle…).</summary>
    public string Treatments { get; set; } = "";
    public string Spec { get; set; } = "";
    /// <summary>neuf, tb, bon, use, abime.</summary>
    public string Condition { get; set; } = "bon";
    public string? Suggested { get; set; }
    /// <summary>reuse, don, recycle, burn, trash ou null (à classer).</summary>
    public string? Destination { get; set; }
    public DateTime? AvailableFrom { get; set; }
    public DateTime? AvailableUntil { get; set; }
    public int? ClaimedByMuseumId { get; set; }
}

public class ClaimRequest
{
    public int Id { get; set; }
    public int MaterialId { get; set; }
    public int RequesterId { get; set; }
    public string Message { get; set; } = "";
    public string Slot { get; set; } = "";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class Notification
{
    public int Id { get; set; }
    public int MuseumId { get; set; }
    public string Text { get; set; } = "";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public bool Read { get; set; }
}

public class PointEntry
{
    public int Id { get; set; }
    public int MuseumId { get; set; }
    public string Text { get; set; } = "";
    public int Delta { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

/// <summary>Données du module ERP MUNDAFLOW, stockées en JSON par musée (prototype).</summary>
public class ErpDocument
{
    public int MuseumId { get; set; }
    public string Json { get; set; } = "{}";
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
