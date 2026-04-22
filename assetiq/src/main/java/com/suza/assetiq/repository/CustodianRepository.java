package com.suza.assetiq.repository;

import com.suza.assetiq.entity.Custodian;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CustodianRepository extends JpaRepository<Custodian, String> {
    Optional<Custodian> findByEmail(String email);
    List<Custodian> findByDepartmentId(String departmentId);
}
