import jsPDF from 'jspdf';
import 'jspdf-autotable';
import * as XLSX from 'xlsx';

export const exportToPDF = (headers, data, title = 'Report', orientation = 'portrait', orgName = '') => {
    const doc = new jsPDF(orientation);
    
    // Org Name Header
    if (orgName) {
        doc.setFontSize(10);
        doc.setTextColor(150);
        doc.text(orgName, 14, 12);
    }

    // Title
    doc.setFontSize(18);
    doc.setTextColor(0);
    doc.text(title, 14, 22);
    
    // Date
    doc.setFontSize(11);
    doc.setTextColor(100);
    doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 30);
    
    doc.autoTable({
        startY: 35,
        head: [headers],
        body: data,
        theme: 'grid',
        styles: { fontSize: 8 },
        headStyles: { fillColor: [63, 81, 181] }
    });
    
    doc.save(`${title.toLowerCase().replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.pdf`);
};

export const exportToExcel = (data, fileName = 'report') => {
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Report");
    XLSX.writeFile(workbook, `${fileName}_${new Date().toISOString().split('T')[0]}.xlsx`);
};
