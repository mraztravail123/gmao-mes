sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageBox",
    "sap/m/MessageToast",
    "sap/m/Dialog",
    "sap/m/Button",
    "sap/m/Table",
    "sap/m/Column",
    "sap/m/ColumnListItem",
    "sap/m/Label",
    "sap/m/Text",
    "gmao/app/model/mockData"
], function (Controller, JSONModel, MessageBox, MessageToast,
             Dialog, Button, MTable, MColumn, ColumnListItem, MLabel, MText, mockData) {
    "use strict";

    return Controller.extend("gmao.app.controller.OTPosteriori", {

        // ── Lifecycle ─────────────────────────────────────────────────────────

        onInit: function () {
            this._oModel = this.getOwnerComponent().getModel();

            this.getOwnerComponent().getRouter()
                .getRoute("otPosteriori")
                .attachPatternMatched(this._onRouteMatched, this);
        },

        _onRouteMatched: function () {
            this._resetForm();
            this._refreshNotifType();
        },

        // ── Derived notification type ─────────────────────────────────────────

        _refreshNotifType: function () {
            var oM        = this._oModel;
            var arret     = oM.getProperty("/op_arretMachine") || false;
            var orderType = oM.getProperty("/op_orderType") || "ZCOR";
            var notifType = mockData.getNotifTypeForOrder(orderType, arret);
            oM.setProperty("/op_notifType",      notifType);
            oM.setProperty("/op_notifTypeLabel", mockData.getNotifTypeLabel(notifType));
        },

        onArretChange: function () {
            if (this._oModel.getProperty("/op_arretMachine")) {
                this._oModel.setProperty("/op_orderType", "ZCOR");
            }
            this._refreshNotifType();
        },

        onOrderTypeChange: function () {
            this._refreshNotifType();
        },

        // ── Value Helps ───────────────────────────────────────────────────────

        onEquipValueHelp: function () {
            var that = this;
            var oVM  = new JSONModel({ items: mockData.getEquipment() });

            this._openSelectDialog("_dlgEquip", "Sélectionner un Équipement", oVM,
                [
                    { label: "Équipement", path: "EqDesc"  },
                    { label: "N° SAP",     path: "EqId"    },
                    { label: "Zone",       path: "FuncLoc" }
                ],
                function (row) {
                    var oM = that._oModel;
                    var wc = mockData.getWorkCenterById(row.WorkCenter);
                    oM.setProperty("/op_equipId",   row.EqId);
                    oM.setProperty("/op_equipDesc", row.EqDesc);
                    oM.setProperty("/op_funcLoc",   row.FuncLoc);
                    oM.setProperty("/op_wcId",      row.WorkCenter);
                    oM.setProperty("/op_wcDesc",    wc ? wc.WCDesc : row.WorkCenter);
                    oM.setProperty("/op_equipState","None");
                    oM.setProperty("/op_techPersNo","");
                    oM.setProperty("/op_techName",  "");
                }
            );
        },

        onWCValueHelp: function () {
            var that = this;
            var oVM  = new JSONModel({ items: mockData.getWorkCenters() });

            this._openSelectDialog("_dlgWC", "Sélectionner un Poste de Travail", oVM,
                [
                    { label: "Poste", path: "WCDesc" },
                    { label: "Code",  path: "WCId"   }
                ],
                function (row) {
                    var oM = that._oModel;
                    oM.setProperty("/op_wcId",     row.WCId);
                    oM.setProperty("/op_wcDesc",   row.WCDesc);
                    oM.setProperty("/op_techPersNo","");
                    oM.setProperty("/op_techName", "");
                }
            );
        },

        onTechValueHelp: function () {
            var that  = this;
            var wcId  = this._oModel.getProperty("/op_wcId");
            var techs = wcId ? mockData.getTechniciansByWC(wcId) : mockData.getTechnicians();
            var oVM   = new JSONModel({ items: techs });

            this._openSelectDialog("_dlgTech", "Sélectionner un Technicien", oVM,
                [
                    { label: "Nom",          path: "Name"   },
                    { label: "N° Personnel", path: "PersNo" }
                ],
                function (row) {
                    var oM = that._oModel;
                    oM.setProperty("/op_techPersNo", row.PersNo);
                    oM.setProperty("/op_techName",   row.Name);
                    oM.setProperty("/op_techState",  "None");
                }
            );
        },

        // ── Validation ────────────────────────────────────────────────────────

        _validate: function () {
            var oM = this._oModel;
            var ok = true;

            var checks = [
                { key: "/op_equipId",    state: "/op_equipState",     msg: "equipId" },
                { key: "/op_dateDebut",  state: "/op_dateDebutState", msg: "dateDebut" },
                { key: "/op_dateFin",    state: "/op_dateFinState",   msg: "dateFin" },
                { key: "/op_techPersNo", state: "/op_techState",      msg: "tech" },
                { key: "/op_description",state: "/op_descState",      msg: "desc" }
            ];

            checks.forEach(function (c) {
                var v = oM.getProperty(c.key);
                if (!v || (typeof v === "string" && v.trim() === "")) {
                    oM.setProperty(c.state, "Error"); ok = false;
                } else {
                    oM.setProperty(c.state, "None");
                }
            });

            if (ok) {
                var tDebut = new Date(oM.getProperty("/op_dateDebut"));
                var tFin   = new Date(oM.getProperty("/op_dateFin"));
                if (tFin <= tDebut) {
                    oM.setProperty("/op_dateFinState", "Error");
                    MessageToast.show("La date de fin doit être postérieure à la date de début.");
                    ok = false;
                }
            }

            return ok;
        },

        // ── Create OT ────────────────────────────────────────────────────────

        onCreerOrdre: function () {
            if (!this._validate()) {
                MessageToast.show("Veuillez remplir tous les champs obligatoires.");
                return;
            }

            var that = this;
            MessageBox.confirm(
                "Cette action va créer, lancer, confirmer et clôturer l'OT et l'Avis en une seule étape. Continuer ?",
                {
                    title: "Confirmation",
                    actions: [MessageBox.Action.OK, MessageBox.Action.CANCEL],
                    onClose: function (action) {
                        if (action === MessageBox.Action.OK) { that._executeSAPSequence(); }
                    }
                }
            );
        },

        _executeSAPSequence: function () {
            var oM        = this._oModel;
            var that      = this;
            var desc      = oM.getProperty("/op_description");
            var orderType = oM.getProperty("/op_orderType");
            var notifType = oM.getProperty("/op_notifType") || "C1";
            var arret     = oM.getProperty("/op_arretMachine");
            var dateDebut = oM.getProperty("/op_dateDebut");
            var dateFin   = oM.getProperty("/op_dateFin");

            // Compute duration from start / end
            var durationH = 0;
            if (dateDebut && dateFin) {
                var ms = new Date(dateFin) - new Date(dateDebut);
                durationH = Math.max(0, Math.round(ms / 3600000 * 10) / 10);
            }

            oM.setProperty("/busy", true);

            mockData.createNotification({
                Type:         notifType,
                Equipment:    oM.getProperty("/op_equipId"),
                EquipDesc:    oM.getProperty("/op_equipDesc"),
                FuncLoc:      oM.getProperty("/op_funcLoc") || "",
                Requestor:    oM.getProperty("/currentUser"),
                Description:  desc,
                LongText:     oM.getProperty("/op_catalogue") || "",
                ArretMachine: arret
            }).then(function (r1) {
                return mockData.createWorkOrder({
                    Type:           orderType,
                    Equipment:      oM.getProperty("/op_equipId"),
                    EquipDesc:      oM.getProperty("/op_equipDesc"),
                    FuncLoc:        oM.getProperty("/op_funcLoc") || "",
                    WorkCenter:     oM.getProperty("/op_wcId") || "",
                    Technician:     oM.getProperty("/op_techPersNo"),
                    TechnicianName: oM.getProperty("/op_techName"),
                    Description:    desc,
                    Duration:       durationH,
                    Headcount:      oM.getProperty("/op_headcount") || 1,
                    NotifNo:        r1.NotifNo,
                    Requestor:      oM.getProperty("/currentUser"),
                    APosteriori:    true
                }).then(function (r2) {
                    // startWorkOrder → closeWorkOrder → closeNotification
                    return mockData.startWorkOrder(r2.OTNo)
                        .then(function () { return mockData.closeWorkOrder(r2.OTNo, durationH); })
                        .then(function () { return mockData.closeNotification(r1.NotifNo); })
                        .then(function () {
                            oM.setProperty("/busy", false);
                            MessageBox.success(
                                "OT et Avis créés et clôturés avec succès !\n\n" +
                                "N° OT : " + r2.OTNo + "\n" +
                                "N° Avis : " + r1.NotifNo + "\n" +
                                "Durée calculée : " + durationH + " h",
                                {
                                    title: "Création Réussie",
                                    onClose: function () { that._resetForm(); }
                                }
                            );
                        });
                });
            }).catch(function (err) {
                oM.setProperty("/busy", false);
                MessageBox.error("Erreur lors de la création : " + (err.message || String(err)));
            });
        },

        // ── Helpers ───────────────────────────────────────────────────────────

        _resetForm: function () {
            var oM = this._oModel;
            var keys = [
                "op_equipId", "op_equipDesc", "op_wcId", "op_wcDesc", "op_funcLoc",
                "op_dateDebut", "op_dateFin", "op_techPersNo", "op_techName",
                "op_description", "op_catalogue"
            ];
            keys.forEach(function (k) { oM.setProperty("/" + k, ""); });
            oM.setProperty("/op_arretMachine", false);
            oM.setProperty("/op_orderType",    "ZCOR");
            oM.setProperty("/op_headcount",    1);
            ["op_equipState","op_dateDebutState","op_dateFinState","op_techState","op_descState"]
                .forEach(function (k) { oM.setProperty("/" + k, "None"); });
            this._refreshNotifType();
        },

        onAnnuler: function () {
            var that = this;
            MessageBox.confirm("Annuler la saisie ? Les données seront perdues.", {
                onClose: function (action) {
                    if (action === MessageBox.Action.OK) { that._resetForm(); }
                }
            });
        },

        onNavBack: function () {
            this.getOwnerComponent().getRouter().navTo("affichageOT");
        },

        _openSelectDialog: function (dlgKey, title, oVM, aColumns, fnSelect) {
            var that = this;

            if (this[dlgKey]) { this[dlgKey].destroy(); this[dlgKey] = null; }

            var oTable = new MTable({
                columns: aColumns.map(function (c) {
                    return new MColumn({ header: new MLabel({ text: c.label }) });
                }),
                items: {
                    path: "vhm>/items",
                    template: new ColumnListItem({
                        type: "Active",
                        cells: aColumns.map(function (c) {
                            return new MText({ text: "{vhm>" + c.path + "}" });
                        })
                    })
                },
                itemPress: function (oEvt) {
                    var oCtx = oEvt.getParameter("listItem").getBindingContext("vhm");
                    fnSelect(oCtx.getObject());
                    that[dlgKey].close();
                }
            });
            oTable.setModel(oVM, "vhm");

            this[dlgKey] = new Dialog({
                title:         title,
                contentWidth:  "520px",
                contentHeight: "50%",
                content:       [oTable],
                endButton:     new Button({
                    text:  "Annuler",
                    press: function () { that[dlgKey].close(); }
                })
            });

            this.getView().addDependent(this[dlgKey]);
            this[dlgKey].open();
        }
    });
});
