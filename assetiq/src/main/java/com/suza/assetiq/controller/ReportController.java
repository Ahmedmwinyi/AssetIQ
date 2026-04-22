package com.suza.assetiq.controller;

import com.suza.assetiq.service.ReportService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/reports")
@Slf4j
public class ReportController {

    @Autowired
    private ReportService reportService;

    @GetMapping("/asset-register/pdf")
    @PreAuthorize("hasAnyRole('admin', 'asset_officer', 'accountant', 'auditor')")
    public ResponseEntity<byte[]> getAssetRegisterPDF() {
        try {
            log.info("Generating asset register PDF");
            byte[] content = reportService.generateAssetRegisterPDF();

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_PDF);
            headers.setContentDisposition(ContentDisposition.builder("attachment")
                    .filename("asset-register.pdf")
                    .build());

            return ResponseEntity.ok()
                    .headers(headers)
                    .body(content);
        } catch (Exception e) {
            log.error("Error generating asset register PDF", e);
            return ResponseEntity.internalServerError().build();
        }
    }

    @GetMapping("/asset-register/csv")
    @PreAuthorize("hasAnyRole('admin', 'asset_officer', 'accountant', 'auditor')")
    public ResponseEntity<byte[]> getAssetRegisterCSV() {
        try {
            log.info("Generating asset register CSV");
            byte[] content = reportService.generateAssetRegisterCSV();

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.parseMediaType("text/csv"));
            headers.setContentDisposition(ContentDisposition.builder("attachment")
                    .filename("asset-register.csv")
                    .build());

            return ResponseEntity.ok()
                    .headers(headers)
                    .body(content);
        } catch (Exception e) {
            log.error("Error generating asset register CSV", e);
            return ResponseEntity.internalServerError().build();
        }
    }

    @GetMapping("/depreciation-schedule/{assetId}/pdf")
    @PreAuthorize("hasAnyRole('admin', 'asset_officer', 'accountant', 'auditor')")
    public ResponseEntity<byte[]> getDepreciationSchedulePDF(@PathVariable String assetId) {
        try {
            log.info("Generating depreciation schedule PDF for asset: {}", assetId);
            byte[] content = reportService.generateDepreciationSchedulePDF(assetId);

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_PDF);
            headers.setContentDisposition(ContentDisposition.builder("attachment")
                    .filename("depreciation-schedule-" + assetId + ".pdf")
                    .build());

            return ResponseEntity.ok()
                    .headers(headers)
                    .body(content);
        } catch (Exception e) {
            log.error("Error generating depreciation schedule PDF", e);
            return ResponseEntity.internalServerError().build();
        }
    }

    @GetMapping("/valuation/pdf")
    @PreAuthorize("hasAnyRole('admin', 'accountant', 'auditor')")
    public ResponseEntity<byte[]> getValuationReportPDF() {
        try {
            log.info("Generating valuation report PDF");
            byte[] content = reportService.generateValuationReportPDF();

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_PDF);
            headers.setContentDisposition(ContentDisposition.builder("attachment")
                    .filename("valuation-report.pdf")
                    .build());

            return ResponseEntity.ok()
                    .headers(headers)
                    .body(content);
        } catch (Exception e) {
            log.error("Error generating valuation report PDF", e);
            return ResponseEntity.internalServerError().build();
        }
    }
}
