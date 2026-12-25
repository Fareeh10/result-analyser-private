const PDFDocument = require("pdfkit");
const fs = require("fs"); //writes the PDF to disk

async function generateResultPDF(studentMap , courseCodes, batch_name,semester, outputPath) {

  const doc = new PDFDocument({ size: "A4", layout: "landscape" });
  const stream = fs.createWriteStream(outputPath); //Opens a write stream to a file. Data will be written chunk by chunk
  //A write stream is a way to write data gradually to a destination, instead of writing everything at once.
  
  doc.pipe(stream); //means Send all PDF output into this file. PDFKit (doc) → WriteStream → result.pdf

// PDF content

  //title
  doc.font("Helvetica-Bold").fontSize(18).text(semester+" University Results - "+batch_name, 0, 20, {align:'center',width: doc.page.width});
  
  //table
  let y = 50;
  const rowHeight = 20;
  const colWidths = [100, 180];
  const subject_count = courseCodes.length;
  column_width = (doc.page.width - 320)/subject_count;
  for(let i=0;i<subject_count;i++){
      colWidths.push(column_width);
  }

  let totalWidth=0;
  for(let i of colWidths){
      totalWidth = totalWidth+i;
  }

  const startX = (doc.page.width - totalWidth)/2;
  const padding = 5;

  // Helper: draw one row with borders
  function drawRow(y, fillColor = null, borderColor = "black") {
      let x = startX;

      doc.save(); // isolate styles

      // background
      if (fillColor) {
          doc.fillColor(fillColor).rect(startX, y, totalWidth, rowHeight).fill();
      }

      // borders
      doc.strokeColor(borderColor);

      // top border
      doc.moveTo(startX, y).lineTo(startX + totalWidth, y).stroke();

      // vertical lines
      colWidths.forEach(width => {
          doc.moveTo(x, y).lineTo(x, y + rowHeight).stroke();
          x += width;
      });

      // right border
      doc.moveTo(startX + totalWidth, y).lineTo(startX + totalWidth, y + rowHeight).stroke();

      // bottom border LAST
      doc.moveTo(startX, y + rowHeight).lineTo(startX + totalWidth, y + rowHeight).stroke();

      doc.restore(); // reset styles
  }

  // ===== HEADER =====
  function drawHeader(y) {
      drawRow(y, null, "black");

      
      doc.font("Helvetica-Bold").fontSize(7);

      let x = startX;

      doc.rect(x+0.5, y+0.5, colWidths[0]-1, rowHeight-1).fill("gray");
      doc.fillColor('white').text("Reg No", x + padding, y + 7, { width: colWidths[0] });
      x += colWidths[0];

      doc.rect(x+0.5, y+0.5, colWidths[1]-1, rowHeight-1).fill("gray");
      doc.fillColor('white').text("Name", x + padding, y + 7, { width: colWidths[1] });
      x += colWidths[1];

      doc.fillColor("black")
      
      for (let i = 0; i < subject_count; i++) {
          doc.text(courseCodes[i], x + padding, y + 7, {width: colWidths[i + 2]});
          x += colWidths[i + 2];
      }

      doc.font("Helvetica");
  }

  drawHeader(y);
  y += rowHeight;

  // ===== All rows =====

  const studentsArray = Object.values(studentMap);
  Object.values(studentMap).forEach((student,index)=>{
        
      let reg = student.reg;
      let name = student.name;

      drawRow(y,"#fff","black");
      doc.fillColor("black")

      x = startX;

      //register number
      doc.text(reg,x + padding,y + 7, { width: colWidths[0]});
      x += colWidths[0];

      //name
      doc.text(name,x + padding,y + 7, { width: colWidths[1]});
      x += colWidths[1];

      //grades
      for(let i=0;i<subject_count;i++){
          let subject = courseCodes[i];
          let grade = student.grades[subject];
          if(grade=="F" || grade=="FE")
          {
              doc.rect(x+0.5, y+0.5, colWidths[2]-1, rowHeight-1).fill("#FC100D");
              doc.fillColor('white').text(grade,x + padding,y + 7,{ width: colWidths[2]});
              x += colWidths[2];
              doc.fillColor('black')
          }
          else if(!grade){
            doc.rect(x+0.5, y+0.5, colWidths[2]-1, rowHeight-1).fill("#dfdfdf");
            x += colWidths[2];
            doc.fillColor('black')
          }
          else if(grade.toUpperCase() === "FAIL")
          {
              doc.rect(x+0.5, y+0.5, colWidths[2]-1, rowHeight-1).fill("#FC100D");
              doc.fillColor('white').text("F",x + padding,y + 7,{ width: colWidths[2]});
              x += colWidths[2];
              doc.fillColor('black')
          }
          else if(grade.toUpperCase() === "PASS")
          {
              doc.text("P",x + padding,y + 7,{ width: colWidths[2]});
              x += colWidths[2];
          }
          else{
              doc.text(grade,x + padding,y + 7,{ width: colWidths[2]});
              x += colWidths[2];
          }
      }

      if(y > (doc.page.height - 120) && (index!= (studentsArray.length - 1))) {
          doc.addPage();
          y = 50;
          drawHeader(y);
          y += rowHeight;
      }
      else{
          y += rowHeight;
      }
  })
  
  // End PDF
  doc.end();

  // Wait until file writing finishes
  await new Promise((resolve, reject) => {
    stream.on("finish", resolve);
    stream.on("error", reject);
  });
}

function drawTableHeader(doc, startX, y, colWidths, courseCodes) {
  doc.fontSize(8).font("Helvetica-Bold");

  let x = startX;
  doc.text("Reg No", x, y, { width: colWidths.reg });
  x += colWidths.reg;

  doc.text("Name", x, y, { width: colWidths.name });
  x += colWidths.name;

  courseCodes.forEach(sub => {
    doc.text(sub, x, y, { width: colWidths.subject, align: "center" });
    x += colWidths.subject;
  });

  doc.font("Helvetica");
}

module.exports = generateResultPDF;

/*
	1.	Import pdfkit and fs
	2.	Create a new PDFDocument instance
	3.	Create a writable file stream to the output file
	4.	Pipe the PDF document to the write stream
	5.	Add content (text, tables, pages) to the PDF
	6.	Call doc.end() to finalize and flush the PDF

  One small but IMPORTANT missing mental note

📌 The PDF is NOT written instantly

This is the subtle part most beginners miss:
	•	Writing happens asynchronously
	•	Data flows chunk by chunk
	•	The file is fully ready only after the stream emits "finish"

doc.pipe(stream)
↓
doc writes PDF content
↓
doc.end()
↓
stream finishes writing
↓
PDF file is fully ready

pipe() connects the PDF generator to the file, and doc.end() tells PDFKit that generation is complete.
*/