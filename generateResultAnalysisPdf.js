const PDFDocument = require("pdfkit");
const fs = require("fs"); //writes the PDF to disk
const path = require('path');
const { get } = require('./config/connection');
const db = require('./config/connection');


async function generateResultAnalysisPDF(resultAnalysis,year,passedAllSubjects_Count,presentAllSubjects_Count ,withheldCount,publishedDate,batch,dept_short, semester,division,student_count,outputPath) {
  
  const doc = new PDFDocument({ size: "A4"});
  const stream = fs.createWriteStream(outputPath); //Opens a write stream to a file. Data will be written chunk by chunk
  //A write stream is a way to write data gradually to a destination, instead of writing everything at once.
  
  doc.pipe(stream); //means Send all PDF output into this file. PDFKit (doc) → WriteStream → result.pdf

  year = Number(year);
  const semester_number = semester[1];

  // PDF content
  let startX=20;
  let y=20;
  doc.font("Helvetica")

  //full top container border
  doc.rect(startX,y,doc.page.width-(2*startX),75).stroke();

  //mes logo rectangle
  let left_rect_width = (doc.page.width-startX)*0.15
  doc.rect(startX,y,left_rect_width,75).stroke();
  doc.image("image.png", startX+8, y+3, { width: left_rect_width-14, height: 66 });
  
  //right rectangle
  right_rect_width = left_rect_width*1.10;
  right_rect_pos = doc.page.width-startX-right_rect_width;
  doc.rect(right_rect_pos,y,right_rect_width,75).stroke();

  //right rectangle text
  doc.fontSize(9);
  y = 47;
  doc.text("Format No:",right_rect_pos,y,{width:right_rect_width,align:'center'})
  doc.text("MESCE/QMR/ 77",right_rect_pos,y+13,{width:right_rect_width,align:'center'})
  
  //text in the middle
  doc.font("Helvetica-Bold").fontSize(14)
  y=32.5;
  let middle_rect_width = doc.page.width - left_rect_width - right_rect_width;
  doc.text("MES COLLEGE OF ENGINEERING",left_rect_width,y,{width:middle_rect_width,align:'center'})
  doc.text("KUTTIPURAM",left_rect_width,y+20,{width:middle_rect_width,align:'center'})
  doc.text("RESULT ANALYSIS",left_rect_width,y+40,{width:middle_rect_width,align:'center'})
  
  //left text under the top container/header
  y=105;
  doc.font("Helvetica").fontSize(10)

  doc.text("Department",startX,y)
  doc.font("Helvetica-Bold")
  doc.text(": "+batch,startX+70,y)
  
  y=125;
  doc.font("Helvetica")
  doc.text("Examination",startX,y)
  doc.font("Helvetica-Bold")
  doc.text(": KTU",startX+70,y)
  
  //right text under the top container/header
  y=105;
  doc.font("Helvetica").fontSize(10)

  let pos = doc.page.width - 150;
  doc.text("Year of Admission",pos-2,y)
  doc.font("Helvetica-Bold")
  doc.text(": "+year,pos+95,y,{width:30})
  
  y=125;
  doc.font("Helvetica")
  doc.text("Semester",pos-2,y)
  doc.font("Helvetica-Bold")
  doc.text(": "+semester,pos+95,y,{width:30})
  
  colWidths = [30,135,121,59,50,35,35,50,45];
  let totalWidth = 0;
  for(let i of colWidths){
    totalWidth += i;
  }

  function drawRow(y,rowHeight) {
      let x = startX;

      // Outer row border
      doc.rect(x, y, totalWidth, rowHeight).stroke();

      // Vertical lines
      colWidths.forEach(width => {
          doc.moveTo(x, y).lineTo(x, y + rowHeight).stroke();
          x += width;
      });

      // Right border
      doc.moveTo(x, y).lineTo(x, y + rowHeight).stroke();
  }

  //main rectangle
  y=145
  drawRow(y,65)
  x = startX;
  doc.text("SI No",x+0.5,y+10, {width : colWidths[0],align:'center'})
  x += colWidths[0];
  doc.text("Course with Code",x,y+10, {width : colWidths[1] ,align:'center'})
  x += colWidths[1];
  doc.text("Name of Faculty",x,y+10, {width : colWidths[2],align:'center'})
  x += colWidths[2];
  doc.text("No. of Student Registered" +"\n"+"(R)",x,y+10, {width : colWidths[3],align:'center'})
  x += colWidths[3];
  doc.text("No. of Student passed" + "\n"+ "(P)",x,y+10, {width : colWidths[4],align:'center'})
  x += colWidths[4];
  doc.text("No. of FE",x,y+10, {width : colWidths[5],align:'center'})
  x += colWidths[5];
  doc.text("No. of AB",x,y+10, {width : colWidths[6],align:'center'})
  x += colWidths[6];
  doc.text("Pass % Without FE, AB with held",x,y+10, {width : colWidths[7],align:'center'})
  x += colWidths[7];
  doc.text("Pass % (P/R)", x,y+10, {width : colWidths[8],align:'center'})
  
  doc.font("Helvetica")
  y = 210;
  let siNo = 1;
  let registered_students;
  resultAnalysis.forEach((subject)=>{
    
    const minRowHeight = 34;

    let subjectwithCode_str = subject.subjectwithCode_str; //90-100 something characters possible
    let teacher = subject.teacher;

    const subjectTextHeight = doc.heightOfString(subjectwithCode_str, {
      width: colWidths[1] - 8
    });

    const teacherTextHeight = doc.heightOfString(teacher, {
      width: colWidths[2] - 8
    });

    // choose tallest content
    const rowHeight = Math.max(subjectTextHeight + 4, teacherTextHeight + 4, minRowHeight);

    drawRow(y, rowHeight);

    x=startX;

    //SI NO
    doc.text(siNo,x+0.5,y+12, {width : colWidths[0],align:'center'})
    x += colWidths[0];

    // Subject + Code
    const subjectY = Math.max((y + (rowHeight - subjectTextHeight) / 2)+2,y+4);

    doc.fontSize(9).text(subject.subjectwithCode_str,x + 4,subjectY,{ width: colWidths[1] - 8, align: 'left' });
    x += colWidths[1];

    // Teacher
    const teacherY = Math.max((y + (rowHeight - teacherTextHeight) / 2)+2,y+4);

    doc.text(subject.teacher,x + 4,teacherY,{ width: colWidths[2] - 8, align: 'left' });
    x += colWidths[2];

    // No. of Student Registered
    registered_students = subject.registered_students;
    doc.text(registered_students,x,y+12, {width : colWidths[3],align:'center'})
    x += colWidths[3];

    //No. of students passed
    let pass_Count_including_FE_withheld_and_Absent = subject.pass_Count_including_FE_withheld_and_Absent;
    doc.text(pass_Count_including_FE_withheld_and_Absent,x,y+12, {width : colWidths[4],align:'center'})
    x += colWidths[4];

    //No. of FE
    let feCount = subject.feCount; 
    doc.text(feCount,x,y+12, {width : colWidths[5],align:'center'})
    x += colWidths[5];

    //No. of Absent
    let absentCount = subject.absentCount;
    doc.text(absentCount,x,y+12, {width : colWidths[6],align:'center'})
    x += colWidths[6];

    //pass % without FE,AB and withheld
    let pass_percentage__without_fe_absent_and_withheld = subject.pass_percentage__without_fe_absent_and_withheld;
    doc.text(pass_percentage__without_fe_absent_and_withheld,x,y+12, {width : colWidths[7],align:'center'})
    x += colWidths[7];

    //pass %
    doc.font("Helvetica-Bold")
    let pass_percentage_including_FE_withheld_and_Absent = subject.pass_percentage_including_FE_withheld_and_Absent;
    doc.text(pass_percentage_including_FE_withheld_and_Absent, x,y+12, {width : colWidths[8],align:'center'})
    y += rowHeight;
    
    if(y>(doc.page.height - 100))
    {
      doc.addPage();
      y = 20;
    }
    siNo++;
    doc.font("Helvetica")
  })

  // Check if we need a new page for the summary section
  if(y>(doc.page.height - 80))
  {
    doc.addPage();
    y = 20;
  }
  else{
    y += 20;
  }
  rowHeight = 18;

  let total_Passpercentage_without_absentees = ( (passedAllSubjects_Count /presentAllSubjects_Count)*100 ).toFixed(2);
  let total_Semester_Passpercentage = ((passedAllSubjects_Count/student_count)*100).toFixed(2);

  colonPos = startX + colWidths[0]+colWidths[1]+colWidths[2]+colWidths[3]
  doc.rect(startX,y,totalWidth,rowHeight).stroke()
  doc.text("Date of publication of result",startX+5,y+6)
  doc.text(":  "+publishedDate,colonPos,y+6)
  y+=18
  if(y>(doc.page.height - 80))
  {
    doc.addPage();
    y = 20;
  }

  doc.rect(startX,y,totalWidth,rowHeight).stroke()
  doc.text("No. of students whose results are withheld",startX+5,y+6)
  doc.text(":  "+withheldCount,colonPos,y+6)
  y+=18
  if(y>(doc.page.height - 80))
  {
    doc.addPage();
    y = 20;
  }

  doc.rect(startX,y,totalWidth,rowHeight).stroke()
  doc.text("No. of students who appeared in all courses (A)",startX+5,y+6)
  doc.text(":  "+presentAllSubjects_Count,colonPos,y+6)
  y+=18
  if(y>(doc.page.height - 80))
  {
    doc.addPage();
    y = 20;
  }

  doc.rect(startX,y,totalWidth,rowHeight).stroke()
  doc.text("No. of students who passed in all courses (P)",startX+5,y+6)
  doc.text(":  "+passedAllSubjects_Count,colonPos,y+6)
  y+=18
  if(y>(doc.page.height - 80))
  {
    doc.addPage();
    y = 20;
  }

  doc.rect(startX,y,totalWidth,rowHeight).stroke()
  doc.text("No. of students registered (R)",startX+5,y+6)
  let no_of_registered_students = resultAnalysis[0].registered_students;
  for(let i in resultAnalysis){
    let current = resultAnalysis[i].registered_students;
    if(current > no_of_registered_students)
      no_of_registered_students=current;
  }
  doc.text(":  "+ no_of_registered_students,colonPos,y+6)
  y+=18
  if(y>(doc.page.height - 80))
  {
    doc.addPage();
    y = 20;
  }

  doc.rect(startX,y,totalWidth,rowHeight).stroke()
  doc.text("Pass percentage without absentees (P/A)",startX+5,y+6)
  doc.text(":  "+total_Passpercentage_without_absentees+'%',colonPos,y+6)
  y+=18
  if(y>(doc.page.height - 80))
  {
    doc.addPage();
    y = 20;
  }

  doc.rect(startX,y,totalWidth,rowHeight).stroke()
  doc.text("Semester Pass percentage (P/R)",startX+5,y+6)
  doc.text(":  "+total_Semester_Passpercentage+'%',colonPos,y+6)
  y+=18
  if(y>(doc.page.height - 80))
  {
    doc.addPage();
    y = 20;
  }

  let result = await db.get().collection('batches').findOne({adm_year:year,dept:dept_short,batch:division});
  let passPercentages_field = result.passPercentages;
  let batch_PassPercentages = [];
  for(let i of passPercentages_field){
    batch_PassPercentages.push(i.percentage);
  }
  let overallPassPercentage = 0;
  let len = 0;
  for(let i in batch_PassPercentages){
    if(batch_PassPercentages[i] !== null){
      overallPassPercentage += batch_PassPercentages[i];
      len++;
    }
  }

  console.log(len);
  if(len > 0)
    overallPassPercentage = (overallPassPercentage / len).toFixed(2);
  else
    overallPassPercentage = '-';


  let last_year_result = await db.get().collection('batches').findOne({adm_year:year-1,dept:dept_short,batch:division}) ;
  let last_year_percentages = last_year_result?.passPercentages || [];
  let last_year_passpercentage = "-"; 
  for(let i of last_year_percentages){
    if(i.semester == semester_number){
      last_year_passpercentage = i.percentage;
      break;
    }
  }
  let second_last_year_result = await db.get().collection('batches').findOne({adm_year:year-2,dept:dept_short,batch:division});
  let second_last_year_percentages = second_last_year_result?.passPercentages || [];
  let second_last_year_passpercentage = "-";
  for(let i of second_last_year_percentages){
    if(i.semester == semester_number){
      second_last_year_passpercentage = i.percentage;
      break;
    }
  }

  let last_year = year-1;
  let second_last_year = year-2;
  let onethird = totalWidth/3;
  doc.rect(startX,y,totalWidth,rowHeight+15).stroke()
  doc.moveTo(startX+onethird, y).lineTo(startX+onethird, y + rowHeight+15).stroke();
  doc.rect(startX+onethird,y,(2*onethird),16.5).stroke()
  doc.moveTo(startX+(2*onethird), y).lineTo(startX+(2*onethird), y + rowHeight+15).stroke();
  doc.text("Previous year result",startX+50,y+12)
  doc.font("Helvetica-Bold")
  doc.text(last_year+" Admission",startX+onethird + 58, y+5)
  doc.text(second_last_year+" Admission",startX+(2*onethird)+58, y+5)

 
  doc.font("Helvetica")
  if(last_year_passpercentage !== ""){
    doc.text(last_year_passpercentage+'%',startX+onethird + 80, y+21)
  }
  else{
    doc.text("",startX+onethird + 80, y+21)
  }
  if(second_last_year_passpercentage !== ""){
    doc.text(second_last_year_passpercentage+'%',startX+(2*onethird)+80, y+21)
  }
  else{
    doc.text("",startX+(2*onethird)+80, y+21)
  }
  y+=33
  if(y>(doc.page.height - 80))
  {
    doc.addPage();
    y = 20;
  }

  doc.rect(startX,y,totalWidth,rowHeight).stroke()
  doc.text("No of Students who passed in all courses including the current result",startX+5,y+6)
  doc.text(":  ",colonPos,y+6)
  y+=18
  if(y>(doc.page.height - 80))
  {
    doc.addPage();
    y = 20;
  }

  // async function getStrength(dept, year) {
  //   const data = await db.get().collection('dept').findOne({ dept: dept});
  //   const details = data?.details || [];
  //   const yearData = details.find(d => d.year === year);
  //   return yearData?.students ?? "";
  // }

  // const strength = await getStrength(dept_short, year);

  doc.rect(startX,y,totalWidth,rowHeight).stroke()
  doc.text("No of students in the department (current semester)",startX+5,y+6)
  doc.text(":  "+student_count,colonPos,y+6)
  y+=18
  if(y>(doc.page.height - 80))
  {
    doc.addPage();
    y = 20;
  }

  doc.rect(startX,y,totalWidth,rowHeight).stroke()
  doc.text("Overall pass percentage",startX+5,y+6)
  doc.text(":  ",colonPos,y+6)//+overallPassPercentage+'%'
  y+=35
  if(y>(doc.page.height - 80))
  {
    doc.addPage();
    y = 20;
  }
  
  doc.font("Helvetica-Bold").fontSize(10)
  doc.text("Staff Advisor",startX,y)

  pos = doc.page.width - 55;
  doc.text("HOD",pos,y)
  
  // End PDF
  doc.end();

  // Wait until file writing finishes
  await new Promise((resolve, reject) => {
    stream.on("finish", resolve);
    stream.on("error", reject);
  });
    console.log("Final Pass Percentages - Semester:", total_Semester_Passpercentage, "Overall:", overallPassPercentage);
    console.log("checking if the values are valid numbers...");
    return { total_Semester_Passpercentage, overallPassPercentage };
}

module.exports = generateResultAnalysisPDF;
