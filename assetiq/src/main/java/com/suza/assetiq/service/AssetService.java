package com.suza.assetiq.service;

import com.suza.assetiq.dto.*;
import com.suza.assetiq.entity.*;
import com.suza.assetiq.exception.ResourceNotFoundException;
import com.suza.assetiq.repository.*;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
@Slf4j
@Transactional
public class AssetService {

    @Autowired
    private AssetRepository assetRepository;

    @Autowired
    private AssetCategoryRepository categoryRepository;

    @Autowired
    private DepartmentRepository departmentRepository;

    @Autowired
    private LocationRepository locationRepository;

    @Autowired
    private CustodianRepository custodianRepository;

    @Autowired
    private DepreciationService depreciationService;

    @Autowired
    private AuditService auditService;

    // Create new asset
    public AssetDTO createAsset(CreateAssetRequest request, String userId, String userName) {
        validateAssetRequest(request);

        Asset asset = Asset.builder()
                .id(UUID.randomUUID().toString())
                .name(request.getName())
                .categoryId(request.getCategoryId())
                .purchaseCost(request.getPurchaseCost())
                .purchaseDate(request.getPurchaseDate())
                .usefulLife(request.getUsefulLife())
                .residualValue(request.getResidualValue())
                .depreciationMethod(Asset.DepreciationMethod.valueOf(request.getDepreciationMethod()))
                .depreciationRate(request.getDepreciationRate())
                .departmentId(request.getDepartmentId())
                .locationId(request.getLocationId())
                .custodianId(request.getCustodianId())
                .serialNumber(request.getSerialNumber())
                .description(request.getDescription())
                .status(Asset.AssetStatus.active)
                .build();

        Asset savedAsset = assetRepository.save(asset);

        // Log the action
        auditService.logAction(userId, userName, "CREATE", "Asset", savedAsset.getId(),
                "Asset created: " + savedAsset.getName());

        return mapToDTO(savedAsset);
    }

    // Get asset by ID
    public AssetDTO getAsset(String id) {
        Asset asset = assetRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Asset not found with id: " + id));
        return mapToDTO(asset);
    }

    // Get all assets with pagination
    public Page<AssetDTO> getAllAssets(Pageable pageable) {
        Page<Asset> assets = assetRepository.findAll(pageable);
        return assets.map(this::mapToDTO);
    }

    // Get assets by status
    public Page<AssetDTO> getAssetsByStatus(Asset.AssetStatus status, Pageable pageable) {
        Page<Asset> assets = assetRepository.findByStatus(status, pageable);
        return assets.map(this::mapToDTO);
    }

    // Get assets by department
    public Page<AssetDTO> getAssetsByDepartment(String departmentId, Pageable pageable) {
        Page<Asset> assets = assetRepository.findByDepartmentId(departmentId, pageable);
        return assets.map(this::mapToDTO);
    }

    // Get assets by category
    public Page<AssetDTO> getAssetsByCategory(String categoryId, Pageable pageable) {
        Page<Asset> assets = assetRepository.findByCategoryId(categoryId, pageable);
        return assets.map(this::mapToDTO);
    }

    // Update asset
    public AssetDTO updateAsset(String id, UpdateAssetRequest request, String userId, String userName) {
        Asset asset = assetRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Asset not found with id: " + id));

        if (request.getName() != null) asset.setName(request.getName());
        if (request.getLocationId() != null) asset.setLocationId(request.getLocationId());
        if (request.getCustodianId() != null) asset.setCustodianId(request.getCustodianId());
        if (request.getDescription() != null) asset.setDescription(request.getDescription());

        Asset updatedAsset = assetRepository.save(asset);

        auditService.logAction(userId, userName, "UPDATE", "Asset", updatedAsset.getId(),
                "Asset updated: " + updatedAsset.getName());

        return mapToDTO(updatedAsset);
    }

    // Dispose asset
    public AssetDTO disposeAsset(String id, DisposeAssetRequest request, String userId, String userName) {
        Asset asset = assetRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Asset not found with id: " + id));

        asset.setStatus(Asset.AssetStatus.disposed);
        Asset disposedAsset = assetRepository.save(asset);

        auditService.logAction(userId, userName, "DISPOSE", "Asset", disposedAsset.getId(),
                "Asset disposed: " + disposedAsset.getName() + " | Reason: " + request.getReason());

        return mapToDTO(disposedAsset);
    }

    // Delete asset (Admin only)
    public void deleteAsset(String id, String userId, String userName) {
        Asset asset = assetRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Asset not found with id: " + id));

        assetRepository.delete(asset);

        auditService.logAction(userId, userName, "DELETE", "Asset", id,
                "Asset deleted: " + asset.getName());
    }

    private void validateAssetRequest(CreateAssetRequest request) {
        if (request.getPurchaseCost().signum() <= 0) {
            throw new IllegalArgumentException("Purchase cost must be greater than 0");
        }
        if (request.getUsefulLife() <= 0) {
            throw new IllegalArgumentException("Useful life must be greater than 0");
        }
        if (request.getResidualValue().compareTo(request.getPurchaseCost()) >= 0) {
            throw new IllegalArgumentException("Residual value must be less than purchase cost");
        }
    }

    private AssetDTO mapToDTO(Asset asset) {
        return AssetDTO.builder()
                .id(asset.getId())
                .name(asset.getName())
                .categoryId(asset.getCategoryId())
                .purchaseCost(asset.getPurchaseCost())
                .purchaseDate(asset.getPurchaseDate())
                .usefulLife(asset.getUsefulLife())
                .residualValue(asset.getResidualValue())
                .depreciationMethod(asset.getDepreciationMethod().name())
                .depreciationRate(asset.getDepreciationRate())
                .departmentId(asset.getDepartmentId())
                .locationId(asset.getLocationId())
                .custodianId(asset.getCustodianId())
                .status(asset.getStatus().name())
                .serialNumber(asset.getSerialNumber())
                .description(asset.getDescription())
                .createdAt(asset.getCreatedAt())
                .updatedAt(asset.getUpdatedAt())
                .build();
    }
}