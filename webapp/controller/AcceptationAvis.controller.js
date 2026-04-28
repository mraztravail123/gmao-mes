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
    "sap/m/Input",
    "sap/m/TextArea",
    "sap/m/Select",
    "sap/m/Table",
    "sap/m/Column",
    "sap/m/ColumnListItem",
    "sap/m/Text",
    "sap/ui/core/Item",
    "gmao/app/model/mockData"
], function (Controller, JSONModel, Filter, FilterOperator,
             MessageBox, MessageToast, Dialog, Button, VBox, Label,
             Input, TextArea, Select, MTable, MColumn, ColumnListItem, MText, Item, mockData) {
    "use strict";

    var REFRESH_SEC = 180;

    return Controller.extend("gmao.app.controller.AcceptationAvis", {

        // ── Lifecycle ─────────────────────────────────────────────────────────

        onInit: function () {
            this._oModel = this.getOwnerComponent().getModel();

            this.getOwnerComponent().getRouter()
                .getRoute("acceptationAvis")
                .attachPatternMatched(this._onRouteMatched, this);
        },

        onExit: function () {
            this._stopTimers();
        },

        _onRouteMatched: function () {
            this._loadNotifications();
            this._startTimers();
        },

        // ── Timers ────────────────────────────────────────────────────────────

        _startTimers: function () {
            this._stopTimers();
            var that = this;
            var sec  = REFRESH_SEC;

            this._oModel.setProperty("/aa_countdown", sec);
            this._oModel.setProperty("/aa_countdownText", "dans " + sec + "s");

            this._timerCountdown = setInterval(function () {
                sec -= 1;
                if (sec < 0) { sec = REFRESH_SEC; that._loadNotifications(); }
                that._oModel.setProperty("/aa_countdown",     sec);
                that._oModel.setProperty("/aa_countdownText", "dans " + sec + "s");
            }, 1000);
        },

        _stopTimers: function () {
            if (this._timerCountdown) { clearInterval(this._timerCountdown); }
        },

        // ── Data ─────────────────────────────────────────────────────────────

        _loadNotifications: function () {
            var oM  = this._oModel;
            var all = mockData.getNotifications().filter(function (n) {
                return n.SapStatus !== "CLSD" || n.MesStatus === "Refusée";
            });
            oM.setProperty("/aa_notifications", all);
            this._updateSelection(null);
        },

        _updateSelection: function (oSel) {
            var oM = this._oModel;
            oM.setProperty("/aa_selected",    oSel);
            oM.setProperty("/aa_hasSelected", !!oSel);
            oM.setProperty("/aa_canAct",      !!(oSel && oSel.MesStatus === "Emis"));
            oM.setProperty("/aa_canViewRefus",!!(oSel && oSel.MesStatus === "Refusée"));
        },

        // ── Table interactions ────────────────────────────────────────────────

        onSelectionChange: function (oEvt) {
            var oItem = oEvt.getParameter("listItem");
            var oData = oItem ? oItem.getBindingContext().getObject() : null;
            this._updateSelection(oData);
        },

        onSearch: function (oEvt) {
            var sQuery = oEvt.getParameter("query") || oEvt.getParameter("newValue") || "";
            var oBinding = this.byId("tableNotif").getBinding("items");
            if (sQuery.trim()) {
                oBinding.filter([
                    new Filter({
                        filters: [
                            new Filter("NotifNo",     FilterOperator.Contains, sQuery),
                            new Filter("EquipDesc",   FilterOperator.Contains, sQuery),
                            new Filter("Description", FilterOperator.Contains, sQuery)
                        ],
                        and: false
                    })
                ]);
            } else {
                oBinding.filter([]);
            }
        },

        onManualRefresh: function () {
            this._loadNotifications();
            MessageToast.show("Liste actualisée.");
        },

        // ── Actions ───────────────────────────────────────────────────────────

        onApprouver: function () {
            var oSel = this._oModel.getProperty("/aa_selected");
            if (!oSel) { return; }
            this._openApprovalDialog(oSel);
        },

        _openApprovalDialog: function (oSel) {
            var that  = this;
            var oM    = this._oModel;

            // Always rebuild to get fresh technician list
            if (this._dlgApproval) { this._dlgApproval.destroy(); this._dlgApproval = null; }

            var oTechModel = new JSONModel({ items: mockData.getTechnicians() });

            var oTechSelect = new Select("aa_techSelect", {
                width: "100%",
                forceSelection: false,
                items: {
                    path: "techs>/items",
                    template: new Item({ key: "{techs>PersNo}", text: "{techs>Name}" })
                }
            });

            this._dlgApproval = new Dialog({
                title:        "Approuver la Demande – " + oSel.NotifNo,
                contentWidth: "480px",
                content: [
                    new VBox({
                        items: [
                            new Label({ text: "Équipement", design: "Bold" }),
                            new Input({ value: oSel.EquipDesc, editable: false }).addStyleClass("sapUiSmallMarginBottom"),
                            new Label({ text: "Poste Technique", design: "Bold" }),
                            new Input({ value: oSel.FuncLoc, editable: false }).addStyleClass("sapUiSmallMarginBottom"),
                            new Label({ text: "Technicien assigné", design: "Bold", required: true }),
                            oTechSelect
                        ]
                    }).addStyleClass("sapUiSmallMargin")
                ],
                beginButton: new Button({
                    text:  "Approuver",
                    type:  "Accept",
                    icon:  "sap-icon://accept",
                    press: function () { that._submitApproval(oSel, oTechSelect); }
                }),
                endButton: new Button({
                    text:  "Annuler",
                    press: function () { that._dlgApproval.close(); }
                })
            });

            this._dlgApproval.setModel(oTechModel, "techs");
            this.getView().addDependent(this._dlgApproval);
            this._dlgApproval.open();
        },

        _submitApproval: function (oSel, oTechSelect) {
            var techKey  = oTechSelect.getSelectedKey();
            var techItem = oTechSelect.getSelectedItem();
            var techName = techItem ? techItem.getText() : "";
            var oM       = this._oModel;
            var that     = this;

            if (!techKey) {
                MessageToast.show("Veuillez sélectionner un technicien.");
                return;
            }

            this._dlgApproval.close();
            oM.setProperty("/busy", true);

            var orderType = mockData.getOrderTypeFromNotif(oSel.Type);

            mockData.createWorkOrder({
                Type:           orderType,
                Equipment:      oSel.Equipment,
                EquipDesc:      oSel.EquipDesc,
                FuncLoc:        oSel.FuncLoc,
                Technician:     techKey,
                TechnicianName: techName,
                Description:    oSel.Description,
                NotifNo:        oSel.NotifNo,
                Requestor:      oM.getProperty("/currentUser")
            }).then(function (r) {
                return mockData.approveNotification(oSel.NotifNo, r.OTNo).then(function () {
                    oM.setProperty("/busy", false);
                    MessageBox.success(
                        "Demande approuvée ! OT créé.\n\nN° OT : " + r.OTNo,
                        { title: "Approbation Réussie", onClose: function () { that._loadNotifications(); } }
                    );
                });
            }).catch(function (err) {
                oM.setProperty("/busy", false);
                MessageBox.error("Erreur : " + (err.message || String(err)));
            });
        },

        onRefuser: function () {
            var oSel = this._oModel.getProperty("/aa_selected");
            if (!oSel) { return; }
            this._openRefusalDialog(oSel);
        },

        _openRefusalDialog: function (oSel) {
            var that = this;
            var oM   = this._oModel;

            if (this._dlgRefusal) { this._dlgRefusal.destroy(); this._dlgRefusal = null; }

            var oMotifArea = new TextArea({
                placeholder: "Saisir le motif de refus (obligatoire)...",
                rows: 5,
                growing: true,
                width: "100%"
            });

            this._dlgRefusal = new Dialog({
                title:        "Refuser la Demande – " + oSel.NotifNo,
                contentWidth: "480px",
                content: [
                    new VBox({
                        items: [
                            new Label({ text: "Motif de Refus", design: "Bold", required: true }),
                            oMotifArea
                        ]
                    }).addStyleClass("sapUiSmallMargin")
                ],
                beginButton: new Button({
                    text:  "Refuser",
                    type:  "Reject",
                    icon:  "sap-icon://decline",
                    press: function () {
                        var sMotif = oMotifArea.getValue();
                        if (!sMotif || sMotif.trim() === "") {
                            oMotifArea.setValueState("Error");
                            oMotifArea.setValueStateText("Le motif est obligatoire.");
                            return;
                        }
                        oMotifArea.setValueState("None");
                        that._dlgRefusal.close();
                        oM.setProperty("/busy", true);

                        mockData.rejectNotification(oSel.NotifNo, sMotif).then(function () {
                            oM.setProperty("/busy", false);
                            MessageToast.show("Demande refusée. Motif enregistré.");
                            that._loadNotifications();
                        }).catch(function (err) {
                            oM.setProperty("/busy", false);
                            MessageBox.error("Erreur : " + (err.message || String(err)));
                        });
                    }
                }),
                endButton: new Button({
                    text:  "Annuler",
                    press: function () { that._dlgRefusal.close(); }
                })
            });

            this.getView().addDependent(this._dlgRefusal);
            this._dlgRefusal.open();
        },

        onViewRefusComment: function () {
            var oSel = this._oModel.getProperty("/aa_selected");
            if (!oSel) { return; }
            MessageBox.information(
                oSel.LongText || "Aucun commentaire de refus.",
                { title: "Commentaire de Refus – " + oSel.NotifNo }
            );
        },

        // ── Navigation ────────────────────────────────────────────────────────

        onNavHome: function () {
            this._stopTimers();
            this.getOwnerComponent().getRouter().navTo("home");
        },

        // ── Formatters ────────────────────────────────────────────────────────

        fmtDate: function (sDate) {
            return mockData.formatDate(sDate);
        },

        fmtShort: function (sText) {
            return mockData.formatShortText(sText, 40);
        },

        fmtNotifType: function (sType) {
            return { C1: "Corrective", ZT: "Préventive", ZA: "Amélioration" }[sType] || sType;
        },

        fmtArretText: function (bArret) {
            return bArret ? "Oui" : "Non";
        },

        fmtArretState: function (bArret) {
            return bArret ? "Error" : "Success";
        },

        fmtStatusState: function (sStatus) {
            return mockData.getMesStatusState(sStatus);
        },

        fmtOTNumber: function (sOT) {
            return sOT || "–";
        }
    });
});
