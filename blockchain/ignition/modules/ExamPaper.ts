
import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("ExamPaperModule", (m) => {
    const examPaper = m.contract("ExamPaper");

    return { examPaper };
});