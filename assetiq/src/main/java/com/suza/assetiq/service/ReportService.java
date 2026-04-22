package com.suza.assetiq.service;

import com.itextpdf.text.*;
import com.itextpdf.text.pdf.PdfPCell;
import com.itextpdf.text.pdf.PdfPTable;
import com.itextpdf.text.pdf.PdfWriter;
import com.suza.assetiq.dto.DepreciationScheduleRowDTO;
import com.suza.assetiq.entity.Asset;
import com.suza.assetiq.repository.AssetRepository;
import lombok.extern.slf4j.Slf4j;
import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVPrinter;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.OutputStreamWriter;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Service
@Slf4j
public class ReportService {

    @Autowired
    private AssetRepository assetRepository;

    @Autowired
    private DepreciationService depreciationService;

    // Generate Asset Register PDF
    public byte[] generateAssetRegisterPDF() throws Exception {
        log.info("Generating asset register PDF");

        List<Asset> assets = assetRepository.findAll();
        ByteArrayOutputStream baos = new ByteArrayOutputStream();

        Document document = new Document(PageSize.A4.rotate());
        PdfWriter.getInstance(document, baos);
        document.open();

        // Title
        Paragraph title = new Paragraph("ASSET REGISTER REPORT", new Font(Font.FontFamily.HELVETICA, 18, Font.BOLD));
        title.setAlignment(Element.ALIGN_CENTER);
        document.add(title);

        // Date
        Paragraph date = new Paragraph("Generated: " + LocalDate.now());
        date.setAlignment(Element.ALIGN_RIGHT);
        document.add(date);
        document.add(new Paragraph("\n"));

        // Create table
        PdfPTable table = new PdfPTable(9);
        table.setWidthPercentage(100);

        // Headers
        String[] headers = {"Asset ID", "Name", "Category", "Purchase Cost (TZS)", "Useful Life",
                "Depreciation Method", "Department", "Location", "Status"};
        for (String header : headers) {
            PdfPCell cell = new PdfPCell(new Phrase(header));
            cell.setBackgroundColor(BaseColor.LIGHT_GRAY);
            table.addCell(cell);
        }

        // Data rows
        for (Asset asset : assets) {
            table.addCell(asset.getId());
            table.addCell(asset.getName());
            table.addCell(asset.getCategoryId());
            table.addCell(asset.getPurchaseCost().toString());
            table.addCell(asset.getUsefulLife().toString());
            table.addCell(asset.getDepreciationMethod().name());
            table.addCell(asset.getDepartmentId());
            table.addCell(asset.getLocationId());
            table.addCell(asset.getStatus().name());
        }

        document.add(table);
        document.close();

        return baos.toByteArray();
    }

    // Generate Depreciation Schedule PDF
    public byte[] generateDepreciationSchedulePDF(String assetId) throws Exception {
        log.info("Generating depreciation schedule PDF for asset: {}", assetId);

        Asset asset = assetRepository.findById(assetId)
                .orElseThrow(() -> new RuntimeException("Asset not found"));

        List<DepreciationScheduleRowDTO> schedule = depreciationService.getDepreciationSchedule(asset);
        ByteArrayOutputStream baos = new ByteArrayOutputStream();

        Document document = new Document(PageSize.A4);
        PdfWriter.getInstance(document, baos);
        document.open();

        // Title
        Paragraph title = new Paragraph("DEPRECIATION SCHEDULE REPORT", new Font(Font.FontFamily.HELVETICA, 18, Font.BOLD));
        title.setAlignment(Element.ALIGN_CENTER);
        document.add(title);

        // Asset info
        document.add(new Paragraph("Asset Name: " + asset.getName()));
        document.add(new Paragraph("Asset ID: " + asset.getId()));
        document.add(new Paragraph("Purchase Cost: TZS " + asset.getPurchaseCost()));
        document.add(new Paragraph("Depreciation Method: " + asset.getDepreciationMethod().name()));
        document.add(new Paragraph("Date: " + LocalDate.now()));
        document.add(new Paragraph("\n"));

        // Create table
        PdfPTable table = new PdfPTable(5);
        table.setWidthPercentage(100);

        // Headers
        String[] headers = {"Year", "Opening", "Depreciation", "Accumulated", "Closing"};
        for (String header : headers) {
            PdfPCell cell = new PdfPCell(new Phrase(header));
            cell.setBackgroundColor(BaseColor.LIGHT_GRAY);
            table.addCell(cell);
        }

        // Data rows
        for (DepreciationScheduleRowDTO row : schedule) {
            table.addCell(row.getYear().toString());
            table.addCell("TZS " + row.getOpening());
            table.addCell("TZS " + row.getDepreciation());
            table.addCell("TZS " + row.getAccumulated());
            table.addCell("TZS " + row.getClosing());
        }

        document.add(table);
        document.close();

        return baos.toByteArray();
    }

    // Generate Asset Register CSV
    public byte[] generateAssetRegisterCSV() throws Exception {
        log.info("Generating asset register CSV");

        List<Asset> assets = assetRepository.findAll();
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        OutputStreamWriter writer = new OutputStreamWriter(baos);

        CSVFormat csvFormat = CSVFormat.DEFAULT.withHeader(
                "Asset ID", "Name", "Category", "Purchase Cost", "Purchase Date", "Useful Life",
                "Residual Value", "Depreciation Method", "Department", "Location", "Custodian", "Status"
        );

        CSVPrinter csvPrinter = new CSVPrinter(writer, csvFormat);

        for (Asset asset : assets) {
            csvPrinter.printRecord(
                    asset.getId(),
                    asset.getName(),
                    asset.getCategoryId(),
                    asset.getPurchaseCost(),
                    asset.getPurchaseDate(),
                    asset.getUsefulLife(),
                    asset.getResidualValue(),
                    asset.getDepreciationMethod(),
                    asset.getDepartmentId(),
                    asset.getLocationId(),
                    asset.getCustodianId(),
                    asset.getStatus()
            );
        }

        csvPrinter.flush();
        csvPrinter.close();
        writer.close();

        return baos.toByteArray();
    }

    // Generate Valuation Report PDF
    public byte[] generateValuationReportPDF() throws Exception {
        log.info("Generating valuation report PDF");

        List<Asset> assets = assetRepository.findAll();
        ByteArrayOutputStream baos = new ByteArrayOutputStream();

        Document document = new Document(PageSize.A4.rotate());
        PdfWriter.getInstance(document, baos);
        document.open();

        // Title
        Paragraph title = new Paragraph("VALUATION REPORT", new Font(Font.FontFamily.HELVETICA, 18, Font.BOLD));
        title.setAlignment(Element.ALIGN_CENTER);
        document.add(title);

        // Date
        Paragraph date = new Paragraph("Generated: " + LocalDate.now());
        date.setAlignment(Element.ALIGN_RIGHT);
        document.add(date);
        document.add(new Paragraph("\n"));

        // Create table
        PdfPTable table = new PdfPTable(7);
        table.setWidthPercentage(100);

        // Headers
        String[] headers = {"Asset ID", "Name", "Purchase Cost (TZS)", "Accumulated Depreciation (TZS)",
                "Net Book Value (TZS)", "Category", "Status"};
        for (String header : headers) {
            PdfPCell cell = new PdfPCell(new Phrase(header));
            cell.setBackgroundColor(BaseColor.LIGHT_GRAY);
            table.addCell(cell);
        }

        BigDecimal totalPurchase = BigDecimal.ZERO;
        BigDecimal totalAccumulated = BigDecimal.ZERO;
        BigDecimal totalNBV = BigDecimal.ZERO;

        // Data rows
        for (Asset asset : assets) {
            BigDecimal accumulated = depreciationService.getAccumulatedDepreciation(asset);
            BigDecimal nbv = depreciationService.getNetBookValue(asset);

            table.addCell(asset.getId());
            table.addCell(asset.getName());
            table.addCell(asset.getPurchaseCost().toString());
            table.addCell(accumulated.toString());
            table.addCell(nbv.toString());
            table.addCell(asset.getCategoryId());
            table.addCell(asset.getStatus().name());

            totalPurchase = totalPurchase.add(asset.getPurchaseCost());
            totalAccumulated = totalAccumulated.add(accumulated);
            totalNBV = totalNBV.add(nbv);
        }

        // Summary row
        PdfPCell summaryCell = new PdfPCell(new Phrase("TOTAL", new Font(Font.FontFamily.HELVETICA, Font.BOLD)));
        summaryCell.setBackgroundColor(BaseColor.LIGHT_GRAY);
        table.addCell(summaryCell);
        table.addCell("");
        table.addCell(totalPurchase.toString());
        table.addCell(totalAccumulated.toString());
        table.addCell(totalNBV.toString());
        table.addCell("");
        table.addCell("");

        document.add(table);
        document.close();

        return baos.toByteArray();
    }
}
