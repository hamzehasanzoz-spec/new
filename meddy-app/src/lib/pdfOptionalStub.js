// pdfOptionalStub.js — بديل صغير لتبعيات jsPDF الاختيارية غير المستخدمة (canvg/dompurify).
// التطبيق يصدّر HTML عبر html2canvas ثم يضيف الصورة عبر addImage فقط؛ لا يستخدم
// addSvgAsImage (canvg) ولا doc.html (dompurify). استبدالهما يوفّر ~60KB gzip من إجمالي JS.
function unavailable(feature) {
  return () => {
    throw new Error(`ميزة PDF اختيارية غير مضمّنة: ${feature}`);
  };
}

export default {
  fromString: unavailable('canvg'),
  sanitize: unavailable('dompurify'),
  addHook: () => {},
  removeHook: () => {},
};
