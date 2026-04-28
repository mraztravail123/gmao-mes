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

    return Controller.extend("gmao.app.controller.CreationAvis", {

        // ── Lifecycle ─────────────────────────────────────────────────────────

        onInit: function () {
            this._oModel = this.getOwnerComponent().getModel();
            this._resetForm();

            this.getOwnerComponent().getRouter()
                .getRoute("creationAvis")
                .attachPatternMatched(this._onRouteMatched, this);
        },

        onExit: function () {
            if (this._timer) { clearInterval(this._timer); }
        },

        _onRouteMatched: function () {
            this._resetForm();
            this._startClock();
        },

        _startClock: function () {
            if (this._timer) { clearInterval(this._timer); }
            this._tickClock();
            this._timer = setInterval(this._tickClock.bind(this), 60000);
        },

        _tickClock: function () {
            var now = new Date();
            this._oModel.setProperty("/ca_systemDateTime", mockData.formatCurrentDateTime());
            this._oModel.setProperty("/ca_systemDateISO",  now.toISOString());
        },

        // ── Navigation ────────────────────────────────────────────────────────

        onNavHome: function () {
            this.getOwnerComponent().getRouter().navTo("home");
        },

        // ── Value Help: Équipement ────────────────────────────────────────────

        onEquipValueHelp: function () {
            var oVM = new JSONModel({ items: mockData.getEquipment() });

            this._openSelectDialog(
                "dlgEquip",
                "Sélectionner un Équipement",
                oVM,
                [
                    { label: "Équipement",   path: "EqDesc"  },
                    { label: "N° SAP",       path: "EqId"    },
                    { label: "Zone",         path: "FuncLoc" }
                ],
                function (oRow) {
                    this._oModel.setProperty("/ca_equipId",    oRow.EqId);
                    this._oModel.setProperty("/ca_equipDesc",  oRow.EqDesc);
                    this._oModel.setProperty("/ca_funcLoc",    oRow.FuncLoc);
                    this._oModel.setProperty("/ca_equipState", "None");
                }.bind(this)
            );
        },

        // ── Validation ────────────────────────────────────────────────────────

        _validate: function () {
            var oM = this._oModel;
            var ok = true;

            if (!oM.getProperty("/ca_equipId")) {
                oM.setProperty("/ca_equipState", "Error"); ok = false;
            } else { oM.setProperty("/ca_equipState", "None"); }

            if (!oM.getProperty("/ca_description") || oM.getProperty("/ca_description").trim() === "") {
                oM.setProperty("/ca_descState", "Error"); ok = false;
            } else { oM.setProperty("/ca_descState", "None"); }

            return ok;
        },

        // ── Actions ───────────────────────────────────────────────────────────

        onCreerAvis: function () {
            if (!this._validate()) {
                MessageToast.show("Veuillez remplir tous les champs obligatoires.");
                return;
            }

            var oM   = this._oModel;
            var that = this;

            var payload = {
                Type:         oM.getProperty("/ca_avisType") || "C1",
                Equipment:    oM.getProperty("/ca_equipId"),
                EquipDesc:    oM.getProperty("/ca_equipDesc"),
                FuncLoc:      oM.getProperty("/ca_funcLoc") || "",
                Requestor:    oM.getProperty("/currentUser"),
                Description:  oM.getProperty("/ca_description"),
                LongText:     oM.getProperty("/ca_longText") || "",
                ArretMachine: oM.getProperty("/ca_arretMachine")
            };

            oM.setProperty("/busy", true);

            mockData.createNotification(payload)
                .then(function (result) {
                    oM.setProperty("/busy", false);
                    MessageBox.success(
                        "Avis créé avec succès !\n\nN° Avis : " + result.NotifNo,
                        { title: "Avis Créé", onClose: function () { that._resetForm(); } }
                    );
                })
                .catch(function (err) {
                    oM.setProperty("/busy", false);
                    MessageBox.error("Erreur : " + (err.message || String(err)));
                });
        },

        onAnnuler: function () {
            var that = this;
            MessageBox.confirm("Annuler la saisie ? Les données seront perdues.", {
                onClose: function (action) {
                    if (action === MessageBox.Action.OK) { that._resetForm(); }
                }
            });
        },

        // ── Helpers ───────────────────────────────────────────────────────────

        _resetForm: function () {
            var oM = this._oModel;
            oM.setProperty("/ca_equipId",       "");
            oM.setProperty("/ca_equipDesc",     "");
            oM.setProperty("/ca_funcLoc",       "");
            oM.setProperty("/ca_arretMachine",  false);
            oM.setProperty("/ca_avisType",      "C1");
            oM.setProperty("/ca_description",   "");
            oM.setProperty("/ca_longText",      "");
            oM.setProperty("/ca_equipState",    "None");
            oM.setProperty("/ca_descState",     "None");
        },

        _openSelectDialog: function (dlgKey, title, oVM, aColumns, fnSelect) {
            var that = this;

            // Destroy previous instance to get fresh data
            if (this["_" + dlgKey]) {
                this["_" + dlgKey].destroy();
                this["_" + dlgKey] = null;
            }

            var aColControls = aColumns.map(function (c) {
                return new MColumn({ header: new MLabel({ text: c.label }) });
            });

            var oTemplate = new ColumnListItem({
                type: "Active",
                cells: aColumns.map(function (c) {
                    return new MText({ text: "{vhm>" + c.path + "}" });
                })
            });

            var oTable = new MTable({
                columns: aColControls,
                items: { path: "vhm>/items", template: oTemplate },
                itemPress: function (oEvt) {
                    var oCtx = oEvt.getParameter("listItem").getBindingContext("vhm");
                    fnSelect(oCtx.getObject());
                    that["_" + dlgKey].close();
                }
            });
            oTable.setModel(oVM, "vhm");

            this["_" + dlgKey] = new Dialog({
                title:          title,
                contentWidth:   "520px",
                contentHeight:  "50%",
                content:        [oTable],
                endButton:      new Button({
                    text:  "Annuler",
                    press: function () { that["_" + dlgKey].close(); }
                })
            });

            this.getView().addDependent(this["_" + dlgKey]);
            this["_" + dlgKey].open();
        }
    });
});
