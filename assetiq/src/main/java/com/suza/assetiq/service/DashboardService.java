package com.suza.assetiq.service;

import com.suza.assetiq.dto.DashboardStatsDTO;
import com.suza.assetiq.entity.Asset;
import com.suza.assetiq.repository.AssetRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
@Slf4j
@Transactional(readOnly = true)
public class DashboardService {

    @Autowired
    private AssetRepository assetRepository;

    @Autowired
    private DepreciationService depreciationService;

    public DashboardStatsDTO getDashboardStats(String userId, String userRole, String departmentId) {
        List<Asset> assets;

        // Filter assets based on user role
        if ("hod".equals(userRole) && departmentId != null) {
            assets = assetRepository.findByDepartmentId(departmentId, org.springframework.data.domain.Pageable.unpaged()).getContent();
        } else if ("hod".equals(userRole)) {
            // HOD should only see their department - this would need additional context
            assets = assetRepository.findAll();
        } else {
            assets = assetRepository.findAll();
        }

        long totalAssets = assets.size();
        long activeAssets = assets.stream().filter(a -> a.getStatus() == Asset.AssetStatus.active).count();
        long disposedAssets = assets.stream().filter(a -> a.getStatus() == Asset.AssetStatus.disposed).count();
        long fullyDepreciatedAssets = assets.stream().filter(a -> a.getStatus() == Asset.AssetStatus.fully_depreciated).count();

        BigDecimal totalValue = assets.stream()
                .map(Asset::getPurchaseCost)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalDepreciation = assets.stream()
                .map(depreciationService::getAccumulatedDepreciation)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal netBookValue = totalValue.subtract(totalDepreciation);

        return DashboardStatsDTO.builder()
                .totalAssets(totalAssets)
                .activeAssets(activeAssets)
                .disposedAssets(disposedAssets)
                .fullyDepreciatedAssets(fullyDepreciatedAssets)
                .totalValue(totalValue)
                .totalDepreciation(totalDepreciation)
                .netBookValue(netBookValue)
                .build();
    }
}
