import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

/**
 * Renders HTML content into a hidden iframe, captures it with html2canvas,
 * and downloads a multi-page PDF directly (no print dialog).
 */
export async function downloadPDFFromHTML(htmlContent: string, filename: string): Promise<void> {
  // Create hidden iframe
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.left = '-9999px';
  iframe.style.top = '0';
  iframe.style.width = '850px';
  iframe.style.height = '11000px';
  iframe.style.border = 'none';
  document.body.appendChild(iframe);

  const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!iframeDoc) {
    document.body.removeChild(iframe);
    throw new Error('Could not access iframe document');
  }

  iframeDoc.open();
  iframeDoc.write(htmlContent);
  iframeDoc.close();

  // Wait for content to render
  await new Promise(resolve => setTimeout(resolve, 500));

  try {
    const body = iframeDoc.body;
    const canvas = await html2canvas(body, {
      scale: 2,
      useCORS: true,
      logging: false,
      width: 800,
      windowWidth: 800,
    });

    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    const imgWidth = pdfWidth - 20; // 10mm margin each side
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    let heightLeft = imgHeight;
    let position = 10; // top margin

    pdf.addImage(imgData, 'PNG', 10, position, imgWidth, imgHeight);
    heightLeft -= (pdfHeight - 20);

    while (heightLeft > 0) {
      position = -(imgHeight - heightLeft) + 10;
      pdf.addPage();
      pdf.addImage(imgData, 'PNG', 10, position, imgWidth, imgHeight);
      heightLeft -= (pdfHeight - 20);
    }

    pdf.save(filename);
  } finally {
    document.body.removeChild(iframe);
  }
}

/** SVG logo/crest watermark for DIT */
export const DIT_LOGO_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="70" height="70">
  <circle cx="50" cy="50" r="48" fill="none" stroke="#0d9488" stroke-width="3"/>
  <circle cx="50" cy="50" r="42" fill="none" stroke="#0d9488" stroke-width="1.5"/>
  <text x="50" y="38" text-anchor="middle" font-family="serif" font-size="14" font-weight="bold" fill="#0d9488">SUZA</text>
  <line x1="25" y1="44" x2="75" y2="44" stroke="#0d9488" stroke-width="1"/>
  <text x="50" y="56" text-anchor="middle" font-family="serif" font-size="7" fill="#0d9488">STATE UNIVERSITY</text>
  <text x="50" y="65" text-anchor="middle" font-family="serif" font-size="7" fill="#0d9488">OF ZANZIBAR</text>
  <path d="M30 78 L50 72 L70 78" fill="none" stroke="#0d9488" stroke-width="1.5"/>
</svg>`;

/** Watermark overlay styles */
export const WATERMARK_STYLES = `
  .watermark {
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%) rotate(-30deg);
    font-size: 80px;
    font-weight: 700;
    color: rgba(13, 148, 136, 0.04);
    text-transform: uppercase;
    letter-spacing: 15px;
    white-space: nowrap;
    pointer-events: none;
    z-index: 0;
    font-family: serif;
  }
  .org-logo {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 16px;
    margin-bottom: 6px;
  }
  .org-logo svg {
    flex-shrink: 0;
  }
`;

/** Get org header HTML with logo */
export function getOrgHeaderWithLogo(): string {
  return `
    <div class="org-header">
      <div class="org-logo">
        ${DIT_LOGO_SVG}
        <div>
          <div class="org-name">State University of Zanzibar</div>
          <div class="org-address">
            P.O. Box 2958, Zanzibar, Tanzania<br/>
            Tel: +255 22 215 0174 | Fax: +255 22 215 2504<br/>
            Email: info@suza.ac.tz | Website: www.suza.ac.tz
          </div>
        </div>
      </div>
    </div>
    <div class="watermark">SUZA</div>
  `;
}
