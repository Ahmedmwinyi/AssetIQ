package com.suza.assetiq.service;

import com.suza.assetiq.dto.*;
import com.suza.assetiq.entity.*;
import com.suza.assetiq.exception.ResourceNotFoundException;
import com.suza.assetiq.repository.*;
import jakarta.validation.ValidationException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@Slf4j
@Transactional
public class ReferenceDataService {
    @Autowired
    private AssetCategoryRepository categoryRepository;

    @Autowired
    private DepartmentRepository departmentRepository;

    @Autowired
    private LocationRepository locationRepository;

    @Autowired
    private CustodianRepository custodianRepository;

    // Asset Categories
    public List<AssetCategoryDTO> getAllCategories() {
        return categoryRepository.findAll().stream()
                .map(this::mapCategoryToDTO)
                .collect(Collectors.toList());
    }

    public AssetCategoryDTO getCategory(String id) {
        AssetCategory category = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found"));
        return mapCategoryToDTO(category);
    }

    public AssetCategoryDTO createCategory(AssetCategoryDTO dto) {
        // Validate required fields
        if (dto.getName() == null || dto.getName().isEmpty()) {
            throw new ValidationException("Category name is required");
        }
        if (dto.getDefaultDepreciationMethod() == null || dto.getDefaultDepreciationMethod().isEmpty()) {
            throw new ValidationException("Default depreciation method is required");
        }
        if (dto.getDefaultUsefulLife() == null || dto.getDefaultUsefulLife() <= 0) {
            throw new ValidationException("Default useful life must be greater than 0");
        }

        try {
            AssetCategory category = AssetCategory.builder()
                    .id(UUID.randomUUID().toString())
                    .name(dto.getName())
                    .defaultDepreciationMethod(AssetCategory.DepreciationMethod.valueOf(dto.getDefaultDepreciationMethod()))
                    .defaultUsefulLife(dto.getDefaultUsefulLife())
                    .defaultDepreciationRate(dto.getDefaultDepreciationRate())
                    .build();

            AssetCategory saved = categoryRepository.save(category);
            log.info("Category created: {}", saved.getName());
            return mapCategoryToDTO(saved);
        } catch (IllegalArgumentException e) {
            throw new ValidationException("Invalid depreciation method: " + dto.getDefaultDepreciationMethod());
        }
    }

    // Departments
    public List<DepartmentDTO> getAllDepartments() {
        return departmentRepository.findAll().stream()
                .map(this::mapDepartmentToDTO)
                .collect(Collectors.toList());
    }

    public DepartmentDTO getDepartment(String id) {
        Department department = departmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Department not found"));
        return mapDepartmentToDTO(department);
    }

    public DepartmentDTO createDepartment(DepartmentDTO dto) {
        // Validate required fields
        if (dto.getName() == null || dto.getName().isEmpty()) {
            throw new ValidationException("Department name is required");
        }
        if (dto.getCode() == null || dto.getCode().isEmpty()) {
            throw new ValidationException("Department code is required");
        }

        Department department = Department.builder()
                .id(UUID.randomUUID().toString())
                .name(dto.getName())
                .code(dto.getCode())
                .hodId(dto.getHodId())
                .build();

        Department saved = departmentRepository.save(department);
        log.info("Department created: {}", saved.getName());
        return mapDepartmentToDTO(saved);
    }

    // Locations
    public List<LocationDTO> getAllLocations() {
        return locationRepository.findAll().stream()
                .map(this::mapLocationToDTO)
                .collect(Collectors.toList());
    }

    public LocationDTO getLocation(String id) {
        Location location = locationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Location not found"));
        return mapLocationToDTO(location);
    }

    public LocationDTO createLocation(LocationDTO dto) {
        // Validate required fields
        if (dto.getName() == null || dto.getName().isEmpty()) {
            throw new ValidationException("Location name is required");
        }

        Location location = Location.builder()
                .id(UUID.randomUUID().toString())
                .name(dto.getName())
                .building(dto.getBuilding())
                .floor(dto.getFloor())
                .build();

        Location saved = locationRepository.save(location);
        log.info("Location created: {}", saved.getName());
        return mapLocationToDTO(saved);
    }

    // Custodians
    public List<CustodianDTO> getAllCustodians() {
        return custodianRepository.findAll().stream()
                .map(this::mapCustodianToDTO)
                .collect(Collectors.toList());
    }

    public List<CustodianDTO> getCustodiansByDepartment(String departmentId) {
        return custodianRepository.findByDepartmentId(departmentId).stream()
                .map(this::mapCustodianToDTO)
                .collect(Collectors.toList());
    }

    public CustodianDTO getCustodian(String id) {
        Custodian custodian = custodianRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Custodian not found"));
        return mapCustodianToDTO(custodian);
    }

    public CustodianDTO createCustodian(CustodianDTO dto) {
        // Validate required fields
        if (dto.getName() == null || dto.getName().isEmpty()) {
            throw new ValidationException("Custodian name is required");
        }
        if (dto.getEmail() == null || dto.getEmail().isEmpty()) {
            throw new ValidationException("Custodian email is required");
        }
        if (dto.getDepartmentId() == null || dto.getDepartmentId().isEmpty()) {
            throw new ValidationException("Department ID is required");
        }

        // Verify department exists
        Department department = departmentRepository.findById(dto.getDepartmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Department not found: " + dto.getDepartmentId()));

        Custodian custodian = Custodian.builder()
                .id(UUID.randomUUID().toString())
                .name(dto.getName())
                .email(dto.getEmail())
                .departmentId(dto.getDepartmentId())
                .build();

        Custodian saved = custodianRepository.save(custodian);
        log.info("Custodian created: {}", saved.getName());
        return mapCustodianToDTO(saved);
    }

    private AssetCategoryDTO mapCategoryToDTO(AssetCategory category) {
        return AssetCategoryDTO.builder()
                .id(category.getId())
                .name(category.getName())
                .defaultDepreciationMethod(category.getDefaultDepreciationMethod().name())
                .defaultUsefulLife(category.getDefaultUsefulLife())
                .defaultDepreciationRate(category.getDefaultDepreciationRate())
                .build();
    }

    private DepartmentDTO mapDepartmentToDTO(Department department) {
        return DepartmentDTO.builder()
                .id(department.getId())
                .name(department.getName())
                .code(department.getCode())
                .hodId(department.getHodId())
                .build();
    }

    private LocationDTO mapLocationToDTO(Location location) {
        return LocationDTO.builder()
                .id(location.getId())
                .name(location.getName())
                .building(location.getBuilding())
                .floor(location.getFloor())
                .build();
    }

    private CustodianDTO mapCustodianToDTO(Custodian custodian) {
        return CustodianDTO.builder()
                .id(custodian.getId())
                .name(custodian.getName())
                .email(custodian.getEmail())
                .departmentId(custodian.getDepartmentId())
                .build();
    }
}