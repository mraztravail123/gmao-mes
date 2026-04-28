sap.ui.define([
    "sap/ui/core/UIComponent",
    "sap/ui/model/json/JSONModel",
    "gmao/app/model/mockData"
], function (UIComponent, JSONModel, mockData) {
    "use strict";

    return UIComponent.extend("gmao.app.Component", {

        metadata: {
            manifest: "json"
        },

        init: function () {
            // Call parent init FIRST
            UIComponent.prototype.init.apply(this, arguments);

            // Create and set the global app model
            var oModel = new JSONModel(mockData.getInitialAppState());
            this.setModel(oModel);

            // Initialize the router
            this.getRouter().initialize();
        }
    });
});
