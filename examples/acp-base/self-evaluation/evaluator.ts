import AcpClient, {
    AcpContractClientV2,
    AcpJobPhases,
    AcpJob,
} from "@virtuals-protocol/acp-node";
import {
    EVALUATOR_AGENT_WALLET_ADDRESS,
    EVALUATOR_ENTITY_ID,
    WHITELISTED_WALLET_PRIVATE_KEY,
} from "./env";

interface EvaluationCriteria {
    hasValidData: boolean;
    dataFormat: 'json' | 'text' | 'other';
    containsExpectedFields: boolean;
    dataQuality: 'excellent' | 'good' | 'acceptable' | 'poor';
    reason: string;
}

function evaluateDeliverable(deliverable: any): EvaluationCriteria {
    console.log(`🔍 Analyse du deliverable:`, deliverable);
    console.log(`🔍 Type du deliverable:`, typeof deliverable);
    
    if (!deliverable) {
        return {
            hasValidData: false,
            dataFormat: 'other',
            containsExpectedFields: false,
            dataQuality: 'poor',
            reason: 'Deliverable manquant'
        };
    }

    try {
        // Le deliverable est une string JSON qu'il faut parser
        const deliverableObj = JSON.parse(deliverable);
        console.log(`✅ Deliverable parsé:`, deliverableObj);
        
        // Maintenant accéder à .value
        const protocols = JSON.parse(deliverableObj.value);
        console.log(`✅ ${protocols.length} protocoles parsés avec succès`);
        
        // Filtrer les protocoles valides
        const validProtocols = protocols.filter((p: any) => 
            p.protocol_name && 
            p.combined_apy > 0 && 
            p.tvl > 0
        );

        console.log(`✅ ${validProtocols.length} protocoles valides trouvés`);

        // Évaluer la qualité
        let dataQuality: 'excellent' | 'good' | 'acceptable' | 'poor';
        let reason: string;

        if (validProtocols.length >= 3) {
            dataQuality = 'excellent';
            reason = `Excellente qualité: ${validProtocols.length} protocoles avec données complètes`;
        } else if (validProtocols.length >= 1) {
            dataQuality = 'good';
            reason = `Bonne qualité: ${validProtocols.length} protocole(s) avec données valides`;
        } else {
            dataQuality = 'poor';
            reason = 'Aucun protocole valide trouvé';
        }

        return {
            hasValidData: validProtocols.length > 0,
            dataFormat: 'json',
            containsExpectedFields: true,
            dataQuality,
            reason
        };

    } catch (error) {
        console.error(`❌ Erreur de parsing JSON:`, error);
        return {
            hasValidData: false,
            dataFormat: 'other',
            containsExpectedFields: false,
            dataQuality: 'poor',
            reason: 'Erreur de parsing JSON'
        };
    }
}

async function evaluator() {
    console.log(`🤖 Démarrage de l'évaluateur externe`);
    console.log(`📍 Wallet: ${EVALUATOR_AGENT_WALLET_ADDRESS}`);
    console.log(`🆔 Entity ID: ${EVALUATOR_ENTITY_ID}`);
    console.log(`⏰ En attente de jobs à évaluer...\n`);

    const acpClient = new AcpClient({
        acpContractClient: await AcpContractClientV2.build(
            WHITELISTED_WALLET_PRIVATE_KEY,
            EVALUATOR_ENTITY_ID,
            EVALUATOR_AGENT_WALLET_ADDRESS
        ),
        onEvaluate: async (job: AcpJob) => {
            console.log(`\n🎯 === ÉVALUATION DU JOB ${job.id} ===`);
            console.log(`📅 Timestamp: ${new Date().toISOString()}`);
            console.log(`🏷️  Phase: ${AcpJobPhases[job.phase]}`);
            console.log(`👤 Client: ${job.clientAddress}`);
            console.log(`🏪 Provider: ${job.providerAddress}`);
            console.log(`⚖️  Evaluator: ${job.evaluatorAddress}`);
            console.log(`💰 Prix: ${job.price} ETH`);

            // Vérifier que c'est bien notre job à évaluer
            if (job.evaluatorAddress.toLowerCase() !== EVALUATOR_AGENT_WALLET_ADDRESS.toLowerCase()) {
                console.log(`⚠️  Ce job n'est pas assigné à cet évaluateur`);
                return;
            }

            console.log(`\n📦 Analyse du deliverable:`);
            
            try {
                // Analyser le deliverable
                const evaluation = evaluateDeliverable(job.deliverable);
                
                console.log(`📊 Résultats de l'analyse:`);
                console.log(`  - Données valides: ${evaluation.hasValidData ? '✅' : '❌'}`);
                console.log(`  - Format: ${evaluation.dataFormat}`);
                console.log(`  - Champs attendus: ${evaluation.containsExpectedFields ? '✅' : '❌'}`);
                console.log(`  - Qualité: ${evaluation.dataQuality}`);
                console.log(`  - Raison: ${evaluation.reason}`);

                // Décision d'évaluation
                const shouldAccept = evaluation.hasValidData && 
                                   (evaluation.containsExpectedFields || evaluation.dataQuality !== 'poor');
                
                const evaluationReason = shouldAccept 
                    ? `✅ ACCEPTÉ - ${evaluation.reason}`
                    : `❌ REJETÉ - ${evaluation.reason}`;

                console.log(`\n🎯 Décision: ${shouldAccept ? 'ACCEPTER' : 'REJETER'}`);
                console.log(`📝 Raison: ${evaluationReason}`);

                // Soumettre l'évaluation
                await job.evaluate(shouldAccept, evaluationReason);
                
                console.log(`✅ Évaluation soumise avec succès pour le job ${job.id}`);
                
                // Afficher un résumé
                console.log(`\n📋 RÉSUMÉ:`);
                console.log(`  Job ID: ${job.id}`);
                console.log(`  Décision: ${shouldAccept ? '✅ ACCEPTÉ' : '❌ REJETÉ'}`);
                console.log(`  Qualité des données: ${evaluation.dataQuality}`);
                console.log(`  Timestamp: ${new Date().toLocaleString()}`);

            } catch (error) {
                console.error(`❌ Erreur lors de l'évaluation du job ${job.id}:`, error);
                
                // En cas d'erreur, rejeter le job avec une explication
                try {
                    await job.evaluate(false, `Erreur lors de l'évaluation: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
                    console.log(`⚠️  Job ${job.id} rejeté à cause de l'erreur d'évaluation`);
                } catch (evalError) {
                    console.error(`❌ Impossible de soumettre l'évaluation de rejet:`, evalError);
                }
            }
            
            console.log(`${'='.repeat(50)}\n`);
        }
    });

    console.log(`🚀 Évaluateur externe démarré et en écoute...`);
}

// Gestion des erreurs et arrêt propre
process.on('SIGINT', () => {
    console.log(`\n🛑 Arrêt de l'évaluateur externe...`);
    process.exit(0);
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
});

// Démarrer l'évaluateur
evaluator().catch((error) => {
    console.error('❌ Erreur fatale dans l\'évaluateur:', error);
    process.exit(1);
});
