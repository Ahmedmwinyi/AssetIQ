package com.suza.assetiq.repository;

import com.suza.assetiq.entity.AssetCategory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface AssetCategoryRepository extends JpaRepository<AssetCategory, String> {
    Optional<AssetCategory> findByName(String name);
}
