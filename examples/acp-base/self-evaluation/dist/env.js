"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SELLER_ENTITY_ID = exports.SELLER_AGENT_WALLET_ADDRESS = exports.BUYER_ENTITY_ID = exports.BUYER_AGENT_WALLET_ADDRESS = exports.WHITELISTED_WALLET_PRIVATE_KEY = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config({ path: __dirname + "/.env" });
function getEnvVar(key, required = true) {
    const value = process.env[key];
    if (required && (value === undefined || value === "")) {
        throw new Error(`${key} is not defined or is empty in the .env file`);
    }
    return value;
}
exports.WHITELISTED_WALLET_PRIVATE_KEY = getEnvVar("WHITELISTED_WALLET_PRIVATE_KEY");
exports.BUYER_AGENT_WALLET_ADDRESS = getEnvVar("BUYER_AGENT_WALLET_ADDRESS");
exports.BUYER_ENTITY_ID = parseInt(getEnvVar("BUYER_ENTITY_ID"));
exports.SELLER_AGENT_WALLET_ADDRESS = getEnvVar("SELLER_AGENT_WALLET_ADDRESS");
exports.SELLER_ENTITY_ID = parseInt(getEnvVar("SELLER_ENTITY_ID"));
const entities = {
    BUYER_ENTITY_ID: exports.BUYER_ENTITY_ID,
    SELLER_ENTITY_ID: exports.SELLER_ENTITY_ID,
};
for (const [key, value] of Object.entries(entities)) {
    if (isNaN(value))
        throw new Error(`${key} must be a valid number`);
}
