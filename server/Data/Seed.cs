namespace ApresRideau.Api.Data;

/// <summary>Données de démonstration fictives, créées au premier lancement.</summary>
public static class Seed
{
    public const string DemoPassword = "demo1234";

    public static void Run(AppDb db)
    {
        if (db.Museums.Any()) return;
        var hash = Passwords.Hash(DemoPassword);
        var now = DateTime.UtcNow;

        Museum M(string name, string city, string email, bool erp = false) =>
            new() { Name = name, City = city, Email = email, PasswordHash = hash, ErpEnabled = erp };

        var horizons = M("Muséum des Horizons", "Bruxelles", "horizons@demo.be");
        var fil = M("Musée du Fil et de la Mémoire", "Tournai", "fil@demo.be");
        var cobalt = M("Espace Cobalt", "Liège", "cobalt@demo.be");
        var escaut = M("Maison de l’Escaut", "Anvers", "escaut@demo.be");
        var lys = M("Musée de la Lys", "Gand", "lys@demo.be");
        var mosan = M("Centre Mosan", "Namur", "mosan@demo.be");
        var borinage = M("Espace Borinage", "Mons", "borinage@demo.be");
        var charleroi = M("Pôle Charleroi", "Charleroi", "charleroi@demo.be");
        var mundaneum = M("Mundaneum", "Mons", "mundaneum@demo.be", erp: true);
        db.Museums.AddRange(horizons, fil, cobalt, escaut, lys, mosan, borinage, charleroi, mundaneum);
        db.SaveChanges();

        // Exposition en cours du Muséum des Horizons, matériaux listés à l'avance.
        var expo = new Exhibition { MuseumId = horizons.Id, Title = "Traversées lumineuses", Dates = "12 sept. – 30 nov. 2026" };
        (string n, string k, double kg, string tr, string spec, string sug, string? dest, string cond)[] mats =
        {
            ("Cimaises en bois peint", "mdf", 180, "Peinture", "peinture acrylique", "reuse", "reuse", "bon"),
            ("Vitrines en plexiglas", "plexi", 45, "", "", "don", null, "tb"),
            ("Voilages teints", "textile", 22, "Teinture", "teinture", "don", null, "bon"),
            ("Socles en carton alvéolé", "carton", 60, "Colle", "colle d’amidon", "recycle", "recycle", "use"),
            ("Rubans LED", "led", 8, "", "", "recycle", null, "tb"),
            ("Profilés en aluminium", "alu", 70, "", "anodisé", "reuse", "reuse", "tb"),
            ("Bâche PVC imprimée", "pvc", 35, "Impression", "impression numérique", "burn", null, "abime"),
            ("Mousse polyuréthane", "pu", 15, "Colle", "colle PU", "trash", null, "use"),
            ("Tasseaux de sapin brut", "wood", 90, "", "", "reuse", "reuse", "bon"),
            ("Verre feuilleté", "glass", 55, "Colle", "film adhésif", "recycle", null, "tb"),
        };
        foreach (var m in mats)
            expo.Materials.Add(new Material { Name = m.n, Kind = m.k, Kg = m.kg, Treatments = m.tr, Spec = m.spec, Suggested = m.sug, Destination = m.dest, Condition = m.cond });
        db.Exhibitions.Add(expo);

        // Dons déjà publiés par les autres musées (marché).
        void Closed(Museum owner, string title, params (string n, string k, double kg, string tr, string cond, int start, int end)[] items)
        {
            var e = new Exhibition { MuseumId = owner.Id, Title = title, Dates = "2026", Status = "closed", ClosedAt = now.AddDays(-5) };
            foreach (var i in items)
                e.Materials.Add(new Material
                {
                    Name = i.n, Kind = i.k, Kg = i.kg, Treatments = i.tr, Condition = i.cond, Destination = "don",
                    AvailableFrom = now.Date.AddDays(i.start), AvailableUntil = now.Date.AddDays(i.end).AddHours(23),
                });
            db.Exhibitions.Add(e);
        }
        Closed(cobalt, "Lumières d’hiver",
            ("Panneaux MDF peints 120×240", "mdf", 140, "Peinture", "bon", -6, 9),
            ("Rubans LED 5 m", "led", 6, "", "tb", -10, 5),
            ("Profilés aluminium", "alu", 52, "", "tb", 2, 16),
            ("Cartons alvéolés", "carton", 45, "Colle", "use", -4, 7));
        Closed(fil, "Fils et trames",
            ("Rouleaux de tissu écru", "textile", 30, "", "neuf", -3, 12),
            ("Plaques de plexiglas 3 mm", "plexi", 38, "Colle", "use", -12, 2),
            ("Palettes brutes", "wood", 80, "", "bon", -1, 20));
        Closed(escaut, "Ports du Nord", ("Cimaises en bois brut", "wood", 110, "", "tb", 0, 11));
        Closed(lys, "Reflets de la Lys", ("Vitrines en verre feuilleté", "glass", 70, "Colle", "bon", -8, 6));
        Closed(mosan, "La Meuse en lumière", ("Voilages blancs", "textile", 18, "", "neuf", 3, 14));
        Closed(borinage, "Terrils", ("Socles en MDF peint", "mdf", 95, "Peinture,Vernis", "use", -2, 8));
        Closed(charleroi, "Acier", ("Bâches PVC non imprimées", "pvc", 28, "", "abime", -9, 4));

        foreach (var m in new[] { horizons, fil, cobalt, escaut, lys, mosan, borinage, charleroi, mundaneum })
            db.PointEntries.Add(new PointEntry { MuseumId = m.Id, Text = "Points de bienvenue offerts à l’inscription", Delta = 100 });

        db.Notifications.AddRange(
            new Notification { MuseumId = horizons.Id, Text = "Espace Cobalt a clôturé « Lumières d’hiver » : 4 éléments sont à récupérer.", CreatedAt = now.AddHours(-2) },
            new Notification { MuseumId = horizons.Id, Text = "Musée du Fil et de la Mémoire a publié 3 éléments sur le marché.", CreatedAt = now.AddDays(-1) });

        db.SaveChanges();
    }
}
