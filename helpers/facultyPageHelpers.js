const db = require("../config/connection");

module.exports = {

  getYearDetails: async (dept) => {
    const department = await db.get().collection('dept').findOne({ dept });

    if (!department || !department.details) {
      return [];
    }

    // Ascending
    const sortedDetails = department.details.sort((a, b) => a.year - b.year);

    // Descending
    const reverseSortedDetails = [...sortedDetails].reverse();

    // Last four years should be the most recent ones
    const lastFourYears =
      reverseSortedDetails.length < 4
        ? reverseSortedDetails
        : reverseSortedDetails.slice(0, 4);

    return { lastFourYears, sortedDetails, reverseSortedDetails };
  },


  getBatches : async(dept,year)=>{
    const year_details = await db.get().collection('dept').findOne({ dept: dept})
    let batches;

    for(let i of year_details.details){
        if(i.year == year){
            batches = i.batches;
            return batches
        }
    }
    return null;
  },

  addNewAdmission : async(dept,batches, students)=>{
    const department = await db.get().collection('dept').findOne({ dept });

    const sortedDetails = department.details.sort(
      (a, b) => a.year - b.year
    );

    const lastYearDetails = sortedDetails.slice(-1);
    const lastYear = lastYearDetails[0].year;

    await db.get().collection('dept').updateOne(
      { dept },
      {
        $push: {
          details:{year: lastYear+1,students: students,batches: batches}
        }
      }
    );

    // Replace the batches.forEach section with this:
    for (let i = 0; i < batches; i++) {
      let batch = String.fromCharCode(65 + i); // Convert 0 to 'A', 1 to 'B', etc.
      await db.get().collection('batches').insertOne({
        dept,
        adm_year: lastYear + 1,
        batch,
        passPercentages: [
          { semester: 1, percentage: null },
          { semester: 2, percentage: null },
          { semester: 3, percentage: null },
          { semester: 4, percentage: null },
          { semester: 5, percentage: null },
          { semester: 6, percentage: null },
          { semester: 7, percentage: null },
          { semester: 8, percentage: null }
        ],
        students: [],
      });
    }

  },

  getBatchData : async(dept,year,batch)=>{  
    const batch_data = await db.get().collection('batches').findOne({dept:dept,adm_year:year,batch:batch})
    return batch_data;
  },

  updateSemester : async(dept, year, batch, sem, perc) => {

    const collection = db.get().collection('batches');

    const doc = await collection.findOne({
      dept: dept,
      adm_year: parseInt(year),
      batch: batch
    });

    if(!doc) return { status:"NOT_FOUND" };

    const semData = doc.passPercentages.find(s => s.semester === sem);


    // update existing
    if (semData) {
      await collection.updateOne(
        {
          dept: dept,
          adm_year: parseInt(year),
          batch: batch,
          "passPercentages.semester": sem
        },
        {
          $set: {
            "passPercentages.$.percentage": perc,
          }
        }
        );
      }
      // else {
      //   await collection.updateOne(
      //     { dept: dept, adm_year: parseInt(year), batch: batch },
      //     {
      //       $push: {
      //         passPercentages: {
      //           semester: sem,
      //           percentage: perc,
      //           locked: lockValue
      //         }
      //       }
      //     }
      //   );
      // }

      return { status:"OK" };
  },

  updateStudentsList: async (dept, year, batch, students) => {

      const collection = db.get().collection('batches');

      const doc = await collection.findOne({
          dept: dept,
          adm_year: parseInt(year),
          batch: batch
      });

      if (!doc) return { status: "NOT_FOUND" };

      // 🧹 Clean + normalize + remove duplicates
      const seen = new Set();
      const cleanStudents = [];

      for (let s of students) {

          if (!s.reg || !s.name) continue;

          const reg = String(s.reg).trim().toUpperCase();
          const name = String(s.name).trim();

          if (seen.has(reg)) continue;

          seen.add(reg);
          cleanStudents.push({ reg, name });
      }

      console.log(cleanStudents)

      // Replace entire list
      await collection.updateOne(
          { dept: dept, adm_year: parseInt(year), batch: batch },
          {
              $set: { students: cleanStudents }
          }
      );

      return { status: "OK", count: cleanStudents.length };
  },

  getBatchDoc : async(dept,year,batch)=>{
    const doc = await db.get().collection('batches').findOne({
            dept:dept,
            adm_year:parseInt(year),
            batch:batch
        });
    return doc;
  },

  getTeachers: async (dept, year, batch, semester) => {
    const teachers_data = await db.get().collection('teachers').findOne({
      dept,
      adm_year: parseInt(year),
      batch,
      semester
    });

    if (!teachers_data) return null;

    // Collect subject codes
    const subjectCodes = Object.keys(teachers_data.teachers);

    // Fetch all subjects in one go
    const subjects = await db.get().collection('subjects')
      .find({ subjectCode: { $in: subjectCodes } })
      .toArray();

    // Build lookup map
    const subjectMap = {};
    subjects.forEach(sub => {
      subjectMap[sub.subjectCode] = sub.subjectName;
    });

    // Build combined array preserving order
    const combined = subjectCodes.map(code => ({
      subjectCode: code,
      subjectName: subjectMap[code] || "No data",
      teacher: teachers_data.teachers[code]
    }));

    return { subjects: combined };
  },

  addTeacher: async (dept, year, batch, semester, subjectCode, facultyNames) => {
    const doc = await db.get().collection('teachers').findOne({
      dept,
      adm_year: parseInt(year),
      batch,
      semester
    });
    console.log(facultyNames)


    if (!doc) {
      await db.get().collection('teachers').insertOne({
        dept,
        adm_year: parseInt(year),
        batch,
        semester,
        teachers: {
          [subjectCode]: facultyNames
        }
      });
    }
    else{
      await db.get().collection('teachers').updateOne(
        {
          dept,
          adm_year: parseInt(year),
          batch,
          semester
        },
        {
          $set: {
            [`teachers.${subjectCode}`]: facultyNames
          }
        }
      );
    } 
    return { status:"OK" };
  },

  deleteTeacher : async(dept, year, batch, semester, code, teachers)=>{
      const doc = await db.get().collection('teachers').findOne({
        dept,
        adm_year: parseInt(year),
        batch,
        semester
      });

      if (!doc) return { status:"NOT_FOUND" };

      const newteachersData = doc.teachers;

      console.log(code)

      delete newteachersData[code];

      console.log(newteachersData)

      await db.get().collection('teachers').updateOne(
        {
          dept,
          adm_year: parseInt(year),
          batch,
          semester
        },
        {
          $set: {
            teachers: newteachersData
          }
        }
      );

      return { status:"OK" };
  },

  editTeacher : async(dept, year, batch, semester, oldCode, oldTeachers, newSubjectCode, newTeachers) => {
    console.log("Dept:", dept);
    console.log("Year:", year);
    console.log("Batch:", batch);
    console.log("Semester:", semester);
    console.log("Old Code:", oldCode);
    console.log("Old Teachers:", oldTeachers);
    console.log("New Subject Code:", newSubjectCode);
    console.log("New Teachers:", newTeachers);

    const result = '';
    if (oldCode === newSubjectCode) {
      // Only teacher(s) changed
      const result = await db.get().collection('teachers').updateOne(
        {
          dept,
          adm_year: parseInt(year),
          batch,
          semester
        },
        {
          $set: {
            [`teachers.${oldCode}`]: newTeachers
          }
        }
      );

      console.log("Teacher update:", result);
    }
    
    else if (oldCode !== newSubjectCode && oldTeachers === newTeachers) {
      // Only subject code changed
      const result = await db.get().collection('teachers').updateOne(
        {
          dept,
          adm_year: parseInt(year),
          batch,
          semester
        },
        {
          $set: {
            [`teachers.${newSubjectCode}`]: oldTeachers
          },
          $unset: {
            [`teachers.${oldCode}`]: ""
          }
        }
      );

      console.log("Code update:", result);
    }
    else {
      // Both subject code and teacher(s) changed
      const result = await db.get().collection('teachers').updateOne(
        {
          dept,
          adm_year: parseInt(year),
          batch,
          semester
        },
        {
          $set: {
            [`teachers.${newSubjectCode}`]: newTeachers
          },
          $unset: {
            [`teachers.${oldCode}`]: ""
          }
        }
      );

      console.log("Code + teacher update:", result);
    }

    if (result.matchedCount === 0) {
      return { status: "NOT_FOUND" };
    }
    if (result.modifiedCount === 0) {
      return { status: "NO_CHANGE" };
    }

    return { status: "OK" };
  },

  getSubjects: async (dept,semester) => {

    const semester_no = parseInt(semester);
    const subjects_data = await db.get().collection('subjects').find({
      dept,
      semester: semester_no
    }).toArray();

    if (!subjects_data || subjects_data.length === 0) return null;
    
    return { subjects: subjects_data };
  },

}






