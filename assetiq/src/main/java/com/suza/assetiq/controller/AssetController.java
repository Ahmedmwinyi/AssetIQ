package com.suza.assetiq.controller;

import com.suza.assetiq.dto.*;
import com.suza.assetiq.service.AssetService;
import com.suza.assetiq.service.DepreciationService;
import com.suza.assetiq.utils.AuthenticationUtil;
import jakarta.validation.Valid;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/assets")
@Slf4j
public class AssetController {

    @Autowired
    private AssetService assetService;

    @Autowired
    private DepreciationService depreciationService;

    @PostMapping
    @PreAuthorize("hasAnyRole('admin', 'asset_officer')")
    public ResponseEntity<ApiResponse<AssetDTO>> createAsset(@Valid @RequestBody CreateAssetRequest request) {
        log.info("Creating new asset: {}", request.getName());

        String userId = AuthenticationUtil.getCurrentUserId();
        String userName = AuthenticationUtil.getCurrentUserName();

        AssetDTO asset = assetService.createAsset(request, userId, userName);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(asset, "Asset created successfully"));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('admin', 'asset_officer', 'accountant', 'hod', 'auditor')")
    public ResponseEntity<ApiResponse<Page<AssetDTO>>> getAllAssets(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String departmentId,
            @RequestParam(required = false) String categoryId) {

        log.info("Fetching assets - page: {}, size: {}", page, size);

        Pageable pageable = PageRequest.of(page, size);
        Page<AssetDTO> assets;

        if (status != null) {
            assets = assetService.getAssetsByStatus(
                    com.suza.assetiq.entity.Asset.AssetStatus.valueOf(status), pageable);
        } else if (departmentId != null) {
            assets = assetService.getAssetsByDepartment(departmentId, pageable);
        } else if (categoryId != null) {
            assets = assetService.getAssetsByCategory(categoryId, pageable);
        } else {
            assets = assetService.getAllAssets(pageable);
        }

        return ResponseEntity.ok(ApiResponse.success(assets, "Assets retrieved successfully"));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('admin', 'asset_officer', 'accountant', 'hod', 'auditor')")
    public ResponseEntity<ApiResponse<AssetDTO>> getAsset(@PathVariable String id) {
        log.info("Fetching asset with id: {}", id);
        AssetDTO asset = assetService.getAsset(id);
        return ResponseEntity.ok(ApiResponse.success(asset, "Asset retrieved successfully"));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('admin', 'asset_officer')")
    public ResponseEntity<ApiResponse<AssetDTO>> updateAsset(
            @PathVariable String id,
            @Valid @RequestBody UpdateAssetRequest request) {

        log.info("Updating asset with id: {}", id);

        String userId = AuthenticationUtil.getCurrentUserId();
        String userName = AuthenticationUtil.getCurrentUserName();

        AssetDTO asset = assetService.updateAsset(id, request, userId, userName);
        return ResponseEntity.ok(ApiResponse.success(asset, "Asset updated successfully"));
    }

    @PatchMapping("/{id}/dispose")
    @PreAuthorize("hasAnyRole('admin', 'asset_officer')")
    public ResponseEntity<ApiResponse<AssetDTO>> disposeAsset(
            @PathVariable String id,
            @Valid @RequestBody DisposeAssetRequest request) {

        log.info("Disposing asset with id: {}", id);

        String userId = AuthenticationUtil.getCurrentUserId();
        String userName = AuthenticationUtil.getCurrentUserName();

        AssetDTO asset = assetService.disposeAsset(id, request, userId, userName);
        return ResponseEntity.ok(ApiResponse.success(asset, "Asset disposed successfully"));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('admin')")
    public ResponseEntity<ApiResponse<Void>> deleteAsset(@PathVariable String id) {
        log.info("Deleting asset with id: {}", id);

        String userId = AuthenticationUtil.getCurrentUserId();
        String userName = AuthenticationUtil.getCurrentUserName();

        assetService.deleteAsset(id, userId, userName);
        return ResponseEntity.ok(ApiResponse.success(null, "Asset deleted successfully"));
    }

    @GetMapping("/{id}/depreciation-schedule")
    @PreAuthorize("hasAnyRole('admin', 'accountant')")
    public ResponseEntity<ApiResponse<List<DepreciationScheduleRowDTO>>> getDepreciationSchedule(
            @PathVariable String id) {

        log.info("Fetching depreciation schedule for asset: {}", id);

        AssetDTO asset = assetService.getAsset(id);
        // Need to convert back to entity for depreciation calculation
        com.suza.assetiq.entity.Asset assetEntity = new com.suza.assetiq.entity.Asset();
        assetEntity.setId(asset.getId());
        assetEntity.setPurchaseCost(asset.getPurchaseCost());
        assetEntity.setResidualValue(asset.getResidualValue());
        assetEntity.setUsefulLife(asset.getUsefulLife());
        assetEntity.setDepreciationMethod(
                com.suza.assetiq.entity.Asset.DepreciationMethod.valueOf(asset.getDepreciationMethod()));
        assetEntity.setDepreciationRate(asset.getDepreciationRate());
        assetEntity.setPurchaseDate(asset.getPurchaseDate());

        List<DepreciationScheduleRowDTO> schedule = depreciationService.getDepreciationSchedule(assetEntity);
        return ResponseEntity.ok(ApiResponse.success(schedule, "Depreciation schedule retrieved"));
    }
}
