// SPDX-License-Identifier: MIT
pragma solidity ^0.8.7;

import "./Rial.sol";

// @title Project Control Data Validation
// @author S.A Shojaei

contract projectManagement {
    event projectFinalized(
        string[] activities,
        uint256 projectValue, 
        uint256 totalEarnedValue, 
        uint256 totalPaid, 
        uint256 totalPayments, 
        uint256 projectProgress,
        uint256 timestamp
    );

    event activityFinalized(
        string activity,
        uint256 reportedProgress,
        uint256 validatedProgress,
        uint256 finalProgress, 
        uint256 participation, 
        uint256 activityValue,
        uint256 earnedValue,
        uint256 paidValue,
        uint256 paymentValue,
        uint256 timestamp
    );

    Irial public rialContract;

    string public name = "Project Management";
    string public version = "1";

    bytes32 public EIP712_TYPEHASH = keccak256(abi.encodePacked(
        "EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)"
    ));

    bytes32 public PROGRESS_TYPEHASH = keccak256(abi.encodePacked(
        "Progress(string activityID,uint256 progress,uint256 timestamp)"
    ));

    bytes32 public NAME_TYPEHASH;
    bytes32 public VERSION_TYPEHASH;
    bytes32 public EIP712DOMAINHASH;

    struct Progress {
        string activityID;
        uint256 progress;
        uint256 timestamp;
    }

    struct Activity {
        Progress[] approvals;
        address[] approvers;
        bytes[] signatures;
        uint256 activityValue;
        uint256 councilType;
        uint256 timestamp;
        uint256 validatorIndex;
    }

    struct AnalyzedProgress {
        string activity;
        uint256 reportedProgress;
        uint256 validatedProgress;
        uint256 finalProgress;
        uint256 participation;
        uint256 earnedValue;
        uint256 timestamp;
    }

    mapping (string => Activity) project;
    mapping (string => uint256) paidValues;
    mapping (string => uint256) activityProgress;
    mapping (uint256 => mapping(address => uint256)) voteWeights;
    mapping (uint256 => address[]) voters;

    constructor(
        uint256[] memory councils,
        address[][] memory _entities,
        uint256[][] memory _weights
    ) {
        NAME_TYPEHASH = hashString(name);
        VERSION_TYPEHASH = hashString(version);

        EIP712DOMAINHASH = keccak256(
            abi.encode(
                EIP712_TYPEHASH,
                NAME_TYPEHASH,
                VERSION_TYPEHASH,
                block.chainid,
                address(this)
            )
        );

        for (uint256 i = 0; i < councils.length; i++) {
            for (uint256 j = 0; j < _entities[i].length; j++) {
                voteWeights[i][_entities[i][j]] = _weights[i][j];
                voters[i].push(_entities[i][j]);
            }
        }
    }

    function analyzeProgress(
        Activity memory a,
        bool sendTx
    ) 
        public
        returns (AnalyzedProgress memory ap)
    {
        uint256 len = a.approvals.length;

        require(
            len == a.approvers.length &&
            len == a.signatures.length &&
            len >= 2,
            "Array mismatch or no validator approval"
        );

        Progress memory reported = a.approvals[0];

        ap.reportedProgress = reported.progress;
        ap.activity = reported.activityID;
        ap.validatedProgress = a.approvals[a.validatorIndex].progress;

        Activity storage storedActivity = project[ap.activity];

        if (sendTx == true) {
            storedActivity.activityValue = a.activityValue;
            storedActivity.timestamp = a.timestamp;
        }

        uint256 totalWeightedProgress = 0;
        uint256 totalWeight = 0;

        for (uint256 i = 0; i < len; i++) {
            require(
                keccak256(bytes(ap.activity)) == 
                keccak256(bytes(a.approvals[i].activityID)),
                "Approval is not related to reported activity ID"
            );

            require(
                a.approvers[i] == 
                getProgressSigner(a.approvals[i], a.signatures[i]),
                "Invalid approval signature, data has been changed"
            );

            if (i > a.validatorIndex) {
                uint256 weight = voteWeights[a.councilType][a.approvers[i]];

                require(
                    weight > 0,
                    "Invalid council member, caller does not have any weight"
                );

                totalWeightedProgress += weight * a.approvals[i].progress;
                totalWeight += weight;
            }

            if (sendTx == true) {
                storedActivity.approvals.push(Progress(
                    a.approvals[i].activityID,
                    a.approvals[i].progress,
                    a.approvals[i].timestamp
                ));

                storedActivity.approvers.push(a.approvers[i]);
                storedActivity.signatures.push(a.signatures[i]);
            }
        }

        ap.finalProgress = totalWeightedProgress > 0 ? totalWeightedProgress / totalWeight : ap.validatedProgress;
        ap.participation = totalWeight;

        if (sendTx == true) ap.earnedValue = a.activityValue * ap.finalProgress / 100;

        ap.timestamp = a.timestamp;
    }

    function finalizeActivity(
        Activity memory a,
        uint256 payAmount,
        bool sendTx
    ) 
        public
        returns (AnalyzedProgress memory ap)
    {
        (ap) = analyzeProgress(a, sendTx);

        string memory _activityID = ap.activity;

        if (sendTx == true) {
            paidValues[_activityID] += payAmount;

            emit activityFinalized(
                ap.activity,
                ap.reportedProgress,
                ap.validatedProgress,
                ap.finalProgress,
                ap.participation,
                a.activityValue,
                ap.earnedValue,
                paidValues[_activityID],
                ap.earnedValue - paidValues[_activityID],
                a.timestamp
            );

            activityProgress[_activityID] = ap.finalProgress;
            rialContract.mint(payAmount);
        }
    }
    
    function finalizeProject(
        string[] memory activities,
        uint256 timestamp
    ) 
        public
    {
        uint256 projectValue = 0;
        uint256 totalEarnedValue = 0;
        uint256 totalPayments = 0;
        uint256 totalPaid = 0;

        for (uint256 i = 0; i < activities.length; i++) {
            string memory _activity = activities[i];
            Activity storage storedActivity = project[_activity];

            uint256 _progress = activityProgress[_activity];

            projectValue += storedActivity.activityValue;
            totalEarnedValue += storedActivity.activityValue * _progress / 100;
            totalPayments += storedActivity.activityValue * _progress / 100 - paidValues[_activity];
            totalPaid += paidValues[_activity];
        }
        
        emit projectFinalized(
            activities,
            projectValue,
            totalEarnedValue,
            totalPaid,
            totalPayments,
            (totalPayments * 100) / projectValue,
            timestamp
        );
    }

    function getProject(
        string memory activity
    ) 
        public
        view
        returns (Activity memory)
    {
        return project[activity];
    }

    function getVoteWeights()
        public 
        view
        returns (
            address[][] memory,
            uint256[][] memory
        )
    {
        address[][] memory _voters = new address[][](3);
        uint256[][] memory weights = new uint256[][](3);

        for (uint i = 0; i < 3; i++) {
            _voters[i] = new address[](voters[i].length);
            weights[i] = new uint256[](voters[i].length);

            for (uint j = 0; j < voters[i].length; j++) {
                _voters[i][j] = voters[i][j];
                weights[i][j] = voteWeights[i][voters[i][j]];
            }
        }

        return(_voters, weights);
    }

    function getProgressSigner(
        Progress memory d,
        bytes memory sig
    ) 
        public
        view
        returns (address)
    {
        return recoverSigner(
            getEIP712Hash(keccak256(abi.encode(
                PROGRESS_TYPEHASH,
                hashString(d.activityID),
                d.progress,
                d.timestamp
            ))),
            sig
        );
    }

    function getEIP712Hash(
        bytes32 hashStruct
    )
        public 
        view 
        returns (bytes32) 
    {
        return keccak256(
            abi.encodePacked(
                "\x19\x01", 
                EIP712DOMAINHASH, 
                hashStruct
            )
        );
    }

    function recoverSigner(
        bytes32 _hash, 
        bytes memory sig
    )
        public 
        pure 
        returns (address)
    {
        bytes32 r;
        bytes32 s;
        uint8 v;
        assembly {
            r := mload(add(sig, 0x20))
            s := mload(add(sig, 0x40))
            v := byte(0, mload(add(sig, 0x60)))
        }

        return 
            uint256(s) > 0x7FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF5D576E7357A4501DDFE92F46681B20A0 ?
            address(0) : ecrecover(_hash, v, r, s);
    }

    function hashString(
        string memory str
    ) 
        public
        pure
        returns (bytes32)
    {
        return keccak256(bytes(str));
    }

    function initRial(
        Irial _rial
    )
        public
    {
        rialContract = _rial;
    }
}