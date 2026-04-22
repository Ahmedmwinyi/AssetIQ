package com.suza.assetiq.repository;

import com.suza.assetiq.entity.AssetMovement;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AssetMovementRepository extends JpaRepository<AssetMovement, String> {
    List<AssetMovement> findByAssetId(String assetId);
    List<AssetMovement> findByToLocationId(String locationId);
    List<AssetMovement> findByToCustodianId(String custodianId);
}
