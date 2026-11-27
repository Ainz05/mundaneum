using System.Security.Cryptography;
using System.Text.Json;
using ApresRideau.Api.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddDbContext<AppDb>(o => o.UseSqlite(builder.Configuration.GetConnectionString("Default")));

var app = builder.Build();

// Base SQLite créée au premier lancement, puis remplie avec les données de démo.
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDb>();
    db.Database.EnsureCreated();
    Seed.Run(db);
}

// Le front React compilé (client/dist) est copié dans server/wwwroot et servi ici.
app.UseDefaultFiles();
app.UseStaticFiles();

var noBurn = new Dictionary<string, string>
{
    ["led"] = "Déchet électrique : interdit en incinération, collecte dédiée obligatoire.",
    ["alu"] = "Métal non combustible : incinération impossible.",
    ["glass"] = "Verre non combustible : incinération impossible.",
};
var dests = new HashSet<string> { "reuse", "don", "recycle", "burn", "trash" };
var conds = new HashSet<string> { "neuf", "tb", "bon", "use", "abime" };
var delays = new[] { 7, 14, 21 };

var api = app.MapGroup("/api");

// ---------- Comptes ----------
api.MapPost("/auth/register", async (RegisterReq req, AppDb db) =>
{
    var email = (req.Email ?? "").Trim().ToLowerInvariant();
    if (string.IsNullOrWhiteSpace(req.Name)) return Bad("Indiquez le nom du musée.");
    if (!email.Contains('@')) return Bad("Adresse e-mail invalide.");
    if ((req.Password ?? "").Length < 8) return Bad("Le mot de passe doit contenir au moins 8 caractères.");
    if (await db.Museums.AnyAsync(m => m.Email == email)) return Bad("Un compte existe déjà avec cet e-mail.");

    var museum = new Museum
    {
        Name = req.Name.Trim(), City = string.IsNullOrWhiteSpace(req.City) ? "Bruxelles" : req.City.Trim(),
        Email = email, PasswordHash = Passwords.Hash(req.Password!), NotifOn = req.NotifOn, ErpEnabled = req.ErpEnabled,
    };
    db.Museums.Add(museum);
    await db.SaveChangesAsync();
    db.PointEntries.Add(new PointEntry { MuseumId = museum.Id, Text = "Points de bienvenue offerts à l’inscription", Delta = 100 });
    var token = NewSession(db, museum.Id);
    await db.SaveChangesAsync();
    return Results.Ok(new { token, museum = MuseumDto(museum) });
});

api.MapPost("/auth/login", async (LoginReq req, AppDb db) =>
{
    var email = (req.Email ?? "").Trim().ToLowerInvariant();
    var museum = await db.Museums.FirstOrDefaultAsync(m => m.Email == email);
    if (museum == null || !Passwords.Verify(req.Password ?? "", museum.PasswordHash))
        return Bad("E-mail ou mot de passe incorrect.");
    var token = NewSession(db, museum.Id);
    await db.SaveChangesAsync();
    return Results.Ok(new { token, museum = MuseumDto(museum) });
});

api.MapPost("/auth/logout", async (HttpContext ctx, AppDb db) =>
{
    var token = BearerToken(ctx);
    var s = token == null ? null : await db.Sessions.FindAsync(token);
    if (s != null) { db.Sessions.Remove(s); await db.SaveChangesAsync(); }
    return Results.NoContent();
});

api.MapGet("/me", async (HttpContext ctx, AppDb db) =>
{
    var me = await Me(ctx, db);
    return me == null ? Results.Unauthorized() : Results.Ok(MuseumDto(me));
});

api.MapPatch("/me", async (MePatch req, HttpContext ctx, AppDb db) =>
{
    var me = await Me(ctx, db);
    if (me == null) return Results.Unauthorized();
    if (req.NotifOn.HasValue) me.NotifOn = req.NotifOn.Value;
    if (req.ErpEnabled.HasValue) me.ErpEnabled = req.ErpEnabled.Value;
    await db.SaveChangesAsync();
    return Results.Ok(MuseumDto(me));
});

// ---------- Expositions et matériaux ----------
api.MapGet("/exhibitions", async (HttpContext ctx, AppDb db) =>
{
    var me = await Me(ctx, db);
    if (me == null) return Results.Unauthorized();
    await Expire(db);
    var list = await db.Exhibitions.Include(e => e.Materials).Where(e => e.MuseumId == me.Id).OrderBy(e => e.Id).ToListAsync();
    return Results.Ok(list.Select(ExpoDto));
});

api.MapPost("/exhibitions", async (ExpoReq req, HttpContext ctx, AppDb db) =>
{
    var me = await Me(ctx, db);
    if (me == null) return Results.Unauthorized();
    if (string.IsNullOrWhiteSpace(req.Title)) return Bad("Indiquez un titre.");
    var e = new Exhibition { MuseumId = me.Id, Title = req.Title.Trim(), Dates = string.IsNullOrWhiteSpace(req.Dates) ? "Dates à définir" : req.Dates.Trim() };
    db.Exhibitions.Add(e);
    await db.SaveChangesAsync();
    return Results.Ok(ExpoDto(e));
});

api.MapPost("/exhibitions/{id:int}/materials", async (int id, MaterialReq req, HttpContext ctx, AppDb db) =>
{
    var me = await Me(ctx, db);
    if (me == null) return Results.Unauthorized();
    var e = await db.Exhibitions.FirstOrDefaultAsync(x => x.Id == id && x.MuseumId == me.Id);
    if (e == null) return Results.NotFound();
    if (e.Status != "active") return Bad("L’exposition est clôturée.");
    var error = ValidateMaterial(req);
    if (error != null) return Bad(error);
    var m = NewMaterial(req);
    m.ExhibitionId = e.Id;
    db.Materials.Add(m);
    await db.SaveChangesAsync();
    return Results.Ok(MaterialDto(m));
});

api.MapPatch("/materials/{id:int}", async (int id, MaterialPatch req, HttpContext ctx, AppDb db) =>
{
    var me = await Me(ctx, db);
    if (me == null) return Results.Unauthorized();
    var m = await db.Materials.Include(x => x.Exhibition).FirstOrDefaultAsync(x => x.Id == id && x.Exhibition!.MuseumId == me.Id);
    if (m == null) return Results.NotFound();
    if (m.Exhibition!.Status != "active") return Bad("L’exposition est clôturée.");
    if (req.Destination != null)
    {
        if (!dests.Contains(req.Destination)) return Bad("Destination inconnue.");
        if (req.Destination == "burn" && noBurn.TryGetValue(m.Kind, out var why)) return Bad(why);
        m.Destination = req.Destination;
    }
    if (req.Condition != null)
    {
        if (!conds.Contains(req.Condition)) return Bad("État inconnu.");
        m.Condition = req.Condition;
    }
    await db.SaveChangesAsync();
    return Results.Ok(MaterialDto(m));
});

api.MapDelete("/materials/{id:int}", async (int id, HttpContext ctx, AppDb db) =>
{
    var me = await Me(ctx, db);
    if (me == null) return Results.Unauthorized();
    var m = await db.Materials.Include(x => x.Exhibition).FirstOrDefaultAsync(x => x.Id == id && x.Exhibition!.MuseumId == me.Id);
    if (m == null) return Results.NotFound();
    if (m.Exhibition!.Status != "active") return Bad("L’exposition est clôturée.");
    db.Materials.Remove(m);
    await db.SaveChangesAsync();
    return Results.NoContent();
});

api.MapPost("/exhibitions/{id:int}/suggest", async (int id, HttpContext ctx, AppDb db) =>
{
    var me = await Me(ctx, db);
    if (me == null) return Results.Unauthorized();
    var e = await db.Exhibitions.Include(x => x.Materials).FirstOrDefaultAsync(x => x.Id == id && x.MuseumId == me.Id);
    if (e == null) return Results.NotFound();
    foreach (var m in e.Materials.Where(m => m.Destination == null && m.Suggested != null))
        if (!(m.Suggested == "burn" && noBurn.ContainsKey(m.Kind))) m.Destination = m.Suggested;
    await db.SaveChangesAsync();
    return Results.Ok(ExpoDto(e));
});

api.MapPost("/exhibitions/{id:int}/close", async (int id, CloseReq req, HttpContext ctx, AppDb db) =>
{
    var me = await Me(ctx, db);
    if (me == null) return Results.Unauthorized();
    var e = await db.Exhibitions.Include(x => x.Materials).FirstOrDefaultAsync(x => x.Id == id && x.MuseumId == me.Id);
    if (e == null) return Results.NotFound();
    if (e.Status == "closed") return Bad("Exposition déjà clôturée.");
    if (e.Materials.Any(m => m.Destination == null)) return Bad("Classez tous les matériaux avant de clôturer.");
    if (!delays.Contains(req.Delay)) return Bad("Délai invalide (7, 14 ou 21 jours).");

    var now = DateTime.UtcNow;
    e.Status = "closed"; e.ClosedAt = now; e.Delay = req.Delay; e.CloseMessage = req.Message?.Trim();
    var dons = e.Materials.Where(m => m.Destination == "don").ToList();
    foreach (var m in dons) { m.AvailableFrom = now; m.AvailableUntil = now.AddDays(req.Delay); }

    var subscribers = await db.Museums.Where(m => m.Id != me.Id && m.NotifOn).ToListAsync();
    var extra = string.IsNullOrWhiteSpace(e.CloseMessage) ? "" : $" Message : {e.CloseMessage}";
    if (dons.Count > 0)
        foreach (var s in subscribers)
            db.Notifications.Add(new Notification { MuseumId = s.Id, Text = $"{me.Name} ({me.City}) a clôturé « {e.Title} » : {dons.Count} élément(s) à récupérer.{extra}" });
    db.Notifications.Add(new Notification { MuseumId = me.Id, Text = $"Vous avez clôturé « {e.Title} ». {(dons.Count > 0 ? subscribers.Count : 0)} musée(s) abonné(s) notifié(s)." });
    await db.SaveChangesAsync();
    return Results.Ok(ExpoDto(e));
});

// Démo : fait « passer le temps » pour une exposition clôturée.
api.MapPost("/exhibitions/{id:int}/demo/advance", async (int id, HttpContext ctx, AppDb db) =>
{
    var me = await Me(ctx, db);
    if (me == null) return Results.Unauthorized();
    var e = await db.Exhibitions.Include(x => x.Materials).FirstOrDefaultAsync(x => x.Id == id && x.MuseumId == me.Id);
    if (e == null) return Results.NotFound();
    var now = DateTime.UtcNow;
    var open = e.Materials.Where(m => m.Destination == "don" && m.ClaimedByMuseumId == null && m.AvailableUntil != null).ToList();
    foreach (var m in open) { m.AvailableFrom = m.AvailableFrom?.AddDays(-7); m.AvailableUntil = m.AvailableUntil!.Value.AddDays(-7); }
    var expired = open.Count(m => m.AvailableUntil < now);
    await db.SaveChangesAsync();
    await Expire(db);
    return Results.Ok(new { expired });
});

// Démo : un autre musée récupère le premier don disponible.
api.MapPost("/exhibitions/{id:int}/demo/claim", async (int id, HttpContext ctx, AppDb db) =>
{
    var me = await Me(ctx, db);
    if (me == null) return Results.Unauthorized();
    var m = await db.Materials.Include(x => x.Exhibition)
        .FirstOrDefaultAsync(x => x.ExhibitionId == id && x.Exhibition!.MuseumId == me.Id && x.Destination == "don" && x.ClaimedByMuseumId == null);
    if (m == null) return Bad("Aucun don en attente.");
    var other = await db.Museums.Where(x => x.Id != me.Id).OrderBy(x => x.Id).FirstAsync();
    var gain = (int)Math.Round(m.Kg);
    m.ClaimedByMuseumId = other.Id;
    me.Points += gain;
    db.PointEntries.Add(new PointEntry { MuseumId = me.Id, Text = $"« {m.Name} » récupéré par {other.Name}", Delta = gain });
    db.Notifications.Add(new Notification { MuseumId = me.Id, Text = $"{other.Name} souhaite récupérer « {m.Name} »." });
    await db.SaveChangesAsync();
    return Results.Ok(new { gain, museum = MuseumDto(me) });
});

// ---------- Marché ----------
api.MapGet("/market", async (HttpContext ctx, AppDb db) =>
{
    var me = await Me(ctx, db);
    if (me == null) return Results.Unauthorized();
    await Expire(db);
    var items = await db.Materials.Include(m => m.Exhibition).ThenInclude(e => e!.Museum)
        .Where(m => m.Destination == "don" && m.Exhibition!.Status == "closed").ToListAsync();
    var result = items
        .Where(m => m.Exhibition!.MuseumId == me.Id || m.ClaimedByMuseumId == null || m.ClaimedByMuseumId == me.Id)
        .Select(m => new
        {
            m.Id, m.Name, m.Kind, m.Kg, Treatments = SplitList(m.Treatments), m.Condition, m.AvailableFrom, m.AvailableUntil,
            Own = m.Exhibition!.MuseumId == me.Id,
            Claimed = m.ClaimedByMuseumId != null,
            ClaimedByMe = m.ClaimedByMuseumId == me.Id,
            Owner = m.Exhibition.Museum!.Name,
            City = m.Exhibition.Museum.City,
            // Le contact n'est visible qu'après une demande.
            OwnerEmail = m.ClaimedByMuseumId == me.Id ? m.Exhibition.Museum.Email : null,
            ExhibitionTitle = m.Exhibition.Title,
        });
    return Results.Ok(result);
});

api.MapPost("/market/requests", async (ClaimReq req, HttpContext ctx, AppDb db) =>
{
    var me = await Me(ctx, db);
    if (me == null) return Results.Unauthorized();
    var ids = (req.MaterialIds ?? Array.Empty<int>()).Distinct().ToArray();
    if (ids.Length == 0) return Bad("Sélectionnez au moins un élément.");
    var mats = await db.Materials.Include(m => m.Exhibition).ThenInclude(e => e!.Museum).Where(m => ids.Contains(m.Id)).ToListAsync();
    if (mats.Count != ids.Length) return Bad("Un élément est introuvable.");
    foreach (var m in mats)
    {
        if (m.Destination != "don" || m.Exhibition!.Status != "closed" || m.ClaimedByMuseumId != null) return Bad($"« {m.Name} » n’est plus disponible.");
        if (m.Exhibition.MuseumId == me.Id) return Bad("Vous ne pouvez pas demander vos propres dons.");
    }
    // Système de points : 1 point par kg récupéré, 1 point par kg donné.
    var cost = (int)Math.Round(mats.Sum(m => m.Kg));
    if (cost > me.Points) return Bad($"Solde insuffisant : {cost} points nécessaires, {me.Points} disponibles. Donnez des matériaux pour en gagner.");

    var slot = string.IsNullOrWhiteSpace(req.Slot) ? "à convenir" : req.Slot.Trim();
    var message = (req.Message ?? "").Trim();
    me.Points -= cost;
    db.PointEntries.Add(new PointEntry { MuseumId = me.Id, Text = $"Demande de récupération ({mats.Count} élément(s))", Delta = -cost });
    foreach (var m in mats)
    {
        var owner = m.Exhibition!.Museum!;
        var gain = (int)Math.Round(m.Kg);
        m.ClaimedByMuseumId = me.Id;
        owner.Points += gain;
        db.ClaimRequests.Add(new ClaimRequest { MaterialId = m.Id, RequesterId = me.Id, Message = message, Slot = slot });
        db.PointEntries.Add(new PointEntry { MuseumId = owner.Id, Text = $"« {m.Name} » récupéré par {me.Name}", Delta = gain });
        db.Notifications.Add(new Notification { MuseumId = owner.Id, Text = $"{me.Name} ({me.City}) souhaite récupérer « {m.Name} ». Créneau : {slot}. Contact : {me.Email}.{(message.Length > 0 ? " Message : " + message : "")}" });
    }
    db.Notifications.Add(new Notification { MuseumId = me.Id, Text = $"Demande envoyée pour {mats.Count} élément(s). Retrait proposé : {slot}." });
    await db.SaveChangesAsync();
    return Results.Ok(MuseumDto(me));
});

// ---------- Points et notifications ----------
api.MapGet("/points", async (HttpContext ctx, AppDb db) =>
{
    var me = await Me(ctx, db);
    if (me == null) return Results.Unauthorized();
    var list = await db.PointEntries.Where(p => p.MuseumId == me.Id).OrderByDescending(p => p.Id).Take(50).ToListAsync();
    return Results.Ok(list.Select(p => new { p.Id, p.Text, p.Delta, p.CreatedAt }));
});

api.MapGet("/notifications", async (HttpContext ctx, AppDb db) =>
{
    var me = await Me(ctx, db);
    if (me == null) return Results.Unauthorized();
    var list = await db.Notifications.Where(n => n.MuseumId == me.Id).OrderByDescending(n => n.Id).Take(100).ToListAsync();
    return Results.Ok(list.Select(n => new { n.Id, n.Text, n.CreatedAt, n.Read }));
});

api.MapPost("/notifications/{id:int}/read", async (int id, HttpContext ctx, AppDb db) =>
{
    var me = await Me(ctx, db);
    if (me == null) return Results.Unauthorized();
    var n = await db.Notifications.FirstOrDefaultAsync(x => x.Id == id && x.MuseumId == me.Id);
    if (n == null) return Results.NotFound();
    n.Read = true;
    await db.SaveChangesAsync();
    return Results.NoContent();
});

api.MapPost("/notifications/read-all", async (HttpContext ctx, AppDb db) =>
{
    var me = await Me(ctx, db);
    if (me == null) return Results.Unauthorized();
    await db.Notifications.Where(n => n.MuseumId == me.Id && !n.Read).ExecuteUpdateAsync(s => s.SetProperty(n => n.Read, true));
    return Results.NoContent();
});

// ---------- ERP MUNDAFLOW (facultatif) ----------
api.MapGet("/erp", async (HttpContext ctx, AppDb db) =>
{
    var me = await Me(ctx, db);
    if (me == null) return Results.Unauthorized();
    if (!me.ErpEnabled) return Bad("Le module MUNDAFLOW n’est pas activé pour ce compte.");
    var doc = await db.ErpDocuments.FindAsync(me.Id);
    return Results.Content(doc?.Json ?? "null", "application/json");
});

api.MapPut("/erp", async ([FromBody] JsonElement body, HttpContext ctx, AppDb db) =>
{
    var me = await Me(ctx, db);
    if (me == null) return Results.Unauthorized();
    if (!me.ErpEnabled) return Bad("Le module MUNDAFLOW n’est pas activé pour ce compte.");
    var doc = await db.ErpDocuments.FindAsync(me.Id);
    if (doc == null) { doc = new ErpDocument { MuseumId = me.Id }; db.ErpDocuments.Add(doc); }
    doc.Json = body.GetRawText();
    doc.UpdatedAt = DateTime.UtcNow;
    await db.SaveChangesAsync();
    return Results.NoContent();
});

// Pont ERP → Après-Rideau : les matériaux d'une exposition ERP deviennent une exposition à classer.
api.MapPost("/erp/bridge", async (BridgeReq req, HttpContext ctx, AppDb db) =>
{
    var me = await Me(ctx, db);
    if (me == null) return Results.Unauthorized();
    if (!me.ErpEnabled) return Bad("Le module MUNDAFLOW n’est pas activé pour ce compte.");
    if (string.IsNullOrWhiteSpace(req.Title) || req.Materials == null || req.Materials.Length == 0) return Bad("Rien à envoyer.");
    foreach (var r in req.Materials) { var err = ValidateMaterial(r); if (err != null) return Bad(err); }
    var e = new Exhibition { MuseumId = me.Id, Title = req.Title.Trim(), Dates = (req.Dates ?? "") + " · issu de MUNDAFLOW", FromErp = true };
    foreach (var r in req.Materials) e.Materials.Add(NewMaterial(r));
    db.Exhibitions.Add(e);
    await db.SaveChangesAsync();
    return Results.Ok(ExpoDto(e));
});

app.MapFallbackToFile("index.html");
app.Run();

// ---------- Fonctions utilitaires ----------
static IResult Bad(string message) => Results.BadRequest(new { error = message });

static string? BearerToken(HttpContext ctx)
{
    var h = ctx.Request.Headers.Authorization.ToString();
    return h.StartsWith("Bearer ", StringComparison.Ordinal) ? h[7..] : null;
}

static async Task<Museum?> Me(HttpContext ctx, AppDb db)
{
    var token = BearerToken(ctx);
    if (token == null) return null;
    var s = await db.Sessions.FindAsync(token);
    return s == null ? null : await db.Museums.FindAsync(s.MuseumId);
}

static string NewSession(AppDb db, int museumId)
{
    var token = Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
    db.Sessions.Add(new Session { Token = token, MuseumId = museumId });
    return token;
}

// Un don non récupéré à l'échéance passe en « À jeter ».
static async Task Expire(AppDb db)
{
    var now = DateTime.UtcNow;
    var list = await db.Materials.Include(m => m.Exhibition)
        .Where(m => m.Destination == "don" && m.ClaimedByMuseumId == null && m.AvailableUntil != null && m.AvailableUntil < now)
        .ToListAsync();
    foreach (var m in list)
    {
        m.Destination = "trash";
        db.Notifications.Add(new Notification { MuseumId = m.Exhibition!.MuseumId, Text = $"« {m.Name} » n’a pas trouvé preneur : classé « À jeter »." });
    }
    if (list.Count > 0) await db.SaveChangesAsync();
}

static string[] SplitList(string s) => s.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

static object MuseumDto(Museum m) => new { m.Id, m.Name, m.City, m.Email, m.NotifOn, m.ErpEnabled, m.Points };

static object MaterialDto(Material m) => new
{
    m.Id, m.Name, m.Kind, m.Kg, Treatments = SplitList(m.Treatments), m.Spec, m.Condition, m.Suggested, m.Destination,
    m.AvailableFrom, m.AvailableUntil, Claimed = m.ClaimedByMuseumId != null,
};

static object ExpoDto(Exhibition e) => new
{
    e.Id, e.Title, e.Dates, e.Status, e.Delay, e.ClosedAt, e.FromErp,
    Materials = e.Materials.OrderBy(m => m.Id).Select(MaterialDto),
};

static string? ValidateMaterial(MaterialReq r)
{
    var validKinds = new[] { "mdf", "plexi", "textile", "carton", "led", "alu", "pvc", "pu", "wood", "glass" };
    var validConds = new[] { "neuf", "tb", "bon", "use", "abime" };
    if (!validKinds.Contains(r.Kind)) return "Type de matériau inconnu.";
    if (!(r.Kg > 0)) return "La quantité doit être supérieure à 0 kg.";
    if (r.Condition != null && !validConds.Contains(r.Condition)) return "État inconnu.";
    return null;
}

static Material NewMaterial(MaterialReq r)
{
    var defaults = new Dictionary<string, string>
    {
        ["mdf"] = "reuse", ["wood"] = "reuse", ["alu"] = "reuse", ["plexi"] = "don", ["textile"] = "don",
        ["led"] = "recycle", ["carton"] = "recycle", ["glass"] = "recycle", ["pvc"] = "recycle", ["pu"] = "trash",
    };
    return new Material
    {
        Name = string.IsNullOrWhiteSpace(r.Name) ? r.Kind : r.Name.Trim(), Kind = r.Kind, Kg = r.Kg,
        Treatments = string.Join(",", r.Treatments ?? Array.Empty<string>()), Spec = (r.Spec ?? "").Trim(),
        Condition = r.Condition ?? "bon", Suggested = r.Suggested ?? defaults.GetValueOrDefault(r.Kind, "recycle"),
    };
}

// ---------- Corps des requêtes ----------
record RegisterReq(string Name, string? City, string Email, string Password, bool NotifOn, bool ErpEnabled);
record LoginReq(string Email, string Password);
record MePatch(bool? NotifOn, bool? ErpEnabled);
record ExpoReq(string Title, string? Dates);
record MaterialReq(string? Name, string Kind, double Kg, string[]? Treatments, string? Spec, string? Condition, string? Suggested);
record MaterialPatch(string? Destination, string? Condition);
record CloseReq(int Delay, string? Message);
record ClaimReq(int[]? MaterialIds, string? Message, string? Slot);
record BridgeReq(string Title, string? Dates, MaterialReq[]? Materials);
