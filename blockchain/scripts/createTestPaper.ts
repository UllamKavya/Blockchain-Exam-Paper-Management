import { network } from "hardhat";

const { ethers } = await network.create();

async function main() {

    const address = process.env.EXAM_PAPER_ADDRESS;

    if (!address || !ethers.isAddress(address)) {
        throw new Error("Invalid contract address");
    }

    const chain = await ethers.provider.getNetwork();

    if (chain.chainId !== 31337n) {
        throw new Error("Use local Hardhat network only");
    }

    if (await ethers.provider.getCode(address) === "0x") {
        throw new Error("Contract is not deployed");
    }

    const [, examiner] = await ethers.getSigners();

    const contract = await ethers.getContractAt(
        "ExamPaper",
        address
    );

    const hash = ethers.sha256(
        ethers.toUtf8Bytes(
            "Local voting test fixture " + Date.now()
        )
    );

    const cid = "local-test-only-not-ipfs";

    const transaction =
        await contract.connect(examiner)
            .submitPaper(hash, cid);

    await transaction.wait();

    console.log("Test paper submitted successfully");

    console.log(
        "Paper ID:",
        (await contract.paperCount()).toString()
    );

    console.log("Version: 1");
    console.log("Status: Pending");
    console.log("Local testing only — no IPFS file");
}

main().catch(error => {

    console.error(error);

    process.exitCode = 1;

});