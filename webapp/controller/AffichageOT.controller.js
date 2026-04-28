sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/m/MessageBox",
    "sap/m/MessageToast",
    "sap/m/Dialog",
    "sap/m/Button",
    "sap/m/VBox",
    "sap/m/Label",
    "sap/m/TextArea",
    "sap/m/Select",
    "sap/m/StepInput",
    "sap/m/Table",
    "sap/m/Column",
    "sap/m/ColumnListItem",
    "sap/m/Text",
    "sap/ui/core/Item",
    "gmao/app/model/mockData"
], function (Controller, JSONModel, Filter, FilterOperator,
             MessageBox, MessageToast, Dialog, Button, VBox, Label,
             TextArea, Select, StepInput, MTable, MColumn, ColumnListItem, MText, Item, mockData) {
    "use strict";

    return Controller.extend("gmao.app.controller.AffichageOT", {

        // ── Lifecycle ─────────────────────────────────────────────────────────

        onInit: function () {
            this._oModel = this.getOwnerComponent().getModel();

            this.getOwnerComponent().getRouter()
                .getRoute("affichageOT")
                .attachPatternMatched(this._onRouteMatched, this);
        },

        _onRouteMatched: function () {
            this._loadWorkOrders();
        },

        // ── Data ─────────────────────────────────────────────────────────────

        _loadWorkOrders: function () {
            var oM       = this._oModel;
            var filterMine = oM.getProperty("/ot_filterMine");
            var myPersNo   = oM.getProperty("/currentUserPersNo");

            var all = mockData.getWorkOrders().filter(function (ot) {
                return ot.MesCreated;
            });

            if (filterMine) {
                all = all.filter(function (ot) { return ot.Technician === myPersNo; });
            }

            oM.setProperty("/ot_workOrders", all);
            this._updateSelection(null);
        },

        _updateSelection: function (oSel) {
            var oM       = this._oModel;
            var myPersNo = oM.getProperty("/currentUserPersNo");

            oM.setProperty("/ot_selected",      oSel);
            oM.setProperty("/ot_hasSelected",   !!oSel);

            if (oSel) {
                var status      = oSel.MesStatus;
                var isAssigned  = oSel.Technician === myPersNo;
                var isActive    = status === "En cours" || status === "Suspendu";

                // Démarrer: assigned tech + En attente
                oM.setProperty("/ot_canStart",    isAssigned && status === "En attente");
                // Rejoindre: not assigned tech + En cours or Suspendu
                oM.setProperty("/ot_canJoin",     !isAssigned && isActive);
                // Pause: En cours
                oM.setProperty("/ot_canPause",    status === "En cours");
                // Terminer: En cours or Suspendu
                oM.setProperty("/ot_canClose",    isActive);
                // Réassigner: assigned tech + En attente or Suspendu
                oM.setProperty("/ot_canReassign", isAssigned && (status === "En attente" || status === "Suspendu"));

                oM.setProperty("/ot_selectedDuration",  oSel.Duration + " h");
                oM.setProperty("/ot_selectedStartedAt", mockData.formatDate(oSel.StartedAt) || "–");
            } else {
                oM.setProperty("/ot_canStart",    false);
                oM.setProperty("/ot_canJoin",     false);
                oM.setProperty("/ot_canPause",    false);
                oM.setProperty("/ot_canClose",    false);
                oM.setProperty("/ot_canReassign", false);
                oM.setProperty("/ot_selectedDuration",  "");
                oM.setProperty("/ot_selectedStartedAt", "");
            }
        },

        // ── Table interactions ────────────────────────────────────────────────

        onSelectionChange: function (oEvt) {
            var oItem = oEvt.getParameter("listItem");
            var oData = oItem ? oItem.getBindingContext().getObject() : null;
            this._updateSelection(oData);
        },

        onSearch: function (oEvt) {
            var sQ = oEvt.getParameter("query") || oEvt.getParameter("newValue") || "";
            var oBinding = this.byId("tableOT").getBinding("items");
            if (sQ.trim()) {
                oBinding.filter([new Filter({
                    filters: [
                        new Filter("OTNo",      FilterOperator.Contains, sQ),
                        new Filter("EquipDesc", FilterOperator.Contains, sQ),
                        new Filter("Description", FilterOperator.Contains, sQ)
                    ],
                    and: false
                })]);
            } else {
                oBinding.filter([]);
            }
        },

        onFilterChange: function () {
            this._loadWorkOrders();
        },

        onRefresh: function () {
            this._loadWorkOrders();
            MessageToast.show("Liste actualisée.");
        },

        // ── Actions ───────────────────────────────────────────────────────────

        onDemarrer: function () {
            var oSel     = this._oModel.getProperty("/ot_selected");
            var myPersNo = this._oModel.getProperty("/currentUserPersNo");
            if (!oSel) { return; }

            if (oSel.Technician !== myPersNo) {
                MessageBox.warning("Seul le technicien assigné (" + oSel.TechnicianName + ") peut démarrer cet OT.");
                return;
            }

            var that = this;
            MessageBox.confirm("Démarrer l'OT " + oSel.OTNo + " ?", {
                title: "Confirmer",
                onClose: function (action) {
                    if (action !== MessageBox.Action.OK) { return; }
                    that._oModel.setProperty("/busy", true);
                    mockData.startWorkOrder(oSel.OTNo).then(function () {
                        that._oModel.setProperty("/busy", false);
                        MessageToast.show("OT " + oSel.OTNo + " démarré. Statut : En cours.");
                        that._loadWorkOrders();
                    });
                }
            });
        },

        onRejoindre: function () {
            var oSel     = this._oModel.getProperty("/ot_selected");
            var myName   = this._oModel.getProperty("/currentUserName");
            if (!oSel) { return; }
            MessageBox.confirm(
                "Rejoindre l'OT " + oSel.OTNo + " en tant qu'intervenant supplémentaire ?",
                {
                    title: "Rejoindre l'OT",
                    onClose: function (action) {
                        if (action === MessageBox.Action.OK) {
                            MessageToast.show(myName + " a rejoint l'OT " + oSel.OTNo + ".");
                        }
                    }
                }
            );
        },

        onPause: function () {
            var oSel = this._oModel.getProperty("/ot_selected");
            if (!oSel) { return; }
            this._openPauseDialog(oSel);
        },

        _openPauseDialog: function (oSel) {
            var that = this;
            if (this._dlgPause) { this._dlgPause.destroy(); this._dlgPause = null; }

            var oStepDur = new StepInput({
                value: oSel.Duration || 0,
                min: 0, step: 0.5, displayValuePrecision: 1,
                width: "100%", description: "heures"
            });

            this._dlgPause = new Dialog({
                title:        "Mettre en pause – " + oSel.OTNo,
                contentWidth: "380px",
                content: [
                    new VBox({
                        items: [
                            new Label({ text: "Durée travaillée à enregistrer (h)", design: "Bold" }),
                            oStepDur
                        ]
                    }).addStyleClass("sapUiSmallMargin")
                ],
                beginButton: new Button({
                    text:  "Confirmer Pause",
                    type:  "Emphasized",
                    icon:  "sap-icon://pause",
                    press: function () {
                        var dur = oStepDur.getValue();
                        that._dlgPause.close();
                        that._oModel.setProperty("/busy", true);
                        mockData.pauseWorkOrder(oSel.OTNo, dur).then(function () {
                            that._oModel.setProperty("/busy", false);
                            MessageToast.show("OT " + oSel.OTNo + " mis en pause. Statut : Suspendu.");
                            that._loadWorkOrders();
                        });
                    }
                }),
                endButton: new Button({
                    text:  "Annuler",
                    press: function () { that._dlgPause.close(); }
                })
            });

            this.getView().addDependent(this._dlgPause);
            this._dlgPause.open();
        },

        onTerminer: function () {
            var oSel = this._oModel.getProperty("/ot_selected");
            if (!oSel) { return; }
            this._openCloseDialog(oSel);
        },

        _openCloseDialog: function (oSel) {
            var that = this;
            if (this._dlgClose) { this._dlgClose.destroy(); this._dlgClose = null; }

            var oDescArea = new TextArea({
                value:       oSel.Description || "",
                rows:        4,
                growing:     true,
                width:       "100%",
                placeholder: "Décrivez les opérations effectuées..."
            });

            var oStepHead = new StepInput({
                value: oSel.Headcount || 1,
                min: 1, max: 20, step: 1, width: "100%"
            });

            this._dlgClose = new Dialog({
                title:        "Terminer l'OT – " + oSel.OTNo,
                contentWidth: "480px",
                content: [
                    new VBox({
                        items: [
                            new Label({ text: "Description des opérations", design: "Bold" }),
                            oDescArea.addStyleClass("sapUiSmallMarginBottom"),
                            new Label({ text: "Nombre d'intervenants", design: "Bold" }),
                            oStepHead
                        ]
                    }).addStyleClass("sapUiSmallMargin")
                ],
                beginButton: new Button({
                    text:  "Terminer et Clôturer",
                    type:  "Accept",
                    icon:  "sap-icon://complete",
                    press: function () {
                        that._dlgClose.close();
                        that._oModel.setProperty("/busy", true);
                        mockData.closeWorkOrder(oSel.OTNo, oSel.Duration || 0).then(function () {
                            that._oModel.setProperty("/busy", false);
                            MessageBox.success("OT " + oSel.OTNo + " terminé et clôturé.", {
                                title: "OT Terminé",
                                onClose: function () { that._loadWorkOrders(); }
                            });
                        }).catch(function (err) {
                            that._oModel.setProperty("/busy", false);
                            MessageBox.error("Erreur : " + (err.message || String(err)));
                        });
                    }
                }),
                endButton: new Button({
                    text:  "Annuler",
                    press: function () { that._dlgClose.close(); }
                })
            });

            this.getView().addDependent(this._dlgClose);
            this._dlgClose.open();
        },

        onReassigner: function () {
            var oSel     = this._oModel.getProperty("/ot_selected");
            var myPersNo = this._oModel.getProperty("/currentUserPersNo");
            if (!oSel) { return; }

            if (oSel.Technician !== myPersNo) {
                MessageBox.warning("Seul le technicien assigné peut réassigner cet OT.");
                return;
            }
            this._openReassignDialog(oSel);
        },

        _openReassignDialog: function (oSel) {
            var that = this;
            if (this._dlgReassign) { this._dlgReassign.destroy(); this._dlgReassign = null; }

            var oTechModel = new JSONModel({ items: mockData.getTechnicians() });

            var oTechSelect = new Select("ot_techReassign", {
                width: "100%",
                forceSelection: false,
                items: {
                    path: "techs>/items",
                    template: new Item({ key: "{techs>PersNo}", text: "{techs>Name}" })
                }
            });

            var oMotifArea = new TextArea({
                placeholder: "Motif de réassignation (obligatoire)...",
                rows: 3, growing: true, width: "100%"
            });

            this._dlgReassign = new Dialog({
                title:        "Réassigner l'OT – " + oSel.OTNo,
                contentWidth: "480px",
                content: [
                    new VBox({
                        items: [
                            new Label({ text: "Nouveau Technicien", design: "Bold", required: true }),
                            oTechSelect.addStyleClass("sapUiSmallMarginBottom"),
                            new Label({ text: "Motif", design: "Bold", required: true }),
                            oMotifArea
                        ]
                    }).addStyleClass("sapUiSmallMargin")
                ],
                beginButton: new Button({
                    text:  "Réassigner",
                    type:  "Emphasized",
                    icon:  "sap-icon://employee-rejections",
                    press: function () {
                        var techKey  = oTechSelect.getSelectedKey();
                        var techItem = oTechSelect.getSelectedItem();
                        var techName = techItem ? techItem.getText() : "";
                        var motif    = oMotifArea.getValue();

                        if (!techKey) { MessageToast.show("Sélectionner un technicien."); return; }
                        if (!motif || motif.trim() === "") {
                            oMotifArea.setValueState("Error");
                            oMotifArea.setValueStateText("Le motif est obligatoire.");
                            return;
                        }
                        oMotifArea.setValueState("None");
                        that._dlgReassign.close();
                        that._oModel.setProperty("/busy", true);

                        mockData.reassignWorkOrder(oSel.OTNo, techKey, techName).then(function () {
                            that._oModel.setProperty("/busy", false);
                            MessageToast.show("OT réassigné à " + techName + ".");
                            that._loadWorkOrders();
                        });
                    }
                }),
                endButton: new Button({
                    text:  "Annuler",
                    press: function () { that._dlgReassign.close(); }
                })
            });

            this._dlgReassign.setModel(oTechModel, "techs");
            this.getView().addDependent(this._dlgReassign);
            this._dlgReassign.open();
        },

        // ── Navigation ────────────────────────────────────────────────────────

        onNavHome: function () {
            this.getOwnerComponent().getRouter().navTo("home");
        },

        onNavOTPosteriori: function () {
            this.getOwnerComponent().getRouter().navTo("otPosteriori");
        },

        // ── Formatters ────────────────────────────────────────────────────────

        fmtDate:        function (v) { return mockData.formatDate(v); },
        fmtShort:       function (v) { return mockData.formatShortText(v, 40); },
        fmtOTType:      function (v) { return { ZCOR: "Corrective", ZPRE: "Préventive", ZMEJ: "Amélioration" }[v] || v; },
        fmtStatusState: function (v) { return mockData.getMesStatusState(v); },
        fmtAPostText:   function (v) { return v ? "Oui" : "Non"; },
        fmtAPostState:  function (v) { return v ? "Warning" : "None"; }
    });
});
