sap.ui.define([
    "sap/ui/core/mvc/Controller"
], function (Controller) {
    "use strict";

    return Controller.extend("gmao.app.controller.Home", {

        onInit: function () {
            // Nothing to initialise on the home screen
        },

        onNavCreationAvis: function () {
            this.getOwnerComponent().getRouter().navTo("creationAvis");
        },

        onNavAcceptationAvis: function () {
            this.getOwnerComponent().getRouter().navTo("acceptationAvis");
        },

        onNavAffichageOT: function () {
            this.getOwnerComponent().getRouter().navTo("affichageOT");
        }
    });
});
