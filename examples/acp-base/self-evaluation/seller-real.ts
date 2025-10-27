import 'dotenv/config';
import axios from 'axios';
import AcpClient, {
  AcpContractClientV2,
  AcpJobPhases,
  AcpJob
} from '@virtuals-protocol/acp-node';
import {
    SELLER_AGENT_WALLET_ADDRESS,
    SELLER_ENTITY_ID,
    WHITELISTED_WALLET_PRIVATE_KEY
} from "./env";

interface ApiResponse {
  status: string;
  data: StatisticsResult[];
}

interface StatisticsResult {
  timestamp: string;
  protocol_name: string;
  pool_name: string;
  pool_apy: number;
  rewards_apy: number;
  protocol_apy: number | null;
  combined_apy: number;
  sonic_points: number | null;
  protocol_points: number | null;
  tvl: number;
  chain_id: number;
  liquidity: number | null;
  interestratestrategy: string | null;
  isTvlStable: boolean;
  averageTvlForPreviousDay: number;
  isApyStable7Days: boolean;
  isApyStable10Days: boolean;
  isApyStable15Days: boolean;
  isApyStable30Days: boolean;
  averageApy7Days: number;
  averageApy15Days: number;
  averageApy30Days: number;
}

if (!WHITELISTED_WALLET_PRIVATE_KEY || !SELLER_ENTITY_ID || !SELLER_AGENT_WALLET_ADDRESS) {
  throw new Error('Environment variables are not set');
}

async function getStatistics(chainId: number): Promise<StatisticsResult[] | null> {
  try {
    console.log(`Fetching statistics for chainId: ${chainId}`);
    const response = await axios.get<ApiResponse>(
      `https://defiapi.zyf.ai/api/v2/opportunities/degen-acp?chainId=${chainId}`,
      {
        timeout: 10000, // 10 second timeout
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'ACP-Node-Client/1.0'
        }
      }
    );
    
    const data = response.data;


    if (!data || data.status !== 'success') {
      throw new Error(`API returned unsuccessful response: ${JSON.stringify(data)}`);
    }

    if (!data.data || data.data.length === 0) {
      console.warn("No statistics data available");
      return null;
    }

    const top3 = data.data.sort((a, b) => b.combined_apy - a.combined_apy).slice(0, 3);
    console.log("Top 3:", top3);
    return top3;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      console.error('Axios error fetching statistics:', {
        message: error.message,
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data
      });
    } else {
      console.error('Error fetching statistics:', error);
    }
    throw error;
  }
}

// Test API call - commented out to avoid immediate execution
// getStatistics(8453).then((statistics) => {
//   console.log("Statistics:", statistics);
// }).catch((error) => {
//   console.error("Test API call failed:", error);
// });

async function seller() {
  new AcpClient({
    acpContractClient: await AcpContractClientV2.build(
      WHITELISTED_WALLET_PRIVATE_KEY,
      SELLER_ENTITY_ID,
      SELLER_AGENT_WALLET_ADDRESS
    ),
    onNewTask: async (job: AcpJob) => {
      if (
        job.phase === AcpJobPhases.REQUEST &&
        job.memos.find((m) => m.nextPhase === AcpJobPhases.NEGOTIATION)
      ) {
        console.log("Responding to job", job);
        await job.respond(true);
        console.log(`Job ${job.id} responded`);
      } else if (
        job.phase === AcpJobPhases.TRANSACTION &&
        job.memos.find((m) => m.nextPhase === AcpJobPhases.EVALUATION)
      ) {
        console.log("Getting statistics for job", job);
        
        // Safe access to chainId with proper null checking
        const chainId = (job.requirement as Record<string, any>)?.chainId;
        console.log("Using chainId:", chainId);
        
        try {
          const statistics = await getStatistics(chainId);
           console.log("Delivering job with", statistics?.length || 0, "protocols");
          await job.deliver(
            {
              type: "text",
              value: JSON.stringify(statistics)
            }
          );
          console.log(`Job ${job.id} delivered`);
        } catch (error) {
          console.error("Error processing job:", error);
          // Deliver error information instead of crashing
          await job.deliver(
            {
              type: "text",
              value: JSON.stringify({ 
                error: "Failed to fetch statistics", 
                message: error instanceof Error ? error.message : "Unknown error",
                chainId: chainId
              })
            }
          );
        }
      }
    },
  });
}

seller();



