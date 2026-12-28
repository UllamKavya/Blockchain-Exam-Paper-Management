
const { ethers } = require("ethers");

let provider = null;
let wallet = null;
let contract = null;

if (
    process.env.BLOCKCHAIN_RPC_URL &&
    process.env.BLOCKCHAIN_PRIVATE_KEY &&
    process.env.CONTRACT_ADDRESS
) {
    const contractJSON = require(
        "../blockchain/artifacts/contracts/ExamPaper.sol/ExamPaper.json"
    );

    provider = new ethers.JsonRpcProvider(
        process.env.BLOCKCHAIN_RPC_URL
    );

    wallet = new ethers.Wallet(
        process.env.BLOCKCHAIN_PRIVATE_KEY.trim(),
        provider
    );

    contract = new ethers.Contract(
        process.env.CONTRACT_ADDRESS,
        contractJSON.abi,
        wallet
    );
}

module.exports = {
    provider,
    wallet,
    contract
};
