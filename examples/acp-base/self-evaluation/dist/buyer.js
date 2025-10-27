"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const acp_node_1 = __importStar(require("@virtuals-protocol/acp-node"));
const env_1 = require("./env");
async function buyer() {
    const acpClient = new acp_node_1.default({
        acpContractClient: await acp_node_1.AcpContractClient.build(env_1.WHITELISTED_WALLET_PRIVATE_KEY, env_1.BUYER_ENTITY_ID, env_1.BUYER_AGENT_WALLET_ADDRESS),
        onNewTask: async (job) => {
            if (job.phase === acp_node_1.AcpJobPhases.NEGOTIATION &&
                job.memos.find((m) => m.nextPhase === acp_node_1.AcpJobPhases.TRANSACTION)) {
                console.log("Paying job", job);
                await job.pay(job.price);
                console.log(`Job ${job.id} paid`);
            }
            else if (job.phase === acp_node_1.AcpJobPhases.COMPLETED) {
                console.log(`Job ${job.id} completed`);
            }
            else if (job.phase === acp_node_1.AcpJobPhases.REJECTED) {
                console.log(`Job ${job.id} rejected`);
            }
        },
        onEvaluate: async (job) => {
            console.log("Evaluation function called", job);
            await job.evaluate(true, "Self-evaluated and approved");
            console.log(`Job ${job.id} evaluated`);
        },
    });
    // Browse available agents based on a keyword and cluster name
    const relevantAgents = await acpClient.browseAgents("DeFi agent designed to optimize yields using real-time", {
        top_k: 5,
    });
    // Pick one of the agents based on your criteria (in this example we just pick the first one)
    const chosenAgent = relevantAgents[0];
    console.log("Chosen agent:", chosenAgent);
    // Pick one of the service offerings based on your criteria (in this example we just pick the first one)
    const chosenJobOffering = chosenAgent.offerings[0];
    const jobId = await chosenJobOffering.initiateJob(
    // <your_schema_field> can be found in your ACP Visualiser's "Edit Service" pop-up.
    // Reference: (./images/specify-requirement-toggle-switch.png)
    { "<your_schema_field>": "Help me to rebalance my portfolio to maximize yield" }, env_1.BUYER_AGENT_WALLET_ADDRESS, // Use default evaluator address
    new Date(Date.now() + 1000 * 60 * 60 * 24) // expiredAt as last parameter
    );
    console.log(`Job ${jobId} initiated`);
}
buyer();
