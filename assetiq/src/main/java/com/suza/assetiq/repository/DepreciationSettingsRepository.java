package com.suza.assetiq.repository;

import com.suza.assetiq.entity.DepreciationSettings;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;

@Repository
public interface DepreciationSettingsRepository extends JpaRepository<DepreciationSettings, String> {
    Optional<DepreciationSettings> findByName(String name);
    boolean existsByName(String name);
}