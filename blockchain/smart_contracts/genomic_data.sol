// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Counters.sol";

contract GenomicDataNFT is ERC721, Ownable {
    using Counters for Counters.Counter;
    Counters.Counter private _tokenIds;

    struct GenomicData {
        string patientId;
        string dataHash;
        string metadataURI;
        uint256 price;
        bool isListed;
    }

    mapping(uint256 => GenomicData) private _genomicData;
    mapping(string => uint256) private _patientToToken;

    event DataListed(uint256 tokenId, uint256 price);
    event DataPurchased(uint256 tokenId, address buyer, uint256 price);
    event DataShared(uint256 tokenId, address researcher, uint256 duration);

    constructor() ERC721("GenomicDataNFT", "GDNFT") {}

    function mintDataNFT(
        address to,
        string memory patientId,
        string memory dataHash,
        string memory metadataURI
    ) public onlyOwner returns (uint256) {
        require(_patientToToken[patientId] == 0, "Patient already has an NFT");

        _tokenIds.increment();
        uint256 newTokenId = _tokenIds.current();

        _mint(to, newTokenId);
        _genomicData[newTokenId] = GenomicData({
            patientId: patientId,
            dataHash: dataHash,
            metadataURI: metadataURI,
            price: 0,
            isListed: false
        });
        _patientToToken[patientId] = newTokenId;

        return newTokenId;
    }

    function listForSale(uint256 tokenId, uint256 price) public {
        require(ownerOf(tokenId) == msg.sender, "Not the owner");
        _genomicData[tokenId].price = price;
        _genomicData[tokenId].isListed = true;
        emit DataListed(tokenId, price);
    }

    function purchaseDataAccess(uint256 tokenId) public payable {
        require(_genomicData[tokenId].isListed, "Not listed for sale");
        require(msg.value >= _genomicData[tokenId].price, "Insufficient payment");

        address owner = ownerOf(tokenId);
        payable(owner).transfer(msg.value);

        // Grant temporary access (implementation depends on your access control)
        emit DataPurchased(tokenId, msg.sender, msg.value);
    }

    function shareWithResearcher(
        uint256 tokenId,
        address researcher,
        uint256 duration
    ) public {
        require(ownerOf(tokenId) == msg.sender, "Not the owner");
        emit DataShared(tokenId, researcher, duration);
    }

    function getGenomicData(uint256 tokenId)
        public
        view
        returns (
            string memory,
            string memory,
            string memory,
            uint256,
            bool
        )
    {
        require(_exists(tokenId), "Token does not exist");
        GenomicData memory data = _genomicData[tokenId];
        return (
            data.patientId,
            data.dataHash,
            data.metadataURI,
            data.price,
            data.isListed
        );
    }

    function getTokenByPatient(string memory patientId)
        public
        view
        returns (uint256)
    {
        return _patientToToken[patientId];
    }

    function tokenURI(uint256 tokenId)
        public
        view
        override
        returns (string memory)
    {
        require(_exists(tokenId), "Token does not exist");
        return _genomicData[tokenId].metadataURI;
    }

    // Additional functions for access control and data management would be added here
}