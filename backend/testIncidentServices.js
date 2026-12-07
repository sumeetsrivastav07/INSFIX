import {
    generateSecurityAlerts
} from "./services/incident/alertService.js";

import {
    createOrUpdateIncident
} from "./services/incident/incidentService.js";

console.log("Alert Service:", typeof generateSecurityAlerts);

console.log("Incident Service:", typeof createOrUpdateIncident);

console.log("Incident services imported successfully.");