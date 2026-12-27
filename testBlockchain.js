require("dotenv").config();

const { contract } = require("./services/blockchain");

async function testBlockchain() {
    try {
        const paperHash = "a".repeat(64);

        console.log("Registering exam paper...");

        const tx = await contract.registerPaper(paperHash);

        console.log("Transaction sent:", tx.hash);

        await tx.wait();

        console.log("Paper registered successfully!");

        const result = await contract.verifyPaper(paperHash);

        console.log("Paper exists:", result[0]);
        console.log("Paper approved:", result[1]);

    } catch (error) {
        console.log("Error:", error.message);
    }
}

testBlockchain();