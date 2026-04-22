package com.suza.assetiq.repository;

import com.suza.assetiq.entity.Asset;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface AssetRepository extends JpaRepository<Asset, String> {
    Page<Asset> findByStatus(Asset.AssetStatus status, Pageable pageable);
    Page<Asset> findByDepartmentId(String departmentId, Pageable pageable);
    Page<Asset> findByCategoryId(String categoryId, Pageable pageable);
    Page<Asset> findByStatusAndDepartmentId(Asset.AssetStatus status, String departmentId, Pageable pageable);
    long countByStatus(Asset.AssetStatus status);
    long countByDepartmentId(String departmentId);
}
