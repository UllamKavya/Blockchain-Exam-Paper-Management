
const { ethers } = require("ethers");

const contractJSON = require("../blockchain/artifacts/contracts/ExamPaper.sol/ExamPaper.json");

const provider = new ethers.JsonRpcProvider(
    process.env.BLOCKCHAIN_RPC_URL
);

const wallet = new ethers.Wallet(
    process.env.BLOCKCHAIN_PRIVATE_KEY.trim(),
    provider
);

const contract = new ethers.Contract(
    process.env.CONTRACT_ADDRESS,
    contractJSON.abi,
    wallet
);

module.exports = {
    provider,
    wallet,
    contract
};
