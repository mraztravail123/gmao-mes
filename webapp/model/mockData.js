sap.ui.define([], function () {
    "use strict";

    // ─────────────────────────────────────────────────────────────────────────
    // Reference data
    // ─────────────────────────────────────────────────────────────────────────
    var _equipment = [
        { EqId: "EQ-10001234", EqDesc: "Presse Hydraulique PH-01",  WorkCenter: "WC-MECA", Plant: "PLANT", FuncLoc: "PLANT-PROD-LINE1" },
        { EqId: "EQ-10001235", EqDesc: "Four de Fusion FU-02",       WorkCenter: "WC-ELEC", Plant: "PLANT", FuncLoc: "PLANT-PROD-LINE1" },
        { EqId: "EQ-10001236", EqDesc: "Convoyeur Principal CV-01",  WorkCenter: "WC-MECA", Plant: "PLANT", FuncLoc: "PLANT-CONV-01"    },
        { EqId: "EQ-10001237", EqDesc: "Compresseur Air CP-05",      WorkCenter: "WC-UTIL", Plant: "PLANT", FuncLoc: "PLANT-UTIL-01"    },
        { EqId: "EQ-10001238", EqDesc: "Robot Soudure ABB IRB-6700", WorkCenter: "WC-AUTO", Plant: "PLANT", FuncLoc: "PLANT-ROB-01"     },
        { EqId: "EQ-10001239", EqDesc: "Pompe Circulation PC-03",    WorkCenter: "WC-UTIL", Plant: "PLANT", FuncLoc: "PLANT-UTIL-02"    },
        { EqId: "EQ-10001240", EqDesc: "Tour CNC TNC-12",            WorkCenter: "WC-MECA", Plant: "PLANT", FuncLoc: "PLANT-USINAGE-01" },
        { EqId: "EQ-10001241", EqDesc: "Armoire Électrique AE-07",   WorkCenter: "WC-ELEC", Plant: "PLANT", FuncLoc: "PLANT-ELEC-01"    }
    ];

    var _workCenters = [
        { WCId: "WC-MECA", WCDesc: "Atelier Mécanique",  Plant: "PLANT" },
        { WCId: "WC-ELEC", WCDesc: "Atelier Électrique", Plant: "PLANT" },
        { WCId: "WC-UTIL", WCDesc: "Utilités",           Plant: "PLANT" },
        { WCId: "WC-AUTO", WCDesc: "Automatisme",        Plant: "PLANT" }
    ];

    var _technicians = [
        { PersNo: "P00100", Name: "Jean Dupont",     WorkCenter: "WC-MECA" },
        { PersNo: "P00101", Name: "Marie Martin",    WorkCenter: "WC-MECA" },
        { PersNo: "P00102", Name: "Pierre Durand",   WorkCenter: "WC-ELEC" },
        { PersNo: "P00103", Name: "Sophie Bernard",  WorkCenter: "WC-ELEC" },
        { PersNo: "P00104", Name: "Luc Petit",       WorkCenter: "WC-UTIL" },
        { PersNo: "P00105", Name: "Claire Rousseau", WorkCenter: "WC-AUTO" },
        { PersNo: "P00106", Name: "Ahmed Benali",    WorkCenter: "WC-MECA" },
        { PersNo: "P00107", Name: "Isabelle Moreau", WorkCenter: "WC-AUTO" }
    ];

    // ─────────────────────────────────────────────────────────────────────────
    // In-memory stores (mutable)
    // ─────────────────────────────────────────────────────────────────────────
    var _notifications = [
        {
            NotifNo: "200000001", Type: "C1", SapStatus: "OSNO", MesStatus: "Emis",
            Equipment: "EQ-10001234", EquipDesc: "Presse Hydraulique PH-01",
            FuncLoc: "PLANT-PROD-LINE1", Requestor: "OPERATEUR01",
            Description: "Fuite huile hydraulique sur vérin",
            LongText: "Constatée lors du démarrage poste matin. Huile visible sous la machine. Risque glissade.",
            CreatedAt: "2026-04-21T06:15:00", OTNumber: "", Priority: "1", ArretMachine: true
        },
        {
            NotifNo: "200000002", Type: "ZT", SapStatus: "OSNO", MesStatus: "Emis",
            Equipment: "EQ-10001236", EquipDesc: "Convoyeur Principal CV-01",
            FuncLoc: "PLANT-CONV-01", Requestor: "OPERATEUR02",
            Description: "Bruit anormal moteur convoyeur droite",
            LongText: "Bruit de frottement détecté depuis 2 jours. S'intensifie à vitesse maximale.",
            CreatedAt: "2026-04-21T08:30:00", OTNumber: "", Priority: "1", ArretMachine: false
        },
        {
            NotifNo: "200000003", Type: "ZA", SapStatus: "VERL", MesStatus: "Créé",
            Equipment: "EQ-10001238", EquipDesc: "Robot Soudure ABB IRB-6700",
            FuncLoc: "PLANT-ROB-01", Requestor: "OPERATEUR01",
            Description: "Amélioration soufflage torche",
            LongText: "Proposition d'installation d'un second système de soufflage.",
            CreatedAt: "2026-04-20T14:00:00", OTNumber: "400000101", Priority: "1", ArretMachine: false
        },
        {
            NotifNo: "200000004", Type: "C1", SapStatus: "CLSD", MesStatus: "Refusée",
            Equipment: "EQ-10001237", EquipDesc: "Compresseur Air CP-05",
            FuncLoc: "PLANT-UTIL-01", Requestor: "OPERATEUR03",
            Description: "Remplacement filtre air comprimé",
            LongText: "Refus : intervention planifiée au prochain arrêt programmé.",
            CreatedAt: "2026-04-19T10:00:00", OTNumber: "", Priority: "1", ArretMachine: false
        }
    ];

    // Status lifecycle:
    //   En attente → assigned tech clicks Démarrer → En cours
    //   En cours   → Pause → Suspendu
    //   En cours / Suspendu → Terminer → Terminé
    var _workOrders = [
        {
            OTNo: "400000101", Type: "ZMEJ", SapStatus: "REL", MesStatus: "En cours",
            Equipment: "EQ-10001238", EquipDesc: "Robot Soudure ABB IRB-6700",
            FuncLoc: "PLANT-ROB-01", WorkCenter: "WC-AUTO",
            Technician: "P00105", TechnicianName: "Claire Rousseau",
            Requestor: "OPERATEUR01", CreatedAt: "2026-04-20T14:30:00",
            Description: "Amélioration système de soufflage torche",
            Duration: 4, Headcount: 2, NotifNo: "200000003",
            StartedAt: "2026-04-21T08:00:00", EndedAt: null,
            MesCreated: true, APosteriori: false
        },
        {
            OTNo: "400000102", Type: "ZPRE", SapStatus: "REL", MesStatus: "En attente",
            Equipment: "EQ-10001237", EquipDesc: "Compresseur Air CP-05",
            FuncLoc: "PLANT-UTIL-01", WorkCenter: "WC-UTIL",
            Technician: "P00104", TechnicianName: "Luc Petit",
            Requestor: "OPERATEUR04", CreatedAt: "2026-04-21T09:00:00",
            Description: "Remplacement filtres et vérification circuit",
            Duration: 2, Headcount: 1, NotifNo: "200000005",
            StartedAt: null, EndedAt: null,
            MesCreated: true, APosteriori: false
        },
        {
            OTNo: "400000103", Type: "ZCOR", SapStatus: "PCNF", MesStatus: "Suspendu",
            Equipment: "EQ-10001234", EquipDesc: "Presse Hydraulique PH-01",
            FuncLoc: "PLANT-PROD-LINE1", WorkCenter: "WC-MECA",
            Technician: "P00100", TechnicianName: "Jean Dupont",
            Requestor: "OPERATEUR01", CreatedAt: "2026-04-20T07:00:00",
            Description: "Remplacement joint vérin hydraulique principal",
            Duration: 3, Headcount: 2, NotifNo: "200000006",
            StartedAt: "2026-04-20T08:00:00", EndedAt: null,
            MesCreated: true, APosteriori: false
        },
        {
            OTNo: "400000104", Type: "ZCOR", SapStatus: "TECO", MesStatus: "Terminé",
            Equipment: "EQ-10001235", EquipDesc: "Four de Fusion FU-02",
            FuncLoc: "PLANT-PROD-LINE1", WorkCenter: "WC-ELEC",
            Technician: "P00102", TechnicianName: "Pierre Durand",
            Requestor: "OPERATEUR02", CreatedAt: "2026-04-19T13:00:00",
            Description: "Remplacement résistance chauffante zone 3",
            Duration: 5, Headcount: 1, NotifNo: "200000007",
            StartedAt: "2026-04-19T14:00:00", EndedAt: "2026-04-19T19:00:00",
            MesCreated: true, APosteriori: true
        }
    ];

    var _notifCounter = 200000010;
    var _otCounter    = 400000110;

    // ─────────────────────────────────────────────────────────────────────────
    // Helpers
    // ─────────────────────────────────────────────────────────────────────────
    function _pad(n) { return String(n).padStart(2, "0"); }

    function _deepCopy(obj) { return JSON.parse(JSON.stringify(obj)); }

    function _promise(fn) {
        return new Promise(function (resolve, reject) {
            setTimeout(function () {
                try { resolve(fn()); } catch (e) { reject(e); }
            }, 250);
        });
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Public API
    // ─────────────────────────────────────────────────────────────────────────
    return {

        // ── Initial app model state ──────────────────────────────────────────
        getInitialAppState: function () {
            return {
                // Identity
                site:               "PLANT",
                currentUser:        "SUPERVISEUR01",
                currentUserName:    "Superviseur 01",
                currentUserPersNo:  "P00105",

                // Busy
                busy: false,

                // Création Avis
                ca_equipId:          "",
                ca_equipDesc:        "",
                ca_funcLoc:          "",
                ca_arretMachine:     false,
                ca_avisType:         "C1",
                ca_description:      "",
                ca_longText:         "",
                ca_systemDateTime:   "",
                ca_systemDateISO:    "",
                ca_equipState:       "None",
                ca_descState:        "None",

                // Acceptation Avis
                aa_notifications:    [],
                aa_selected:         null,
                aa_countdown:        180,
                aa_rejectionMotif:   "",

                // Affichage OT
                ot_workOrders:       [],
                ot_selected:         null,
                ot_filterMine:       false,

                // OT à Posteriori
                op_equipId:          "",
                op_equipDesc:        "",
                op_wcId:             "",
                op_wcDesc:           "",
                op_funcLoc:          "",
                op_arretMachine:     false,
                op_dateDebut:        "",
                op_dateFin:          "",
                op_orderType:        "ZCOR",
                op_notifTypeLabel:   "Avis C1 – Corrective",
                op_notifType:        "C1",
                op_techPersNo:       "",
                op_techName:         "",
                op_headcount:        1,
                op_description:      "",
                op_catalogue:        "",
                op_equipState:       "None",
                op_dateDebutState:   "None",
                op_dateFinState:     "None",
                op_techState:        "None",
                op_descState:        "None"
            };
        },

        // ── Reference data ───────────────────────────────────────────────────
        getEquipment:        function () { return _deepCopy(_equipment); },
        getWorkCenters:      function () { return _deepCopy(_workCenters); },
        getTechnicians:      function () { return _deepCopy(_technicians); },
        getNotifications:    function () { return _deepCopy(_notifications); },
        getWorkOrders:       function () { return _deepCopy(_workOrders); },

        getEquipmentById:    function (id) { return _deepCopy(_equipment.find(function (e) { return e.EqId === id; }) || null); },
        getWorkCenterById:   function (id) { return _deepCopy(_workCenters.find(function (w) { return w.WCId === id; }) || null); },
        getTechniciansByWC:  function (wc) { return _deepCopy(_technicians.filter(function (t) { return t.WorkCenter === wc; })); },

        // ── Lookups ──────────────────────────────────────────────────────────
        getOrderTypeFromNotif: function (notifType) {
            return { C1: "ZCOR", ZT: "ZPRE", ZA: "ZMEJ" }[notifType] || "ZCOR";
        },
        getOrderTypeLabel: function (type) {
            return { ZCOR: "Maintenance Corrective", ZPRE: "Maintenance Préventive", ZMEJ: "Amélioration" }[type] || type;
        },
        getNotifTypeForOrder: function (orderType, arretMachine) {
            if (arretMachine) { return "C1"; }
            return { ZCOR: "C1", ZPRE: "ZT", ZMEJ: "ZA" }[orderType] || "C1";
        },
        getNotifTypeLabel: function (notifType) {
            return {
                C1: "Avis C1 – Corrective",
                ZT: "Avis ZT – Préventive",
                ZA: "Avis ZA – Amélioration"
            }[notifType] || notifType;
        },
        getMesStatusState: function (status) {
            return {
                "Emis":       "Warning",
                "Créé":       "Success",
                "Refusée":    "Error",
                "En attente": "Warning",
                "En cours":   "Success",
                "Suspendu":   "Error",
                "Terminé":    "None"
            }[status] || "None";
        },

        // ── Formatters (static, no binding) ─────────────────────────────────
        formatDate: function (sDate) {
            if (!sDate) { return ""; }
            var d = new Date(sDate);
            return _pad(d.getDate()) + "/" + _pad(d.getMonth() + 1) + "/" + d.getFullYear() +
                   " " + _pad(d.getHours()) + ":" + _pad(d.getMinutes());
        },
        formatShortText: function (sText, nMax) {
            if (!sText) { return ""; }
            var limit = nMax || 40;
            return sText.length > limit ? sText.substring(0, limit) + "…" : sText;
        },
        formatCurrentDateTime: function () {
            var now = new Date();
            return _pad(now.getDate()) + "/" + _pad(now.getMonth() + 1) + "/" + now.getFullYear() +
                   " " + _pad(now.getHours()) + ":" + _pad(now.getMinutes());
        },

        // ── Simulated SAP API calls (return Promises) ────────────────────────

        createNotification: function (data) {
            return _promise(function () {
                var notifNo = "20" + (++_notifCounter);
                _notifications.push({
                    NotifNo:      notifNo,
                    Type:         data.Type,
                    SapStatus:    "OSNO",
                    MesStatus:    "Emis",
                    Equipment:    data.Equipment,
                    EquipDesc:    data.EquipDesc,
                    FuncLoc:      data.FuncLoc || "",
                    Requestor:    data.Requestor || "MES_USER",
                    Description:  data.Description,
                    LongText:     data.LongText || "",
                    CreatedAt:    new Date().toISOString(),
                    OTNumber:     "",
                    Priority:     "1",
                    ArretMachine: !!data.ArretMachine
                });
                return { NotifNo: notifNo };
            });
        },

        approveNotification: function (notifNo, otNo) {
            return _promise(function () {
                var n = _notifications.find(function (x) { return x.NotifNo === notifNo; });
                if (n) { n.SapStatus = "VERL"; n.MesStatus = "Créé"; n.OTNumber = otNo; }
                return { NotifNo: notifNo };
            });
        },

        rejectNotification: function (notifNo, motif) {
            return _promise(function () {
                var n = _notifications.find(function (x) { return x.NotifNo === notifNo; });
                if (n) {
                    n.SapStatus = "CLSD";
                    n.MesStatus = "Refusée";
                    n.LongText  = (n.LongText ? n.LongText + "\n\n" : "") + "MOTIF DE REFUS: " + motif;
                }
                return { NotifNo: notifNo };
            });
        },

        closeNotification: function (notifNo) {
            return _promise(function () {
                var n = _notifications.find(function (x) { return x.NotifNo === notifNo; });
                if (n) { n.SapStatus = "CLSD"; n.MesStatus = "Refusée"; }
                return { NotifNo: notifNo };
            });
        },

        createWorkOrder: function (data) {
            return _promise(function () {
                var otNo = "40" + (++_otCounter);
                _workOrders.push({
                    OTNo:          otNo,
                    Type:          data.Type,
                    SapStatus:     "REL",
                    MesStatus:     "En attente",
                    Equipment:     data.Equipment,
                    EquipDesc:     data.EquipDesc,
                    FuncLoc:       data.FuncLoc || "",
                    WorkCenter:    data.WorkCenter || "",
                    Technician:    data.Technician,
                    TechnicianName:data.TechnicianName,
                    Requestor:     data.Requestor || "MES_USER",
                    CreatedAt:     new Date().toISOString(),
                    Description:   data.Description,
                    Duration:      data.Duration || 0,
                    Headcount:     data.Headcount || 1,
                    NotifNo:       data.NotifNo || "",
                    StartedAt:     null,
                    EndedAt:       null,
                    MesCreated:    true,
                    APosteriori:   data.APosteriori || false
                });
                return { OTNo: otNo };
            });
        },

        startWorkOrder: function (otNo) {
            return _promise(function () {
                var ot = _workOrders.find(function (w) { return w.OTNo === otNo; });
                if (ot) {
                    ot.SapStatus = "REL";
                    ot.MesStatus = "En cours";
                    ot.StartedAt = new Date().toISOString();
                }
                return { OTNo: otNo };
            });
        },

        pauseWorkOrder: function (otNo, duration) {
            return _promise(function () {
                var ot = _workOrders.find(function (w) { return w.OTNo === otNo; });
                if (ot) {
                    ot.SapStatus = "PCNF";
                    ot.MesStatus = "Suspendu";
                    if (duration > 0) { ot.Duration = duration; }
                }
                return { OTNo: otNo };
            });
        },

        closeWorkOrder: function (otNo, duration) {
            return _promise(function () {
                var ot = _workOrders.find(function (w) { return w.OTNo === otNo; });
                if (ot) {
                    ot.SapStatus = "TECO";
                    ot.MesStatus = "Terminé";
                    ot.EndedAt   = new Date().toISOString();
                    if (duration > 0) { ot.Duration = duration; }
                }
                return { OTNo: otNo };
            });
        },

        reassignWorkOrder: function (otNo, techNo, techName) {
            return _promise(function () {
                var ot = _workOrders.find(function (w) { return w.OTNo === otNo; });
                if (ot) { ot.Technician = techNo; ot.TechnicianName = techName; }
                return { OTNo: otNo };
            });
        }
    };
});
