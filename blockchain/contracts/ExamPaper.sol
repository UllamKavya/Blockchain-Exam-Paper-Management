
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract ExamPaper {

    address public admin;

    struct Paper {
        string paperHash;
        bool exists;
        bool approved;
        address uploadedBy;
    }

    mapping(string => Paper) private papers;

    event PaperRegistered(
        string paperHash,
        address uploadedBy
    );

    event PaperApproved(
        string paperHash,
        address approvedBy
    );

    constructor() {
        admin = msg.sender;
    }

    // Register exam paper hash
    function registerPaper(
        string memory _hash
    ) public {
        require(
            bytes(_hash).length == 64,
            "Invalid SHA-256 hash"
        );

        require(
            !papers[_hash].exists,
            "Paper already registered"
        );

        papers[_hash] = Paper(
            _hash,
            true,
            false,
            msg.sender
        );

        emit PaperRegistered(
            _hash,
            msg.sender
        );
    }

    // Approve exam paper
    function approvePaper(
        string memory _hash
    ) public {
        require(
            msg.sender == admin,
            "Only admin can approve"
        );

        require(
            papers[_hash].exists,
            "Paper not found"
        );

        require(
            !papers[_hash].approved,
            "Already approved"
        );

        papers[_hash].approved = true;

        emit PaperApproved(
            _hash,
            msg.sender
        );
    }

    // Verify paper hash
    function verifyPaper(
        string memory _hash
    ) public view returns (
        bool,
        bool
    ) {
        return (
            papers[_hash].exists,
            papers[_hash].approved
        );
    }
}
