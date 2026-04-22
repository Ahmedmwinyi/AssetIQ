package com.suza.assetiq.controller;

import com.suza.assetiq.dto.ApiResponse;
import com.suza.assetiq.dto.DepreciationScheduleRowDTO;
import com.suza.assetiq.entity.Asset;
import com.suza.assetiq.repository.AssetRepository;
import com.suza.assetiq.service.DepreciationService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/depreciation")
@Slf4j
public class DepreciationController {

    @Autowired
    private DepreciationService depreciationService;

    @Autowired
    private AssetRepository assetRepository;

    @GetMapping("/schedule/{assetId}")
    @PreAuthorize("hasAnyRole('admin', 'asset_officer', 'accountant', 'auditor')")
    public ResponseEntity<ApiResponse<List<DepreciationScheduleRowDTO>>> getDepreciationSchedule(
            @PathVariable String assetId) {
        log.info("Fetching depreciation schedule for asset: {}", assetId);

        Asset asset = assetRepository.findById(assetId)
                .orElseThrow(() -> new RuntimeException("Asset not found"));

        List<DepreciationScheduleRowDTO> schedule = depreciationService.getDepreciationSchedule(asset);
        return ResponseEntity.ok(ApiResponse.success(schedule, "Depreciation schedule retrieved successfully"));
    }

    @GetMapping("/nbv/{assetId}")
    @PreAuthorize("hasAnyRole('admin', 'asset_officer', 'accountant', 'auditor')")
    public ResponseEntity<ApiResponse<BigDecimal>> getNetBookValue(@PathVariable String assetId) {
        log.info("Fetching net book value for asset: {}", assetId);

        Asset asset = assetRepository.findById(assetId)
                .orElseThrow(() -> new RuntimeException("Asset not found"));

        BigDecimal nbv = depreciationService.getNetBookValue(asset);
        return ResponseEntity.ok(ApiResponse.success(nbv, "Net book value retrieved successfully"));
    }

    @GetMapping("/accumulated/{assetId}")
    @PreAuthorize("hasAnyRole('admin', 'asset_officer', 'accountant', 'auditor')")
    public ResponseEntity<ApiResponse<BigDecimal>> getAccumulatedDepreciation(@PathVariable String assetId) {
        log.info("Fetching accumulated depreciation for asset: {}", assetId);

        Asset asset = assetRepository.findById(assetId)
                .orElseThrow(() -> new RuntimeException("Asset not found"));

        BigDecimal accumulated = depreciationService.getAccumulatedDepreciation(asset);
        return ResponseEntity.ok(ApiResponse.success(accumulated, "Accumulated depreciation retrieved successfully"));
    }
}
