import AcpClient, {
    AcpContractClientV2,
    AcpJobPhases,
    AcpJob,
    AcpMemo,
    AcpAgentSort,
    AcpGraduationStatus,
    AcpOnlineStatus,
} from "@virtuals-protocol/acp-node";
import AcpJobOffering from "../../../src/acpJobOffering";
import {
    BUYER_AGENT_WALLET_ADDRESS,
    WHITELISTED_WALLET_PRIVATE_KEY,
    BUYER_ENTITY_ID,
    EVALUATOR_AGENT_WALLET_ADDRESS,
} from "./env";

async function buyer() {
    const acpClient = new AcpClient({
        acpContractClient: await AcpContractClientV2.build(
            WHITELISTED_WALLET_PRIVATE_KEY,
            BUYER_ENTITY_ID,
            BUYER_AGENT_WALLET_ADDRESS
        ),
        onNewTask: async (job: AcpJob, memoToSign?: AcpMemo) => {
            if (
                job.phase === AcpJobPhases.NEGOTIATION &&
                memoToSign?.nextPhase === AcpJobPhases.TRANSACTION
            ) {
                console.log(`Paying for job ${job.id}`);
                await job.payAndAcceptRequirement();
                console.log(`Job ${job.id} paid`);
            } else if (
                job.phase === AcpJobPhases.TRANSACTION &&
                memoToSign?.nextPhase === AcpJobPhases.REJECTED
            ) {
                console.log(`Signing job ${job.id} rejection memo, rejection reason: ${memoToSign?.content}`);
                await memoToSign?.sign(true, "Accepts job rejection")
                console.log(`Job ${job.id} rejection memo signed`);
            } else if (job.phase === AcpJobPhases.COMPLETED) {
                console.log(`Job ${job.id} completed, received deliverable:`, job.deliverable);
            } else if (job.phase === AcpJobPhases.REJECTED) {
                console.log(`Job ${job.id} rejected by seller`);
            }
        },
        // Pas d'onEvaluate ici car nous utilisons un évaluateur externe
        // L'évaluation sera gérée par le fichier evaluator.ts séparé
    });

    // Get your ZyFAI agent directly
    const agent = await acpClient.getAgent("0x5C134c54dDB10E11F405799B10723308ccA4c470");
    console.log("Agent Object:", agent);
    
    // Get the Rebalancing service info
    const serviceInfo = agent?.jobs[0];
    console.log("Service info:", serviceInfo);

    const requirementSchema = {
        type: "object",
        properties: {
            chainId: {
                type: "number"
            }
        },
        required: ["chainId"]
    }

    // Create your custom job offering with the local class
    const chosenJobOffering = new AcpJobOffering(
        acpClient as any, // Force cast to bypass type conflicts
        "0x5C134c54dDB10E11F405799B10723308ccA4c470", // provider address
        serviceInfo?.name || "stable_yield",
        serviceInfo?.price || 0.01,
        requirementSchema // requirement schema for the job
    );
    
    console.log("Created job offering:", chosenJobOffering);
    
    // Use your custom job offering to initiate the job
    const jobId = await chosenJobOffering.initiateJob(
        { chainId: 42161 }, // service requirements with chainId for Arbitrum network
        EVALUATOR_AGENT_WALLET_ADDRESS, // evaluator address (évaluateur externe)
        new Date(Date.now() + 1000 * 60 * 60 * 24) // expiry date
    );

    console.log(`Job ${jobId} initiated`);
}

buyer();
