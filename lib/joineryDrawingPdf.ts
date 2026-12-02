import { drawingBounds, drawingPrintScale, materialLabel, type JoineryDrawing } from './joineryDrawings';

export async function exportDrawingPdf(drawing: JoineryDrawing) {
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const title = drawing.name.trim() || 'Untitled drawing';
  const bounds = drawingBounds(drawing.panels);
  const scale = drawingPrintScale(bounds.width, bounds.height);
  const sheetWidth = 297;
  const left = 14;
  const lineWidth = sheetWidth - left * 2;

  function heading(section: string, detail: string) {
    pdf.setTextColor(25, 55, 62);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(15);
    pdf.text('Delta Joinery', left, 16);
    pdf.setFontSize(12);
    pdf.text(section, sheetWidth - left, 16, { align: 'right' });
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10);
    pdf.text(pdf.splitTextToSize(title, lineWidth).slice(0, 2), left, 23);
    pdf.text(detail, left, 34);
    pdf.setDrawColor(96, 123, 130);
    pdf.line(left, 38, sheetWidth - left, 38);
  }

  heading('Joinery drawing', `Scale 1:${scale} | Dimensions in mm | Print at 100% (Actual size)`);
  const drawingLeft = (sheetWidth - bounds.width / scale) / 2;
  const drawingTop = 48;
  drawing.panels.forEach((panel, index) => {
    const x = drawingLeft + (panel.x - bounds.x) / scale;
    const y = drawingTop + (panel.y - bounds.y) / scale;
    const w = panel.width / scale;
    const h = panel.height / scale;
    pdf.setDrawColor(39, 62, 70);
    pdf.setFillColor(232, 241, 242);
    pdf.setLineWidth(0.25);
    pdf.rect(x, y, w, h, 'FD');
    const label = `${index + 1}. ${panel.name || 'Panel'}`;
    const dimensions = `${panel.width} x ${panel.height} mm`;
    pdf.setFontSize(8);
    if (w >= 6 && h >= 4) {
      const shown = w > 26 ? pdf.splitTextToSize(label, w - 3)[0] : String(index + 1);
      const labelY = y + h / 2 + (h > 9 ? -1 : 1);
      pdf.text(shown, x + w / 2, labelY, { align: 'center' });
      if (h > 9 && pdf.getTextWidth(dimensions) <= w - 2) {
        pdf.text(dimensions, x + w / 2, labelY + 4, { align: 'center' });
      }
    }
  });
  pdf.setFontSize(9);
  pdf.text('Panel numbers refer to the schedule on the following page.', left, 196);

  const names = new Map(drawing.panels.map((panel, index) => [panel.id, `${index + 1}. ${panel.name || 'Panel'}`]));
  const panelRows = drawing.panels.map(panel => [
    names.get(panel.id)!, `${panel.width} x ${panel.height}`, materialLabel(panel),
    String(panel.quantity), panel.grain === 'none' ? 'Any direction' : `Along ${panel.grain}`,
  ]);
  const hardwareRows = drawing.hardware.map(item => [
    item.type, item.specification, String(item.quantity), names.get(item.panelId) ?? 'Whole job',
  ]);

  function schedule(section: string, columns: { label:string; width:number }[], rows: string[][]) {
    const page = () => {
      pdf.addPage();
      heading(section, 'Dimensions in millimetres');
      let x = left;
      pdf.setFillColor(232, 241, 242);
      pdf.rect(left, 44, lineWidth, 8, 'F');
      pdf.setFont('helvetica', 'bold');
      columns.forEach(column => { pdf.text(column.label, x + 2, 49); x += column.width; });
      pdf.setFont('helvetica', 'normal');
      return 53;
    };
    let y = page();
    for (const row of rows) {
      const cells = row.map((value, index) => pdf.splitTextToSize(value || '-', columns[index].width - 4) as string[]);
      const lines = Math.max(...cells.map(cell => cell.length));
      // Continue tall notes across pages without cutting off any of their text.
      for (let offset = 0; offset < lines;) {
        if (y + 6 > 195) y = page();
        const count = Math.min(lines - offset, Math.max(1, Math.floor((195 - y - 2) / 4)));
        let x = left;
        cells.forEach((cell, index) => {
          const chunk = cell.slice(offset, offset + count);
          if (chunk.length) pdf.text(chunk, x + 2, y + 4, { lineHeightFactor: 1.13 });
          x += columns[index].width;
        });
        y += count * 4 + 2;
        pdf.setDrawColor(205, 218, 220);
        pdf.line(left, y, sheetWidth - left, y);
        offset += count;
      }
    }
  }

  schedule('Panel schedule', [
    { label: 'Panel', width: 67 }, { label: 'Width x height (mm)', width: 52 },
    { label: 'Thickness / material', width: 70 }, { label: 'Qty', width: 22 }, { label: 'Grain', width: 58 },
  ], panelRows);
  if (hardwareRows.length) schedule('Hardware schedule', [
    { label: 'Fitting', width: 38 }, { label: 'Specification / notes', width: 124 },
    { label: 'Qty', width: 24 }, { label: 'For', width: 83 },
  ], hardwareRows);
  pdf.save((title.replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '') || 'joinery-drawing') + '.pdf');
}
