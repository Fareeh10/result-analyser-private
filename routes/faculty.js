const express = require('express');
const router = express.Router();
const facultyPageHelper = require('../helpers/facultyPageHelpers')

const path = require('path'); 

const facultyAuth = (req, res, next) => {
    if (req.session.faculty && req.session.faculty.dept) {
        console.log("Faculty authenticated for department:", req.session.faculty.dept);
        console.log("Faculty session", req.session.faculty);
        return next();
    }
    res.redirect('/facultylogin');
};

router.post('/login', async (req, res) => {
    const { dept, password } = req.body;
    const expectedPassword = process.env.FACULTY_PASSWORD || 'faculty123';

    if (!password || password !== expectedPassword) {
        req.session.facultyLoginError = 'Invalid password';
        return res.redirect('/facultylogin');
    }

    req.session.faculty = { dept };
    return res.redirect('/faculty/facultypage');
});

router.use(facultyAuth);

router.get("/facultypage", async (req, res) => {
    const dept = req.session.faculty.dept;
    let {lastFourYears,sortedDetails,reverseSortedDetails} = await facultyPageHelper.getYearDetails(dept);
    let nextYear = sortedDetails[sortedDetails.length - 1].year + 1;
    res.render("facultyPage",{facultyPage:true, lastFourYears : lastFourYears, allYearDetails : reverseSortedDetails,dept:dept, nextYear : nextYear})
})

router.get("/batches", async (req, res) => {
    const { dept, year } = req.query;
    const no_of_batches = await facultyPageHelper.getBatches(dept, year);
    let batches = [];
    for(let i=0;i<no_of_batches;i++){
        batches.push(String.fromCharCode(65 + i));
    }

    res.json(batches);
});

router.get('/addYear', async (req, res) => {
  try {
    const dept = req.query.dept;
    const batches = Number(req.query.batches);
    const students = Number(req.query.students);

    await facultyPageHelper.addNewAdmission(dept, batches, students);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false });
  }
});

router.get('/batchData', async (req, res) => {
  try {
    const { dept, year, batch } = req.query;

    let studentsData = await facultyPageHelper.getBatchData(dept, Number(year), batch);

    if (!studentsData) {
      studentsData = { passPercentages: [], students: [] };
    }

    res.json(studentsData); // send the document back to the client
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false });
  }

});

router.post('/updateSemester', async (req, res) => {
  try {
    console.log(req.body)
    const { dept, year, batch, semester, percentage } = req.body;

    const sem = parseInt(semester);
    const perc = parseFloat(percentage);

    const result = await facultyPageHelper.updateSemester(dept, year, batch, sem, perc);

    if(result.status === "NOT_FOUND")
      return res.status(404).json({ error: "No data available" });

    res.json({ success:true });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.post('/updateStudentsList', async (req, res) => {
  try {

    const { dept, year, batch, students } = req.body;
    console.log(dept, year, batch, students)

    if (!students || !Array.isArray(students))
      return res.status(400).json({ error: "Invalid students data" });

    const result = await facultyPageHelper.updateStudentsList(dept, year, batch, students);
    console.log("Result : ",result)

    if (result.status === "NOT_FOUND")
      return res.status(404).json({ error: "No data available" });

    res.json({ success: true, count: result.count });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.get('/getStudents', async (req,res)=>{
    try{
        const {dept,year,batch} = req.query;

        const doc = await facultyPageHelper.getBatchDoc(dept,year,batch)

        if(!doc) return res.status(404).json({error:"No data available"});

        res.json({students: doc.students || []});

    }catch(err){
        res.status(500).json({error:"Server error"});
    }
});

router.get('/getTeachers', async (req, res) => {
  try {
    const { dept, year, batch, semester } = req.query;
    const data = await facultyPageHelper.getTeachers(dept, year, batch, semester);

    if (!data) {
      return res.json({ subjects: [] });
    }

    res.json({ subjects: data.subjects });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false });
  }
});

router.post('/addTeacher', async (req, res) => {
  const {dept,year,batch,semester,subjectCode,facultyNames} = req.body;
  const result = await facultyPageHelper.addTeacher(dept,year,batch,semester,subjectCode,facultyNames);
  if(result.status === "OK"){
    res.json({ success:true });
  }
  else{
    res.json({ success:false });
  }
})
   
router.post('/deleteTeacher', async (req, res) => {
  const { dept, year, batch, semester, code, teachers } = req.body;
  const result = await facultyPageHelper.deleteTeacher(dept,year,batch,semester,code,teachers);
  console.log("Result : ",result)
  if(result.status === "OK"){
    res.json({ success:true });
  }
  else{
    res.json({ success:false });
  }
});    


router.post('/editTeacher', async (req, res) => {
  try {
    const { dept, year, batch, semester, code, teachers , newSubjectCode, newTeachers } = req.body;
    console.log(req.body)
    const result = await facultyPageHelper.editTeacher(dept, year, batch, semester,  code, teachers, newSubjectCode, newTeachers);

    if (result.status === "OK") {
      return res.json({ success: true });
    }

    return res.status(400).json({ success: false, error: 'Teacher update failed' });
  } catch (err) {
    console.error('Error in /faculty/editTeacher', err);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

router.get('/getSubjects', async (req, res) => {
  console.log("entered get subjects route")
  try {
    const { dept, semester } = req.query;
    const data = await facultyPageHelper.getSubjects(dept, semester);

    if (!data) {
      return res.json({ subjects: [] });
    }

    res.json({ subjects: data.subjects });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false });
  }
});

module.exports = router;