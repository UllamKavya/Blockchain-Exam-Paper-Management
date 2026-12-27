
import { network } from "hardhat";

const { ethers } = await network.connect();

async function main() {
    console.log("Deploying ExamPaper contract...");

    const examPaper = await ethers.deployContract("ExamPaper");

    await examPaper.waitForDeployment();

    const address = await examPaper.getAddress();

    console.log("ExamPaper deployed successfully!");
    console.log("Contract Address:", address);
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
