const express = require('express');
const router = express.Router();
const { PDFParse } = require('pdf-parse');
const path = require('path'); 
const homeHelpers = require('../helpers/homeHelpers');
const { get } = require('../config/connection');
const db = require('../config/connection');

router.get("/", async (req, res) => {
    const allYears = await homeHelpers.getAllYears();
    res.render("index",{home:true,shownavlinks:true,allYears:allYears});
}); 

// router.get("/howitworks", (req, res) => {
//     res.render("howitworks",{how:true,shownavlinks:true});
// });

router.get("/about", (req, res) => {
    res.render("about",{about:true,shownavlinks:true});
});

router.get("/analytics", (req, res) => {
  if (!req.session.analyticsData) {
    return res.status(400).json({ error: "No analytics available" });
  }

  res.json(req.session.analyticsData);
});

router.get("/facultylogin",(req,res)=>{
    const error = req.session.facultyLoginError;
    delete req.session.facultyLoginError;
    res.render("facultylogin",{shownavlinks:false, error});
})

router.get("/get-batches",async (req,res)=>{
    const {year} = req.query; 
    const dept_and_batch  = await homeHelpers.getAllbatches(year);
    const batches = []
    for(let i of dept_and_batch){
        const dept = i.dept
        const no_of_batches = i.batches

        if(no_of_batches > 1){
            for(let i=0;i<no_of_batches;i++){
                batches.push(dept+" "+String.fromCharCode(65 + i))
            }
        }
        
        else{
            batches.push(dept)
        }
    }

    res.json(batches);
})

router.post('/result',async (req,res)=>{

    //Getting the PDF Text
    const pdfData = req.files.pdfFile.data; 
    const uint8Array = new Uint8Array(pdfData);
    const parser = await new PDFParse(uint8Array);
    const parsedobject = await parser.getText();
    const pdfText = parsedobject.text;
    
    let year = req.body.year;
    let dept_batch = req.body.batch
    
    let split_array = dept_batch.split(" ")
    let split_array_dept = split_array[0];
    let split_array_batch = split_array[1]? split_array[1] : "-";

    //Obtain students array
    let data = await db.get().collection('batches').find({ adm_year: Number(year), dept: split_array_dept, batch: split_array_batch }).toArray();

    let students = data[0].students;

    //extract published date
    let dateRegex = /(\d{1,2}\/){2}\d{4}/;
    let dateMatch = pdfText.match(dateRegex);
    let publishedDate = dateMatch[0];

    //extract semester
    let semRegex = /S\d/;
    let semMatch = pdfText.match(semRegex);
    let semester = semMatch[0];

    //extract grades
    const regNoRegex = /\b[A-Z]{2,4}\d{2}[A-Z]{2}\d{3}\b/g;
    const courseCodeRegex = /([A-Z]{3,5}\d{3})\(([^)]+)\)/g;

    let passedAllSubjects_Count = 0;
    let presentAllSubjects_Count = 0;
    let withheldCount = 0;
    let course_registered_students = {};

    //1. Pre-extract ALL register numbers with indices (ONCE)
    const regMatches = [];
    let m;

    for (const m of pdfText.matchAll(regNoRegex)) {
        regMatches.push({
            reg: m[0],
            index: m.index
        });
    }

    //regMatches = [{ reg: "MES23CS001", index: 10234 },........]

    // 2. Build a fast lookup for CSV students 

    const studentMap = {};
    for (const s of students) {
        studentMap[s.reg] = s;
    }

    // studentMap = { MES23CS001: { reg: "MES23CS001", name: "ANAND K" },.........]


    // 3. Extract grades student-wise

    let count = 0;
    for (let i = 0; i < regMatches.length && (count<students.length); i++) {
        const current = regMatches[i];

        let student = studentMap[current.reg]
        // Skip if student not in CSV
        if (!student) continue;
        count++

        student.passedAllSubjects = true;
        student.presentAllSubjects = true;
        student.was_not_withheld = true;

        const next = regMatches[i + 1];

        const startIndex = current.index + current.reg.length;
        const endIndex = next ? next.index : pdfText.length;

        const studentText = pdfText.slice(startIndex, endIndex);

        const grades = {};

        for (const match of studentText.matchAll(courseCodeRegex)) {
            const courseCode = match[1]; // "EST200"
            const grade = match[2];      //"C"
            course_registered_students[courseCode] = (course_registered_students[courseCode] || 0) + 1;
            grades[courseCode] = grade; 
            if(grade==="Absent"){
                student.presentAllSubjects = false;
                student.passedAllSubjects = false;
            }
            else if(grade==="Withheld"){
                student.was_not_withheld = false;
                student.passedAllSubjects = false;
            }
            if(grade==="F" || grade==="FE"){
                student.passedAllSubjects = false;
            }
        }

        if(student.passedAllSubjects === true){
            passedAllSubjects_Count++;
        }
        if(student.presentAllSubjects === true){
            presentAllSubjects_Count++;
        }
        if(student.was_not_withheld === false){
            withheldCount++;
        }

        // Attach grades directly (safe because we already checked)
        student.grades = grades;
    }

    // 4. Handle CSV students missing in PDF
    for (const s of students) {
    if (!s.grades) {
            s.grades = {}; // absent / not appeared
        }
    }

    //Determining Department from a sample register number from the given register numbers
    if (!students.length) {
        return res.status(400).json({ error: "No students found in CSV" });
    }
    
    let dept = "";
    let dept_short = split_array_dept;

    if (dept_short === "CE") {
        dept = "CIVIL ENGINEERING[Full Time]";
    } 
    else if (dept_short === "CSE") {
        dept = "COMPUTER SCIENCE & ENGINEERING[Full Time]";
    } 
    else if (dept_short === "EC") {
        dept = "ELECTRONICS & COMMUNICATION ENGG[Full Time]";
    } 
    else if (dept_short === "EE") {
        dept = "ELECTRICAL AND ELECTRONICS ENGINEERING[Full Time]";
    }
    else if (dept_short === "IT") {
        dept = "INFORMATION TECHNOLOGY[Full Time]";
    } 
    else if (dept_short === "ME") {
        dept = "MECHANICAL ENGINEERING[Full Time]";
    }
    else if (dept_short === "ADS") {
        dept = "Artificial Intelligence and Data Science[Full Time]";
    } 
    else {
        throw new Error("Unknown Department register number found"); //alert("Unknown Department register number found in the File. Process Failed"); - will crash in backend code
    }

    //Lets Obtain subjects of the department

    const dept_index = pdfText.indexOf(dept); //finds position of the department 
    let afterDeptText = pdfText.slice(dept_index); 
    let grade_Section_index = afterDeptText.indexOf("Register No");
    if (grade_Section_index === -1) {
        return res.status(400).json({ error: "Grade section not found in PDF" });
    }
    let dept_text = afterDeptText.slice(0, grade_Section_index); //// Only subject-related text
    dept_text = dept_text.replace(/--\s*\d+\s*of\s*\d+\s*--/gi, "")

    let subjects = [];

    while (true) {

        let match = dept_text.match(/[A-Z]{3,5}\d{3}/);
        if (!match) 
            break; // no more subjects so stop loop

        let courseCode = match[0];

        let startIndex = match.index + courseCode.length; // move position after subject code
        dept_text = dept_text.slice(startIndex);

        // Find next subject code (marks end of current subject name)
        let next_match = dept_text.match(/[A-Z]{3,5}\d{3}/);

        let courseName;

        if (next_match) {
            courseName = dept_text.slice(0, next_match.index).trim();
            dept_text = dept_text.slice(next_match.index);
        } 
        else {
            // Last subject
            courseName = dept_text.trim();
            dept_text = ""; // nothing left
        }

        subjects.push({courseCode,courseName});
    }

    let adm_year = Number(year); 
    let teachers_Collection = await db.get().collection('teachers').findOne({adm_year:adm_year,semester:semester,dept:split_array_dept,batch:split_array_batch});
    let subject_teachers = teachers_Collection ? teachers_Collection.teachers : [];


    // Result analyis PDF data generation
    let students_count = students.length;
    let subjectwithCode = [];
    for (const subject of subjects) {
        subjectwithCode.push(subject.courseCode + " " + subject.courseName);
    }

    const resultAnalysis = [];
    for (let sub_index = 0; sub_index < subjects.length; sub_index++){

        const subject = subjects[sub_index];
        let teacher = subject_teachers[subject.courseCode] || '';
        let subjectwithCode_str = subjectwithCode[sub_index];
        let courseCode = subject.courseCode;

        let failCount= 0;
        let feCount= 0;
        let absentCount= 0;
        let pass_Count_including_FE_withheld_and_Absent = 0;
        let unpublished = 0;
        let withheldCount = 0;

        let registered_students = course_registered_students[courseCode];
        if (registered_students == null) {
            continue;
        }

        Object.values(studentMap).forEach((student)=>{
            let grade = student.grades ? student.grades[courseCode] : undefined;
            if(grade==="F"){
                failCount++;
            }
            else if(grade==="FE"){
                feCount++;
            }
            else if(grade==="Absent"){
                absentCount++;
            }
            else if(grade === "Withheld"){
                withheldCount++;
            }
            else if(grade === undefined){
                unpublished++;
            }
            else{
                pass_Count_including_FE_withheld_and_Absent++;
            }
        });

        let pass_percentage_including_FE_withheld_and_Absent = ( (pass_Count_including_FE_withheld_and_Absent / registered_students) * 100 ).toFixed(2);

        let studentCount_without_fe_absent_and_withheld = registered_students - feCount - absentCount - withheldCount;

        let pass_percentage__without_fe_absent_and_withheld = ((pass_Count_including_FE_withheld_and_Absent / studentCount_without_fe_absent_and_withheld) * 100 ).toFixed(2);

        resultAnalysis.push({subjectwithCode_str, teacher, registered_students,withheldCount, pass_Count_including_FE_withheld_and_Absent,feCount, absentCount, pass_percentage__without_fe_absent_and_withheld ,pass_percentage_including_FE_withheld_and_Absent})

    };

    if (resultAnalysis.length === 0) {
        return res.status(400).json({
            error: "No registered students matched any course codes in the uploaded PDF. Check the selected batch and the PDF contents."
        });
    }

    let courseCodes = [];
    for(let i of subjects)
    {
        let courseCode = i.courseCode;
        if(!course_registered_students[courseCode]){
            continue;
        }
        courseCodes.push(courseCode);
    }

    const batch_name = split_array_dept + " " + split_array_batch 
    req.session.analyticsData = {students_count,passedAllSubjects_Count,batch_name,semester,subjects,studentMap,resultAnalysis}

    const path = require("path");
    const fs = require("fs");
    const archiver = require("archiver");

    const generateResultPDF = require("../generateResultPdf");
    const generateResultAnalysisPDF = require("../generateResultAnalysisPdf");

    const outputDir = path.join(__dirname, "../output");
    const outputPath1 = path.join(outputDir, "result.pdf");
    const outputPath2 = path.join(outputDir, "resultAnalysis.pdf");

    if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir);
    }


    // 1️⃣ Generate PDFs (must resolve AFTER finish)
    await generateResultPDF(studentMap, courseCodes,batch_name,semester, outputPath1);

    let division = batch_name.split(" ")[1] ? batch_name.split(" ")[1] : ""
    let {total_Semester_Passpercentage, overallPassPercentage} = await generateResultAnalysisPDF(resultAnalysis,year,passedAllSubjects_Count,presentAllSubjects_Count,withheldCount,publishedDate,batch_name,dept_short,semester,division,students.length,outputPath2);

    req.session.analyticsData.total_Semester_Passpercentage = total_Semester_Passpercentage;
    req.session.analyticsData.overallPassPercentage = overallPassPercentage;

    console.log(req.session.analyticsData.total_Semester_Passpercentage, req.session.analyticsData.overallPassPercentage);
    // (OPTIONAL but useful sanity check)
    if (!fs.existsSync(outputPath1) || !fs.existsSync(outputPath2)) {
        throw new Error("PDF files not found");
    }

    // 2️⃣ Create ZIP response
    res.setHeader("Content-Type", "application/zip");
    res.setHeader(
        "Content-Disposition",
        "attachment; filename=KTU_Results.zip"
    );

    const archive = archiver("zip", { zlib: { level: 9 } });

    // IMPORTANT: error handling
    archive.on("error", err => {
    console.error("ZIP error:", err);
    res.status(500).end();
    });

    // Pipe ZIP → browser
    archive.pipe(res);

    // 3️⃣ Add BOTH PDFs to ZIP (use streams)
    archive.append(fs.createReadStream(outputPath1), {name: "KTU_Result.pdf"});

    archive.append(fs.createReadStream(outputPath2), {name: "KTU_ResultAnalysis.pdf"});

    // 4️⃣ Finalize ZIP
    archive.finalize();
    /*
    "res.download(outputPath, "KTU_Result.pdf");"

    This line does a LOT automatically:
	•	Sends the file to browser
	•	Sets correct headers:
	•	Content-Type: application/pdf
	•	Content-Disposition: attachment
	•	Forces browser to download
	•	Downloaded file name → KTU_Result.pdf
     */

})

router.get("/admin",(req,res)=>{
    res.render("adminlogin",{shownavlinks:false})
})

module.exports = router;



