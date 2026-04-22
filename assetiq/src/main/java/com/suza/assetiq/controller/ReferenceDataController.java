package com.suza.assetiq.controller;

import com.suza.assetiq.dto.*;
import com.suza.assetiq.service.ReferenceDataService;
import jakarta.validation.Valid;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/reference")
@Slf4j
public class ReferenceDataController {

    @Autowired
    private ReferenceDataService referenceDataService;

    // Categories
    @GetMapping("/categories")
    @PreAuthorize("hasAnyRole('admin', 'asset_officer', 'accountant')")
    public ResponseEntity<ApiResponse<List<AssetCategoryDTO>>> getAllCategories() {
        log.info("Fetching all asset categories");
        List<AssetCategoryDTO> categories = referenceDataService.getAllCategories();
        return ResponseEntity.ok(ApiResponse.success(categories, "Categories retrieved"));
    }

    @GetMapping("/categories/{id}")
    @PreAuthorize("hasAnyRole('admin', 'asset_officer')")
    public ResponseEntity<ApiResponse<AssetCategoryDTO>> getCategory(@PathVariable String id) {
        log.info("Fetching category with id: {}", id);
        AssetCategoryDTO category = referenceDataService.getCategory(id);
        return ResponseEntity.ok(ApiResponse.success(category, "Category retrieved"));
    }

    @PostMapping("/categories")
    @PreAuthorize("hasRole('admin')")
    public ResponseEntity<ApiResponse<AssetCategoryDTO>> createCategory(
            @Valid @RequestBody AssetCategoryDTO request) {
        log.info("Creating new category: {}", request.getName());
        AssetCategoryDTO category = referenceDataService.createCategory(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(category, "Category created"));
    }

    // Departments
    @GetMapping("/departments")
    @PreAuthorize("hasAnyRole('admin', 'asset_officer', 'accountant', 'hod')")
    public ResponseEntity<ApiResponse<List<DepartmentDTO>>> getAllDepartments() {
        log.info("Fetching all departments");
        List<DepartmentDTO> departments = referenceDataService.getAllDepartments();
        return ResponseEntity.ok(ApiResponse.success(departments, "Departments retrieved"));
    }

    @GetMapping("/departments/{id}")
    @PreAuthorize("hasAnyRole('admin', 'asset_officer')")
    public ResponseEntity<ApiResponse<DepartmentDTO>> getDepartment(@PathVariable String id) {
        log.info("Fetching department with id: {}", id);
        DepartmentDTO department = referenceDataService.getDepartment(id);
        return ResponseEntity.ok(ApiResponse.success(department, "Department retrieved"));
    }

    @PostMapping("/departments")
    @PreAuthorize("hasRole('admin')")
    public ResponseEntity<ApiResponse<DepartmentDTO>> createDepartment(
            @Valid @RequestBody DepartmentDTO request) {
        log.info("Creating new department: {}", request.getName());
        DepartmentDTO department = referenceDataService.createDepartment(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(department, "Department created"));
    }

    // Locations
    @GetMapping("/locations")
    @PreAuthorize("hasAnyRole('admin', 'asset_officer')")
    public ResponseEntity<ApiResponse<List<LocationDTO>>> getAllLocations() {
        log.info("Fetching all locations");
        List<LocationDTO> locations = referenceDataService.getAllLocations();
        return ResponseEntity.ok(ApiResponse.success(locations, "Locations retrieved"));
    }

    @GetMapping("/locations/{id}")
    @PreAuthorize("hasAnyRole('admin', 'asset_officer')")
    public ResponseEntity<ApiResponse<LocationDTO>> getLocation(@PathVariable String id) {
        log.info("Fetching location with id: {}", id);
        LocationDTO location = referenceDataService.getLocation(id);
        return ResponseEntity.ok(ApiResponse.success(location, "Location retrieved"));
    }

    @PostMapping("/locations")
    @PreAuthorize("hasRole('admin')")
    public ResponseEntity<ApiResponse<LocationDTO>> createLocation(
            @Valid @RequestBody LocationDTO request) {
        log.info("Creating new location: {}", request.getName());
        LocationDTO location = referenceDataService.createLocation(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(location, "Location created"));
    }

    // Custodians
    @GetMapping("/custodians")
    @PreAuthorize("hasAnyRole('admin', 'asset_officer')")
    public ResponseEntity<ApiResponse<List<CustodianDTO>>> getAllCustodians() {
        log.info("Fetching all custodians");
        List<CustodianDTO> custodians = referenceDataService.getAllCustodians();
        return ResponseEntity.ok(ApiResponse.success(custodians, "Custodians retrieved"));
    }

    @GetMapping("/custodians/department/{departmentId}")
    @PreAuthorize("hasAnyRole('admin', 'asset_officer')")
    public ResponseEntity<ApiResponse<List<CustodianDTO>>> getCustodiansByDepartment(
            @PathVariable String departmentId) {
        log.info("Fetching custodians for department: {}", departmentId);
        List<CustodianDTO> custodians = referenceDataService.getCustodiansByDepartment(departmentId);
        return ResponseEntity.ok(ApiResponse.success(custodians, "Custodians retrieved"));
    }

    @GetMapping("/custodians/{id}")
    @PreAuthorize("hasAnyRole('admin', 'asset_officer')")
    public ResponseEntity<ApiResponse<CustodianDTO>> getCustodian(@PathVariable String id) {
        log.info("Fetching custodian with id: {}", id);
        CustodianDTO custodian = referenceDataService.getCustodian(id);
        return ResponseEntity.ok(ApiResponse.success(custodian, "Custodian retrieved"));
    }

    @PostMapping("/custodians")
    @PreAuthorize("hasRole('admin')")
    public ResponseEntity<ApiResponse<CustodianDTO>> createCustodian(
            @Valid @RequestBody CustodianDTO request) {
        log.info("Creating new custodian: {}", request.getName());
        CustodianDTO custodian = referenceDataService.createCustodian(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(custodian, "Custodian created"));
    }
}
